// The reference sheet's components, rendered the way the reference page and the Reference panel
// render them, for every class that has a reference.json (with or without a periodic table).
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import { url } from '../../lib/content';
import { hasTopics } from '../../lib/features';
import { loadRegistry } from '../../lib/registry';
import EquationSheet from './EquationSheet.astro';
import ReferencePanel from './ReferencePanel.astro';

const registry = loadRegistry();
const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
/** HTML text as a reader sees it: named and numeric (decimal or hex) entities decoded. */
const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) =>
    e[0] !== '#' ? (NAMED[e] ?? m) : String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1))),
  );
const withReference = [...registry.values()].filter((d) => d.reference);
let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});

describe('the equation sheet', () => {
  it('is on every AP class', () => {
    const ap = [...registry.values()].filter(hasTopics);
    expect(ap.length).toBeGreaterThan(1);
    for (const d of ap) expect(d.reference, d.subject.id).not.toBeNull();
  });

  it.each(withReference.map((d) => [d.subject.id, d] as const))('renders all of %s', async (_, d) => {
    const html = await container.renderToString(EquationSheet, { props: { reference: d.reference!, figures: d.referenceFigures } });
    expect(html).not.toContain('katex-error');
    // Every heading, note, and label shows, read as the page's text (tags dropped, entities decoded).
    const text = decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
    for (const s of d.reference!.sections) {
      for (const words of [s.title, s.intro, ...s.notes, ...s.groups.map((g) => g.label)]) if (words) expect(text).toContain(words);
    }
    // Each figure is inlined (so it can follow the theme) and labelled for screen readers.
    for (const [file, svg] of d.referenceFigures) {
      expect(svg, file).toContain('currentColor');
      expect(html).toContain(svg.trim().slice(0, 60));
    }
  });

  it('draws the physics figures with their descriptions', async () => {
    const d = registry.get('apphysc-mech')!;
    expect([...d.referenceFigures.keys()].sort()).toEqual(['circle-arc.svg', 'right-triangle.svg']);
    const html = await container.renderToString(EquationSheet, { props: { reference: d.reference!, figures: d.referenceFigures } });
    expect(html.match(/<div class="sheet-fig" role="img" aria-label="[^"]+"/g)).toHaveLength(2);
    // The trig table's sin, cos, and tan label their rows.
    expect(html.match(/<th scope="row">/g)).toHaveLength(3);
    // Boxes marked shareRow get the class that lets them sit side by side.
    expect(html.match(/class="sheet-section share-row"/g)).toHaveLength(d.reference!.sections.filter((s) => s.shareRow).length);
  });
});

describe('the Reference panel', () => {
  const render = (id: string) => container.renderToString(ReferencePanel, { props: { data: registry.get(id)! } });

  it('has no tabs without a periodic table, and names itself', async () => {
    const html = await render('apphysc-mech');
    expect(html).not.toContain('role="tablist"');
    expect(html).not.toContain('data-ref-slot="pt"');
    expect(html).toContain('data-ref-slot="eq"');
    expect(html).toMatch(/<h2 id="ref-title" class="ref-title"[^>]*>Reference<\/h2>/);
    expect(html.match(/class="ref-official"/g)).toHaveLength(1);
    expect(html).toContain('href="https://apcentral.collegeboard.org/media/pdf/ap-physics-c-mechanics-equations-sheet.pdf"');
    expect(html).toContain(`data-source="${url('apphysc-mech/reference/')}"`);
  });

  it('keeps the equations and periodic table tabs where there is a table', async () => {
    const html = await render('apchem');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('data-ref-slot="pt"');
    expect(html.match(/class="ref-official"/g)).toHaveLength(2);
  });
});
