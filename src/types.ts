export type ChapterId =
  | 'ch1'
  | 'ch2'
  | 'ch3'
  | 'ch4'
  | 'ch6'
  | 'ch7'
  | 'ch9'
  | 'ml_basics';

export type QuestionSource = 'slide' | 'docx_utc' | 'docx_mdt101';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface ExplanationLayers {
  /** Level 1: Giải thích ngắn gọn, chốt đúng ý cốt lõi & công thức */
  core: string;
  /** Level 2: Giải thích sâu hơn, từng bước, ví dụ thực tế / phép so sánh dễ hiểu */
  deep: string;
  /** Level 3: Bẫy hay nhầm & Mẹo nhớ nhanh đi thi */
  trapAndTip: string;
  /** Đối chiếu chính xác Slide / Tài liệu gốc */
  reference: string;
}

export interface Question {
  id: string;
  chapter: ChapterId;
  source: QuestionSource;
  difficulty: Difficulty;
  /** Trọng tâm đề thi của ThS. Nguyễn Thiên Dương (true = nằm chắc trong phạm vi thi) */
  examFocus: boolean;
  /** Câu có tính toán nhanh hay không */
  isCalculation?: boolean;
  question: string;
  options: [string, string, string, string];
  /** Index 0..3 trong mảng options gốc (luôn được xáo trộn khi hiển thị) */
  correctIndex: number;
  explanation: ExplanationLayers;
  tags: string[];
}

export interface ChapterMeta {
  id: ChapterId;
  shortName: string;
  title: string;
  examWeight: string;
  examMcqCount: number;
  essayProbability: string;
  scopeNote: string;
  color: string;
}

export type MasteryLevel = 'new' | 'struggling' | 'learning' | 'mastered';

export interface QuestionProgress {
  questionId: string;
  attempts: number;
  correctCount: number;
  wrongCount: number;
  /** Chuỗi trả lời đúng liên tiếp hiện tại (reset về 0 nếu sai hoặc bấm 'Chưa hiểu') */
  streak: number;
  /** Mức độ thành thạo: >=2 đúng liên tiếp & đã bấm hiểu -> mastered */
  level: MasteryLevel;
  /** Điểm ưu tiên ôn lại (càng cao càng cần xuất hiện sớm) */
  needsReview: boolean;
  /** Số lần người dùng bấm "Giải thích thêm / Vẫn chưa hiểu" */
  confusedCount: number;
  /** Nội dung đáp án sai gần nhất người dùng đã chọn (để xem lại trong Mục đã sai) */
  lastWrongOptionText?: string;
  lastAttemptAt: number;
  nextDueAt: number;
}

export interface ExamRecord {
  id: string;
  mode: string;
  date: number;
  totalQuestions: number;
  correctAnswers: number;
  durationSec: number;
  chapterBreakdown: Record<string, { total: number; correct: number }>;
  wrongQuestionIds: string[];
}

export interface UserState {
  progress: Record<string, QuestionProgress>;
  examHistory: ExamRecord[];
  totalStudySeconds: number;
  dailyStreak: number;
  lastStudyDate: string;
  settings: {
    shuffleOptions: boolean;
    strictMasteryStreak: number; // Mặc định 2 lần đúng liên tiếp = Đã nắm vững
    includeMdt101InSmartStudy: boolean; // Có trộn bộ MĐT101 cơ bản vào học thông minh không
  };
}

export type AppTab = 'dashboard' | 'study' | 'wrong' | 'exam' | 'guide';
