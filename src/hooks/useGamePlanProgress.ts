// ABOUTME: Remembers which Game Plan sections a reader has marked done, and where they left off.
// ABOUTME: Browser-only (localStorage); the guide is public, so progress needs no account or database.

import { useCallback, useEffect, useState } from 'react';

export const GAME_PLAN_PROGRESS_KEY = 'game-plan-progress-v1';

interface StoredProgress {
  completed: string[];
  lastSection?: string;
}

const read = (validIds: readonly string[]): StoredProgress => {
  try {
    const raw = window.localStorage.getItem(GAME_PLAN_PROGRESS_KEY);
    if (!raw) return { completed: [] };
    const parsed = JSON.parse(raw) as Partial<StoredProgress>;
    const completed = Array.isArray(parsed.completed)
      ? parsed.completed.filter((id): id is string => typeof id === 'string' && validIds.includes(id))
      : [];
    const lastSection =
      typeof parsed.lastSection === 'string' && validIds.includes(parsed.lastSection) ? parsed.lastSection : undefined;
    return { completed, lastSection };
  } catch {
    return { completed: [] };
  }
};

const write = (progress: StoredProgress) => {
  try {
    window.localStorage.setItem(GAME_PLAN_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Private browsing or a full quota: progress just isn't remembered.
  }
};

export function useGamePlanProgress(validIds: readonly string[]) {
  const [progress, setProgress] = useState<StoredProgress>(() => read(validIds));

  useEffect(() => {
    write(progress);
  }, [progress]);

  const isComplete = useCallback((id: string) => progress.completed.includes(id), [progress.completed]);

  const setComplete = useCallback((id: string, done: boolean) => {
    setProgress((prev) => {
      const without = prev.completed.filter((existing) => existing !== id);
      return { ...prev, completed: done ? [...without, id] : without };
    });
  }, []);

  const visit = useCallback((id: string) => {
    setProgress((prev) => (prev.lastSection === id ? prev : { ...prev, lastSection: id }));
  }, []);

  const reset = useCallback(() => setProgress({ completed: [] }), []);

  return {
    completedCount: progress.completed.length,
    lastSection: progress.lastSection,
    isComplete,
    setComplete,
    visit,
    reset,
  };
}
