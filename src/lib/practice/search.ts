// Finding practice questions by their words or id (the "Find a question" box on the setup screen).
// The practice page loads a search index once the student starts typing (practice/search.json,
// built by build.ts searchEntry): each question's prompt, choices, and FRQ parts as plain text,
// math written out ("H₂O", "Δx = ∫v dt"). Matching is forgiving: case, accents, subscripts and
// superscripts (H₂O = H2O = H_2O), Greek letters by name (ΔH = "delta H" = \Delta H, μ_k = "mu_k"),
// TeX typed into the box (\ce{H2O}, Fe^{3+}), charges (Cl⁻ = "Cl-", SO₄²⁻ = "SO4 2-"), possessives
// ("Atwood's" = "Atwood"), common word endings ("inclined" finds "incline"), and punctuation are
// all ignored. Words of one or two letters (the "H" in "delta H") only match as whole words.
// Filler words ("the Atwood machine one") are left out, and the words in a question's id and AP topics count too ("hess"
// finds apchem-05-hess-reverse-double, "2.5" the questions on topic 2.5 after those with 2.5 in
// their text). When few questions have every word, those with the rarest of them follow.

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
const APOSTROPHE = /['’ʼ]/;
/** Dropped without a space: apostrophes ("don't"), and TeX's sub- and superscript marks ("F_N", "v^2"). */
const DROP = /['’ʼ_^]/;
/** Subscript letters (ₖ in μₖ, ₛ, ₓ). */
const SUB_LETTER = /[ₐ-ₜᵢ-ᵪ]/;
/** Signs kept, as "+" or "-", where they end a formula: an ion's charge ("Cl⁻", "Fe³⁺", "SO₄²⁻"). */
const CHARGE: Record<string, string> = { '+': '+', '⁺': '+', '-': '-', '−': '-', '⁻': '-' };

/**
 * Lower case, without accents, subscripts and superscripts as plain digits, a charge ending a
 * formula as "+" or "-" ("Cl⁻" → "cl-"), Greek letters spelled out as words ("ΔH" → "delta h"), a
 * possessive "'s" dropped ("Atwood's" → "atwood"), other apostrophes and `_` `^` dropped ("F_N" →
 * "fn", "H_2O" → "h2o"), and other punctuation as single spaces. A letter after a subscript letter
 * starts a new word ("μₖF_N" → "mu k fn"), but not after a subscript digit ("H₂O" → "h2o") or a TeX
 * one, which may be a whole word ("Z_eff" → "zeff"). A "." or "," between digits stays ("9.8").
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
  /** The last character was a subscript letter: a letter now starts a new word. */
  let afterSub = false;
  for (let k = 0; k < chars.length; k++) {
    const c = chars[k]!;
    const i = at;
    at += c.length;
    const prevSub = afterSub;
    afterSub = SUB_LETTER.test(c);
    if (APOSTROPHE.test(c) && /^s$/i.test(chars[k + 1] ?? '') && !KEEP.test(chars[k + 2] ?? '')) {
      at += 1;
      k++;
      continue;
    }
    if (DROP.test(c)) continue;
    if ((c === '.' || c === ',') && /\d/.test(chars[k - 1] ?? '') && /\d/.test(chars[k + 1] ?? '')) {
      text += '.';
      from.push(i);
      continue;
    }
    if (CHARGE[c] && text && !text.endsWith(' ') && !KEEP.test(chars[k + 1] ?? '')) {
      text += CHARGE[c];
      from.push(i);
      continue;
    }
    if (prevSub && /\p{L}/u.test(c)) space(i);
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
/** A Greek letter's name before a TeX subscript or superscript ("mu_k"), read like the letter (μ_k → "mu k"). */
const GREEK_NAMES = new Set(Object.values(GREEK));
const GREEK_SUB = new RegExp(`(${[...GREEK_NAMES].join('|')})(?=[_^])`, 'g');

/** What a student typed, ready to match. */
export interface Query {
  /**
   * The words, normalized; a question matches when it has every one. A word can be two ("delta g").
   * None when only filler is typed ("the").
   */
  words: string[];
  /** All the words together, for ranking whole-phrase matches higher; "" if too short to search. */
  phrase: string;
  /**
   * The typed text if it could be (part of) a question id: "apchem-09-sg-12", "09-sg-12", "sg-12".
   * Ids are hyphenated words, so it needs a hyphen between two of them and no spaces: "Cl-" and
   * "e-" are ions, not ids. (Spaced words like "sg 12" still find the id through its words.)
   */
  id: string | null;
  /**
   * The text is a whole id: if no question has it, its name's words are matched only in ids, and
   * only all together, so an old id finds a question renamed since, not every question with a word.
   */
  wholeId: boolean;
}

/** The shortest query that searches: one character matches nearly everything. */
export const MIN_QUERY = 2;
/**
 * Words this short count only as whole words: "ma" isn't in "mass", nor "on" in "friction" (and
 * "delta g" isn't in "delta gas").
 */
export const SHORT = 2;
/** Endings tried off a word that isn't found: "inclined" → "incline", "planes" → "plane". */
const ENDINGS = ['ing', 'es', 'ed', 's', 'd'];
/** Fewer complete matches than this, and questions with only the rarest words follow them. */
const FEW = 10;
/**
 * A whole id: class, two-digit chapter, then its name ("apchem-05-hess-reverse-triple"). Only the
 * name's words are searched, since the class and chapter are in every question of that chapter.
 */
const WHOLE_ID = /^[a-z]+(?:-[a-z]+)*-\d{2}-([a-z0-9-]+)$/;

/**
 * Words that only pad out a description of a question: dropped, so filler alone searches nothing
 * ("the" is in nearly every question). "37 degrees" is "37°" in a question, and a ° is dropped like
 * other punctuation.
 */
const FILLER = new Set([
  ...['the', 'a', 'an', 'and', 'or', 'of', 'on', 'in', 'for', 'to', 'with', 'about', 'is', 'are', 'that', 'which', 'what', 'how'],
  ...['one', 'ones', 'question', 'problem', 'degree', 'degrees', 'deg'],
]);

export function parseQuery(typed: string): Query {
  const raw = typed.trim().toLowerCase();
  // An id pasted with quotes, backticks, or a full stop after it is still an id.
  const idText = raw.replace(/^[^a-z0-9-]+|[^a-z0-9-]+$/g, '');
  const id = /^-?[a-z0-9]+(?:-[a-z0-9]+)+-?$/.test(idText) ? idText : null;
  // "\Delta" reads as "delta" once the backslash is dropped; the layout commands go, and so do
  // braces ("Fe^{3+}" → "Fe3+"). A typed "x" between numbers is a times sign ("6.02 x 10^23").
  const tex = raw
    .replace(TEX_LAYOUT, ' ')
    .replace(GREEK_SUB, '$1 ')
    .replace(/(\d)\s*[x*]\s*(?=\d)/g, '$1 ')
    .replace(/\}\s*\{/g, ' ')
    .replace(/[\\$]/g, ' ')
    .replace(/[{}]/g, '');
  const name = id ? WHOLE_ID.exec(id)?.[1] : undefined;
  const { text } = normalize(name ?? tex);
  const all = text.split(' ').filter(Boolean);
  // A lone letter, or a short one after a Greek letter, is matched together with the word before
  // it ("ΔG" → "delta g", "mol/L" → "mol l"), so the "g" of a "(g)" doesn't count. A charge typed
  // apart joins its formula ("SO4 2-" → "so42-").
  const words: string[] = [];
  all.forEach((w, k) => {
    if (FILLER.has(w)) return;
    const prev = all[k - 1];
    const prevKept = prev !== undefined && !FILLER.has(prev);
    const charge = /^\d*[+-]$/.test(w);
    const joins = prevKept && (charge || (/^\p{L}+$/u.test(w) && (w.length === 1 || (w.length <= SHORT && GREEK_NAMES.has(prev)))));
    if (joins) words[words.length - 1] += charge ? w : ` ${w}`;
    else words.push(w);
  });
  // The phrase without filler at either end ("the Atwood machine one" → "atwood machine"), but
  // with it in between ("speed of light").
  const first = all.findIndex((w) => !FILLER.has(w));
  const last = all.findLastIndex((w) => !FILLER.has(w));
  const phrase = text.length >= MIN_QUERY ? (first < 0 ? text : all.slice(first, last + 1).join(' ')) : '';
  return { words: phrase ? [...new Set(words)] : [], phrase, id, wholeId: name !== undefined };
}

/** A question's text, normalized once when the index loads. */
export interface Searchable {
  id: string;
  prompt: string;
  /** Choices or FRQ parts. */
  extras: string[];
  /** The words of its id's name and its AP topics ("hess reverse double 6.9 hess law"). */
  tags: string;
}

/** `topics`: the question's AP topics, as the results show them ("6.9 Hess's Law"). */
export const toSearchable = (e: SearchEntry, topics: string[] = []): Searchable => ({
  id: e.id,
  prompt: normalize(e.prompt).text,
  extras: (e.choices ?? e.parts ?? []).map((x) => normalize(x.text).text),
  tags: normalize([WHOLE_ID.exec(e.id)?.[1] ?? e.id, ...topics].join(' ')).text,
});

export interface SearchHit {
  id: string;
  /** The choices or parts (by index) with a word the prompt doesn't have: worth showing with the prompt. */
  extras: number[];
  /** Found by its id. */
  byId: boolean;
  /** The words it doesn't have: none, or (listed after those with every word) the more common ones. */
  missing: string[];
}


/** A typed word, then shorter forms of it (without a common ending), each at least 4 letters. */
function forms(word: string): string[] {
  if (/[\d +-]/.test(word)) return [word];
  return [word, ...ENDINGS.filter((e) => word.endsWith(e) && word.length - e.length >= 4).map((e) => word.slice(0, -e.length))];
}

const startsWord = (text: string, at: number) => at === 0 || text[at - 1] === ' ';
/** Where the word that `at` is in ends. */
function wordEnd(text: string, at: number): number {
  const space = text.indexOf(' ', at);
  return space < 0 ? text.length : space;
}
/** At the end of a word, or of a formula before its charge ("cl" in "cl-"). */
const endsWord = (text: string, at: number): boolean =>
  at === text.length || text[at] === ' ' || ((text[at] === '+' || text[at] === '-') && endsWord(text, at + 1));

/**
 * Where a typed word is in normalized text, as [start, length, score]: 4 as a whole word ("h2o" in
 * "h2o", or a shorter form: "plane" for "planes"), 2 at the start of one ("h2o" in "h2o2", "friction"
 * in "frictionless"), 1 inside one. Shorter forms count only at the start of a word, and short words
 * (or two words ending in a short one) only whole.
 */
function* occurrences(text: string, word: string): Generator<[number, number, number]> {
  const all = forms(word);
  for (let n = 0; n < all.length; n++) {
    const f = all[n]!;
    for (let i = text.indexOf(f); i >= 0; i = text.indexOf(f, i + 1)) {
      const start = startsWord(text, i);
      const whole = start && endsWord(text, i + f.length);
      if (f.length - f.lastIndexOf(' ') - 1 <= SHORT ? !whole : !start && n > 0) continue;
      yield [i, f.length, whole ? 4 : start ? 2 : 1];
    }
  }
}

/** How well a word matches a text: its best occurrence's score, or 0. */
function wordScore(text: string, word: string): number {
  let best = 0;
  for (const [, , score] of occurrences(text, word)) {
    best = Math.max(best, score);
    if (best === 4) break;
  }
  return best;
}

/**
 * The questions matching `query`, best first: id matches, then questions with the whole phrase,
 * then those with the most words at the start of a word, prompt matches counting double (and the
 * id's and topics' words least: they only find a question its text doesn't name). Ties keep the
 * index's order (by chapter, as the questions are listed).
 *
 * If fewer than FEW questions have every word, those with some of them follow if they have a word
 * longer than SHORT and either a rare one as a whole word (in fewer than FEW questions, and under 1
 * in 20: "atwood") or more than half the query's weight, a word weighing more the fewer questions
 * have it, and less where it only starts a word. So "atwood xylophone" lists the Atwood questions,
 * and "free-body" doesn't list every "freezing".
 */
export function searchQuestions(index: Searchable[], query: Query): SearchHit[] {
  /** `found`: each word's best score in the question (0 if it isn't there). */
  type Scored = { hit: SearchHit; score: number; order: number; found: number[] };
  const complete: Scored[] = [];
  const partial: Scored[] = [];
  /** How many questions have each word. */
  const counts = query.words.map(() => 0);
  index.forEach((q, order) => {
    // From the start of one of the id's words: "sg-12" is in "apchem-09-sg-12", but "h-hybrid"
    // isn't in "…-oh-hybrid".
    const byId = !!query.id && `-${q.id}`.includes(query.id.startsWith('-') ? query.id : `-${query.id}`);
    if (!byId && !query.words.length) return;
    let score = 0;
    const extras = new Set<number>();
    // A whole id no question has: only other ids (see Query.wholeId).
    const text = query.wholeId ? { prompt: '', extras: [] } : q;
    const found = query.words.map((w, k) => {
      const inPrompt = wordScore(text.prompt, w);
      let best = 0;
      text.extras.forEach((t, i) => {
        const s = wordScore(t, w);
        if (s && !inPrompt) extras.add(i);
        best = Math.max(best, s);
      });
      const inTags = inPrompt || best ? 0 : wordScore(q.tags, w);
      if (!inPrompt && !best && !inTags) return 0;
      counts[k]!++;
      score += inPrompt * 2 + best + inTags / 4;
      return Math.max(inPrompt, best, inTags);
    });
    // An id match comes first, its text deciding the order among them.
    if (byId) {
      complete.push({ hit: { id: q.id, extras: [], byId, missing: [] }, score: (q.id === query.id ? 1e6 : 1e5) + score, order, found });
      return;
    }
    if (!found.some(Boolean)) return;
    if (query.words.length > 1) {
      if (text.prompt.includes(query.phrase)) score += 20;
      else if (text.extras.some((t) => t.includes(query.phrase))) score += 10;
    }
    const missing = query.words.filter((_, k) => !found[k]);
    (missing.length ? partial : complete).push({ hit: { id: q.id, extras: [...extras].sort((a, b) => a - b), byId: false, missing }, score, order, found });
  });
  const byScore = (a: Scored, b: Scored) => b.score - a.score || a.order - b.order;
  complete.sort(byScore);
  // An id match is what was looked for: nothing close to it is worth adding.
  if (complete.length >= FEW || !partial.length || query.wholeId || complete.some((s) => s.hit.byId)) return complete.map((s) => s.hit);
  // A word nobody has weighs nothing (a typo, or a word no question uses).
  const weights = counts.map((n) => (n ? Math.log((index.length + 1) / n) : 0));
  const total = weights.reduce((a, b) => a + b, 0);
  // A word counts in full as a whole word, half at the start of one ("free" in "freezing").
  const weight = (s: Scored) => s.found.reduce((sum, f, k) => sum + (weights[k]! * f) / 4, 0);
  const rare = (s: Scored) => s.found.some((f, k) => f === 4 && counts[k]! < Math.min(FEW, index.length / 20));
  const long = (s: Scored) => s.found.some((f, k) => f && query.words[k]!.length > SHORT);
  const close = partial
    .map((s) => ({ s, w: weight(s) }))
    .filter(({ s, w }) => long(s) && (rare(s) || w > total / 2))
    .sort((a, b) => b.w - a.w || byScore(a.s, b.s))
    .map(({ s }) => s.hit);
  return [...complete.map((s) => s.hit), ...close];
}

/**
 * Where the query's words are in `text` (any text, not normalized), as [start, end) ranges in it,
 * sorted and merged: what the results list highlights. Where the whole phrase is, only it is marked
 * (so "delta H" doesn't also mark the Δ of a ΔE); otherwise each word, but never a lone letter. A
 * match ending partway into a word marks the rest of it ("friction" marks all of "frictionless"). A
 * formula found whole isn't also marked where it starts another ("H2O" marks H₂O, not H₂O₂).
 */
export function matchRanges(text: string, query: Query): [number, number][] {
  if (!query.words.length) return [];
  const { text: norm, from } = normalize(text);
  const spans: [number, number][] = [];
  if (query.words.length > 1) {
    const toEnd = /\p{L}$/u.test(query.phrase);
    for (let i = norm.indexOf(query.phrase); i >= 0; i = norm.indexOf(query.phrase, i + 1)) {
      spans.push([i, (toEnd ? wordEnd(norm, i + query.phrase.length) : i + query.phrase.length) - i]);
    }
  }
  if (!spans.length) {
    for (const w of query.words.filter((w) => w.length > 1)) {
      const found = [...occurrences(norm, w)];
      const whole = /\d/.test(w) && found.some(([, , score]) => score === 4);
      for (const [i, length, score] of found) {
        if (whole && score !== 4) continue;
        spans.push([i, (score === 2 && !/\d/.test(w) ? wordEnd(norm, i + length) : i + length) - i]);
      }
    }
  }
  const ranges = spans.map(([i, length]): [number, number] => {
    const last = from[i + length - 1]!;
    // The end is just past the last original character used (a "₂" is one character, a "Δ" gives five).
    return [from[i]!, last + ([...text.slice(last)][0]?.length ?? 1)];
  });
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const r of ranges) {
    const prev = merged.at(-1);
    if (prev && r[0] <= prev[1]) prev[1] = Math.max(prev[1], r[1]);
    else merged.push([...r]);
  }
  return merged;
}
