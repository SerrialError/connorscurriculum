// Practice addresses: the filters, and a set made from them.
//
// Filters: ?chapter=14,15&section=14.2&test=ch14-test&unit=5&topic=5.1,5.2&difficulty=1,2&type=mcq&ap=1&mode=all&n=5
// `ap=1`: only questions that could be on the AP exam; `ap=0`: only class-only ones. Older links
// said `unit=class` for class-only; that still works.
// `mode` and `n` are written only when they differ from the defaults (shuffled, 10 questions);
// `n=all` means every matching question. Lists are written sorted, so the same filters always
// give the same address, whatever order they were picked in.
// `q` is what's typed in "Find a question" (search.ts), as typed: ?chapter=7&q=atwood+machine.
// It isn't a filter: the search looks through every question, whatever the filters say.
//
// A set: while a set is on screen the address names it, so reloading, bookmarking, or sharing the
// link reopens the same set:
//   ?chapter=7&difficulty=3&start=1&seed=k3x9a0          the filters that made it, plus a seed
//   ?chapter=7&start=1&seed=k3x9a0&ids=q1,q7,q9          exact questions (retrying the missed ones)
//   ?test=ch6-7-test&exam=1&start=1&seed=k3x9a0          a practice exam in the test's format (exam.ts)
//   ?q=atwood&start=1&seed=k3x9a0&ids=q4                 questions found by a search (one, or all of them)
// The seed fixes the shuffle, so the same link gives the same questions (except "weakest first",
// which depends on the student's own answers). It also names this attempt, so a reload finds the
// answers saved for it. The setup screen's address is the same minus start/seed/ids: the filters
// (and search) that produced the set, which is where "← Filters" returns.
import { DEFAULT_COUNT, DEFAULT_MODE, MAX_COUNT, emptyFilters } from './filters';
import type { Filters } from './types';
import { byId } from '../text';

const list = (v: string | null) => [...new Set(v ? v.split(',').map((s) => s.trim()).filter(Boolean) : [])];
const byNumber = (a: number, b: number) => a - b;

export function parseFilters(search: string): Filters {
  const p = new URLSearchParams(search);
  const f = emptyFilters();
  f.chapters = list(p.get('chapter')).map(Number).filter((n) => Number.isInteger(n));
  f.sections = list(p.get('section'));
  f.test = p.get('test') || null;
  const units = list(p.get('unit'));
  f.units = units.filter((u) => u !== 'class');
  const ap = p.get('ap');
  f.ap = ap === '1' ? 'ap' : ap === '0' || units.includes('class') ? 'class' : null;
  f.topics = list(p.get('topic'));
  f.difficulty = list(p.get('difficulty')).map(Number).filter((d) => d >= 1 && d <= 3);
  const type = p.get('type');
  f.type = type === 'mcq' || type === 'frq' ? type : null;
  const mode = p.get('mode');
  f.mode = mode === 'all' || mode === 'random' || mode === 'weak' ? mode : DEFAULT_MODE;
  const rawN = p.get('n');
  const n = Number(rawN);
  if (rawN === 'all') f.n = null;
  else if (rawN && Number.isInteger(n) && n > 0) f.n = Math.min(n, MAX_COUNT);
  else f.n = DEFAULT_COUNT;
  return f;
}

export function filtersToQuery(f: Filters): string {
  const p = new URLSearchParams();
  if (f.chapters.length) p.set('chapter', [...f.chapters].sort(byNumber).join(','));
  if (f.sections.length) p.set('section', [...f.sections].sort(byId).join(','));
  if (f.test) p.set('test', f.test);
  if (f.units.length) p.set('unit', [...f.units].sort(byId).join(','));
  if (f.topics.length) p.set('topic', [...f.topics].sort(byId).join(','));
  if (f.difficulty.length) p.set('difficulty', [...f.difficulty].sort(byNumber).join(','));
  if (f.type) p.set('type', f.type);
  if (f.ap) p.set('ap', f.ap === 'ap' ? '1' : '0');
  if (f.mode !== DEFAULT_MODE) p.set('mode', f.mode);
  if (f.n !== DEFAULT_COUNT) p.set('n', f.n === null ? 'all' : String(f.n));
  return toSearch(p);
}

const toSearch = (p: URLSearchParams) => {
  const s = p.toString().replaceAll('%2C', ',');
  return s ? `?${s}` : '';
};

/** `?start=1` on a practice link starts the set right away instead of showing the setup screen. */
export function wantsStart(search: string): boolean {
  const v = new URLSearchParams(search).get('start');
  return v !== null && v !== '0' && v !== 'false';
}

/** A set's seed as it may appear in an address or in storage. */
export const isSeed = (s: unknown): s is string => typeof s === 'string' && /^[a-z0-9]{1,16}$/i.test(s);

/** The address has a seed, but not one isSeed accepts (a link cut short or mistyped). */
export function hasBadSeed(search: string): boolean {
  const seed = new URLSearchParams(search).get('seed');
  return seed !== null && !isSeed(seed);
}

export interface SetSpec {
  filters: Filters;
  /** A practice exam for the filters' class test: drawn by its blueprint, answered without feedback until submitted. */
  exam: boolean;
  /** Null for a link that asks to start a set (?start=1) but has no seed yet. */
  seed: string | null;
  /** The exact questions, in order, or null to pick them from the filters with the seed. */
  ids: string[] | null;
  /** The search the questions were found with ("Find a question"), which "← Search" returns to. */
  q?: string;
}

/** The set a URL names, or null for the setup screen. */
export function parseSet(search: string): SetSpec | null {
  if (!wantsStart(search)) return null;
  const p = new URLSearchParams(search);
  const ids = list(p.get('ids'));
  const seed = p.get('seed');
  const filters = parseFilters(search);
  return {
    filters,
    exam: p.get('exam') === '1' && filters.test !== null,
    seed: isSeed(seed) ? seed : null,
    ids: ids.length ? ids : null,
    ...(ids.length && searchText(search) ? { q: searchText(search) } : {}),
  };
}

export function setToQuery(spec: SetSpec): string {
  const p = new URLSearchParams(setupAddress(spec.filters, spec.ids ? (spec.q ?? '') : ''));
  if (spec.exam) p.set('exam', '1');
  p.set('start', '1');
  if (spec.seed) p.set('seed', spec.seed);
  if (spec.ids) p.set('ids', spec.ids.join(','));
  return toSearch(p);
}

/** What's typed in "Find a question" (?q=), trimmed: "" for nothing. */
export const searchText = (search: string): string => new URLSearchParams(search).get('q')?.trim() ?? '';

/** The setup screen's address: its filters, and what's typed in "Find a question". */
export function setupAddress(f: Filters, q: string): string {
  const p = new URLSearchParams(filtersToQuery(f));
  if (q.trim()) p.set('q', q.trim());
  return toSearch(p);
}

/** The setup screen's address for any practice URL: its filters and search alone. */
export const setupQuery = (search: string): string => setupAddress(parseFilters(search), searchText(search));
