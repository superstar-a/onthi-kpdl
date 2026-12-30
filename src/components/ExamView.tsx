import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Flag,
  History,
  Play,
  RefreshCw,
  Send,
  Sliders,
  Target,
  XCircle,
} from 'lucide-react';
import { ChapterId, ExamRecord, UserState } from '../types';
import { CHAPTER_MAP, CHAPTERS } from '../data/chapters';
import {
  ExamConfig,
  ExamPreset,
  generateMockExam,
  ShuffledQuestion,
} from '../utils/adaptiveEngine';
import { ExplanationCard } from './ExplanationCard';

interface ExamViewProps {
  state: UserState;
  onRecordExamResult: (
    exam: ExamRecord,
    answersMap: Record<string, { isCorrect: boolean; wrongOptionText?: string }>
  ) => void;
  onPracticeWrongQuestions: (questionIds: string[], title: string) => void;
  onOpenChapterGuide: (chapterId: string) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const EXAM_CHAPTERS_DEFAULT: ChapterId[] = [
  'ch1',
  'ch2',
  'ch3',
  'ch4',
  'ch6',
  'ch7',
  'ch9',
];

function formatTime(sec: number): string {
  const m = Math.floor(Math.max(0, sec) / 60);
  const s = Math.max(0, sec) % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ExamView: React.FC<ExamViewProps> = ({
  state,
  onRecordExamResult,
  onPracticeWrongQuestions,
  onOpenChapterGuide,
}) => {
  const [phase, setPhase] = useState<'setup' | 'running' | 'result'>('setup');
  const [examQuestions, setExamQuestions] = useState<ShuffledQuestion[]>([]);
  const [examTitle, setExamTitle] = useState('');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flagged, setFlagged] = useState<Set<number>>(() => new Set());
  const [secondsLeft, setSecondsLeft] = useState(20 * 60);
  const [totalDurationSec, setTotalDurationSec] = useState(20 * 60);
  const [lastResult, setLastResult] = useState<ExamRecord | null>(null);
  const [expandedReviewIds, setExpandedReviewIds] = useState<Set<string>>(
    () => new Set()
  );
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('wrong');

  // Cấu hình tùy chọn
  const [customChapters, setCustomChapters] = useState<ChapterId[]>(
    EXAM_CHAPTERS_DEFAULT
  );
  const [customCount, setCustomCount] = useState(20);
  const [customMinutes, setCustomMinutes] = useState(25);
  const [customSource, setCustomSource] = useState<ExamConfig['sourceFilter']>('all');

  const startExam = (preset: ExamPreset) => {
    let config: ExamConfig;
    if (preset === 'utc2_standard') {
      config = {
        preset,
        title: 'Đề thi thử chuẩn UTC2 (15 câu — IT1.231.3)',
        questionCount: 15,
        durationMinutes: 20,
        chapters: EXAM_CHAPTERS_DEFAULT,
        sourceFilter: 'exam_focus',
      };
    } else if (preset === 'weak_chapters') {
      config = {
        preset,
        title: 'Đề thi kiểm tra phần yếu (15 câu)',
        questionCount: 15,
        durationMinutes: 20,
        chapters: EXAM_CHAPTERS_DEFAULT,
        sourceFilter: 'all',
      };
    } else if (preset === 'intensive_30') {
      config = {
        preset,
        title: 'Đề tổng lực 7 chương (30 câu)',
        questionCount: 30,
        durationMinutes: 35,
        chapters: EXAM_CHAPTERS_DEFAULT,
        sourceFilter: 'all',
      };
    } else {
      config = {
        preset: 'custom',
        title: `Đề tùy chọn (${customCount} câu)`,
        questionCount: customCount,
        durationMinutes: customMinutes,
        chapters:
          customChapters.length > 0 ? customChapters : EXAM_CHAPTERS_DEFAULT,
        sourceFilter: customSource,
      };
    }

    const qs = generateMockExam(config, state);
    if (qs.length === 0) {
      window.alert('Không đủ câu hỏi với bộ lọc hiện tại. Hãy chọn thêm chương!');
      return;
    }

    setExamQuestions(qs);
    setExamTitle(config.title);
    setCurrentIdx(0);
    setAnswers({});
    setFlagged(new Set());
    const durSec = config.durationMinutes * 60;
    setTotalDurationSec(durSec);
    setSecondsLeft(durSec);
    setLastResult(null);
    setExpandedReviewIds(new Set());
    setPhase('running');
  };

  const handleSubmitExam = useCallback(() => {
    let correct = 0;
    const chapterBreakdown: Record<string, { total: number; correct: number }> = {};
    const wrongIds: string[] = [];
    const answersMap: Record<
      string,
      { isCorrect: boolean; wrongOptionText?: string }
    > = {};

    examQuestions.forEach((item, idx) => {
      const picked = answers[idx];
      const isRight = picked === item.shuffledCorrectIndex;
      const ch = item.question.chapter;
      if (!chapterBreakdown[ch]) chapterBreakdown[ch] = { total: 0, correct: 0 };
      chapterBreakdown[ch].total += 1;
      if (isRight) {
        correct += 1;
        chapterBreakdown[ch].correct += 1;
      } else {
        wrongIds.push(item.question.id);
      }
      answersMap[item.question.id] = {
        isCorrect: isRight,
        wrongOptionText:
          !isRight && picked !== undefined
            ? item.shuffledOptions[picked]
            : undefined,
      };
    });

    const elapsed = Math.max(1, totalDurationSec - secondsLeft);
    const examId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `exam-${Date.now()}`;
    const record: ExamRecord = {
      id: examId,
      mode: examTitle,
      date: Date.now(),
      totalQuestions: examQuestions.length,
      correctAnswers: correct,
      durationSec: elapsed,
      chapterBreakdown,
      wrongQuestionIds: wrongIds,
    };

    onRecordExamResult(record, answersMap);
    setLastResult(record);
    // Tự động mở sẵn giải thích cho câu sai đầu tiên nếu có
    setExpandedReviewIds(new Set(wrongIds.slice(0, 2)));
    setReviewFilter(wrongIds.length > 0 ? 'wrong' : 'all');
    setPhase('result');
  }, [
    examQuestions,
    answers,
    totalDurationSec,
    secondsLeft,
    examTitle,
    onRecordExamResult,
  ]);

  // Countdown timer
  useEffect(() => {
    if (phase !== 'running') return;
    if (secondsLeft <= 0) {
      handleSubmitExam();
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, secondsLeft, handleSubmitExam]);

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);

  // ==================== SETUP PHASE ====================
  if (phase === 'setup') {
    return (
      <div>
        <div className="section-header" style={{ marginTop: 0 }}>
          <h2 className="section-title">
            <ClipboardCheck size={21} color="#4f46e5" /> Phòng Thi Thử Trắc Nghiệm
          </h2>
        </div>

        <div className="chapter-grid" style={{ marginBottom: 20 }}>
          {/* Preset 1: Đề chuẩn UTC2 */}
          <div className="card card-hover" style={{ borderColor: '#c7d2fe', background: '#fafaff' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-primary">Chuẩn đề Thầy Dương</span>
              <span className="badge badge-neutral">
                <Clock size={12} /> 20 phút
              </span>
            </div>
            <h3 style={{ margin: '12px 0 6px', fontSize: 17 }}>
              Đề thi thử chuẩn UTC2 (15 câu Trắc nghiệm)
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#475569' }}>
              Phân bổ <strong>đúng tỷ trọng đề thi thật IT1.231.3</strong>: Ch.1 (3 câu), Ch.2 (2),
              Ch.3 (3), Ch.4 (2), Ch.6 (2), Ch.7 (1), Ch.9 (2). Đủ cả lý thuyết & tính nhanh!
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => startExam('utc2_standard')}
            >
              <Play size={15} /> Bắt đầu thi đề chuẩn 15 câu
            </button>
          </div>

          {/* Preset 2: Đề luyện chương yếu */}
          <div className="card card-hover" style={{ borderColor: '#fde68a', background: '#fffdf7' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-warning">
                <Target size={12} /> Thích ứng điểm yếu
              </span>
              <span className="badge badge-neutral">
                <Clock size={12} /> 20 phút
              </span>
            </div>
            <h3 style={{ margin: '12px 0 6px', fontSize: 17 }}>
              Đề đánh trúng phần yếu (15 câu)
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#475569' }}>
              Hệ thống tự bốc nhiều câu hơn từ các chương bạn còn yếu hoặc hay sai, bỏ bớt câu bạn
              đã nắm vững để kiểm tra xem lỗ hổng đã được vá chưa!
            </p>
            <button
              type="button"
              className="btn btn-soft-warning"
              onClick={() => startExam('weak_chapters')}
            >
              <Play size={15} /> Thi kiểm tra phần yếu
            </button>
          </div>

          {/* Preset 3: Đề tổng lực 30 câu */}
          <div className="card card-hover">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-success">Quét toàn diện</span>
              <span className="badge badge-neutral">
                <Clock size={12} /> 35 phút
              </span>
            </div>
            <h3 style={{ margin: '12px 0 6px', fontSize: 17 }}>
              Đề tổng lực 7 chương (30 câu)
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#475569' }}>
              Kiểm tra sức bền và độ phủ kiến thức toàn diện trước ngày thi chính thức. Kết hợp câu
              Slide trọng tâm và ngân hàng UTC.
            </p>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => startExam('intensive_30')}
            >
              <Play size={15} /> Thi đề tổng lực 30 câu
            </button>
          </div>

          {/* Preset 4: Tùy chọn */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
              <Sliders size={16} color="#4f46e5" />
              <strong style={{ fontSize: 16 }}>Tự tạo đề tùy chọn</strong>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
              {CHAPTERS.map((ch) => {
                const active = customChapters.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    className={`btn btn-sm ${active ? 'btn-soft-primary' : 'btn-outline'}`}
                    style={{ padding: '4px 10px', fontSize: 12 }}
                    onClick={() =>
                      setCustomChapters((prev) =>
                        prev.includes(ch.id)
                          ? prev.filter((id) => id !== ch.id)
                          : [...prev, ch.id]
                      )
                    }
                  >
                    {ch.shortName}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
              <label style={{ fontSize: 12.5 }}>
                Số câu:{' '}
                <select
                  className="input"
                  style={{ padding: '4px 8px' }}
                  value={customCount}
                  onChange={(e) => setCustomCount(Number(e.target.value))}
                >
                  <option value={10}>10</option>
                  <option value={15}>15</option>
                  <option value={20}>20</option>
                  <option value={30}>30</option>
                  <option value={45}>45</option>
                </select>
              </label>

              <label style={{ fontSize: 12.5 }}>
                Thời gian:{' '}
                <select
                  className="input"
                  style={{ padding: '4px 8px' }}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(Number(e.target.value))}
                >
                  <option value={10}>10 phút</option>
                  <option value={15}>15 phút</option>
                  <option value={20}>20 phút</option>
                  <option value={30}>30 phút</option>
                  <option value={45}>45 phút</option>
                </select>
              </label>

              <label style={{ fontSize: 12.5 }}>
                Nguồn:{' '}
                <select
                  className="input"
                  style={{ padding: '4px 8px' }}
                  value={customSource}
                  onChange={(e) =>
                    setCustomSource(e.target.value as ExamConfig['sourceFilter'])
                  }
                >
                  <option value="all">Tất cả</option>
                  <option value="exam_focus">Chỉ trọng tâm thi</option>
                  <option value="slide">Chỉ từ 7 Slide</option>
                  <option value="docx">Chỉ từ File Word</option>
                </select>
              </label>
            </div>

            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => startExam('custom')}
            >
              <Play size={14} /> Tạo & Bắt đầu đề tùy chọn
            </button>
          </div>
        </div>

        {/* LỊCH SỬ THI THỬ */}
        {state.examHistory.length > 0 && (
          <div className="card">
            <h3 className="section-title" style={{ marginBottom: 14 }}>
              <History size={18} color="#4f46e5" /> Lịch sử các lần thi thử gần đây
            </h3>
            <div style={{ overflowX: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: 13.5,
                }}
              >
                <thead>
                  <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b' }}>
                    <th style={{ padding: '8px 10px' }}>Đề thi</th>
                    <th style={{ padding: '8px 10px' }}>Kết quả</th>
                    <th style={{ padding: '8px 10px' }}>Điểm hệ 10</th>
                    <th style={{ padding: '8px 10px' }}>Thời gian</th>
                    <th style={{ padding: '8px 10px' }}>Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {state.examHistory.map((ex) => {
                    const score10 = (
                      (ex.correctAnswers / Math.max(1, ex.totalQuestions)) *
                      10
                    ).toFixed(1);
                    return (
                      <tr key={ex.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '10px' }}>
                          <div style={{ fontWeight: 600 }}>{ex.mode}</div>
                          <div style={{ fontSize: 12, color: '#94a3b8' }}>
                            {new Date(ex.date).toLocaleString('vi-VN')}
                          </div>
                        </td>
                        <td style={{ padding: '10px', fontWeight: 700 }}>
                          {ex.correctAnswers} / {ex.totalQuestions}
                        </td>
                        <td style={{ padding: '10px' }}>
                          <span
                            className={`badge ${
                              Number(score10) >= 8
                                ? 'badge-success'
                                : Number(score10) >= 5
                                ? 'badge-warning'
                                : 'badge-danger'
                            }`}
                          >
                            {score10} / 10
                          </span>
                        </td>
                        <td style={{ padding: '10px', color: '#475569' }}>
                          {formatTime(ex.durationSec)}
                        </td>
                        <td style={{ padding: '10px' }}>
                          {ex.wrongQuestionIds.length > 0 ? (
                            <button
                              type="button"
                              className="btn btn-soft-danger btn-sm"
                              onClick={() =>
                                onPracticeWrongQuestions(
                                  ex.wrongQuestionIds,
                                  `Luyện lại ${ex.wrongQuestionIds.length} câu sai từ đề thi`
                                )
                              }
                            >
                              <RefreshCw size={13} /> Ôn {ex.wrongQuestionIds.length} câu sai
                            </button>
                          ) : (
                            <span className="badge badge-success">Hoàn hảo!</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== RUNNING PHASE ====================
  if (phase === 'running') {
    const item = examQuestions[currentIdx];
    const chMeta = CHAPTER_MAP[item.question.chapter];
    const isUrgent = secondsLeft < 120;

    return (
      <div>
        <div
          className="card"
          style={{
            padding: '14px 20px',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontWeight: 800, fontSize: 15 }}>{examTitle}</div>
            <div style={{ fontSize: 12.5, color: '#64748b' }}>
              Đã trả lời: <strong>{answeredCount}</strong> / {examQuestions.length} câu
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 14px',
                borderRadius: 10,
                fontWeight: 800,
                fontFamily: 'var(--font-mono)',
                fontSize: 16,
                background: isUrgent ? '#fef2f2' : '#eef2ff',
                color: isUrgent ? '#dc2626' : '#4f46e5',
              }}
            >
              <Clock size={16} /> {formatTime(secondsLeft)}
            </div>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                const unanswered = examQuestions.length - answeredCount;
                const msg =
                  unanswered > 0
                    ? `Bạn còn ${unanswered} câu chưa chọn đáp án. Bạn vẫn muốn nộp bài ngay?`
                    : 'Bạn đã làm hết các câu. Xác nhận nộp bài và chấm điểm?';
                if (window.confirm(msg)) {
                  handleSubmitExam();
                }
              }}
            >
              <Send size={14} /> Nộp bài
            </button>
          </div>
        </div>

        <div className="exam-layout">
          {/* CÂU HỎI HIỆN TẠI */}
          <div className="card" style={{ padding: 24 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="badge badge-primary">
                  Câu {currentIdx + 1} / {examQuestions.length}
                </span>
                <span
                  className="badge"
                  style={{
                    background: `${chMeta?.color ?? '#4f46e5'}18`,
                    color: chMeta?.color ?? '#4f46e5',
                  }}
                >
                  {chMeta?.shortName}
                </span>
              </div>

              <button
                type="button"
                className={`btn btn-sm ${
                  flagged.has(currentIdx) ? 'btn-soft-warning' : 'btn-ghost'
                }`}
                onClick={() =>
                  setFlagged((prev) => {
                    const next = new Set(prev);
                    if (next.has(currentIdx)) next.delete(currentIdx);
                    else next.add(currentIdx);
                    return next;
                  })
                }
              >
                <Flag size={14} />{' '}
                {flagged.has(currentIdx) ? 'Đã đánh dấu xem lại' : 'Đánh dấu xem lại'}
              </button>
            </div>

            <div className="question-text">{item.question.question}</div>

            <div className="options-list">
              {item.shuffledOptions.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`option-btn ${answers[currentIdx] === idx ? 'selected' : ''}`}
                  onClick={() =>
                    setAnswers((prev) => ({ ...prev, [currentIdx]: idx }))
                  }
                >
                  <span className="option-letter">{OPTION_LETTERS[idx]}</span>
                  <span style={{ flex: 1, paddingTop: 2 }}>{opt}</span>
                </button>
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginTop: 22,
                paddingTop: 16,
                borderTop: '1px solid #f1f5f9',
              }}
            >
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft size={16} /> Câu trước
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={currentIdx === examQuestions.length - 1}
                onClick={() =>
                  setCurrentIdx((i) => Math.min(examQuestions.length - 1, i + 1))
                }
              >
                Câu tiếp <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* BẢNG ĐIỀU HƯỚNG CÂU HỎI */}
          <div className="card" style={{ position: 'sticky', top: 82 }}>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>
              Danh sách câu hỏi
            </div>
            <div className="q-nav-grid">
              {examQuestions.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  className={`q-nav-cell ${i === currentIdx ? 'current' : ''} ${
                    answers[i] !== undefined ? 'answered' : ''
                  } ${flagged.has(i) ? 'flagged' : ''}`}
                  onClick={() => setCurrentIdx(i)}
                >
                  {i + 1}
                </button>
              ))}
            </div>

            <div
              style={{
                marginTop: 14,
                fontSize: 12,
                color: '#64748b',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div>• Ô tím nhạt: Đã chọn đáp án</div>
              <div>• Chấm cam góc phải: Đánh dấu xem lại</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== RESULT PHASE ====================
  if (!lastResult) return null;
  const pct = Math.round(
    (lastResult.correctAnswers / Math.max(1, lastResult.totalQuestions)) * 100
  );
  const score10 = (
    (lastResult.correctAnswers / Math.max(1, lastResult.totalQuestions)) *
    10
  ).toFixed(1);

  return (
    <div>
      {/* SUMMARY CARD */}
      <div className="card" style={{ padding: 26, marginBottom: 18 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 20,
          }}
        >
          <div>
            <div className="badge badge-primary" style={{ marginBottom: 8 }}>
              <Award size={13} /> Kết quả bài thi thử
            </div>
            <h2 style={{ margin: '0 0 6px', fontSize: 22 }}>{lastResult.mode}</h2>
            <p style={{ margin: 0, color: '#475569', fontSize: 14 }}>
              Đúng{' '}
              <strong>
                {lastResult.correctAnswers} / {lastResult.totalQuestions}
              </strong>{' '}
              câu ({pct}%) • Thời gian làm bài: <strong>{formatTime(lastResult.durationSec)}</strong>
            </p>
          </div>

          <div
            style={{
              textAlign: 'center',
              padding: '14px 26px',
              borderRadius: 16,
              background:
                pct >= 80 ? '#ecfdf5' : pct >= 55 ? '#fffbeb' : '#fef2f2',
              border: `1.5px solid ${
                pct >= 80 ? '#a7f3d0' : pct >= 55 ? '#fde68a' : '#fecaca'
              }`,
            }}
          >
            <div
              style={{
                fontSize: 34,
                fontWeight: 800,
                lineHeight: 1.1,
                color:
                  pct >= 80 ? '#059669' : pct >= 55 ? '#d97706' : '#dc2626',
              }}
            >
              {score10} / 10
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#475569', marginTop: 4 }}>
              {pct >= 85
                ? 'Xuất sắc! Rất sẵn sàng thi thật'
                : pct >= 70
                ? 'Khá tốt! Vá nốt các câu sai là ổn áp'
                : 'Cần luyện lại ngay các chương yếu bên dưới!'}
            </div>
          </div>
        </div>

        {/* ACTION BAR */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 20 }}>
          {lastResult.wrongQuestionIds.length > 0 && (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() =>
                onPracticeWrongQuestions(
                  lastResult.wrongQuestionIds,
                  `Luyện lại ${lastResult.wrongQuestionIds.length} câu sai của đề thi`
                )
              }
            >
              <RefreshCw size={15} /> Luyện ngay {lastResult.wrongQuestionIds.length} câu làm sai
              đến khi hiểu!
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => startExam('utc2_standard')}
          >
            <Play size={15} /> Làm đề chuẩn mới
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setPhase('setup')}
          >
            Về menu phòng thi
          </button>
        </div>
      </div>

      {/* PHÂN TÍCH THEO TỪNG CHƯƠNG */}
      <div className="card" style={{ marginBottom: 18 }}>
        <h3 className="section-title" style={{ marginBottom: 14 }}>
          <Target size={18} color="#4f46e5" /> Phân tích điểm mạnh / điểm yếu theo từng Chương
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
          {Object.entries(lastResult.chapterBreakdown).map(([chId, st]) => {
            const meta = CHAPTER_MAP[chId];
            const chPct = Math.round((st.correct / Math.max(1, st.total)) * 100);
            const isStrong = chPct === 100;
            const isWeak = chPct < 70;
            return (
              <div
                key={chId}
                style={{
                  padding: 14,
                  borderRadius: 12,
                  border: '1px solid #e2e8f0',
                  background: isStrong
                    ? '#f0fdf9'
                    : isWeak
                    ? '#fff8f8'
                    : '#f8fafc',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <strong style={{ fontSize: 13.5 }}>{meta?.shortName}</strong>
                  <span
                    className={`badge ${
                      isStrong
                        ? 'badge-success'
                        : isWeak
                        ? 'badge-danger'
                        : 'badge-warning'
                    }`}
                  >
                    {st.correct}/{st.total} ({chPct}%)
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>
                  {isStrong
                    ? 'Vững phần này — không cần tốn nhiều thời gian ôn lại!'
                    : isWeak
                    ? 'Đang hổng phần này — hệ thống đã tự động đưa câu sai vào hàng đợi ôn lại.'
                    : 'Gần vững — xem lại câu bị nhầm.'}
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${chPct}%`,
                      background: isStrong
                        ? '#10b981'
                        : isWeak
                        ? '#ef4444'
                        : '#f59e0b',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* XEM LẠI CHI TIẾT TỪNG CÂU + GIẢI THÍCH 3 TẦNG */}
      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <h3 className="section-title">Chi tiết bài làm & Giải thích 3 tầng</h3>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`btn btn-sm ${
                reviewFilter === 'wrong' ? 'btn-soft-danger' : 'btn-outline'
              }`}
              onClick={() => setReviewFilter('wrong')}
            >
              Chỉ xem câu sai ({lastResult.wrongQuestionIds.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${
                reviewFilter === 'all' ? 'btn-soft-primary' : 'btn-outline'
              }`}
              onClick={() => setReviewFilter('all')}
            >
              Xem tất cả ({examQuestions.length})
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {examQuestions.map((item, idx) => {
            const picked = answers[idx];
            const isRight = picked === item.shuffledCorrectIndex;
            if (reviewFilter === 'wrong' && isRight) return null;

            const isOpen = expandedReviewIds.has(item.question.id);
            const chMeta = CHAPTER_MAP[item.question.chapter];

            return (
              <div
                key={`${item.question.id}-${idx}`}
                style={{
                  border: `1.5px solid ${isRight ? '#d1fae5' : '#fecaca'}`,
                  borderRadius: 12,
                  padding: 16,
                  background: 'white',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 12,
                    cursor: 'pointer',
                  }}
                  onClick={() =>
                    setExpandedReviewIds((prev) => {
                      const next = new Set(prev);
                      if (next.has(item.question.id)) next.delete(item.question.id);
                      else next.add(item.question.id);
                      return next;
                    })
                  }
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      {isRight ? (
                        <CheckCircle2 size={18} color="#059669" />
                      ) : (
                        <XCircle size={18} color="#dc2626" />
                      )}
                      <strong style={{ fontSize: 13.5 }}>Câu {idx + 1}</strong>
                      <span className="badge badge-neutral" style={{ fontSize: 11.5 }}>
                        {chMeta?.shortName}
                      </span>
                      {picked === undefined && (
                        <span className="badge badge-danger" style={{ fontSize: 11.5 }}>
                          <AlertCircle size={11} /> Bỏ trống
                        </span>
                      )}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>
                      {item.question.question}
                    </div>
                    <div style={{ fontSize: 13, marginTop: 6, color: '#475569' }}>
                      {!isRight && picked !== undefined && (
                        <div style={{ color: '#dc2626' }}>
                          • Bạn chọn: <strong>{OPTION_LETTERS[picked]}.</strong>{' '}
                          {item.shuffledOptions[picked]}
                        </div>
                      )}
                      <div style={{ color: '#059669' }}>
                        • Đáp án đúng:{' '}
                        <strong>{OPTION_LETTERS[item.shuffledCorrectIndex]}.</strong>{' '}
                        {item.shuffledOptions[item.shuffledCorrectIndex]}
                      </div>
                    </div>
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm">
                    {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </div>

                {isOpen && (
                  <ExplanationCard
                    question={item.question}
                    isCorrect={isRight}
                    reviewOnly
                    onOpenChapterGuide={onOpenChapterGuide}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
