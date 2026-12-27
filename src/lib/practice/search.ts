// Finding practice questions by their words or id (the "Find a question" box on the setup screen).
// The practice page loads a search index once the student starts typing (practice/search.json,
// built by build.ts searchEntry): each question's prompt, choices, and FRQ parts as plain text,
// math written out ("H₂O", "Δx = ∫v dt"). Matching is forgiving: case, accents, subscripts and
// superscripts (H₂O = H2O = H_2O), Greek letters by name (ΔH = "delta H" = \Delta H), TeX typed
// into the box (\ce{H2O}, Fe^{3+}), and punctuation are all ignored. One-letter words (the "H"
// in "delta H") only match at the start of a word, and aren't highlighted on their own. Filler
// words ("the Atwood machine one") are left out, and the words in a question's id count too
// ("hess" finds apchem-05-hess-reverse-double).

/** A choice or an FRQ part: its label ("a") and text. */
export interface Labeled {
  label: string;
  text: string;
}

/** One question in the search index. */
export interface SearchEntry {
  id: string;
  prompt: string;
  /** Multiple-choice choices, in order. */
  choices?: Labeled[];
  /** Free-response parts, in order. */
  parts?: Labeled[];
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
/** Dropped without a space: apostrophes ("Atwood's"), and TeX's sub- and superscript marks ("F_N", "v^2"). */
const DROP = /['’ʼ_^]/;

/**
 * Lower case, without accents, subscripts and superscripts as plain digits and signs, Greek letters
 * spelled out as words ("ΔH" → "delta h"), apostrophes and `_` `^` dropped ("Atwood's" → "atwoods",
 * "F_N" → "fn"), and other punctuation as single spaces. A "." or "," between digits stays ("9.8").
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
    if (DROP.test(c)) continue;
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
      if (GREEK[d]) space(i);
      for (const o of out) {
        text += o;
        from.push(i);
      }
      if (GREEK[d]) space(i);
    }
  }
  if (text.endsWith(' ')) {
    text = text.slice(0, -1);
    from.pop();
  }
  return { text, from };
}

/** TeX commands that only lay math out: typed into the box, they're dropped ("\ce{H2O}" → "H2O"). */
const TEX_LAYOUT = /\\(?:ce|pu|text|textrm|mathrm|mathbf|mathit|operatorname|rm|bf|left|right|frac|dfrac|tfrac|sqrt|vec|hat|bar|overline|overrightarrow|displaystyle|cdot|times|quad|qquad|degree|circ)(?![a-z])/gi;

/** What a student typed, ready to match. */
export interface Query {
  /** The words, normalized; a question matches when it has every one. */
  words: string[];
  /** All the words together, for ranking whole-phrase matches higher. */
  phrase: string;
  /**
   * The typed text if it could be (part of) a question id: "apchem-09-sg-12", "09-sg-12", "-sg-".
   * Ids are hyphenated words, so it needs a hyphen and no spaces. (Spaced words like "09 sg 12"
   * still find the id through its words.)
   */
  id: string | null;
}

/** The shortest query that searches: one character matches nearly everything. */
export const MIN_QUERY = 2;

/** Words that only pad out a description of a question: dropped unless nothing else is typed. */
const FILLER = new Set(['the', 'a', 'an', 'of', 'one', 'ones', 'that', 'which', 'with', 'about', 'question', 'problem']);

export function parseQuery(typed: string): Query {
  const raw = typed.trim().toLowerCase();
  // "\Delta" reads as "delta" once the backslash is dropped; the layout commands go, and so do
  // braces ("Fe^{3+}" → "Fe3+").
  const { text } = normalize(raw.replace(TEX_LAYOUT, ' ').replace(/\}\s*\{/g, ' ').replace(/[\\$]/g, ' ').replace(/[{}]/g, ''));
  const typedWords = [...new Set(text.split(' ').filter(Boolean))];
  const kept = typedWords.filter((w) => !FILLER.has(w));
  const words = kept.length ? kept : typedWords;
  const phrase = text.length >= MIN_QUERY ? text : '';
  return { words: phrase ? words : [], phrase, id: /^[a-z0-9-]*-[a-z0-9-]*$/.test(raw) && /[a-z0-9]/.test(raw) ? raw : null };
}

/** A question's text, normalized once when the index loads. */
export interface Searchable {
  id: string;
  prompt: string;
  /** Choices or FRQ parts. */
  extras: string[];
  /** The id's words ("apchem 05 hess reverse double"). */
  idWords: string;
}

export const toSearchable = (e: SearchEntry): Searchable => ({
  id: e.id,
  prompt: normalize(e.prompt).text,
  extras: (e.choices ?? e.parts ?? []).map((x) => normalize(x.text).text),
  idWords: normalize(e.id).text,
});

export interface SearchHit {
  id: string;
  /** The choices or parts (by index) with a word the prompt doesn't have: worth showing with the prompt. */
  extras: number[];
  /** Found by its id. */
  byId: boolean;
}

const startsWord = (text: string, at: number) => at === 0 || text[at - 1] === ' ';
const endsWord = (text: string, at: number) => at === text.length || text[at] === ' ';

/**
 * How well a word matches a text: 4 as a whole word ("h2o" in "h2o"), 3 at the start of one (in
 * "h2o2"), 1 inside one, 0 not at all. A one-letter word counts only at the start of a word.
 */
function wordScore(text: string, word: string): number {
  let best = 0;
  for (let i = text.indexOf(word); i >= 0 && best < 4; i = text.indexOf(word, i + 1)) {
    const start = startsWord(text, i);
    if (!start && word.length === 1) continue;
    best = Math.max(best, start ? (endsWord(text, i + word.length) ? 4 : 3) : 1);
  }
  return best;
}

/**
 * The questions matching `query`, best first: an id match, then questions with the whole phrase,
 * then those with the most words at the start of a word, prompt matches counting double (and the
 * id's words least: they only find a question its text doesn't name). Ties keep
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
      const inId = inPrompt || best ? 0 : wordScore(q.idWords, w);
      if (!inPrompt && !best && !inId) return;
      score += inPrompt * 2 + best + inId / 4;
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
  // The whole phrase too, so "Atwood machine" is one highlight, not two. A one-letter word alone
  // would light up every "h" in the text.
  const words = query.words.filter((w) => w.length > 1);
  for (const w of query.words.length > 1 ? [query.phrase, ...words] : words) {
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
