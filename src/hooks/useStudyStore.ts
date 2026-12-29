import { useCallback, useEffect, useState } from 'react';
import { ChapterId, ExamRecord, UserState } from '../types';
import { ALL_QUESTIONS } from '../data';
import { computeNextProgress } from '../utils/adaptiveEngine';

const STORAGE_KEY = 'onthi_kpdl_utc2_v1';

const DEFAULT_STATE: UserState = {
  progress: {},
  examHistory: [],
  totalStudySeconds: 0,
  dailyStreak: 1,
  lastStudyDate: new Date().toISOString().slice(0, 10),
  settings: {
    shuffleOptions: true,
    strictMasteryStreak: 2,
    includeMdt101InSmartStudy: false,
  },
};

function loadInitialState(): UserState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<UserState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      settings: {
        ...DEFAULT_STATE.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useStudyStore() {
  const [state, setState] = useState<UserState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const recordAnswer = useCallback(
    (questionId: string, isCorrect: boolean, markedConfused = false) => {
      setState((prev) => {
        const today = new Date().toISOString().slice(0, 10);
        let dailyStreak = prev.dailyStreak;
        if (prev.lastStudyDate !== today) {
          const prevDate = new Date(prev.lastStudyDate);
          const curDate = new Date(today);
          const diffDays = Math.round(
            (curDate.getTime() - prevDate.getTime()) / (1000 * 3600 * 24)
          );
          dailyStreak = diffDays === 1 ? prev.dailyStreak + 1 : 1;
        }

        const updatedProg = computeNextProgress(
          prev.progress[questionId],
          questionId,
          isCorrect,
          markedConfused,
          prev.settings.strictMasteryStreak
        );

        return {
          ...prev,
          dailyStreak,
          lastStudyDate: today,
          progress: {
            ...prev.progress,
            [questionId]: updatedProg,
          },
        };
      });
    },
    []
  );

  const markQuestionNeedsReview = useCallback((questionId: string) => {
    setState((prev) => {
      const existing = prev.progress[questionId];
      if (!existing) return prev;
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [questionId]: {
            ...existing,
            streak: 0,
            level: 'struggling',
            needsReview: true,
            confusedCount: existing.confusedCount + 1,
            nextDueAt: Date.now(),
          },
        },
      };
    });
  }, []);

  const recordExamResult = useCallback(
    (
      exam: ExamRecord,
      answersMap: Record<string, { isCorrect: boolean }>
    ) => {
      setState((prev) => {
        const nextProgress = { ...prev.progress };
        for (const [qId, res] of Object.entries(answersMap)) {
          nextProgress[qId] = computeNextProgress(
            nextProgress[qId],
            qId,
            res.isCorrect,
            false,
            prev.settings.strictMasteryStreak
          );
        }
        return {
          ...prev,
          totalStudySeconds: prev.totalStudySeconds + exam.durationSec,
          progress: nextProgress,
          examHistory: [exam, ...prev.examHistory].slice(0, 30),
        };
      });
    },
    []
  );

  const addStudySeconds = useCallback((seconds: number) => {
    if (seconds <= 0) return;
    setState((prev) => ({
      ...prev,
      totalStudySeconds: prev.totalStudySeconds + seconds,
    }));
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<UserState['settings']>) => {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
    },
    []
  );

  const resetChapterProgress = useCallback((chapterId: ChapterId) => {
    setState((prev) => {
      const idsToRemove = new Set(
        ALL_QUESTIONS.filter((q) => q.chapter === chapterId).map((q) => q.id)
      );
      const nextProgress = { ...prev.progress };
      for (const id of idsToRemove) {
        delete nextProgress[id];
      }
      return { ...prev, progress: nextProgress };
    });
  }, []);

  const resetAllProgress = useCallback(() => {
    setState(DEFAULT_STATE);
  }, []);

  const importStateJson = useCallback((jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText) as UserState;
      if (!parsed || typeof parsed.progress !== 'object') return false;
      setState({
        ...DEFAULT_STATE,
        ...parsed,
        settings: { ...DEFAULT_STATE.settings, ...(parsed.settings ?? {}) },
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  return {
    state,
    recordAnswer,
    markQuestionNeedsReview,
    recordExamResult,
    addStudySeconds,
    updateSettings,
    resetChapterProgress,
    resetAllProgress,
    importStateJson,
  };
}
