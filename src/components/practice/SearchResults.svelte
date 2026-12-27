<script lang="ts">
  // The matches for "Find a question" (QuestionSearch, which loads this component when the box is
  // first used, so the practice page doesn't carry it). Fetches the search index (search.json),
  // lists the best matches with their text, math included, and the search's words marked (each
  // match's text loads with its chapter, QuestionText), and says what it found in `status`.
  import { highlight } from '../../lib/practice/highlight';
  import { DIFFICULTY_LABELS, TYPE_LABELS } from '../../lib/practice/labels';
  import type { QuestionText } from '../../lib/practice/question-text';
  import { type SearchEntry, type Searchable, MIN_QUERY, parseQuery, searchQuestions, toSearchable } from '../../lib/practice/search';
  import { emptyFilters } from '../../lib/practice/filters';
  import type { QuestionMeta } from '../../lib/practice/types';
  import { setToQuery } from '../../lib/practice/url';
  import { plural } from '../../lib/text';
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
  const { searchIndex, topicTitles, units, laterChapters, terms } = getCourse();

  /** Matches shown at first, and added by each "Show more". */
  const PAGE = 10;
  /** The most "Practice all" starts at once. */
  const MAX_SET = 50;

  let entries = $state.raw<SearchEntry[] | null>(null);
  let index = $state.raw<Searchable[]>([]);
  let failed = $state(false);
  /** Bumped when a chapter's text arrives, so its matches show their rendered text. */
  let loaded = $state(0);

  const byId = new Map(all.map((q) => [q.id, q]));
  const entryById = $derived(new Map((entries ?? []).map((e) => [e.id, e])));
  const parsed = $derived(parseQuery(query));
  const searching = $derived(parsed.words.length > 0 || parsed.id !== null);
  const hits = $derived(entries && searching ? searchQuestions(index, parsed) : []);
  /** How many matches show: back to one page whenever the search changes. */
  let shown = $derived.by(() => {
    void parsed;
    return PAGE;
  });
  const visible = $derived(hits.slice(0, shown));
  const toPractice = $derived(hits.slice(0, MAX_SET).map((h) => h.id));

  /** The search index; after a failed fetch, the next change to the box tries again. */
  let loading: Promise<void> | null = null;
  function load() {
    loading ??= fetch(searchIndex)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<SearchEntry[]>;
      })
      .then((list) => {
        index = list.map(toSearchable);
        entries = list;
        failed = false;
      })
      .catch(() => {
        failed = true;
        loading = null;
      });
  }
  $effect(() => {
    void query;
    if (!entries) load();
  });

  /** The shown matches' text, once their chapters have loaded. */
  const fullText = $derived.by(() => {
    void loaded;
    return new Map(visible.map((h) => [h.id, text.get(h.id)]));
  });

  // Load the chapters of shown matches without their text (they show plain text until then).
  $effect(() => {
    const missing = new Set(visible.filter((h) => !fullText.get(h.id)).map((h) => byId.get(h.id)!.chapter));
    for (const n of missing) text.load(n).then(() => loaded++, () => {});
  });

  /** A plain click on a match's link practices it here; a middle click or Ctrl-click opens a new tab. */
  function open(e: MouseEvent, id: string) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onfound([id]);
  }

  const link = (id: string) => setToQuery({ filters: emptyFilters(), exam: false, seed: null, ids: [id], q: query.trim() });

  /** Rendered text (or the plain text until its chapter loads), with the search's words marked. */
  const marked = (html: string | undefined, plain: string) => (el: HTMLElement) => {
    if (html === undefined) el.textContent = plain;
    else el.innerHTML = html;
    highlight(el, parsed);
  };

  $effect(() => {
    status = failed
      ? 'Could not load the questions to search. Check your connection and try again.'
      : !searching
        ? query.trim()
          ? `Type at least ${MIN_QUERY} letters.`
          : ''
        : !entries
          ? 'Loading questions…'
          : hits.length === 0
            ? `No questions match “${query.trim()}”. Try fewer or different words.`
            : hits.length > visible.length
              ? `${plural(hits.length, 'question')} match. Showing the best ${visible.length}.`
              : `${plural(hits.length, 'question')} ${hits.length === 1 ? 'matches' : 'match'}.`;
  });
</script>

{#if hits.length > 1}
  <p class="practice-all">
    <button class="button small" type="button" onclick={() => onfound(toPractice)}>
      {hits.length <= MAX_SET ? `Practice all ${hits.length}` : `Practice the best ${MAX_SET}`}
    </button>
  </p>
{/if}

{#if visible.length > 0}
  <ol id="find-results" class="plain-list hits">
    {#each visible as hit (hit.id)}
      {@const meta = byId.get(hit.id)!}
      {@const entry = entryById.get(hit.id)!}
      {@const full = fullText.get(hit.id)}
      <li class="card hit">
        <p class="hit-meta small muted">
          {TYPE_LABELS[meta.type]} · {terms.chapter.short}&nbsp;{meta.chapter} · {DIFFICULTY_LABELS[meta.difficulty]}
          {#if laterChapters.includes(meta.chapter)}· not taught yet{/if}
        </p>
        {#if units.length > 0}
          <p class="badges hit-topics">
            {#each meta.cedTopics as t (t)}
              <span class="badge topic">AP exam · {t} {topicTitles.get(t)}</span>
            {:else}
              <span class="badge not-ap">Class only</span>
            {/each}
          </p>
        {/if}
        <div class="hit-prompt" {@attach marked(full?.promptHtml, entry.prompt)}></div>
        {#each hit.extras.slice(0, 2) as i (i)}
          {#if full?.type === 'mcq' || entry.choices}
            {@const c = full?.type === 'mcq' ? full.choices[i] : undefined}
            <p class="hit-extra small">
              <span class="extra-label">Choice {(c?.id ?? 'abcdefgh'[i]!).toUpperCase()}</span>
              <span {@attach marked(c?.html, entry.choices?.[i] ?? '')}></span>
            </p>
          {:else}
            {@const p = full?.type === 'frq' ? full.parts[i] : undefined}
            <div class="hit-extra small">
              <span class="extra-label">Part {p?.label ?? i + 1}</span>
              <div {@attach marked(p?.promptHtml, entry.parts?.[i] ?? '')}></div>
            </div>
          {/if}
        {/each}
        <p class="hit-foot">
          <a class="hit-link" href={link(hit.id)} onclick={(e) => open(e, hit.id)}>Practice this question <span aria-hidden="true">→</span></a>
          <span class="hit-id small muted" class:found={hit.byId}>{hit.id}</span>
        </p>
      </li>
    {/each}
  </ol>
  {#if hits.length > visible.length}
    <button class="link-button small more" type="button" onclick={() => (shown += PAGE)}>
      Show {Math.min(PAGE, hits.length - visible.length)} more
    </button>
  {/if}
{/if}

<style>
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
    color: inherit;
    padding: 0 0.1em;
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
  .hit-id.found {
    color: var(--text);
    font-weight: 600;
  }
  .more {
    margin-top: 0.5rem;
  }
</style>
