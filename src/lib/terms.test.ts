import { describe, expect, it } from 'vitest';
import { getSubjectData } from './registry';
import { CLASS_TERMS, subjectTerms } from './terms';
import { chapterName, chapterRange } from './text';

describe('subjectTerms', () => {
  it('defaults to textbook chapters taught in class', () => {
    expect(subjectTerms({})).toEqual(CLASS_TERMS);
    expect(subjectTerms({ chapterWord: 'Chapter' }).chapter.short).toBe('Ch.');
  });

  it('renames chapters, using the word itself in compact labels', () => {
    const { chapter } = subjectTerms({ chapterWord: 'Unit' });
    expect(chapterName({ number: 1, title: 'Kinematics' }, chapter)).toBe('Unit 1: Kinematics');
    expect(chapterRange([2, 1], { word: chapter })).toBe('Unit 1–2');
    expect(chapterRange([1, 2], { long: true, word: chapter })).toBe('Units 1–2');
    expect(subjectTerms({ chapterWord: 'Unit' }).textbookSections).toBe(false);
  });

  it('drops "in class" for a self-studied class', () => {
    const t = subjectTerms({ selfStudy: true });
    expect(t.now).toBe('Studying now');
    expect(Object.values(t.progress).join(' ')).not.toMatch(/in class/);
  });
});

describe('subjects.json', () => {
  it('names AP Physics C: Mechanics chapters as units, self-studied', () => {
    const { terms } = getSubjectData('apphysc-mech');
    expect(terms.chapter.one).toBe('Unit');
    expect(terms.now).toBe('Studying now');
  });

  it('keeps AP Chemistry as textbook chapters taught in class', () => {
    expect(getSubjectData('apchem').terms).toEqual(CLASS_TERMS);
  });
});
