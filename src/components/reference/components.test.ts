// The reference sheet's components, rendered the way the reference page and the Reference panel
// render them, for every class that has a reference.json (with or without a periodic table).
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import { hasTopics } from '../../lib/features';
import { loadRegistry } from '../../lib/registry';
import EquationSheet from './EquationSheet.astro';
import ReferencePanel from './ReferencePanel.astro';

const registry = loadRegistry();
const decode = (s: string) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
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
    // Headings and labels as text, whatever Astro escapes.
    const text = (tag: string) => [...html.matchAll(new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`, 'g'))].map((m) => decode(m[1]!));
    const headings = text('h3');
    for (const s of d.reference!.sections) {
      if (s.title) expect(headings).toContain(s.title);
      for (const n of s.notes) expect(text('li')).toContain(n);
      for (const g of s.groups) if (g.label) expect(text('p')).toContain(g.label);
    }
    // Each figure is inlined (so it can follow the theme) and labelled for screen readers.
    for (const [file, svg] of d.referenceFigures) {
      expect(svg, file).toContain('currentColor');
      expect(html).toContain(svg.trim().slice(0, 60));
    }
    const katexCount = (html.match(/class="katex"/g) ?? []).length;
    expect(katexCount).toBeGreaterThan(20);
  });

  it('draws the physics figures with their descriptions', async () => {
    const d = registry.get('apphysc-mech')!;
    expect([...d.referenceFigures.keys()].sort()).toEqual(['circle-arc.svg', 'right-triangle.svg']);
    const html = await container.renderToString(EquationSheet, { props: { reference: d.reference!, figures: d.referenceFigures } });
    expect(html.match(/<div class="sheet-fig" role="img" aria-label="[^"]+"/g)).toHaveLength(2);
    // The trig table's sin, cos, and tan label their rows; the three one-table boxes can share a row.
    expect(html.match(/<th scope="row">/g)).toHaveLength(3);
    expect(html.match(/class="sheet-section table-box"/g)).toHaveLength(3);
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
    expect(html).toContain('data-source="/apphysc-mech/reference/"');
  });

  it('keeps the equations and periodic table tabs where there is a table', async () => {
    const html = await render('apchem');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('data-ref-slot="pt"');
    expect(html.match(/class="ref-official"/g)).toHaveLength(2);
  });
});
