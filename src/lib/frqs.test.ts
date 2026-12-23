import { describe, expect, it } from 'vitest';
import { getSubjectData } from './registry';
import { type FrqLink, flattenFrqs, frqCountLabel, frqPractices, frqTotal, matchFrqs, readinessLabel, readyPoints } from './frqs';

const frq = (year: number, number: number, parts: FrqLink['parts']): FrqLink => ({
  year,
  number,
  title: '',
  questionUrl: '',
  scoringUrl: '',
  officialSkills: true,
  parts,
});

describe('matchFrqs', () => {
  const frqs = [
    frq(2024, 1, [
      { label: 'a', points: 1, cedTopics: ['5.1'], skills: ['5.F'] },
      { label: 'b', points: 2, cedTopics: ['6.4'], skills: ['6.D', '5.F'] },
    ]),
    frq(2025, 2, [{ label: 'A', points: 1, cedTopics: ['5.1', '5.2'], skills: [] }]),
    frq(2023, 3, [{ label: 'a', points: 3, cedTopics: ['7.1'], skills: ['2.F'] }]),
  ];

  it('returns only matching parts, most points first, then newest', () => {
    const m = matchFrqs(frqs, new Set(['5.1', '6.4']));
    expect(m.map((x) => `${x.frq.year}:${x.parts.map((p) => p.label).join('')}:${x.points}`)).toEqual(['2024:ab:3', '2025:A:1']);
  });

  it('counts ready points only for parts whose topics are all learned', () => {
    const learned = new Set(['5.1', '6.4']);
    expect(readyPoints(frqs[0]!, (t) => learned.has(t))).toBe(3);
    expect(readyPoints(frqs[1]!, (t) => learned.has(t))).toBe(0);
  });
});

describe('frqPractices', () => {
  it('lists each science practice once, in order', () => {
    expect(
      frqPractices({
        parts: [
          { label: 'a', points: 1, cedTopics: [], skills: ['6.D', '5.F'] },
          { label: 'b', points: 1, cedTopics: [], skills: ['5.E'] },
        ],
      }),
    ).toEqual(['5', '6']);
  });
});

// Each class's exam format: the points of each free-response question in order, and how many
// science-practice skills its CED lists.
const FORMATS = [
  { subject: 'apchem', totals: [10, 10, 10, 4, 4, 4, 4], skills: 28 },
  { subject: 'apphysc-mech', totals: [10, 12, 10, 8], skills: 10 },
];

describe.each(FORMATS)('$subject past-frqs.json', ({ subject, totals, skills }) => {
  const data = getSubjectData(subject);
  const frqs = flattenFrqs(data.pastFrqs);

  it(`has questions worth ${totals.join(', ')} points on every exam`, () => {
    expect(data.pastFrqs.length).toBeGreaterThan(0);
    for (const exam of data.pastFrqs) {
      expect(frqs.filter((f) => f.year === exam.year).map(frqTotal), `${exam.year}`).toEqual(totals);
    }
  });

  it('tags every part with at least one science-practice skill', () => {
    const untagged = frqs.flatMap((f) => f.parts.filter((p) => p.skills.length === 0).map((p) => `${f.year} Q${f.number} ${p.label}`));
    expect(untagged).toEqual([]);
    expect(data.skills.size).toBe(skills);
  });

  it('jumps to the question page in the PDF and names the question type', () => {
    expect(frqs.every((f) => /#page=\d+$/.test(f.questionUrl))).toBe(true);
    expect(frqs.filter((f) => !f.kind).map((f) => `${f.year} Q${f.number}`)).toEqual([]);
  });
});

describe('frqCountLabel', () => {
  const part = { label: 'a', points: 1, cedTopics: [], skills: [] };
  it('counts questions, adding parts when they differ', () => {
    expect(frqCountLabel([{ parts: [part, part] }, { parts: [part] }])).toBe('2 past FRQs (3 parts)');
    expect(frqCountLabel([{ parts: [part] }])).toBe('1 past FRQ');
    expect(frqCountLabel([{ parts: [part] }, { parts: [part] }], 'FRQ')).toBe('2 FRQs');
    expect(frqCountLabel([])).toBe('0 past FRQs');
  });
});

describe('readinessLabel', () => {
  it('says Ready when every point is on learned topics', () => {
    expect(readinessLabel(10, 10)).toMatchObject({ text: '✓ Ready', full: true });
  });
  it('says how many points are on learned topics, in words', () => {
    expect(readinessLabel(3, 10)).toMatchObject({ text: "3 of 10 pts on topics you've learned", full: false });
    expect(readinessLabel(0, 4).text).toBe('Topics not learned yet');
  });
  it('always explains itself on hover', () => {
    expect(readinessLabel(3, 10).title).toMatch(/learned/);
    expect(readinessLabel(10, 10).title).toMatch(/learned/);
  });
});
