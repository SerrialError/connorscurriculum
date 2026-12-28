<script lang="ts" module>
  import type { SearchEntry, Searchable } from '../../lib/practice/search';

  /**
   * Kept while the page is open, so coming back from a set (Back, "← Search") lists the matches
   * at once, in the same place: the index, and what was last started from the list.
   */
  let cached: { entries: SearchEntry[]; index: Searchable[] } | null = null;
  let started: { query: string; target: string; shown: number } | null = null;
</script>

<script lang="ts">
  // The matches for "Find a question" (QuestionSearch, which loads this component when the box is
  // first used, so the practice page doesn't carry it). Fetches the search index (search.json)
  // once something is typed, lists the best matches with their text, math included, and the
  // search's words marked (each match's text loads with its chapter, QuestionText), and says what
  // it found in `status`. Back from a set started here puts focus back where it was.
  import { tick, untrack } from 'svelte';
  import { emptyFilters } from '../../lib/practice/filters';
  import { highlight } from '../../lib/practice/highlight';
  import { DIFFICULTY_LABELS, SEARCH_FAILED, SEARCH_LOADING, TYPE_LABELS, quoteSearch } from '../../lib/practice/labels';
  import type { QuestionText } from '../../lib/practice/question-text';
  import { MIN_QUERY, SHORT, parseQuery, searchQuestions, toSearchable } from '../../lib/practice/search';
  import type { QuestionMeta } from '../../lib/practice/types';
  import { setToQuery } from '../../lib/practice/url';
  import { plural, truncate } from '../../lib/text';
  import { getCourse } from './context';

  interface Props {
    all: QuestionMeta[];
    text: QuestionText;
    /** What's typed, as typed. */
    query: string;
    /** What the search found, for the box's status line. */
    status: string;
    /** Practice these questions (one, or every match), in this order. */
    onfound: (ids: string[]) => void;
  }

  let { all, text, query, status = $bindable(), onfound }: Props = $props();
  const { subject, searchIndex, otherClasses, topicTitles, units, chapters, laterChapters, terms } = getCourse();

  /** Where a long prompt starts to fade, as a share of its height (12.5rem of 15rem in .hit-prompt). */
  const FADE_FROM = 12.5 / 15;
  /** Matches shown at first, and added by each "Show more". */
  const PAGE = 10;
  /** The most "Practice all" starts at once. */
  const MAX_SET = 50;
  /** "Practice all" as a focus target (the others are question ids). */
  const ALL = '';

  let data = $state.raw(cached);
  let failed = $state(false);
  /** Bumped when a chapter's text arrives, so its matches show their rendered text. */
  let loaded = $state(0);
  let root = $state<HTMLElement | null>(null);
  let allButton = $state<HTMLElement | null>(null);

  const byId = $derived(new Map(all.map((q) => [q.id, q])));
  const entryById = $derived(new Map((data?.entries ?? []).map((e) => [e.id, e])));
  /**
   * What's typed, once typing pauses briefly (each search looks through every question), or at once
   * when the box is first shown or cleared.
   */
  let typed = $state('');
  $effect(() => {
    const now = query;
    if (!untrack(() => typed) || !now.trim()) {
      typed = now;
      return;
    }
    const wait = setTimeout(() => (typed = now), 150);
    return () => clearTimeout(wait);
  });
  const parsed = $derived(parseQuery(typed));
  const searching = $derived(parsed.words.length > 0 || parsed.id !== null);
  /** Which search this is, to tell whether a set was started from these same matches. */
  const searchKey = $derived(`${parsed.words.join(' ')}|${parsed.id ?? ''}`);
  /** The class an id from another class is in ("apchem-05-…" typed in AP Physics): it's found there. */
  // The class with the longest id the typed id starts with, this one included, in case one class's
  // id begins another's ("apphysc-mech-…" isn't from a class "apphysc").
  const elsewhere = $derived.by(() => {
    const from = [subject, ...otherClasses.map((c) => c.id)]
      .filter((id) => parsed.id?.startsWith(`${id}-`))
      .sort((a, b) => b.length - a.length)[0];
    return otherClasses.find((c) => c.id === from);
  });
  /** "Unit 2" or "Ch. 5" typed, for one with questions: it's picked in the filters, so the status says so. */
  const chapterHint = $derived.by(() => {
    const names = [terms.chapter.one, terms.chapter.short].map((w) => w.replace(/\.$/, '')).join('|');
    const n = Number(new RegExp(`^(?:${names})\\.?\\s*(\\d+)$`, 'i').exec(typed.trim())?.[1]);
    return chapters.some((c) => c.number === n && c.hasQuestions) ? `To practice all of ${terms.chapter.one} ${n}, pick it in the filters below.` : '';
  });
  const hits = $derived(data && searching && !elsewhere && !chapterHint ? searchQuestions(data.index, parsed) : []);
  /** An id of this class that no question has (from an old report, say); not just a hyphenated word like "free-body". */
  const missingId = $derived(!!parsed.id?.startsWith(`${subject}-`) && !hits.some((h) => h.byId));
  /** How many matches show: one page whenever the search changes (or as many as before a set started from them). */
  let shown = $derived.by(() => (started?.query === searchKey ? started.shown : PAGE));
  const visible = $derived(hits.slice(0, shown));
  /** What "Practice all" starts: the matches with every word, or the near ones when none has them all. */
  const pool = $derived.by(() => {
    const complete = hits.filter((h) => !h.missing.length);
    return complete.length ? complete : hits;
  });
  const toPractice = $derived(pool.slice(0, MAX_SET).map((h) => h.id));

  /** The search index, once; after a failed fetch, the next change to the box tries again. */
  let loading: Promise<void> | null = null;
  function load() {
    loading ??= fetch(searchIndex)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<SearchEntry[]>;
      })
      .then((entries) => {
        const topics = (id: string) => byId.get(id)?.cedTopics.map((t) => `${t} ${topicTitles.get(t) ?? ''}`) ?? [];
        data = cached = { entries, index: entries.map((e) => toSearchable(e, topics(e.id))) };
        failed = false;
      })
      .catch(() => {
        failed = true;
        loading = null;
      });
  }
  $effect(() => {
    if (query.trim() && !data) load();
  });

  /** The shown matches' text, once their chapters have loaded. */
  const fullText = $derived.by(() => {
    void loaded;
    return new Map(visible.map((h) => [h.id, text.get(h.id)]));
  });

  // Load the chapters of shown matches without their text (they show plain text until then), once
  // typing pauses: each keystroke can change which chapters the shown matches are from.
  $effect(() => {
    const missing = new Set(visible.filter((h) => !fullText.get(h.id)).map((h) => byId.get(h.id)!.chapter));
    if (!missing.size) return;
    const wait = setTimeout(() => {
      for (const n of missing) text.load(n).then(() => loaded++, () => {});
    }, 300);
    return () => clearTimeout(wait);
  });

  // Back from a set started here (by Back, Forward, or "← Search"): this list is new, so focus what
  // started the set, in view. Only once, not again while typing.
  let restored = false;
  $effect(() => {
    if (restored || !started || !visible.length || started.query !== searchKey) return;
    restored = true;
    const { target } = started;
    void tick().then(() => {
      const el = target === ALL ? allButton : root?.querySelector<HTMLElement>(`a.hit-link[data-id="${CSS.escape(target)}"]`);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: 'center' });
    });
  });

  function practice(ids: string[], target: string) {
    started = { query: searchKey, target, shown };
    onfound(ids);
  }

  /** A plain click on a match's link practices it here; a middle click or Ctrl-click opens a new tab. */
  function open(e: MouseEvent, id: string) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    practice([id], id);
  }

  const link = (id: string) => setToQuery({ filters: emptyFilters(), exam: false, seed: null, ids: [id], q: typed.trim() });

  /** Rendered text (or the plain text until its chapter loads), with the search's words marked. */
  const marked = (html: string | undefined, plain: string, mark = true) => (el: HTMLElement) => {
    if (html === undefined) el.textContent = plain;
    else el.innerHTML = html;
    if (mark) highlight(el, parsed);
  };

  /** A prompt, marked. A long one fades out (.hit-prompt); if its first match is in or past the fade, it shows whole. */
  const markedPrompt = (html: string | undefined, plain: string, mark: boolean) => (el: HTMLElement) => {
    marked(html, plain, mark)(el);
    el.classList.remove('whole');
    const first = mark && el.scrollHeight > el.clientHeight ? el.querySelector('mark') : null;
    if (first) el.classList.toggle('whole', first.getBoundingClientRect().bottom - el.getBoundingClientRect().top > el.clientHeight * FADE_FROM);
  };

  /** The search ignores the filters, and says so. */
  const everywhere = `in all ${terms.chapter.many.toLowerCase()}`;

  /**
   * The words every match lacks, when none has them all: said once in the status, not on each card.
   * Only one or two: a longer list reads better on the cards.
   */
  const lacking = $derived(
    hits.length > 0 && hits[0]!.missing.length <= 2 && hits.every((h) => h.missing.length && h.missing.join(' ') === hits[0]!.missing.join(' '))
      ? hits[0]!.missing
      : [],
  );

  /** "3 questions match in all chapters", and how many more have only some of the words. */
  function found(): string {
    const complete = hits.filter((h) => !h.missing.length).length;
    const close = hits.length - complete;
    const count = (n: number, one: string, many: string) => `${plural(n, 'question')} ${n === 1 ? one : many}`;
    if (lacking.length) return `${count(close, 'matches', 'match')} all but ${lacking.map((w) => `“${w}”`).join(' and ')}, ${everywhere}.`;
    if (!complete) return `No question has every word. ${count(close, 'has', 'have')} some of them, ${everywhere}.`;
    const matched = `${count(complete, 'matches', 'match')} ${everywhere}`;
    return close ? `${matched}, and ${close} more ${close === 1 ? 'has' : 'have'} some of the words.` : `${matched}.`;
  }

  /** Show the next page of matches, and move to the first of them. */
  function showMore() {
    const first = shown;
    shown += PAGE;
    void tick().then(() => root?.querySelectorAll<HTMLElement>('a.hit-link')[first]?.focus());
  }

  /** What the status line under the box says. */
  function describe(): string {
    if (!typed.trim()) return '';
    if (!searching) {
      return parsed.phrase
        ? `Words like ${quoteSearch(typed)} are in nearly every question. Add a word from the one you want.`
        : `Type at least ${MIN_QUERY} letters or numbers.`;
    }
    if (elsewhere) return `That id is from ${elsewhere.name}.`;
    // QuestionSearch says these too, while this component's own code loads.
    if (failed) return SEARCH_FAILED;
    if (!data) return SEARCH_LOADING;
    if (chapterHint) return chapterHint;
    const noId = missingId ? `No question's id has “${parsed.id}”.` : '';
    if (!hits.length) {
      if (noId) return noId;
      return parsed.words.length === 1 && parsed.words[0]!.length <= SHORT
        ? `No question has the word ${quoteSearch(typed)}. Keep typing, or try another word.`
        : `No questions match ${quoteSearch(typed)}. Try fewer or different words.`;
    }
    const more = hits.length > visible.length ? ` Showing the best ${visible.length}.` : '';
    return [noId, found() + more].filter(Boolean).join(' ');
  }

  $effect(() => {
    status = describe();
  });
</script>

{#if elsewhere}
  <p class="elsewhere"><a data-arrow href={`${elsewhere.practice}?${new URLSearchParams({ q: typed.trim() })}`}>Find it in {elsewhere.name} practice →</a></p>
{/if}

{#if pool.length > 1}
  <p class="practice-all">
    <button class="button small" type="button" data-arrow bind:this={allButton} onclick={() => practice(toPractice, ALL)}>
      {pool.length <= MAX_SET ? `Practice all ${pool.length}` : `Practice the best ${MAX_SET}`}
    </button>
  </p>
{/if}

{#if visible.length > 0}
  <ol class="plain-list hits" aria-label="Matching questions" bind:this={root}>
    {#each visible as hit (hit.id)}
      {@const meta = byId.get(hit.id)!}
      {@const entry = entryById.get(hit.id)!}
      {@const full = fullText.get(hit.id)}
      <li class="card hit">
        <p class="hit-meta small muted">
          {TYPE_LABELS[meta.type]} · {terms.chapter.short}&nbsp;{meta.chapter} · {DIFFICULTY_LABELS[meta.difficulty]}
          {#if laterChapters.includes(meta.chapter)}· not taught yet{/if}
          {#if hit.missing.length && !lacking.length}· Missing: <s>{hit.missing.join(', ')}</s>{/if}
        </p>
        {#if units.length > 0}
          <p class="badges hit-topics">
            {#each meta.cedTopics as t (t)}
              <!-- The text in its own span: the badge's flex gap would split a mark from the rest of a word. -->
              <span class="badge topic"><span {@attach marked(undefined, `AP exam · ${t} ${topicTitles.get(t)}`, !(hit.byId && parsed.wholeId))}></span></span>
            {:else}
              <span class="badge not-ap">Class only</span>
            {/each}
          </p>
        {/if}
        <!-- Found by its whole id: the id is what matched, so the text isn't marked. Otherwise the id's words are marked too. -->
        <div class="hit-prompt" data-scroll-x="Question" {@attach markedPrompt(full?.promptHtml, entry.prompt, !(hit.byId && parsed.wholeId))}></div>
        {#each hit.extras.slice(0, 2) as i (i)}
          {#if entry.choices}
            {@const c = full?.type === 'mcq' ? full.choices[i] : undefined}
            <p class="hit-extra small" data-scroll-x={`Choice ${entry.choices[i]!.label.toUpperCase()}`}>
              <span class="extra-label">Choice {entry.choices[i]!.label.toUpperCase()}</span>
              <span {@attach marked(c?.html, entry.choices[i]!.text)}></span>
            </p>
          {:else if entry.parts}
            {@const p = full?.type === 'frq' ? full.parts[i] : undefined}
            <div class="hit-extra small" data-scroll-x={`Part ${entry.parts[i]!.label}`}>
              <span class="extra-label">Part {entry.parts[i]!.label}</span>
              <div {@attach marked(p?.promptHtml, entry.parts[i]!.text)}></div>
            </div>
          {/if}
        {/each}
        <p class="hit-foot">
          <!-- Named with the start of its prompt, so a screen reader's list of links tells them apart. -->
          <a class="hit-link" href={link(hit.id)} data-id={hit.id} data-arrow onclick={(e) => open(e, hit.id)}>
            Practice this question<span class="visually-hidden">: {truncate(entry.prompt, 80)}</span> <span aria-hidden="true">→</span>
          </a>
          {#if hit.byId}
            <mark class="hit-id small">{hit.id}</mark>
          {:else}
            <span class="hit-id small muted" {@attach marked(undefined, hit.id)}></span>
          {/if}
        </p>
      </li>
    {/each}
  </ol>
  {#if hits.length > visible.length}
    <button class="link-button small more" type="button" data-arrow onclick={showMore}>
      Show {Math.min(PAGE, hits.length - visible.length)} more
    </button>
  {/if}
{/if}

<style>
  .elsewhere {
    margin: 0 0 0.75rem;
    font-weight: 700;
  }
  .practice-all {
    margin: 0 0 0.75rem;
  }
  .hits {
    display: grid;
    gap: 0.6rem;
  }
  .hit {
    padding: 0.8rem 1rem;
    min-width: 0;
  }
  .hit-meta,
  .hit-topics {
    margin: 0 0 0.35rem;
  }
  .hit-prompt,
  .hit-extra {
    min-width: 0;
    overflow-x: auto;
    overflow-y: hidden;
  }
  /* A long prompt (a data table, say) fades out: the match is usually near the top. */
  .hit-prompt {
    max-height: 15rem;
    mask-image: linear-gradient(to bottom, #000 12.5rem, transparent 15rem);
  }
  .hit-prompt:global(.whole) {
    max-height: none;
    mask-image: none;
  }
  .hit-prompt :global(p) {
    margin: 0 0 0.4rem;
  }
  .hit-extra {
    margin: 0 0 0.4rem;
    padding-left: 0.6rem;
    border-left: 3px solid var(--border);
  }
  .hit-extra :global(p) {
    margin: 0;
  }
  .extra-label {
    font-weight: 700;
    color: var(--text-2);
    margin-right: 0.35rem;
  }
  .hit :global(mark) {
    background: var(--warn-soft);
    box-shadow: inset 0 -2px var(--warn);
    color: inherit;
    border-radius: 2px;
  }
  .hit-foot {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.2rem 1rem;
    margin: 0.5rem 0 0;
  }
  .hit-link {
    font-weight: 700;
  }
  .hit-id {
    overflow-wrap: anywhere;
  }
  .more {
    margin-top: 0.5rem;
  }
</style>
