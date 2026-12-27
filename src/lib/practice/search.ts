// Finding practice questions by their words or id (the "Find a question" box on the setup screen).
// The practice page loads a search index once the student starts typing (questions/search.json,
// built by build.ts searchEntry): each question's prompt, choices, and FRQ parts as plain text,
// math written out ("H₂O", "Δx = ∫v dt"). Matching is forgiving: case, accents, subscripts and
// superscripts (H₂O = H2O), Greek letters by name (ΔH = "delta H" = \Delta H), TeX typed into
// the box (\ce{H2O}, \frac{1}{2}), and punctuation are all ignored.

/** One question in the search index. */
export interface SearchEntry {
  id: string;
  prompt: string;
  /** Multiple-choice choices, in order. */
  choices?: string[];
  /** Free-response part prompts, in order. */
  parts?: string[];
}

/** Text normalized for matching, with where each of its characters came from in the original. */
export interface Normalized {
  text: string;
  /** For each character of `text`, the index of the original character it came from. */
  from: number[];
}

const GREEK: Record<string, string> = {
  α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', ϵ: 'epsilon', ζ: 'zeta', η: 'eta', θ: 'theta', ϑ: 'theta',
  ι: 'iota', κ: 'kappa', λ: 'lambda', μ: 'mu', ν: 'nu', ξ: 'xi', ο: 'omicron', π: 'pi', ρ: 'rho', σ: 'sigma', ς: 'sigma',
  τ: 'tau', υ: 'upsilon', φ: 'phi', ϕ: 'phi', χ: 'chi', ψ: 'psi', ω: 'omega',
};
const KEEP = /[\p{L}\p{N}]/u;
const MARK = /\p{M}/u;
const APOSTROPHE = /['’ʼ]/;

/**
 * Lower case, without accents, subscripts and superscripts as plain digits and signs, Greek letters
 * spelled out, apostrophes dropped ("Atwood's" → "atwoods"), and other punctuation as single spaces.
 * A "." or "," between digits stays ("9.8").
 */
export function normalize(s: string): Normalized {
  let text = '';
  const from: number[] = [];
  const space = (i: number) => {
    if (text.length && !text.endsWith(' ')) {
      text += ' ';
      from.push(i);
    }
  };
  const chars = [...s];
  let at = 0;
  for (let k = 0; k < chars.length; k++) {
    const c = chars[k]!;
    const i = at;
    at += c.length;
    if (APOSTROPHE.test(c)) continue;
    if ((c === '.' || c === ',') && /\d/.test(chars[k - 1] ?? '') && /\d/.test(chars[k + 1] ?? '')) {
      text += '.';
      from.push(i);
      continue;
    }
    for (const d of c.normalize('NFKD').toLowerCase()) {
      if (MARK.test(d)) continue;
      const out = GREEK[d] ?? (KEEP.test(d) ? d : null);
      if (out === null) {
        space(i);
        continue;
      }
      for (const o of out) {
        text += o;
        from.push(i);
      }
    }
  }
  if (text.endsWith(' ')) {
    text = text.slice(0, -1);
    from.pop();
  }
  return { text, from };
}

/** TeX commands that only lay math out: typed into the box, they're dropped ("\frac{1}{2}" → "1 2"). */
const TEX_LAYOUT = /\\(?:ce|pu|text|textrm|mathrm|mathbf|mathit|operatorname|rm|bf|left|right|frac|dfrac|tfrac|sqrt|vec|hat|bar|overline|overrightarrow|displaystyle|cdot|times|quad|qquad|degree|circ)(?![a-z])/gi;

/** What a student typed, ready to match. */
export interface Query {
  /** The words, normalized; a question matches when it has every one. */
  words: string[];
  /** All the words together, for ranking whole-phrase matches higher. */
  phrase: string;
  /** The typed text if it could be (part of) a question id: words joined by hyphens, like "apchem-09-sg-12" or "only-vectors". */
  id: string | null;
}

/** The shortest query that searches: one character matches nearly everything. */
export const MIN_QUERY = 2;

export function parseQuery(typed: string): Query {
  const raw = typed.trim().toLowerCase();
  // "\Delta" reads as "delta" once the backslash is dropped; the layout commands go.
  const { text } = normalize(raw.replace(TEX_LAYOUT, ' ').replace(/[\\${}^_]/g, ' '));
  const words = [...new Set(text.split(' ').filter(Boolean))];
  const phrase = text.length >= MIN_QUERY ? text : '';
  return { words: phrase ? words : [], phrase, id: /^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(raw) ? raw : null };
}

/** A question's text, normalized once when the index loads. */
export interface Searchable {
  id: string;
  prompt: string;
  /** Choices or FRQ parts. */
  extras: string[];
}

export const toSearchable = (e: SearchEntry): Searchable => ({
  id: e.id,
  prompt: normalize(e.prompt).text,
  extras: (e.choices ?? e.parts ?? []).map((t) => normalize(t).text),
});

export interface SearchHit {
  id: string;
  /** The choices or parts (by index) with a word the prompt doesn't have: worth showing with the prompt. */
  extras: number[];
  /** Found by its id. */
  byId: boolean;
}

const startsWord = (text: string, at: number) => at === 0 || text[at - 1] === ' ';

/** How well a word matches a text: 3 at the start of a word, 1 inside one, 0 not at all. */
function wordScore(text: string, word: string): number {
  let i = text.indexOf(word);
  if (i < 0) return 0;
  for (; i >= 0; i = text.indexOf(word, i + 1)) if (startsWord(text, i)) return 3;
  return 1;
}

/**
 * The questions matching `query`, best first: an id match, then questions with the whole phrase,
 * then those with the most words at the start of a word, prompt matches counting double. Ties keep
 * the index's order (by chapter, as the questions are listed).
 */
export function searchQuestions(index: Searchable[], query: Query): SearchHit[] {
  const scored: { hit: SearchHit; score: number; order: number }[] = [];
  index.forEach((q, order) => {
    if (query.id && q.id.includes(query.id)) {
      scored.push({ hit: { id: q.id, extras: [], byId: true }, score: q.id === query.id ? 1e6 : 1e5, order });
      return;
    }
    if (!query.words.length) return;
    let score = 0;
    const extras = new Set<number>();
    for (const w of query.words) {
      const inPrompt = wordScore(q.prompt, w);
      let best = 0;
      q.extras.forEach((t, i) => {
        const s = wordScore(t, w);
        if (s && !inPrompt) extras.add(i);
        best = Math.max(best, s);
      });
      if (!inPrompt && !best) return;
      score += inPrompt * 2 + best;
    }
    if (query.words.length > 1) {
      if (q.prompt.includes(query.phrase)) score += 20;
      else if (q.extras.some((t) => t.includes(query.phrase))) score += 10;
    }
    scored.push({ hit: { id: q.id, extras: [...extras].sort((a, b) => a - b), byId: false }, score, order });
  });
  return scored.sort((a, b) => b.score - a.score || a.order - b.order).map((s) => s.hit);
}

/**
 * Where the query's words are in `text` (any text, not normalized), as [start, end) ranges in it,
 * sorted and merged: what the results list highlights.
 */
export function matchRanges(text: string, query: Query): [number, number][] {
  if (!query.words.length) return [];
  const { text: norm, from } = normalize(text);
  const ranges: [number, number][] = [];
  // The whole phrase too, so "Atwood machine" is one highlight, not two.
  for (const w of query.words.length > 1 ? [query.phrase, ...query.words] : query.words) {
    for (let i = norm.indexOf(w); i >= 0; i = norm.indexOf(w, i + 1)) {
      const last = i + w.length - 1;
      // The end is just past the last original character used (a "₂" is one character, a "Δ" gives five).
      const end = from[last]! + ([...text.slice(from[last]!)][0]?.length ?? 1);
      ranges.push([from[i]!, end]);
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const r of ranges) {
    const prev = merged.at(-1);
    if (prev && r[0] <= prev[1]) prev[1] = Math.max(prev[1], r[1]);
    else merged.push([...r]);
  }
  return merged;
}
