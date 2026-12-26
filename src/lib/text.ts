// Small text helpers shared by pages and components.

/** "1 question", "3 questions" */
export const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

/** At most `max` characters, cut at a word boundary where possible and ending in "…". */
export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space >= max / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/** Sorts ids like topics and sections in reading order: "5.2" before "5.10". */
export const byId = (a: string, b: string): number => a.localeCompare(b, undefined, { numeric: true });

/** Textbook sections as references: "§5.3, §6.1". */
export const sectionRefs = (ids: string[]): string => ids.map((s) => `§${s}`).join(', ');

/** What a class calls its chapters: the word, its plural, and the form compact labels use. */
export interface ChapterWord {
  one: string;
  many: string;
  short: string;
}

/** A textbook's chapters: "Chapter 7", "Chapters 8–9", and "Ch. 7" in compact labels. */
export const CHAPTER: ChapterWord = { one: 'Chapter', many: 'Chapters', short: 'Ch.' };

/** The words for chapters called `one` (e.g. "Unit"), which is short enough for compact labels too. */
export const chapterWord = (one?: string): ChapterWord => (!one || one === CHAPTER.one ? CHAPTER : { one, many: `${one}s`, short: one });

/**
 * A chapter named with its title: "Chapter 7: Periodic Properties of the Elements" (or "Unit 1:
 * Kinematics" for a class whose chapters are units). Headings, links, and cards that name a chapter
 * use this; compact labels (chips, meta lines, set names, ranges) say "Ch. 7" (chapterRange).
 */
export const chapterName = (c: { number: number; title: string }, word: ChapterWord = CHAPTER): string => `${word.one} ${c.number}: ${c.title}`;

/**
 * "Ch. 8–9", "Ch. 6, 8", "Ch. 7". `long` spells it out ("Chapters 8–9", "Chapter 7"); `nbsp`
 * joins the word and the first number with a no-break space, so a line never ends after "Ch.".
 * `word` names the class's chapters (default "Chapter").
 */
export function chapterRange(ns: number[], { long = false, nbsp = false, word = CHAPTER }: { long?: boolean; nbsp?: boolean; word?: ChapterWord } = {}): string {
  const sorted = [...ns].sort((a, b) => a - b);
  const consecutive = sorted.every((n, i) => i === 0 || n === sorted[i - 1]! + 1);
  const numbers = sorted.length > 1 && consecutive ? `${sorted[0]}–${sorted.at(-1)}` : sorted.join(', ');
  const label = long ? (sorted.length > 1 ? word.many : word.one) : word.short;
  return `${label}${nbsp ? '\u00a0' : ' '}${numbers}`;
}
