import { afterEach, describe, expect, it, vi } from 'vitest';
import { QuestionText } from './question-text';
import type { PracticeQuestion } from './types';

const question = (id: string) => ({ id }) as PracticeQuestion;

describe('QuestionText', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('fetches a chapter once and keeps its questions', async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify([question('q1'), question('q2')])));
    vi.stubGlobal('window', {});
    vi.stubGlobal('fetch', fetch);
    const text = new QuestionText('/apchem/practice/questions/');
    await Promise.all([text.load(3), text.load(3)]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith('/apchem/practice/questions/3.json');
    expect(text.get('q2')?.id).toBe('q2');
    expect(text.get('q9')).toBeUndefined();
  });

  it('tries a failed chapter again', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(new Response('', { status: 500 })).mockResolvedValueOnce(new Response(JSON.stringify([question('q1')])));
    vi.stubGlobal('window', {});
    vi.stubGlobal('fetch', fetch);
    const text = new QuestionText('/q/');
    await expect(text.load(1)).rejects.toThrow('HTTP 500');
    await text.load(1);
    expect(text.get('q1')).toBeDefined();
  });

  it('uses a chapter the page already started loading', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('window', { __practiceText: { 2: Promise.resolve([question('early')]) } });
    vi.stubGlobal('fetch', fetch);
    const text = new QuestionText('/q/');
    await text.load(2);
    expect(fetch).not.toHaveBeenCalled();
    expect(text.get('early')).toBeDefined();
  });
});
