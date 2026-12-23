// The words a class's pages use for its chapters and its progress. By default a class works through
// a textbook's chapters and is taught in class. subjects.json can rename the chapters (`chapterWord`,
// e.g. "Unit" for a class that follows its CED's units) or mark the class as self-studied
// (`selfStudy`), which takes "in class" out of the progress labels. Plain TypeScript, so the
// practice island can use it too.
import type { TopicProgress } from './registry';
import { CHAPTER, type ChapterWord, chapterWord } from './text';

type Status = Exclude<TopicProgress, null>;

export interface Terms {
  chapter: ChapterWord;
  /**
   * The chapters' sections are the textbook's. False when chapters are renamed: a class whose
   * chapters are AP units lists the unit's topics as its sections, so pages don't call them
   * textbook sections or repeat them next to the topic badges.
   */
  textbookSections: boolean;
  /** Heading and badge for the chapters being studied now (progress.json "current"). */
  now: string;
  /** Label for a finished chapter. */
  finished: string;
  /** Label for each topic-progress state, shown with its icon (progress-marks.ts). */
  progress: Record<Status, string>;
  /** How a topic the class skipped is explained: "Not covered in class: …". */
  skippedNote: string;
}

export const CLASS_TERMS: Terms = {
  chapter: CHAPTER,
  textbookSections: true,
  now: 'Now in class',
  finished: 'Finished in class',
  progress: { done: 'Covered in class', review: 'Seen last year', partial: 'Partly covered', skipped: 'Skipped in class' },
  skippedNote: 'Not covered in class',
};

const SELF_STUDY: Omit<Terms, 'chapter' | 'textbookSections'> = {
  now: 'Studying now',
  finished: 'Finished',
  progress: { done: 'Covered', review: 'Seen last year', partial: 'Partly covered', skipped: 'Skipped' },
  skippedNote: 'Skipped',
};

export function subjectTerms(subject: { chapterWord?: string | undefined; selfStudy?: boolean | undefined }): Terms {
  const chapter = chapterWord(subject.chapterWord);
  const textbookSections = chapter === CHAPTER;
  return subject.selfStudy ? { ...SELF_STUDY, chapter, textbookSections } : { ...CLASS_TERMS, chapter, textbookSections };
}
