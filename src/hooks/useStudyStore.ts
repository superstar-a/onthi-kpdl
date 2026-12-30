import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  ChapterId,
  ExamRecord,
  MasteryLevel,
  QuestionProgress,
  UserState,
} from '../types';
import { ALL_QUESTIONS } from '../data';
import { computeNextProgress } from '../utils/adaptiveEngine';
import { supabase } from '../lib/supabase';

const STORAGE_KEY = 'onthi_kpdl_utc2_v1';

export type CloudSyncStatus = 'local' | 'syncing' | 'synced' | 'error';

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

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function ensureUuid(id: string): string {
  if (UUID_REGEX.test(id)) return id;
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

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

function progressToRow(userId: string, p: QuestionProgress) {
  return {
    user_id: userId,
    question_id: p.questionId,
    attempts: p.attempts,
    correct_count: p.correctCount,
    wrong_count: p.wrongCount,
    streak: p.streak,
    level: p.level,
    needs_review: p.needsReview,
    confused_count: p.confusedCount,
    last_attempt_at: p.lastAttemptAt
      ? new Date(p.lastAttemptAt).toISOString()
      : null,
    next_due_at: p.nextDueAt ? new Date(p.nextDueAt).toISOString() : null,
    updated_at: new Date().toISOString(),
  };
}

function examToRow(userId: string, ex: ExamRecord) {
  return {
    id: ensureUuid(ex.id),
    user_id: userId,
    mode: ex.mode,
    total_questions: ex.totalQuestions,
    correct_answers: ex.correctAnswers,
    duration_sec: ex.durationSec,
    chapter_breakdown: ex.chapterBreakdown,
    wrong_question_ids: ex.wrongQuestionIds,
    taken_at: new Date(ex.date).toISOString(),
  };
}

interface CloudProfileRow {
  total_study_seconds: number;
  daily_streak: number;
  last_study_date: string;
  settings: Partial<UserState['settings']> | null;
}

interface CloudProgressRow {
  question_id: string;
  attempts: number;
  correct_count: number;
  wrong_count: number;
  streak: number;
  level: MasteryLevel;
  needs_review: boolean;
  confused_count: number;
  last_attempt_at: string | null;
  next_due_at: string | null;
}

interface CloudExamRow {
  id: string;
  mode: string;
  total_questions: number;
  correct_answers: number;
  duration_sec: number;
  chapter_breakdown: Record<string, { total: number; correct: number }> | null;
  wrong_question_ids: string[] | null;
  taken_at: string;
}

export function useStudyStore(user: User | null) {
  const [state, setState] = useState<UserState>(loadInitialState);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>(
    user ? 'syncing' : 'local'
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const stateRef = useRef<UserState>(state);
  stateRef.current = state;

  // Luôn lưu tức thì xuống localStorage (offline-first)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const upsertProfileCloud = useCallback(
    async (userId: string, next: UserState, displayName?: string) => {
      if (!supabase) return;
      const { error } = await supabase.from('user_profiles').upsert(
        {
          user_id: userId,
          display_name: displayName ?? null,
          total_study_seconds: next.totalStudySeconds,
          daily_streak: next.dailyStreak,
          last_study_date: next.lastStudyDate,
          settings: next.settings,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );
      if (error) throw error;
    },
    []
  );

  // Kéo dữ liệu từ Supabase & gộp thông minh với dữ liệu local khi đăng nhập
  const syncWithCloud = useCallback(async () => {
    if (!supabase || !user) {
      setSyncStatus('local');
      setSyncError(null);
      return;
    }

    setSyncStatus('syncing');
    setSyncError(null);

    try {
      const [profileRes, progressRes, examsRes] = await Promise.all([
        supabase
          .from('user_profiles')
          .select('total_study_seconds, daily_streak, last_study_date, settings')
          .eq('user_id', user.id)
          .maybeSingle<CloudProfileRow>(),
        supabase
          .from('user_question_progress')
          .select(
            'question_id, attempts, correct_count, wrong_count, streak, level, needs_review, confused_count, last_attempt_at, next_due_at'
          )
          .eq('user_id', user.id)
          .returns<CloudProgressRow[]>(),
        supabase
          .from('exam_history')
          .select(
            'id, mode, total_questions, correct_answers, duration_sec, chapter_breakdown, wrong_question_ids, taken_at'
          )
          .eq('user_id', user.id)
          .order('taken_at', { ascending: false })
          .limit(30)
          .returns<CloudExamRow[]>(),
      ]);

      if (profileRes.error) throw profileRes.error;
      if (progressRes.error) throw progressRes.error;
      if (examsRes.error) throw examsRes.error;

      const local = stateRef.current;

      // 1. Gộp tiến độ từng câu (ưu tiên bản mới hơn / nhiều attempts hơn)
      const cloudProgressMap: Record<string, QuestionProgress> = {};
      for (const row of progressRes.data ?? []) {
        cloudProgressMap[row.question_id] = {
          questionId: row.question_id,
          attempts: row.attempts,
          correctCount: row.correct_count,
          wrongCount: row.wrong_count,
          streak: row.streak,
          level: row.level,
          needsReview: row.needs_review,
          confusedCount: row.confused_count,
          lastAttemptAt: row.last_attempt_at
            ? new Date(row.last_attempt_at).getTime()
            : 0,
          nextDueAt: row.next_due_at ? new Date(row.next_due_at).getTime() : 0,
        };
      }

      const mergedProgress: Record<string, QuestionProgress> = {
        ...cloudProgressMap,
      };
      const localProgressToUpload: QuestionProgress[] = [];

      for (const [qId, lp] of Object.entries(local.progress)) {
        const cp = cloudProgressMap[qId];
        if (
          !cp ||
          lp.lastAttemptAt > cp.lastAttemptAt ||
          (lp.lastAttemptAt === cp.lastAttemptAt && lp.attempts > cp.attempts)
        ) {
          mergedProgress[qId] = lp;
          localProgressToUpload.push(lp);
        }
      }

      // 2. Gộp lịch sử thi thử (dedupe theo id)
      const cloudExams: ExamRecord[] = (examsRes.data ?? []).map((row) => ({
        id: row.id,
        mode: row.mode,
        date: new Date(row.taken_at).getTime(),
        totalQuestions: row.total_questions,
        correctAnswers: row.correct_answers,
        durationSec: row.duration_sec,
        chapterBreakdown: row.chapter_breakdown ?? {},
        wrongQuestionIds: row.wrong_question_ids ?? [],
      }));

      const cloudExamIds = new Set(cloudExams.map((e) => e.id));
      const localExamsToUpload: ExamRecord[] = [];
      const mergedExamsMap = new Map<string, ExamRecord>();

      for (const ce of cloudExams) mergedExamsMap.set(ce.id, ce);
      for (const le of local.examHistory) {
        const safeId = ensureUuid(le.id);
        if (!cloudExamIds.has(safeId)) {
          const normalized = { ...le, id: safeId };
          mergedExamsMap.set(safeId, normalized);
          localExamsToUpload.push(normalized);
        }
      }

      const mergedExams = Array.from(mergedExamsMap.values())
        .sort((a, b) => b.date - a.date)
        .slice(0, 30);

      // 3. Gộp profile & settings
      const cp = profileRes.data;
      const mergedState: UserState = {
        progress: mergedProgress,
        examHistory: mergedExams,
        totalStudySeconds: Math.max(
          local.totalStudySeconds,
          cp?.total_study_seconds ?? 0
        ),
        dailyStreak: Math.max(local.dailyStreak, cp?.daily_streak ?? 1),
        lastStudyDate:
          cp?.last_study_date && cp.last_study_date > local.lastStudyDate
            ? cp.last_study_date
            : local.lastStudyDate,
        settings: {
          ...DEFAULT_STATE.settings,
          ...(cp?.settings ?? {}),
          ...local.settings,
        },
      };

      setState(mergedState);

      // 4. Đẩy các bản ghi local mới hơn lên Supabase
      const displayName =
        typeof user.user_metadata?.display_name === 'string'
          ? user.user_metadata.display_name
          : undefined;

      const uploads: Promise<unknown>[] = [
        upsertProfileCloud(user.id, mergedState, displayName),
      ];

      if (localProgressToUpload.length > 0) {
        uploads.push(
          Promise.resolve(
            supabase
              .from('user_question_progress')
              .upsert(
                localProgressToUpload.map((p) => progressToRow(user.id, p)),
                { onConflict: 'user_id,question_id' }
              )
          ).then(({ error }) => {
            if (error) throw error;
          })
        );
      }

      if (localExamsToUpload.length > 0) {
        uploads.push(
          Promise.resolve(
            supabase
              .from('exam_history')
              .upsert(
                localExamsToUpload.map((ex) => examToRow(user.id, ex)),
                { onConflict: 'id' }
              )
          ).then(({ error }) => {
            if (error) throw error;
          })
        );
      }

      await Promise.all(uploads);
      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('error');
      setSyncError(
        err instanceof Error ? err.message : 'Lỗi đồng bộ Supabase'
      );
    }
  }, [user, upsertProfileCloud]);

  useEffect(() => {
    if (user && supabase) {
      void syncWithCloud();
    } else {
      setSyncStatus('local');
      setSyncError(null);
    }
  }, [user, syncWithCloud]);

  const runCloudTask = useCallback(
    (task: (userId: string) => Promise<void>) => {
      if (!supabase || !user) return;
      setSyncStatus('syncing');
      task(user.id)
        .then(() => {
          setSyncStatus('synced');
          setSyncError(null);
        })
        .catch((err) => {
          setSyncStatus('error');
          setSyncError(
            err instanceof Error ? err.message : 'Không thể lưu lên Cloud'
          );
        });
    },
    [user]
  );

  const recordAnswer = useCallback(
    (
      questionId: string,
      isCorrect: boolean,
      markedConfused = false,
      wrongOptionText?: string
    ) => {
      let computedProgress: QuestionProgress | null = null;
      let nextStateSnapshot: UserState | null = null;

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
        if (!isCorrect && wrongOptionText) {
          updatedProg.lastWrongOptionText = wrongOptionText;
        } else if (isCorrect && !markedConfused) {
          updatedProg.lastWrongOptionText = undefined;
        }
        computedProgress = updatedProg;

        const nextState: UserState = {
          ...prev,
          dailyStreak,
          lastStudyDate: today,
          progress: {
            ...prev.progress,
            [questionId]: updatedProg,
          },
        };
        nextStateSnapshot = nextState;
        return nextState;
      });

      runCloudTask(async (userId) => {
        if (!supabase || !computedProgress || !nextStateSnapshot) return;
        const { error } = await supabase
          .from('user_question_progress')
          .upsert(progressToRow(userId, computedProgress), {
            onConflict: 'user_id,question_id',
          });
        if (error) throw error;
        await upsertProfileCloud(userId, nextStateSnapshot);
      });
    },
    [runCloudTask, upsertProfileCloud]
  );

  const markQuestionNeedsReview = useCallback(
    (questionId: string) => {
      let updatedRow: QuestionProgress | null = null;

      setState((prev) => {
        const existing = prev.progress[questionId];
        if (!existing) return prev;
        updatedRow = {
          ...existing,
          streak: 0,
          level: 'struggling',
          needsReview: true,
          confusedCount: existing.confusedCount + 1,
          nextDueAt: Date.now(),
        };
        return {
          ...prev,
          progress: {
            ...prev.progress,
            [questionId]: updatedRow,
          },
        };
      });

      runCloudTask(async (userId) => {
        if (!supabase || !updatedRow) return;
        const { error } = await supabase
          .from('user_question_progress')
          .upsert(progressToRow(userId, updatedRow), {
            onConflict: 'user_id,question_id',
          });
        if (error) throw error;
      });
    },
    [runCloudTask]
  );

  const markQuestionCleared = useCallback(
    (questionId: string) => {
      let updatedRow: QuestionProgress | null = null;

      setState((prev) => {
        const existing = prev.progress[questionId];
        if (!existing) return prev;
        updatedRow = {
          ...existing,
          level: existing.streak >= prev.settings.strictMasteryStreak ? 'mastered' : 'learning',
          needsReview: false,
          lastWrongOptionText: undefined,
          nextDueAt: Date.now() + 12 * 3600 * 1000,
        };
        return {
          ...prev,
          progress: {
            ...prev.progress,
            [questionId]: updatedRow,
          },
        };
      });

      runCloudTask(async (userId) => {
        if (!supabase || !updatedRow) return;
        const { error } = await supabase
          .from('user_question_progress')
          .upsert(progressToRow(userId, updatedRow), {
            onConflict: 'user_id,question_id',
          });
        if (error) throw error;
      });
    },
    [runCloudTask]
  );

  const recordExamResult = useCallback(
    (
      exam: ExamRecord,
      answersMap: Record<string, { isCorrect: boolean; wrongOptionText?: string }>
    ) => {
      const normalizedExam: ExamRecord = { ...exam, id: ensureUuid(exam.id) };
      const touchedProgress: QuestionProgress[] = [];
      let nextStateSnapshot: UserState | null = null;

      setState((prev) => {
        const nextProgress = { ...prev.progress };
        for (const [qId, res] of Object.entries(answersMap)) {
          const updated = computeNextProgress(
            nextProgress[qId],
            qId,
            res.isCorrect,
            false,
            prev.settings.strictMasteryStreak
          );
          if (!res.isCorrect && res.wrongOptionText) {
            updated.lastWrongOptionText = res.wrongOptionText;
          } else if (res.isCorrect) {
            updated.lastWrongOptionText = undefined;
          }
          nextProgress[qId] = updated;
          touchedProgress.push(updated);
        }
        const nextState: UserState = {
          ...prev,
          totalStudySeconds: prev.totalStudySeconds + normalizedExam.durationSec,
          progress: nextProgress,
          examHistory: [normalizedExam, ...prev.examHistory].slice(0, 30),
        };
        nextStateSnapshot = nextState;
        return nextState;
      });

      runCloudTask(async (userId) => {
        if (!supabase || !nextStateSnapshot) return;
        const [examRes, progRes] = await Promise.all([
          supabase
            .from('exam_history')
            .upsert(examToRow(userId, normalizedExam), { onConflict: 'id' }),
          touchedProgress.length > 0
            ? supabase
                .from('user_question_progress')
                .upsert(
                  touchedProgress.map((p) => progressToRow(userId, p)),
                  { onConflict: 'user_id,question_id' }
                )
            : Promise.resolve({ error: null }),
        ]);
        if (examRes.error) throw examRes.error;
        if (progRes.error) throw progRes.error;
        await upsertProfileCloud(userId, nextStateSnapshot);
      });
    },
    [runCloudTask, upsertProfileCloud]
  );

  const addStudySeconds = useCallback(
    (seconds: number) => {
      if (seconds <= 0) return;
      let nextStateSnapshot: UserState | null = null;

      setState((prev) => {
        const nextState: UserState = {
          ...prev,
          totalStudySeconds: prev.totalStudySeconds + seconds,
        };
        nextStateSnapshot = nextState;
        return nextState;
      });

      runCloudTask(async (userId) => {
        if (!nextStateSnapshot) return;
        await upsertProfileCloud(userId, nextStateSnapshot);
      });
    },
    [runCloudTask, upsertProfileCloud]
  );

  const updateSettings = useCallback(
    (patch: Partial<UserState['settings']>) => {
      let nextStateSnapshot: UserState | null = null;
      setState((prev) => {
        const nextState: UserState = {
          ...prev,
          settings: { ...prev.settings, ...patch },
        };
        nextStateSnapshot = nextState;
        return nextState;
      });

      runCloudTask(async (userId) => {
        if (!nextStateSnapshot) return;
        await upsertProfileCloud(userId, nextStateSnapshot);
      });
    },
    [runCloudTask, upsertProfileCloud]
  );

  const resetChapterProgress = useCallback(
    (chapterId: ChapterId) => {
      const idsToRemove = ALL_QUESTIONS.filter(
        (q) => q.chapter === chapterId
      ).map((q) => q.id);
      const idSet = new Set(idsToRemove);

      setState((prev) => {
        const nextProgress = { ...prev.progress };
        for (const id of idSet) {
          delete nextProgress[id];
        }
        return { ...prev, progress: nextProgress };
      });

      runCloudTask(async (userId) => {
        if (!supabase || idsToRemove.length === 0) return;
        const { error } = await supabase
          .from('user_question_progress')
          .delete()
          .eq('user_id', userId)
          .in('question_id', idsToRemove);
        if (error) throw error;
      });
    },
    [runCloudTask]
  );

  const resetAllProgress = useCallback(() => {
    setState(DEFAULT_STATE);

    runCloudTask(async (userId) => {
      if (!supabase) return;
      const [pRes, eRes] = await Promise.all([
        supabase
          .from('user_question_progress')
          .delete()
          .eq('user_id', userId),
        supabase.from('exam_history').delete().eq('user_id', userId),
      ]);
      if (pRes.error) throw pRes.error;
      if (eRes.error) throw eRes.error;
      await upsertProfileCloud(userId, DEFAULT_STATE);
    });
  }, [runCloudTask, upsertProfileCloud]);

  const importStateJson = useCallback(
    (jsonText: string): boolean => {
      try {
        const parsed = JSON.parse(jsonText) as UserState;
        if (!parsed || typeof parsed.progress !== 'object') return false;
        const normalized: UserState = {
          ...DEFAULT_STATE,
          ...parsed,
          examHistory: (parsed.examHistory ?? []).map((e) => ({
            ...e,
            id: ensureUuid(e.id),
          })),
          settings: { ...DEFAULT_STATE.settings, ...(parsed.settings ?? {}) },
        };
        setState(normalized);

        runCloudTask(async (userId) => {
          if (!supabase) return;
          const progs = Object.values(normalized.progress);
          if (progs.length > 0) {
            const { error } = await supabase
              .from('user_question_progress')
              .upsert(
                progs.map((p) => progressToRow(userId, p)),
                { onConflict: 'user_id,question_id' }
              );
            if (error) throw error;
          }
          if (normalized.examHistory.length > 0) {
            const { error } = await supabase
              .from('exam_history')
              .upsert(
                normalized.examHistory.map((ex) => examToRow(userId, ex)),
                { onConflict: 'id' }
              );
            if (error) throw error;
          }
          await upsertProfileCloud(userId, normalized);
        });
        return true;
      } catch {
        return false;
      }
    },
    [runCloudTask, upsertProfileCloud]
  );

  return {
    state,
    syncStatus,
    syncError,
    syncWithCloud,
    recordAnswer,
    markQuestionNeedsReview,
    markQuestionCleared,
    recordExamResult,
    addStudySeconds,
    updateSettings,
    resetChapterProgress,
    resetAllProgress,
    importStateJson,
  };
}
