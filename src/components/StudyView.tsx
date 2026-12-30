import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Brain,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Flame,
  Layers,
  Play,
  RefreshCw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { ChapterId, UserState } from '../types';
import { ALL_QUESTIONS, QUESTION_MAP } from '../data';
import { CHAPTER_MAP, CHAPTERS } from '../data/chapters';
import {
  buildAdaptiveStudyQueue,
  getQuestionLevel,
  prepareShuffledQuestion,
  ShuffledQuestion,
  StudyModeType,
} from '../utils/adaptiveEngine';
import { ExplanationCard } from './ExplanationCard';

export interface StudyLaunchRequest {
  mode: StudyModeType;
  chapterId?: ChapterId;
  customQuestionIds?: string[];
  title?: string;
  nonce: number;
}

interface StepRecord {
  selectedOption: number;
  isSubmitted: boolean;
  wasConfusedMarked?: boolean;
}

interface StudyViewProps {
  state: UserState;
  launchRequest: StudyLaunchRequest | null;
  onRecordAnswer: (
    qId: string,
    isCorrect: boolean,
    markedConfused?: boolean,
    wrongOptionText?: string
  ) => void;
  onMarkNeedsReview: (qId: string) => void;
  onAddStudySeconds: (sec: number) => void;
  onOpenChapterGuide: (chapterId: string) => void;
  onGoExam: () => void;
  onGoWrongTab: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const StudyView: React.FC<StudyViewProps> = ({
  state,
  launchRequest,
  onRecordAnswer,
  onMarkNeedsReview,
  onAddStudySeconds,
  onOpenChapterGuide,
  onGoExam,
  onGoWrongTab,
}) => {
  const [queue, setQueue] = useState<ShuffledQuestion[]>([]);
  const [sessionTitle, setSessionTitle] = useState<string>('');
  const [activeMode, setActiveMode] = useState<StudyModeType | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [stepHistory, setStepHistory] = useState<Record<number, StepRecord>>({});
  const [sessionDone, setSessionDone] = useState(false);

  // Thống kê phiên hiện tại
  const [sessionStats, setSessionStats] = useState({
    firstTryCorrect: 0,
    totalAnswered: 0,
    retriedCount: 0,
    newlyMastered: 0,
  });
  const [answeredFirstTimeIds, setAnsweredFirstTimeIds] = useState<Set<string>>(
    () => new Set()
  );

  // Tùy chọn khi chọn chương thủ công
  const [pickerChapter, setPickerChapter] = useState<ChapterId>('ch1');
  const [pickerIncludeMastered, setPickerIncludeMastered] = useState(false);
  const [pickerCount, setPickerCount] = useState(15);

  const sessionStartRef = useRef<number>(Date.now());

  const weakCount = useMemo(
    () =>
      ALL_QUESTIONS.filter((q) => {
        const p = state.progress[q.id];
        return p && (p.level === 'struggling' || p.needsReview);
      }).length,
    [state.progress]
  );

  const calcCount = useMemo(
    () => ALL_QUESTIONS.filter((q) => q.isCalculation).length,
    []
  );

  const startSession = useCallback(
    (
      mode: StudyModeType,
      opts?: {
        chapterId?: ChapterId;
        customQuestionIds?: string[];
        includeMastered?: boolean;
        maxCount?: number;
        title?: string;
      }
    ) => {
      let qList: ShuffledQuestion[] = [];
      let title = opts?.title ?? '';

      if (opts?.customQuestionIds && opts.customQuestionIds.length > 0) {
        qList = opts.customQuestionIds
          .map((id) => QUESTION_MAP[id])
          .filter(Boolean)
          .map((q) =>
            prepareShuffledQuestion(q, state.settings.shuffleOptions, false)
          );
        title = title || `Luyện lại ${qList.length} câu làm sai`;
      } else {
        qList = buildAdaptiveStudyQueue(state, {
          mode,
          chapterId: opts?.chapterId,
          includeMastered: opts?.includeMastered ?? false,
          maxCount: opts?.maxCount ?? 15,
        });
        if (!title) {
          if (mode === 'smart_adaptive') title = 'Học thích ứng thông minh';
          else if (mode === 'retry_weak') title = 'Luyện câu sai đến khi hiểu';
          else if (mode === 'calculation_drill') title = 'Luyện câu tính nhanh trọng tâm';
          else if (mode === 'chapter_focus' && opts?.chapterId) {
            title = `Ôn tập ${CHAPTER_MAP[opts.chapterId]?.shortName ?? ''}: ${
              CHAPTER_MAP[opts.chapterId]?.title ?? ''
            }`;
          } else {
            title = 'Ôn tập củng cố';
          }
        }
      }

      setQueue(qList);
      setActiveMode(mode);
      setSessionTitle(title);
      setCurrentIndex(0);
      setStepHistory({});
      setSessionDone(false);
      setSessionStats({
        firstTryCorrect: 0,
        totalAnswered: 0,
        retriedCount: 0,
        newlyMastered: 0,
      });
      setAnsweredFirstTimeIds(new Set());
      sessionStartRef.current = Date.now();
    },
    [state]
  );

  // Tự động khởi chạy nếu được điều hướng từ Dashboard, WrongQuestionsView hoặc ExamView
  const lastNonceRef = useRef<number>(-1);
  useEffect(() => {
    if (launchRequest && launchRequest.nonce !== lastNonceRef.current) {
      lastNonceRef.current = launchRequest.nonce;
      startSession(launchRequest.mode, {
        chapterId: launchRequest.chapterId,
        customQuestionIds: launchRequest.customQuestionIds,
        title: launchRequest.title,
      });
    }
  }, [launchRequest, startSession]);

  const currentItem = queue[currentIndex];
  const currentStep = stepHistory[currentIndex];
  const selectedOption = currentStep?.selectedOption ?? null;
  const isSubmitted = currentStep?.isSubmitted ?? false;

  const enqueueRetryLater = useCallback(
    (item: ShuffledQuestion) => {
      const retryCopy = prepareShuffledQuestion(
        item.question,
        state.settings.shuffleOptions,
        true
      );
      setQueue((prev) => {
        const next = [...prev];
        // Chèn cách 2–3 câu (hoặc cuối hàng đợi nếu sắp hết) để tránh nhớ vẹt vị trí vừa bấm
        const insertAt = Math.min(next.length, currentIndex + 3);
        next.splice(insertAt, 0, retryCopy);
        return next;
      });
      setSessionStats((s) => ({ ...s, retriedCount: s.retriedCount + 1 }));
    },
    [currentIndex, state.settings.shuffleOptions]
  );

  const handleSelectOption = useCallback(
    (optIdx: number) => {
      if (isSubmitted || !currentItem) return;

      setStepHistory((prev) => ({
        ...prev,
        [currentIndex]: { selectedOption: optIdx, isSubmitted: true },
      }));

      const isCorrect = optIdx === currentItem.shuffledCorrectIndex;
      const qId = currentItem.question.id;
      const prevProg = state.progress[qId];
      const wasMastered = getQuestionLevel(prevProg) === 'mastered';
      const nextStreak = isCorrect ? (prevProg?.streak ?? 0) + 1 : 0;
      const becameMastered =
        !wasMastered && isCorrect && nextStreak >= state.settings.strictMasteryStreak;

      const wrongText = !isCorrect ? currentItem.shuffledOptions[optIdx] : undefined;
      onRecordAnswer(qId, isCorrect, false, wrongText);

      setSessionStats((s) => {
        const isFirst = !answeredFirstTimeIds.has(qId);
        return {
          ...s,
          totalAnswered: s.totalAnswered + 1,
          firstTryCorrect: s.firstTryCorrect + (isFirst && isCorrect ? 1 : 0),
          newlyMastered: s.newlyMastered + (becameMastered ? 1 : 0),
        };
      });
      setAnsweredFirstTimeIds((prev) => {
        const next = new Set(prev);
        next.add(qId);
        return next;
      });

      if (!isCorrect) {
        enqueueRetryLater(currentItem);
      }
    },
    [
      isSubmitted,
      currentItem,
      currentIndex,
      state.progress,
      state.settings.strictMasteryStreak,
      onRecordAnswer,
      answeredFirstTimeIds,
      enqueueRetryLater,
    ]
  );

  const handleGoBack = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1);
    }
  }, [currentIndex]);

  const handleContinue = useCallback(() => {
    if (currentIndex + 1 >= queue.length) {
      const elapsed = Math.round((Date.now() - sessionStartRef.current) / 1000);
      onAddStudySeconds(elapsed);
      setSessionDone(true);
    } else {
      setCurrentIndex((i) => i + 1);
    }
  }, [currentIndex, queue.length, onAddStudySeconds]);

  const handleMarkStillConfused = useCallback(() => {
    if (!currentItem) return;
    if (!currentStep?.wasConfusedMarked) {
      onMarkNeedsReview(currentItem.question.id);
      enqueueRetryLater(currentItem);
      setStepHistory((prev) => ({
        ...prev,
        [currentIndex]: {
          selectedOption: prev[currentIndex]?.selectedOption ?? 0,
          isSubmitted: true,
          wasConfusedMarked: true,
        },
      }));
    }
    handleContinue();
  }, [
    currentItem,
    currentStep,
    currentIndex,
    onMarkNeedsReview,
    enqueueRetryLater,
    handleContinue,
  ]);

  // Phím tắt tiện lợi: 1-4 / A-D để chọn đáp án, Enter / ArrowRight để qua câu tiếp, ArrowLeft để quay lại câu trước
  useEffect(() => {
    if (!activeMode || sessionDone || !currentItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'ArrowLeft' && currentIndex > 0) {
        e.preventDefault();
        handleGoBack();
        return;
      }
      if (!isSubmitted) {
        const keyMap: Record<string, number> = {
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
          a: 0,
          b: 1,
          c: 2,
          d: 3,
        };
        const idx = keyMap[e.key.toLowerCase()];
        if (idx !== undefined) {
          e.preventDefault();
          handleSelectOption(idx);
        }
      } else if (e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        handleContinue();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeMode,
    sessionDone,
    currentItem,
    currentIndex,
    isSubmitted,
    handleGoBack,
    handleSelectOption,
    handleContinue,
  ]);

  // ============ MÀN HÌNH CHỌN CHẾ ĐỘ HỌC ============
  if (!activeMode) {
    return (
      <div>
        <div className="section-header" style={{ marginTop: 0 }}>
          <h2 className="section-title">
            <Brain size={21} color="#4f46e5" /> Chọn chế độ Học & Củng cố kiến thức
          </h2>
        </div>

        <div className="chapter-grid" style={{ marginBottom: 20 }}>
          {/* Chế độ 1: Học Thông Minh */}
          <div className="card card-hover" style={{ borderColor: '#c7d2fe', background: '#fafaff' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-primary">
                <Sparkles size={13} /> Khuyên dùng nhất
              </span>
              <span style={{ fontSize: 12, color: '#64748b' }}>15 câu / phiên</span>
            </div>
            <h3 style={{ margin: '12px 0 6px', fontSize: 17 }}>
              Học thích ứng thông minh (Adaptive)
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: 13.5, color: '#475569' }}>
              Tự động <strong>bỏ qua câu bạn đã nắm vững</strong>, đẩy mạnh câu hay sai và các
              chương còn yếu. Sai câu nào lập tức vào <strong>Mục đã sai</strong> và quay lại sau
              2–3 câu!
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => startSession('smart_adaptive')}
            >
              <Play size={15} /> Bắt đầu phiên Học thông minh
            </button>
          </div>

          {/* Chế độ 2: Luyện Câu Sai Đến Khi Hiểu */}
          <div
            className="card card-hover"
            style={{
              borderColor: weakCount > 0 ? '#fecaca' : '#e2e8f0',
              background: weakCount > 0 ? '#fffafa' : '#ffffff',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className={`badge ${weakCount > 0 ? 'badge-danger' : 'badge-success'}`}>
                <AlertCircle size={13} /> {weakCount > 0 ? `${weakCount} câu trong Mục đã sai` : 'Sạch bóng câu sai!'}
              </span>
              <span style={{ fontSize: 12, color: '#64748b' }}>Lặp đến khi hiểu</span>
            </div>
            <h3 style={{ margin: '12px 0 6px', fontSize: 17 }}>
              Luyện câu sai đến khi hiểu (Retry Drill)
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: 13.5, color: '#475569' }}>
              Gom toàn bộ các câu bạn từng làm sai (từ lúc học & thi thử) hoặc bấm "Đoán bừa /
              Chưa hiểu kỹ". Luyện lặp đi lặp lại kèm giải thích 3 tầng cho đến khi thông suốt!
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn ${weakCount > 0 ? 'btn-danger' : 'btn-outline'}`}
                disabled={weakCount === 0}
                onClick={() => startSession('retry_weak')}
              >
                <RefreshCw size={15} />{' '}
                {weakCount > 0 ? `Luyện ngay ${weakCount} câu sai` : 'Chưa có câu sai nào'}
              </button>
              {weakCount > 0 && (
                <button
                  type="button"
                  className="btn btn-soft-danger"
                  onClick={onGoWrongTab}
                >
                  Xem Mục đã sai
                </button>
              )}
            </div>
          </div>

          {/* Chế độ 3: Luyện Câu Tính Nhanh */}
          <div className="card card-hover">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-warning">
                <Calculator size={13} /> Ăn điểm cao TN & Tự luận
              </span>
              <span style={{ fontSize: 12, color: '#64748b' }}>{calcCount} câu tính toán</span>
            </div>
            <h3 style={{ margin: '12px 0 6px', fontSize: 17 }}>
              Chuyên đề Tính nhanh (IQR, Binning, Gini, Laplace, Rough Set...)
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: 13.5, color: '#475569' }}>
              Tập trung đúng các câu bấm máy tính ăn điểm: Median/IQR/Outlier, Binning, Min-Max,
              Z-Score, Decimal, Chi-square, Confidence, CART Gini, Laplace, F1, α Tập Thô, K-Means &
              AGNES!
            </p>
            <button
              type="button"
              className="btn btn-soft-warning"
              onClick={() =>
                startSession('calculation_drill', { maxCount: calcCount })
              }
            >
              <Calculator size={15} /> Luyện trọn bộ câu tính nhanh
            </button>
          </div>

          {/* Chế độ 4: Tự chọn Chương */}
          <div className="card card-hover">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-neutral">
                <Filter size={13} /> Tùy chọn theo chương
              </span>
            </div>
            <h3 style={{ margin: '12px 0 10px', fontSize: 17 }}>
              Ôn tập chuyên sâu 1 Chương cụ thể
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
              <select
                className="input"
                value={pickerChapter}
                onChange={(e) => setPickerChapter(e.target.value as ChapterId)}
              >
                {CHAPTERS.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.shortName} — {ch.title}
                  </option>
                ))}
              </select>

              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
                <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                  Số câu:
                  <select
                    className="input"
                    style={{ padding: '4px 8px' }}
                    value={pickerCount}
                    onChange={(e) => setPickerCount(Number(e.target.value))}
                  >
                    <option value={10}>10 câu</option>
                    <option value={15}>15 câu</option>
                    <option value={25}>25 câu</option>
                    <option value={50}>Tất cả chương</option>
                  </select>
                </label>

                <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={pickerIncludeMastered}
                    onChange={(e) => setPickerIncludeMastered(e.target.checked)}
                  />
                  Ôn lại cả câu đã vững
                </label>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-outline"
              onClick={() =>
                startSession('chapter_focus', {
                  chapterId: pickerChapter,
                  includeMastered: pickerIncludeMastered,
                  maxCount: pickerCount,
                })
              }
            >
              <Layers size={15} /> Ôn chương đã chọn
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============ TRƯỜNG HỢP HÀNG ĐỢI RỖNG ============
  if (queue.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 40 }}>
        <CheckCircle2 size={46} color="#10b981" style={{ marginBottom: 12 }} />
        <h2 style={{ margin: '0 0 8px' }}>Tuyệt vời! Không còn câu nào cần ôn ở mục này</h2>
        <p style={{ color: '#475569', marginBottom: 20 }}>
          Bạn đã làm sạch toàn bộ câu sai hoặc nắm vững hết chương này rồi. Hãy thử chuyển sang
          chương khác hoặc làm đề Thi thử chuẩn 15 câu!
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setActiveMode(null)}
          >
            <ArrowLeft size={15} /> Chọn chế độ khác
          </button>
          <button type="button" className="btn btn-primary" onClick={onGoExam}>
            Làm đề Thi thử chuẩn UTC2
          </button>
        </div>
      </div>
    );
  }

  // ============ MÀN HÌNH HOÀN THÀNH PHIÊN HỌC ============
  if (sessionDone) {
    const uniqueCount = answeredFirstTimeIds.size;
    const firstAcc =
      uniqueCount > 0
        ? Math.round((sessionStats.firstTryCorrect / uniqueCount) * 100)
        : 100;

    return (
      <div className="card" style={{ maxWidth: 680, margin: '0 auto', textAlign: 'center', padding: 34 }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 20,
            background: '#ecfdf5',
            color: '#059669',
            display: 'grid',
            placeItems: 'center',
            margin: '0 auto 14px',
          }}
        >
          <Trophy size={34} />
        </div>
        <h2 style={{ margin: '0 0 6px', fontSize: 22 }}>
          Hoàn thành phiên: {sessionTitle}
        </h2>
        <p style={{ color: '#475569', margin: '0 0 22px', fontSize: 14.5 }}>
          Mọi câu làm sai trong phiên đều đã được ghi nhận và luyện lại thành công!
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 12,
            marginBottom: 24,
          }}
        >
          <div style={{ background: '#f8fafc', padding: 14, borderRadius: 12, border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#4f46e5' }}>{firstAcc}%</div>
            <div style={{ fontSize: 12, color: '#64748b' }}>Đúng ngay lần đầu</div>
          </div>
          <div style={{ background: '#ecfdf5', padding: 14, borderRadius: 12, border: '1px solid #a7f3d0' }}>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#059669' }}>
              +{sessionStats.newlyMastered}
            </div>
            <div style={{ fontSize: 12, color: '#047857' }}>Câu mới Nắm vững</div>
          </div>
          <div style={{ background: '#fffbeb', padding: 14, borderRadius: 12, border: '1px solid #fde68a' }}>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#d97706' }}>
              {sessionStats.retriedCount}
            </div>
            <div style={{ fontSize: 12, color: '#b45309' }}>Lượt làm lại câu sai</div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => startSession('smart_adaptive')}
          >
            <Play size={15} /> Học tiếp phiên mới
          </button>
          {weakCount > 0 && (
            <button
              type="button"
              className="btn btn-soft-danger"
              onClick={onGoWrongTab}
            >
              <AlertCircle size={15} /> Xem Mục đã sai ({weakCount})
            </button>
          )}
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setActiveMode(null)}
          >
            Về menu chế độ học
          </button>
          <button type="button" className="btn btn-soft-primary" onClick={onGoExam}>
            Thi thử kiểm tra ngay
          </button>
        </div>
      </div>
    );
  }

  // ============ ĐANG LÀM CÂU HỎI ============
  const q = currentItem.question;
  const chMeta = CHAPTER_MAP[q.chapter];
  const progressObj = state.progress[q.id];
  const isCorrect = selectedOption === currentItem.shuffledCorrectIndex;
  const progressPct = Math.round(((currentIndex + (isSubmitted ? 1 : 0)) / queue.length) * 100);
  const canJumpForward =
    isSubmitted || stepHistory[currentIndex + 1] !== undefined;

  return (
    <div style={{ maxWidth: 840, margin: '0 auto' }}>
      {/* HEADER BAR */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 14,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              const elapsed = Math.round((Date.now() - sessionStartRef.current) / 1000);
              onAddStudySeconds(elapsed);
              setActiveMode(null);
            }}
          >
            <ArrowLeft size={14} /> Thoát phiên
          </button>
          <span style={{ fontWeight: 700, fontSize: 14.5, color: '#0f172a' }}>
            {sessionTitle}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, flexWrap: 'wrap' }}>
          <span className="badge badge-neutral">
            Câu {currentIndex + 1} / {queue.length}
          </span>
          {weakCount > 0 && (
            <button
              type="button"
              className="btn btn-soft-danger btn-sm"
              style={{ padding: '3px 10px', fontSize: 12, borderRadius: 999 }}
              onClick={onGoWrongTab}
              title="Mở Mục đã sai để xem lại tất cả các câu đã sai"
            >
              <AlertCircle size={12} /> Mục đã sai ({weakCount})
            </button>
          )}
          {sessionStats.newlyMastered > 0 && (
            <span className="badge badge-success">
              <Flame size={12} /> Vững +{sessionStats.newlyMastered}
            </span>
          )}
        </div>
      </div>

      {/* PROGRESS BAR */}
      <div className="progress-track" style={{ marginBottom: 18 }}>
        <div
          className="progress-fill"
          style={{ width: `${progressPct}%`, background: '#4f46e5' }}
        />
      </div>

      {/* QUESTION CARD */}
      <div className="card question-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span
            className="badge"
            style={{
              background: `${chMeta?.color ?? '#4f46e5'}18`,
              color: chMeta?.color ?? '#4f46e5',
            }}
          >
            {chMeta?.shortName}
          </span>

          <span className="badge badge-neutral">
            {q.source === 'slide'
              ? 'Slide Trọng tâm'
              : q.source === 'docx_utc'
              ? 'File Word UTC'
              : 'File Word MĐT101'}
          </span>

          {q.isCalculation && (
            <span className="badge badge-warning">
              <Calculator size={12} /> Tính nhanh
            </span>
          )}

          {currentItem.isRetryInSession && (
            <span className="badge badge-danger">
              <RefreshCw size={12} /> Làm lại trong phiên (Đáp án đã xáo trộn!)
            </span>
          )}

          {progressObj && progressObj.streak > 0 && !isSubmitted && (
            <span className="badge badge-success" style={{ marginLeft: 'auto' }}>
              Chuỗi đúng: {progressObj.streak}/{state.settings.strictMasteryStreak}
            </span>
          )}
        </div>

        <div className="question-text">{q.question}</div>

        <div className="options-list">
          {currentItem.shuffledOptions.map((optText, idx) => {
            let stateClass = '';
            if (isSubmitted) {
              if (idx === currentItem.shuffledCorrectIndex) stateClass = 'correct';
              else if (idx === selectedOption) stateClass = 'wrong';
            } else if (idx === selectedOption) {
              stateClass = 'selected';
            }

            return (
              <button
                key={idx}
                type="button"
                className={`option-btn ${stateClass}`}
                disabled={isSubmitted}
                onClick={() => handleSelectOption(idx)}
              >
                <span className="option-letter">{OPTION_LETTERS[idx]}</span>
                <span style={{ flex: 1, paddingTop: 2 }}>{optText}</span>
              </button>
            );
          })}
        </div>

        {/* THANH ĐIỀU HƯỚNG BACK / NEXT (LUÔN HIỂN THỊ ĐỂ LỠ BẤM QUA VẪN BACK LẠI ĐƯỢC) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginTop: 16,
            paddingTop: 14,
            borderTop: '1px solid #f1f5f9',
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={currentIndex === 0}
            onClick={handleGoBack}
            title="Quay lại câu trước (phím mũi tên Trái ←)"
          >
            <ChevronLeft size={16} /> Câu trước (←)
          </button>

          <span className="kbd-hint" style={{ fontSize: 12.5, color: '#94a3b8' }}>
            {!isSubmitted
              ? 'Phím 1–4 hoặc A–D chọn nhanh • ← quay lại câu trước'
              : '← xem lại câu trước • Enter / → qua câu tiếp'}
          </span>

          <button
            type="button"
            className="btn btn-soft-primary btn-sm"
            disabled={!canJumpForward}
            onClick={handleContinue}
            title="Sang câu tiếp theo (Enter hoặc mũi tên Phải →)"
          >
            {currentIndex + 1 >= queue.length ? 'Hoàn thành phiên' : 'Câu tiếp (→)'}{' '}
            <ChevronRight size={16} />
          </button>
        </div>

        {isSubmitted && (
          <ExplanationCard
            question={q}
            isCorrect={isCorrect}
            willRetryInSession={!isCorrect}
            newStreak={progressObj?.streak ?? 0}
            strictMasteryStreak={state.settings.strictMasteryStreak}
            onContinue={handleContinue}
            onMarkStillConfused={handleMarkStillConfused}
            onOpenChapterGuide={onOpenChapterGuide}
          />
        )}
      </div>
    </div>
  );
};
