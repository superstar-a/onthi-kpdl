import {
  ChapterId,
  MasteryLevel,
  Question,
  QuestionProgress,
  UserState,
} from '../types';
import { ALL_QUESTIONS } from '../data';
import { CHAPTERS } from '../data/chapters';

export interface ShuffledQuestion {
  question: Question;
  /** Mảng 4 option đã xáo trộn để hiển thị */
  shuffledOptions: string[];
  /** Vị trí mới của đáp án đúng trong shuffledOptions */
  shuffledCorrectIndex: number;
  /** Bản đồ từ index hiển thị -> index gốc */
  optionOrder: number[];
  /** Đánh dấu đây là lần làm lại trong phiên */
  isRetryInSession?: boolean;
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function prepareShuffledQuestion(
  question: Question,
  shouldShuffle = true,
  isRetryInSession = false
): ShuffledQuestion {
  const indices = [0, 1, 2, 3];
  const order = shouldShuffle ? shuffleArray(indices) : indices;
  const shuffledOptions = order.map((i) => question.options[i]);
  const shuffledCorrectIndex = order.indexOf(question.correctIndex);

  return {
    question,
    shuffledOptions,
    shuffledCorrectIndex,
    optionOrder: order,
    isRetryInSession,
  };
}

export function getQuestionLevel(
  prog: QuestionProgress | undefined
): MasteryLevel {
  if (!prog || prog.attempts === 0) return 'new';
  return prog.level;
}

export function computeNextProgress(
  prev: QuestionProgress | undefined,
  questionId: string,
  isCorrect: boolean,
  markedConfused: boolean,
  strictMasteryStreak: number
): QuestionProgress {
  const now = Date.now();
  const base: QuestionProgress = prev ?? {
    questionId,
    attempts: 0,
    correctCount: 0,
    wrongCount: 0,
    streak: 0,
    level: 'new',
    needsReview: false,
    confusedCount: 0,
    lastAttemptAt: 0,
    nextDueAt: 0,
  };

  const attempts = base.attempts + 1;

  if (!isCorrect) {
    return {
      ...base,
      attempts,
      wrongCount: base.wrongCount + 1,
      streak: 0,
      level: 'struggling',
      needsReview: true,
      confusedCount: base.confusedCount + (markedConfused ? 1 : 0),
      lastAttemptAt: now,
      nextDueAt: now, // Ôn lại ngay
    };
  }

  // Trả lời đúng nhưng người dùng tự bấm "Đoán bừa / Chưa hiểu kỹ"
  if (markedConfused) {
    return {
      ...base,
      attempts,
      correctCount: base.correctCount + 1,
      streak: 0,
      level: 'struggling',
      needsReview: true,
      confusedCount: base.confusedCount + 1,
      lastAttemptAt: now,
      nextDueAt: now,
    };
  }

  const nextStreak = base.streak + 1;
  const isMastered = nextStreak >= strictMasteryStreak;

  // Leitner spaced interval: streak 1 -> 12h, streak 2 -> 3 ngày, streak 3+ -> 7 ngày
  const intervalHours =
    nextStreak === 1 ? 12 : nextStreak === 2 ? 72 : 168;

  return {
    ...base,
    attempts,
    correctCount: base.correctCount + 1,
    streak: nextStreak,
    level: isMastered ? 'mastered' : 'learning',
    // Giữ nguyên needsReview = true nếu câu từng sai để luôn lưu trong Mục đã sai cho tới khi người dùng tự bấm bỏ
    needsReview: base.needsReview,
    lastAttemptAt: now,
    nextDueAt: now + intervalHours * 3600 * 1000,
  };
}

export interface ChapterStats {
  chapterId: ChapterId;
  total: number;
  newCount: number;
  strugglingCount: number;
  learningCount: number;
  masteredCount: number;
  /** 0..100 */
  masteryPercent: number;
  /** Độ chính xác tổng số lượt trả lời */
  accuracyPercent: number | null;
  status: 'unstarted' | 'weak' | 'in_progress' | 'strong';
}

export function getChapterStats(
  chapterId: ChapterId,
  progress: Record<string, QuestionProgress>
): ChapterStats {
  const qs = ALL_QUESTIONS.filter((q) => q.chapter === chapterId);
  let newCount = 0;
  let strugglingCount = 0;
  let learningCount = 0;
  let masteredCount = 0;
  let totalCorrect = 0;
  let totalAttempts = 0;

  for (const q of qs) {
    const p = progress[q.id];
    const lvl = getQuestionLevel(p);
    if (lvl === 'new') newCount++;
    else if (lvl === 'struggling') strugglingCount++;
    else if (lvl === 'learning') learningCount++;
    else masteredCount++;

    if (p) {
      totalCorrect += p.correctCount;
      totalAttempts += p.attempts;
    }
  }

  const total = qs.length;
  // Tính điểm thành thạo: mastered = 1.0, learning = 0.5, struggling/new = 0
  const masteryScore = total > 0 ? (masteredCount + learningCount * 0.5) / total : 0;
  const masteryPercent = Math.round(masteryScore * 100);
  const accuracyPercent =
    totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;

  let status: ChapterStats['status'] = 'in_progress';
  if (totalAttempts === 0) status = 'unstarted';
  else if (strugglingCount >= Math.max(2, Math.ceil(total * 0.2)) || (accuracyPercent !== null && accuracyPercent < 65))
    status = 'weak';
  else if (masteryPercent >= 80 && strugglingCount === 0) status = 'strong';

  return {
    chapterId,
    total,
    newCount,
    strugglingCount,
    learningCount,
    masteredCount,
    masteryPercent,
    accuracyPercent,
    status,
  };
}

export type StudyModeType =
  | 'smart_adaptive'
  | 'retry_weak'
  | 'chapter_focus'
  | 'calculation_drill'
  | 'all_unmastered';

/**
 * Chọn danh sách câu hỏi thông minh theo chế độ học:
 * - Câu hay sai / đang lấn cấn -> ưu tiên số 1
 * - Chương yếu -> xuất hiện nhiều hơn
 * - Câu đã Mastered (đúng >= 2 lần liên tiếp) -> tự động bỏ qua để không tốn thời gian ôn lại!
 */
export function buildAdaptiveStudyQueue(
  state: UserState,
  options: {
    mode: StudyModeType;
    chapterId?: ChapterId;
    maxCount?: number;
    includeMastered?: boolean;
  }
): ShuffledQuestion[] {
  const {
    mode,
    chapterId,
    maxCount = 15,
    includeMastered = false,
  } = options;

  let pool = [...ALL_QUESTIONS];

  // Lọc theo chương nếu đang học 1 chương cụ thể
  if (mode === 'chapter_focus' && chapterId) {
    pool = pool.filter((q) => q.chapter === chapterId);
  } else if (mode === 'calculation_drill') {
    pool = pool.filter((q) => q.isCalculation);
  } else if (mode === 'smart_adaptive' && !state.settings.includeMdt101InSmartStudy) {
    pool = pool.filter((q) => q.chapter !== 'ml_basics');
  }

  // Nếu là chế độ luyện câu sai -> chỉ lấy câu struggling / needsReview
  if (mode === 'retry_weak') {
    pool = pool.filter((q) => {
      const p = state.progress[q.id];
      return p && (p.level === 'struggling' || p.needsReview);
    });
  } else if (!includeMastered) {
    // Bỏ qua các câu đã Mastered (đúng liên tiếp >= 2 lần) trừ khi toàn bộ đã mastered
    const nonMastered = pool.filter(
      (q) => getQuestionLevel(state.progress[q.id]) !== 'mastered'
    );
    if (nonMastered.length > 0) {
      pool = nonMastered;
    }
  }

  // Tính điểm ưu tiên chương (chương nào yếu càng được đẩy lên đầu)
  const chapterPriority: Record<string, number> = {};
  for (const ch of CHAPTERS) {
    const st = getChapterStats(ch.id, state.progress);
    chapterPriority[ch.id] = 100 - st.masteryPercent;
  }

  const now = Date.now();
  // Chấm điểm ưu tiên từng câu hỏi + thêm nhiễu nhỏ để không nhàm chán
  const scored = pool.map((q) => {
    const p = state.progress[q.id];
    const lvl = getQuestionLevel(p);
    let score = 0;

    if (lvl === 'struggling') {
      score += 120 + (p?.wrongCount ?? 1) * 15 + (p?.confusedCount ?? 0) * 12;
    } else if (lvl === 'learning') {
      score += 65 + (p?.needsReview ? 20 : 0) + (p && p.nextDueAt <= now ? 25 : 0);
    } else if (lvl === 'new') {
      score += 55 + (q.examFocus ? 18 : 0);
    } else {
      // mastered: điểm rất thấp
      score += 5 + (p && p.nextDueAt <= now ? 15 : 0);
    }

    // Ưu tiên chương yếu hơn
    score += (chapterPriority[q.chapter] ?? 50) * 0.35;
    // Nhiễu ngẫu nhiên nhẹ để đa dạng thứ tự
    score += Math.random() * 14;

    return { q, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const selected =
    mode === 'retry_weak' ? scored.map((s) => s.q) : scored.slice(0, maxCount).map((s) => s.q);

  return selected.map((q) =>
    prepareShuffledQuestion(q, state.settings.shuffleOptions, false)
  );
}

export type ExamPreset = 'utc2_standard' | 'intensive_30' | 'weak_chapters' | 'custom';

export interface ExamConfig {
  preset: ExamPreset;
  title: string;
  questionCount: number;
  durationMinutes: number;
  chapters: ChapterId[];
  sourceFilter: 'all' | 'exam_focus' | 'slide' | 'docx';
}

/**
 * Tạo đề thi thử:
 * - 'utc2_standard': 15 câu đúng tỷ trọng đề thi IT1.231.3 ThS. Nguyễn Thiên Dương
 * - 'weak_chapters': tập trung vào các chương người dùng hay sai / chưa vững
 */
export function generateMockExam(
  config: ExamConfig,
  state: UserState
): ShuffledQuestion[] {
  let pool = ALL_QUESTIONS.filter((q) => config.chapters.includes(q.chapter));

  if (config.sourceFilter === 'exam_focus') {
    pool = pool.filter((q) => q.examFocus);
  } else if (config.sourceFilter === 'slide') {
    pool = pool.filter((q) => q.source === 'slide');
  } else if (config.sourceFilter === 'docx') {
    pool = pool.filter((q) => q.source !== 'slide');
  }

  let picked: Question[] = [];

  if (config.preset === 'utc2_standard') {
    // Đúng cấu trúc 15 câu TN của Thầy Nguyễn Thiên Dương:
    // Ch.1 (3), Ch.2 (2), Ch.3 (3), Ch.4 (2), Ch.6 (2), Ch.7 (1), Ch.9 (2) = 15 câu
    const blueprint: { ch: ChapterId; count: number }[] = [
      { ch: 'ch1', count: 3 },
      { ch: 'ch2', count: 2 },
      { ch: 'ch3', count: 3 },
      { ch: 'ch4', count: 2 },
      { ch: 'ch6', count: 2 },
      { ch: 'ch7', count: 1 },
      { ch: 'ch9', count: 2 },
    ];

    for (const slot of blueprint) {
      const chPool = shuffleArray(
        pool.filter((q) => q.chapter === slot.ch && q.examFocus)
      );
      // Ưu tiên nhẹ câu chưa mastered hoặc câu slide
      chPool.sort((a, b) => {
        const aM = getQuestionLevel(state.progress[a.id]) === 'mastered' ? 1 : 0;
        const bM = getQuestionLevel(state.progress[b.id]) === 'mastered' ? 1 : 0;
        if (aM !== bM) return aM - bM;
        return Math.random() - 0.5;
      });
      picked.push(...chPool.slice(0, slot.count));
    }
    picked = shuffleArray(picked);
  } else if (config.preset === 'weak_chapters') {
    // Ưu tiên câu struggling & chương có mastery thấp
    const scored = pool.map((q) => {
      const p = state.progress[q.id];
      const chSt = getChapterStats(q.chapter, state.progress);
      let weight = 100 - chSt.masteryPercent;
      if (p?.level === 'struggling' || p?.needsReview) weight += 80;
      else if (p?.level === 'mastered') weight -= 60;
      weight += Math.random() * 25;
      return { q, weight };
    });
    scored.sort((a, b) => b.weight - a.weight);
    picked = shuffleArray(scored.slice(0, config.questionCount).map((s) => s.q));
  } else {
    picked = shuffleArray(pool).slice(0, config.questionCount);
  }

  return picked.map((q) =>
    prepareShuffledQuestion(q, state.settings.shuffleOptions, false)
  );
}
