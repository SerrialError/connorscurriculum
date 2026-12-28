<script lang="ts">
  // "Find a question" on the setup screen: look through every question's words (or its id) and
  // practice one of the matches, or all of them. Typing only lists matches; nothing starts until a
  // button or a question's link is pressed. The page carries just the box: the matching and the
  // results (SearchResults) load when it's first focused or typed in.
  import { onMount } from 'svelte';
  import { on } from 'svelte/events';
  import type { QuestionText } from '../../lib/practice/question-text';
  import { SEARCH_FAILED, SEARCH_LOADING } from '../../lib/practice/labels';
  import type { QuestionMeta } from '../../lib/practice/types';
  import type SearchResultsComponent from './SearchResults.svelte';

  interface Props {
    all: QuestionMeta[];
    text: QuestionText;
    /** What's typed, as typed (kept in the address as ?q=). */
    query: string;
    /** Shown again after a set, not as the page opens. */
    back: boolean;
    /** Practice these questions (one, or every match), in this order. */
    onfound: (ids: string[]) => void;
  }

  let { all, text, query = $bindable(), back, onfound }: Props = $props();

  let Results = $state<typeof SearchResultsComponent | null>(null);
  let status = $state('');
  let failed = $state(false);
  let input = $state<HTMLInputElement | null>(null);
  let root = $state<HTMLElement | null>(null);
  let loading: Promise<void> | null = null;

  function load() {
    loading ??= import('./SearchResults.svelte').then(
      (m) => {
        Results = m.default;
        failed = false;
      },
      () => {
        failed = true;
        loading = null;
      },
    );
  }

  // Back from a set found by a search: the box has focus, unless the results put it on what started
  // the set (SearchResults). As the page opens, nothing takes focus.
  onMount(() => {
    if (back && query.trim() && document.activeElement === document.body) input?.focus({ preventScroll: true });
  });

  // A search in the address (a shared link, or Back from a set) shows its matches straight away.
  $effect(() => {
    if (query.trim()) load();
  });

  // Until SearchResults' code arrives (or if it can't), the status is said here.
  const shownStatus = $derived(
    failed && query.trim() ? SEARCH_FAILED : !Results && query.trim() ? SEARCH_LOADING : status,
  );
  /** The status for screen readers, once typing pauses, so they don't read a count per keystroke. */
  let announced = $state('');
  $effect(() => {
    const now = shownStatus;
    const wait = setTimeout(() => (announced = now), 600);
    return () => clearTimeout(wait);
  });

  /**
   * ↓ and ↑ move between the box and what the results mark `data-arrow` (a link to another class,
   * "Practice all", the matches' links, "Show more"); Escape clears the box.
   */
  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape' && query) {
      e.preventDefault();
      query = '';
      input?.focus();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const stops = [input!, ...(root?.querySelectorAll<HTMLElement>('[data-arrow]') ?? [])];
    const i = stops.indexOf(document.activeElement as HTMLElement);
    if (i < 0 || stops.length < 2) return;
    e.preventDefault();
    stops[Math.max(0, Math.min(stops.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]!.focus();
  }
</script>

<section class="find" role="search" aria-labelledby="find-h" bind:this={root} {@attach (el) => on(el, 'keydown', onKey)}>
  <h2 id="find-h" class="section-h"><label for="find-q">Find a question</label></h2>
  <input
    id="find-q"
    class="search-input"
    type="search"
    bind:this={input}
    bind:value={query}
    oninput={load}
    onfocus={load}
    placeholder="Words from the question, or its id"
    aria-describedby="find-status"
    autocomplete="off"
    spellcheck="false"
    enterkeyhint="search"
  />
  <p id="find-status" class="small muted find-status" class:empty={!shownStatus}>{shownStatus}</p>
  <p class="visually-hidden" aria-live="polite">{announced}</p>
  {#if Results}
    <Results {all} {text} {query} bind:status {onfound} />
  {/if}
</section>

<style>
  .find {
    margin-bottom: 1.25rem;
  }
  .find > .section-h label {
    cursor: pointer;
  }
  .search-input {
    max-width: 40rem;
  }
  .find-status {
    margin: 0.5rem 0 0.6rem;
  }
  .find-status.empty {
    margin: 0;
  }
</style>
