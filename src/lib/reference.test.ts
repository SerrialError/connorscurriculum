import { describe, expect, it } from 'vitest';
import { loadRegistry, referenceSchema } from './registry';
import { periodicPosition, searchElements } from './elements';
import { cell, tex } from './reference';

describe('periodic table layout', () => {
  it('places the main groups, transition metals, and the f-block rows', () => {
    expect(periodicPosition(1)).toEqual({ row: 1, col: 1 });
    expect(periodicPosition(2)).toEqual({ row: 1, col: 18 });
    expect(periodicPosition(5)).toEqual({ row: 2, col: 13 }); // B
    expect(periodicPosition(18)).toEqual({ row: 3, col: 18 }); // Ar
    expect(periodicPosition(26)).toEqual({ row: 4, col: 8 }); // Fe
    expect(periodicPosition(56)).toEqual({ row: 6, col: 2 }); // Ba
    expect(periodicPosition(72)).toEqual({ row: 6, col: 4 }); // Hf
    expect(periodicPosition(86)).toEqual({ row: 6, col: 18 }); // Rn
    expect(periodicPosition(104)).toEqual({ row: 7, col: 4 }); // Rf
    expect(periodicPosition(118)).toEqual({ row: 7, col: 18 }); // Og
    expect(periodicPosition(57)).toEqual({ row: 9, col: 4 }); // La
    expect(periodicPosition(71)).toEqual({ row: 9, col: 18 }); // Lu
    expect(periodicPosition(103)).toEqual({ row: 10, col: 18 }); // Lr
  });

  it('gives every element its own cell', () => {
    const cells = new Set(Array.from({ length: 118 }, (_, i) => JSON.stringify(periodicPosition(i + 1))));
    expect(cells.size).toBe(118);
  });
});

describe('element search', () => {
  const els = [
    { number: 6, symbol: 'C', name: 'Carbon' },
    { number: 17, symbol: 'Cl', name: 'Chlorine' },
    { number: 20, symbol: 'Ca', name: 'Calcium' },
    { number: 26, symbol: 'Fe', name: 'Iron' },
  ];
  it('puts an exact symbol or number first, then names', () => {
    expect(searchElements(els, 'c').map((e) => e.symbol)).toEqual(['C', 'Cl', 'Ca']); // then by atomic number
    expect(searchElements(els, 'Fe').map((e) => e.symbol)).toEqual(['Fe']);
    expect(searchElements(els, 'iron').map((e) => e.symbol)).toEqual(['Fe']);
    expect(searchElements(els, '17').map((e) => e.symbol)).toEqual(['Cl']);
    expect(searchElements(els, 'lor').map((e) => e.symbol)).toEqual(['Cl']);
    expect(searchElements(els, ' ')).toEqual([]);
  });
});

describe('reference math', () => {
  it('renders inline math in table cells and escapes the rest', () => {
    expect(cell('a < b')).toBe('a &lt; b');
    expect(cell('$10^{9}$')).toContain('katex');
  });

  it('renders every equation, key, constant, and table cell on each class sheet', () => {
    for (const [id, data] of loadRegistry()) {
      const ref = data.reference;
      if (!ref) continue;
      for (const s of ref.sections) {
        const groups = s.groups.flatMap((g) => [...g.equations, ...g.key.map((k) => k[0])]);
        for (const t of [...groups, ...s.equations, ...s.key.map((k) => k[0]), ...s.constants.map((c) => c[1])]) {
          expect(() => tex(t), `${id}: ${t}`).not.toThrow();
        }
        for (const t of s.tables) {
          if ('math' in t) t.math.forEach((m) => expect(() => tex(m), `${id}: ${m}`).not.toThrow());
          else [...(t.columns ?? []), ...t.rows.flat()].forEach((c) => expect(() => cell(c), `${id}: ${c}`).not.toThrow());
        }
      }
    }
  });

  it('keeps the AP periodic table to the official values', () => {
    const els = loadRegistry().get('apchem')!.elements;
    const mass = (sym: string) => els.find((e) => e.symbol === sym)?.mass;
    expect(els).toHaveLength(118);
    expect([mass('H'), mass('C'), mass('Cl'), mass('Pb'), mass('Tc'), mass('U')]).toEqual(['1.008', '12.01', '35.45', '207.2', null, '238.03']);
  });
});

describe('reference.json', () => {
  const official = { label: 'Sheet', url: 'https://example.com/sheet.pdf', differences: 'Laid out for screens.' };
  const sheet = (sections: unknown[]) => referenceSchema.safeParse({ title: 'Sheet', givenOn: 'tests', official, sections });

  it('takes boxes with only constants, notes, groups, or a headerless table', () => {
    expect(sheet([{ title: 'Constants', constants: [['Speed of light', 'c = 3 \\times 10^8']] }]).success).toBe(true);
    expect(sheet([{ intro: 'The following conventions are used.', notes: ['Air resistance is negligible.'] }]).success).toBe(true);
    expect(sheet([{ title: 'Shapes', groups: [{ label: 'Circle', equations: ['A = \\pi r^2'] }] }]).success).toBe(true);
    expect(sheet([{ title: 'Units', tables: [{ rows: [['meter', 'm']] }] }]).success).toBe(true);
  });

  it('refuses an empty box, an unsafe figure name, and a copy that says nothing about how it differs', () => {
    expect(sheet([{ title: 'Empty' }]).success).toBe(false);
    expect(sheet([{ title: 'S', groups: [{ equations: ['x'], figure: { file: '../x.svg', alt: 'x' } }] }]).success).toBe(false);
    const { differences: _, ...bare } = official;
    expect(referenceSchema.safeParse({ title: 'S', givenOn: 'tests', official: bare, sections: [{ equations: ['x'] }] }).success).toBe(false);
  });
});

describe('the AP Physics C: Mechanics sheet', () => {
  // Spot checks against the official sheet (ap-physics-c-mechanics-equations-sheet.pdf).
  const ref = loadRegistry().get('apphysc-mech')!.reference!;
  const section = (title: string) => ref.sections.find((s) => s.title === title)!;

  it('has every box of the original and no periodic table', () => {
    expect(ref.sections.map((s) => s.title ?? '(conventions)')).toEqual([
      'Constants and conversion factors',
      'Mechanics',
      'Geometry and trigonometry',
      'Vectors',
      'Calculus',
      'Identities',
      'Values of trigonometric functions for common angles',
      'Prefixes',
      'Unit symbols',
      '(conventions)',
    ]);
    expect(loadRegistry().get('apphysc-mech')!.elements).toEqual([]);
  });

  it('copies the Mechanics columns and their keys whole', () => {
    const [left, right] = section('Mechanics').groups;
    expect([left!.equations.length, right!.equations.length]).toEqual([28, 22]);
    expect([left!.key.length, right!.key.length]).toEqual([23, 23]);
    expect(section('Calculus').equations).toHaveLength(11);
    expect(section('Vectors').equations).toHaveLength(5);
    expect(section('Identities').equations).toHaveLength(4);
  });

  it('gives g as 9.8 and the 3-4-5 trig values', () => {
    expect(section('Constants and conversion factors').constants.map(([, v]) => v.slice(0, 7))).toEqual(['G = {6.', 'g = 9.8', 'g = 9.8']);
    const trig = section('Values of trigonometric functions for common angles').tables[0]!;
    expect('rows' in trig && trig.rows.map((r) => [r[0], r[3], r[5]])).toEqual([
      ['$\\sin\\theta$', '$3/5$', '$4/5$'],
      ['$\\cos\\theta$', '$4/5$', '$3/5$'],
      ['$\\tan\\theta$', '$3/4$', '$4/3$'],
    ]);
  });
});
