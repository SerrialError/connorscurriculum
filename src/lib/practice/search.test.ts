import { describe, expect, it } from 'vitest';
import { matchRanges, normalize, parseQuery, searchQuestions, toSearchable, type SearchEntry } from './search';

const marked = (text: string, typed: string) => {
  let out = '';
  let at = 0;
  for (const [s, e] of matchRanges(text, parseQuery(typed))) {
    out += `${text.slice(at, s)}[${text.slice(s, e)}]`;
    at = e;
  }
  return out + text.slice(at);
};

describe('normalize', () => {
  it('ignores case, accents, and punctuation', () => {
    expect(normalize('An Atwood’s machine: two blocks, one pulley!').text).toBe('an atwoods machine two blocks one pulley');
    expect(normalize('Modèle  de  Bohr').text).toBe('modele de bohr');
  });

  it('reads subscripts and superscripts as digits and signs', () => {
    expect(normalize('H₂O').text).toBe('h2o');
    expect(normalize('Fe³⁺ and SO₄²⁻').text).toBe('fe3 and so42');
    expect(normalize('v² = 2gh').text).toBe('v2 2gh');
  });

  it('spells out Greek letters', () => {
    expect(normalize('ΔH° = −92 kJ').text).toBe('deltah 92 kj');
    expect(normalize('λ and µ').text).toBe('lambda and mu');
  });

  it('keeps decimal points between digits', () => {
    expect(normalize('g = 9.8 m/s², 1,000 kg. Then').text).toBe('g 9.8 m s2 1.000 kg then');
  });

  it('maps each character back to the original', () => {
    const n = normalize('A Δx');
    expect(n.text).toBe('a deltax');
    expect(n.from).toEqual([0, 1, 2, 2, 2, 2, 2, 3]);
  });
});

describe('parseQuery', () => {
  it('splits words and keeps the phrase', () => {
    expect(parseQuery('  Atwood  Machine ')).toMatchObject({ words: ['atwood', 'machine'], phrase: 'atwood machine', id: null });
  });

  it('drops TeX layout commands and reads Greek commands by name', () => {
    expect(parseQuery('\\ce{H2O}').words).toEqual(['h2o']);
    expect(parseQuery('$\\Delta H$').words).toEqual(['delta', 'h']);
    expect(parseQuery('\\frac{1}{2}mv^2').words).toEqual(['1', '2', 'mv']);
    expect(parseQuery('H_2O').words).toEqual(['h', '2o']);
  });

  it('needs two characters', () => {
    expect(parseQuery('a').words).toEqual([]);
    expect(parseQuery('  ').words).toEqual([]);
    expect(parseQuery('pH').words).toEqual(['ph']);
  });

  it('recognizes question ids', () => {
    expect(parseQuery('apchem-09-sg-12').id).toBe('apchem-09-sg-12');
    expect(parseQuery('09-SG-12').id).toBe('09-sg-12');
    expect(parseQuery('only-vectors').id).toBe('only-vectors');
    expect(parseQuery('two words').id).toBeNull();
    expect(parseQuery('atwood').id).toBeNull();
  });
});

const entries: SearchEntry[] = [
  { id: 'phys-02-001', prompt: 'Two blocks hang from an Atwood machine.', choices: ['2 m/s²', '5 m/s²', '10 m/s²', '0'] },
  { id: 'phys-02-002', prompt: 'A block slides down a ramp.', choices: ['It speeds up', 'It uses an Atwood setup', 'Neither', 'Both'] },
  { id: 'chem-03-001', prompt: 'How many moles of H₂O form when 2 mol H₂ burns?', choices: ['1', '2', '3', '4'] },
  { id: 'chem-05-001', prompt: 'For the reaction, ΔH° = −92 kJ. Is it exothermic?', parts: ['Explain using ΔH.', 'Find q.'] },
  { id: 'chem-09-sg-12', prompt: 'Draw the Lewis structure of SO₂.' },
];
const index = entries.map(toSearchable);
const ids = (typed: string) => searchQuestions(index, parseQuery(typed)).map((h) => h.id);

describe('searchQuestions', () => {
  it('finds a question by a word in its prompt, ignoring case', () => {
    expect(ids('ATWOOD')).toEqual(['phys-02-001', 'phys-02-002']);
  });

  it('needs every word', () => {
    expect(ids('atwood ramp')).toEqual(['phys-02-002']);
    expect(ids('atwood xylophone')).toEqual([]);
  });

  it('ranks prompt matches above choice matches, and whole phrases higher', () => {
    expect(ids('atwood')[0]).toBe('phys-02-001');
    expect(ids('blocks hang')).toEqual(['phys-02-001']);
  });

  it('says which choices or parts hold a word the prompt lacks', () => {
    const [hit] = searchQuestions(index, parseQuery('ramp atwood'));
    expect(hit).toMatchObject({ id: 'phys-02-002', extras: [1] });
    expect(searchQuestions(index, parseQuery('find q'))[0]).toMatchObject({ id: 'chem-05-001', extras: [1] });
  });

  it('matches formulas however they are typed', () => {
    for (const typed of ['H2O', 'h₂o', '\\ce{H2O}', 'H2O.']) expect(ids(typed)).toEqual(['chem-03-001']);
    for (const typed of ['ΔH°', 'delta H', '\\Delta H']) expect(ids(typed)).toContain('chem-05-001');
    expect(ids('SO2')).toEqual(['chem-09-sg-12']);
  });

  it('finds a question by its id, or the end of it', () => {
    expect(searchQuestions(index, parseQuery('chem-09-sg-12'))).toEqual([{ id: 'chem-09-sg-12', extras: [], byId: true }]);
    expect(ids('09-sg-12')).toEqual(['chem-09-sg-12']);
    expect(ids('phys-02')).toEqual(['phys-02-001', 'phys-02-002']);
  });

  it('finds nothing for a query that is too short', () => {
    expect(ids('a')).toEqual([]);
  });
});

describe('matchRanges', () => {
  it('marks each word where it is, merged', () => {
    expect(marked('Two blocks hang from an Atwood machine.', 'atwood machine')).toBe('Two blocks hang from an [Atwood machine].');
    expect(marked('Blocks and blocks', 'block')).toBe('[Block]s and [block]s');
  });

  it('marks whole original characters for subscripts and Greek letters', () => {
    expect(marked('2 mol H₂O', 'h2o')).toBe('2 mol [H₂O]');
    expect(marked('ΔH° = −92 kJ', 'delta')).toBe('[Δ]H° = −92 kJ');
    expect(marked('ΔH° = −92 kJ', 'ΔH')).toBe('[ΔH]° = −92 kJ');
  });

  it('handles characters outside the Basic Multilingual Plane', () => {
    expect(marked('𝑣 is speed', 'speed')).toBe('𝑣 is [speed]');
  });

  it('marks nothing for an empty query', () => {
    expect(matchRanges('anything', parseQuery(''))).toEqual([]);
  });
});

describe('searchQuestions with an id-like query', () => {
  it('still finds hyphenated words in the text', () => {
    const idx = [toSearchable({ id: 'x-1', prompt: 'Draw a free-body diagram.' })];
    expect(searchQuestions(idx, parseQuery('free-body')).map((h) => h.id)).toEqual(['x-1']);
  });
});
