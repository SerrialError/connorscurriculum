import { describe, expect, it } from 'vitest';
import { matchRanges, normalize, parseQuery, searchQuestions, toSearchable, type SearchEntry } from './search';

/** Choices a, b, c, … with these texts. */
const L = (...texts: string[]) => texts.map((text, i) => ({ label: 'abcde'[i]!, text }));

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
    expect(normalize('An Atwood’s machine: two blocks, one pulley!').text).toBe('an atwood machine two blocks one pulley');
    expect(normalize("Hess's law, don't").text).toBe('hess law dont');
    expect(normalize('Modèle  de  Bohr').text).toBe('modele de bohr');
  });

  it('reads subscripts and superscripts as digits and signs', () => {
    expect(normalize('H₂O').text).toBe('h2o');
    expect(normalize('Fe³⁺ and SO₄²⁻').text).toBe('fe3+ and so42-');
    expect(normalize('v² = 2gh').text).toBe('v2 2gh');
  });

  it('spells out Greek letters', () => {
    expect(normalize('ΔH° = −92 kJ').text).toBe('delta h 92 kj');
    expect(normalize('λ and µ').text).toBe('lambda and mu');
  });

  it('drops TeX sub- and superscript marks', () => {
    // A subscript letter ends a symbol; a subscript digit doesn't (H₂O), nor a TeX one (Z_eff).
    expect(normalize('μₖF_N').text).toBe('mu k fn');
    expect(normalize('Z_eff and μ_k').text).toBe('zeff and mu k');
    expect(normalize('H_2O and v^2').text).toBe('h2o and v2');
  });

  it('keeps decimal points between digits', () => {
    expect(normalize('g = 9.8 m/s², 1,000 kg. Then').text).toBe('g 9.8 m s2 1.000 kg then');
  });

  it('maps each character back to the original', () => {
    const n = normalize('A Δx');
    expect(n.text).toBe('a delta x');
    expect(n.from).toEqual([0, 1, 2, 2, 2, 2, 2, 2, 3]);
  });
});

describe('parseQuery', () => {
  it('splits words and keeps the phrase', () => {
    expect(parseQuery('  Atwood  Machine ')).toMatchObject({ words: ['atwood', 'machine'], phrase: 'atwood machine', id: null });
  });

  it('leaves out filler words, so filler alone searches nothing', () => {
    expect(parseQuery('the Atwood machine one')).toMatchObject({ words: ['atwood', 'machine'], phrase: 'atwood machine' });
    expect(parseQuery('the speed of light').phrase).toBe('speed of light');
    expect(parseQuery('the one')).toMatchObject({ words: [], phrase: 'the one' });
    expect(parseQuery('Na+ and Cl-').words).toEqual(['na+', 'cl-']);
  });

  it('drops TeX layout commands and reads Greek commands by name', () => {
    expect(parseQuery('\\ce{H2O}').words).toEqual(['h2o']);
    expect(parseQuery('$\\Delta H$').words).toEqual(['delta h']);
    expect(parseQuery('\\frac{1}{2}').words).toEqual(['1', '2']);
    expect(parseQuery('H_2O').words).toEqual(['h2o']);
    expect(parseQuery('Fe^{3+}').words).toEqual(['fe3+']);
    expect(parseQuery('F_N').words).toEqual(['fn']);
  });

  it('keeps a lone letter, or a short one after a Greek letter, with the word before it', () => {
    expect(parseQuery('ΔG').words).toEqual(['delta g']);
    expect(parseQuery('ΔEN').words).toEqual(['delta en']);
    expect(parseQuery('mol/L').words).toEqual(['mol l']);
    expect(parseQuery('x component').words).toEqual(['x', 'component']);
    // Not across a filler word: "the component of v" may read "component v" in no question.
    expect(parseQuery('component of v').words).toEqual(['component', 'v']);
  });

  it('keeps an ion\'s charge with its formula', () => {
    for (const typed of ['SO4 2-', 'SO4^2-', 'SO₄²⁻', '\\ce{SO4^2-}']) expect(parseQuery(typed).words).toEqual(['so42-']);
    expect(parseQuery('K+').words).toEqual(['k+']);
    expect(parseQuery('e-').words).toEqual(['e-']);
    expect(parseQuery('37 degrees').words).toEqual(['37']);
    // A sign between words or numbers isn't a charge.
    expect(normalize('ΔH = −92 kJ').text).toBe('delta h 92 kj');
    expect(normalize('free-body x-2 H₂ + O₂').text).toBe('free body x 2 h2 o2');
    expect(normalize('OH⁻(aq) and Fe³⁺').text).toBe('oh- aq and fe3+');
  });

  it('needs two characters', () => {
    expect(parseQuery('a').words).toEqual([]);
    expect(parseQuery('  ').words).toEqual([]);
    expect(parseQuery('pH').words).toEqual(['ph']);
  });

  it('recognizes question ids', () => {
    expect(parseQuery('apchem-09-sg-12').id).toBe('apchem-09-sg-12');
    expect(parseQuery('09-SG-12').id).toBe('09-sg-12');
    expect(parseQuery('`apchem-09-sg-12`.').id).toBe('apchem-09-sg-12');
    expect(parseQuery('only-vectors').id).toBe('only-vectors');
    expect(parseQuery('apchem 01 sg round').id).toBeNull();
    expect(parseQuery('delta H').id).toBeNull();
    expect(parseQuery('-sg-12').id).toBe('-sg-12');
    // Ions, not ids.
    for (const ion of ['Cl-', 'e-', 'NO3-', '-sg-']) expect(parseQuery(ion).id).toBeNull();
    expect(parseQuery('atwood').id).toBeNull();
    // A whole id's words are its name's: every question in its class and chapter has the rest.
    expect(parseQuery('apchem-05-hess-reverse-triple').words).toEqual(['hess', 'reverse', 'triple']);
    expect(parseQuery('apphysc-mech-02-atwood')).toMatchObject({ words: ['atwood'], wholeId: true });
    expect(parseQuery('02-atwood').wholeId).toBe(false);
    expect(parseQuery('ΔH = 5').id).toBeNull();
  });
});

const entries: SearchEntry[] = [
  { id: 'phys-02-001', prompt: 'Two blocks hang from an Atwood machine.', choices: L('2 m/s²', '5 m/s²', '10 m/s²', '0') },
  { id: 'phys-02-002', prompt: 'A block slides down a ramp.', choices: L('It speeds up', 'It uses an Atwood setup', 'Neither', 'Both') },
  { id: 'chem-03-001', prompt: 'How many moles of H₂O form when 2 mol H₂ burns?', choices: L('1', '2', '3', '4') },
  { id: 'chem-05-001', prompt: 'For the reaction, ΔH° = −92 kJ. Is it exothermic?', parts: [{ label: 'a', text: 'Explain using ΔH.' }, { label: 'b', text: 'Find q.' }] },
  { id: 'chem-05-002', prompt: 'Find the mass of H₂O₂ that decomposes.', choices: L('1 g', '2 g', '3 g', '4 g') },
  { id: 'phys-02-003', prompt: 'The friction force is μₖF_N.', choices: L('up', 'down', 'left', 'right') },
  { id: 'chem-09-sg-12', prompt: 'Draw the Lewis structure of SO₂.' },
];
const index = entries.map((e) => toSearchable(e));
const ids = (typed: string) => searchQuestions(index, parseQuery(typed)).map((h) => h.id);

describe('searchQuestions', () => {
  it('finds a question by a word in its prompt, ignoring case', () => {
    expect(ids('ATWOOD')).toEqual(['phys-02-001', 'phys-02-002']);
  });

  it('lists questions with every word, and only those when the missing word is the rarer one', () => {
    // "ramp" is rarer than "atwood", so a question with only "atwood" isn't close enough.
    expect(searchQuestions(index, parseQuery('atwood ramp'))).toMatchObject([{ id: 'phys-02-002', missing: [] }]);
  });

  it('adds questions with the rarest words when few have them all', () => {
    // A word no question has (a typo) weighs nothing.
    expect(searchQuestions(index, parseQuery('atwood xylophone'))).toMatchObject([
      { id: 'phys-02-001', missing: ['xylophone'] },
      { id: 'phys-02-002', missing: ['xylophone'] },
    ]);
    // "block" is in three prompts and "hang" in one, so "hang" alone is enough, "block" alone isn't.
    expect(ids('hanging blocks')).toEqual(['phys-02-001']);
    // Two words weighing the same: one alone is only half (and in so small an index neither is rare).
    expect(ids('hang ramp')).toEqual([]);
  });

  it('adds questions with a rare word', () => {
    const idx = [
      toSearchable({ id: 'x-1', prompt: 'An Atwood machine hangs two blocks.' }),
      toSearchable({ id: 'x-2', prompt: 'An Atwood setup in an elevator.' }),
      ...Array.from({ length: 200 }, (_, i) => toSearchable({ id: `y-${i}`, prompt: 'A block on a ramp.' })),
    ];
    expect(searchQuestions(idx, parseQuery('atwood machine'))).toMatchObject([
      { id: 'x-1', missing: [] },
      { id: 'x-2', missing: ['machine'] },
    ]);
    // "block" is in most questions: a question with only it isn't close.
    expect(searchQuestions(idx, parseQuery('blocks elevator')).map((h) => h.id)).toEqual(['x-2']);
  });

  it('adds questions with a rare word only where it is a whole word', () => {
    const idx = [
      toSearchable({ id: 'x-1', prompt: 'The freezing point of water.' }),
      toSearchable({ id: 'x-2', prompt: 'A free electron.' }),
      ...Array.from({ length: 200 }, (_, i) => toSearchable({ id: `y-${i}`, prompt: `Question ${i} about a body.` })),
    ];
    expect(searchQuestions(idx, parseQuery('free-body')).map((h) => h.id)).toEqual(['x-2']);
  });

  it('tries a word without a common ending', () => {
    expect(ids('ramps')).toEqual(['phys-02-002']);
    expect(ids('decomposed')).toEqual(['chem-05-002']);
  });

  it('matches ions by their charge, and formulas with or without one', () => {
    const idx = [
      toSearchable({ id: 'x-1', prompt: 'The sample is 47.55% Cl by mass.' }),
      toSearchable({ id: 'x-2', prompt: 'Which ion is larger, Cl⁻ or K⁺?' }),
      toSearchable({ id: 'x-3', prompt: 'Find [SO₄²⁻] in Al₂(SO₄)₃.' }),
    ];
    const found = (typed: string) => searchQuestions(idx, parseQuery(typed)).map((h) => h.id);
    expect(found('Cl-')).toEqual(['x-2']);
    expect(found('Cl')).toEqual(['x-1', 'x-2']);
    expect(found('K+')).toEqual(['x-2']);
    expect(found('SO4 2-')).toEqual(['x-3']);
    expect(found('SO4')).toEqual(['x-3']);
    expect(marked('Which ion is larger, Cl⁻ or K⁺?', 'K+')).toBe('Which ion is larger, Cl⁻ or [K⁺]?');
  });

  it('matches a Greek letter and its variable together', () => {
    const idx = [
      toSearchable({ id: 'x-1', prompt: 'ΔH for 2 H₂(g) + O₂(g)' }),
      toSearchable({ id: 'x-2', prompt: 'Find ΔG° for the reaction.' }),
      toSearchable({ id: 'x-3', prompt: 'ΔE for a gas' }),
      toSearchable({ id: 'x-4', prompt: 'Compare ΔEN values.' }),
    ];
    const found = (typed: string) => searchQuestions(idx, parseQuery(typed)).map((h) => h.id);
    expect(found('ΔG')).toEqual(['x-2']);
    expect(found('delta g')).toEqual(['x-2']);
    expect(found('ΔE')).toEqual(['x-3']);
    expect(found('ΔEN')).toEqual(['x-4']);
  });

  it('ranks a whole word above the start of a longer one', () => {
    const idx = [toSearchable({ id: 'x-1', prompt: 'A frictionless incline.' }), toSearchable({ id: 'x-2', prompt: 'Kinetic friction on an incline.' })];
    expect(searchQuestions(idx, parseQuery('incline friction')).map((h) => h.id)).toEqual(['x-2', 'x-1']);
  });

  it('matches a short word only as a whole word', () => {
    const idx = [toSearchable({ id: 'x-1', prompt: 'Find the mass.' }), toSearchable({ id: 'x-2', prompt: 'Use F = ma.' })];
    expect(searchQuestions(idx, parseQuery('F = ma')).map((h) => h.id)).toEqual(['x-2']);
  });

  it('ranks id matches by their text too', () => {
    const idx = [toSearchable({ id: 'p-02-atwood-a', prompt: 'Two blocks.' }), toSearchable({ id: 'p-02-atwood-b', prompt: 'An Atwood machine.' })];
    expect(searchQuestions(idx, parseQuery('02-atwood')).map((h) => h.id)).toEqual(['p-02-atwood-b', 'p-02-atwood-a']);
  });

  it("doesn't add close matches on a short word alone", () => {
    const idx = [
      toSearchable({ id: 'x-1', prompt: 'A ball moves in a circle of radius r.' }),
      ...Array.from({ length: 200 }, (_, i) => toSearchable({ id: `y-${i}`, prompt: 'A block on a ramp.' })),
    ];
    expect(searchQuestions(idx, parseQuery('v^2/r'))).toEqual([]);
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
    // H₂O₂ has "h2o" too, but not as a whole word: it comes after.
    for (const typed of ['H2O', 'h₂o', '\\ce{H2O}', 'H2O.', 'H_2O']) expect(ids(typed)).toEqual(['chem-03-001', 'chem-05-002']);
    for (const typed of ['F_N', 'FN', 'μ_k F_N', 'mu_k F_N', '\\mu_k', 'μk']) expect(ids(typed)).toEqual(['phys-02-003']);
    for (const typed of ['ΔH°', 'delta H', '\\Delta H']) expect(ids(typed)).toContain('chem-05-001');
    expect(ids('SO2')).toEqual(['chem-09-sg-12']);
    expect(ids("Atwood's machine")).toEqual(['phys-02-001']);
  });

  it('matches a one-letter word only at the start of a word', () => {
    // "delta h" needs an h starting a word: "ΔH" has one, "the" or "which" doesn't count.
    const idx = [toSearchable({ id: 'x-1', prompt: 'Delta is the fourth letter.' }), toSearchable({ id: 'x-2', prompt: 'Find ΔH.' })];
    expect(searchQuestions(idx, parseQuery('delta h')).map((h) => h.id)).toEqual(['x-2']);
  });

  it('finds a question by its id, or the end of it', () => {
    expect(searchQuestions(index, parseQuery('chem-09-sg-12'))).toEqual([{ id: 'chem-09-sg-12', extras: [], byId: true, missing: [] }]);
    expect(ids('09-sg-12')).toEqual(['chem-09-sg-12']);
    expect(ids('phys-02')).toEqual(['phys-02-001', 'phys-02-002', 'phys-02-003']);
    expect(ids('sg 12')).toEqual(['chem-09-sg-12']);
    // Only from the start of one of the id's words.
    expect(searchQuestions(index, parseQuery('em-09-sg-12')).some((h) => h.byId)).toBe(false);
  });

  it('finds a question by the words in its id', () => {
    const idx = [toSearchable({ id: 'chem-05-hess-reverse', prompt: 'Reverse the first reaction.' }), toSearchable({ id: 'chem-05-other', prompt: 'Use Hess’s law.' })];
    // The question that names it in its text comes first.
    expect(searchQuestions(idx, parseQuery('hess')).map((h) => h.id)).toEqual(['chem-05-other', 'chem-05-hess-reverse']);
    expect(searchQuestions(idx, parseQuery('hess reverse'))[0]).toEqual({ id: 'chem-05-hess-reverse', extras: [], byId: false, missing: [] });
  });

  it('finds a question by its AP topics, after those that name the words', () => {
    const idx = [
      toSearchable({ id: 'x-1', prompt: 'Add the two reactions.' }, ["6.9 Hess's Law"]),
      toSearchable({ id: 'x-2', prompt: "Use Hess's law." }, ['6.8 Enthalpy of Reaction']),
      toSearchable({ id: 'x-3', prompt: 'Find the mass.' }, ['1.1 Moles and Molar Mass']),
    ];
    expect(searchQuestions(idx, parseQuery("Hess's law")).map((h) => h.id)).toEqual(['x-2', 'x-1']);
    expect(searchQuestions(idx, parseQuery('6.9')).map((h) => h.id)).toEqual(['x-1']);
  });

  it("matches an id no question has only against other ids' names, all words together", () => {
    const idx = [
      toSearchable({ id: 'chem-05-hess-reverse-double', prompt: 'Reverse and double the reaction.' }),
      toSearchable({ id: 'chem-05-other', prompt: 'Nothing to reverse here.' }),
      toSearchable({ id: 'chem-02-sg-ions', prompt: 'Count 12 ions.' }),
    ];
    const found = (typed: string) => searchQuestions(idx, parseQuery(typed)).map((h) => h.id);
    expect(found('chem-05-hess-reverse')).toEqual(['chem-05-hess-reverse-double']);
    expect(found('chem-07-hess-reverse-double')).toEqual(['chem-05-hess-reverse-double']);
    expect(found('chem-05-reverse-nothing')).toEqual([]);
    expect(found('chem-09-sg-12')).toEqual([]);
    // Class and chapter aren't words of any question.
    expect(found('chem')).toEqual([]);
  });

  it('ignores filler words', () => {
    expect(ids('the atwood machine one')).toEqual(['phys-02-001']);
  });

  it('finds nothing for a query that is too short', () => {
    expect(ids('a')).toEqual([]);
  });
});

describe('matchRanges', () => {
  it('marks each word where it is, merged', () => {
    expect(marked('Two blocks hang from an Atwood machine.', 'atwood machine')).toBe('Two blocks hang from an [Atwood machine].');
    expect(marked('Blocks and blocks', 'block')).toBe('[Blocks] and [blocks]');
  });

  it('marks whole original characters for subscripts and Greek letters', () => {
    expect(marked('2 mol H₂O', 'h2o')).toBe('2 mol [H₂O]');
    expect(marked('ΔH° = −92 kJ', 'delta')).toBe('[Δ]H° = −92 kJ');
    expect(marked('ΔH° = −92 kJ', 'ΔH')).toBe('[ΔH]° = −92 kJ');
  });

  it('marks only the phrase where it is whole, and short words only at the start of a word', () => {
    expect(marked('ΔH and ΔE', 'delta h')).toBe('[ΔH] and ΔE');
    expect(marked('Friction at a pH of 7', 'block ph')).toBe('Friction at a [pH] of 7');
    expect(marked('H₂O and H₂O₂', 'h2o')).toBe('[H₂O] and H₂O₂');
    expect(marked('Only H₂O₂', 'h2o')).toBe('Only [H₂O]₂');
    expect(marked('An inclined plane', 'incline')).toBe('An [inclined] plane');
    expect(marked('A frictionless track', 'friction')).toBe('A [frictionless] track');
    expect(marked('Terminal speeds of two balls', 'terminal speed')).toBe('[Terminal speeds] of two balls');
  });

  it('marks a one-letter word only as part of the whole phrase', () => {
    expect(marked('The heat of ΔH', 'delta h')).toBe('The heat of [ΔH]');
    expect(marked('Delta and the H', 'delta h')).toBe('Delta and the H');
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
