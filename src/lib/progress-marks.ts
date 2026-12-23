// Icons for class-progress states, shared by every component that shows them. Each icon is shown
// with its text label (the class's terms.progress), so state is never shown by color or symbol alone.
import type { TopicProgress } from './registry';

type Status = Exclude<TopicProgress, null>;

export const PROGRESS_ICONS: Record<Status, string> = { done: '✓', review: '↺', partial: '◐', skipped: '!' };
