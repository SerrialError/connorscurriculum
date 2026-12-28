// Question text in the browser: fetched one chapter at a time (questions/<chapter>.json, built by
// build.ts) and kept, so a set and the "Find a question" results share what's already loaded.
import type { PracticeQuestion } from './types';

/** A chapter's questions already on their way, started by the practice page's inline script for a "Start" link. */
type Early = Record<number, Promise<PracticeQuestion[]>>;

export class QuestionText {
  readonly #texts = new Map<string, PracticeQuestion>();
  readonly #loads = new Map<number, Promise<void>>();
  readonly #base: string;

  /** `base`: where the chapter files are; "<chapter>.json" is appended. */
  constructor(base: string) {
    this.#base = base;
  }

  get(id: string): PracticeQuestion | undefined {
    return this.#texts.get(id);
  }

  /** Load chapter `n`'s text, once. A failed load can be tried again. */
  load(n: number): Promise<void> {
    let load = this.#loads.get(n);
    if (!load) {
      const early = (window as { __practiceText?: Early }).__practiceText?.[n];
      load = (
        early ??
        fetch(`${this.#base}${n}.json`).then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json() as Promise<PracticeQuestion[]>;
        })
      ).then((qs) => {
        for (const q of qs) this.#texts.set(q.id, q);
      });
      load.catch(() => this.#loads.delete(n));
      this.#loads.set(n, load);
    }
    return load;
  }
}
