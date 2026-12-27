// The reference sheet's components, rendered the way the reference page and the Reference panel
// render them, for every class that has a reference.json (with or without a periodic table).
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import { hasTopics } from '../../lib/features';
import { loadRegistry } from '../../lib/registry';
import EquationSheet from './EquationSheet.astro';
import ReferencePanel from './ReferencePanel.astro';

const registry = loadRegistry();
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
    for (const s of d.reference!.sections) {
      if (s.title) expect(html).toContain(`<h3 class="sheet-h">${s.title.replace(/'/g, '&#39;')}</h3>`);
      for (const n of s.notes) expect(html).toContain(n);
      for (const g of s.groups) if (g.label) expect(html).toContain(g.label);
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
