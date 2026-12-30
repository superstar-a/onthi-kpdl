import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Play,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react';
import { ChapterId, UserState } from '../types';
import { ALL_QUESTIONS } from '../data';
import { CHAPTER_MAP, CHAPTERS } from '../data/chapters';
import { ExplanationCard } from './ExplanationCard';

interface WrongQuestionsViewProps {
  state: UserState;
  onPracticeQuestions: (questionIds: string[], title: string) => void;
  onMarkCleared: (questionId: string) => void;
  onOpenChapterGuide: (chapterId: string) => void;
  onStartSmartStudy: () => void;
}

export const WrongQuestionsView: React.FC<WrongQuestionsViewProps> = ({
  state,
  onPracticeQuestions,
  onMarkCleared,
  onOpenChapterGuide,
  onStartSmartStudy,
}) => {
  const [filterChapter, setFilterChapter] = useState<'all' | ChapterId>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'unfixed' | 'fixed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  const wrongItems = useMemo(() => {
    return ALL_QUESTIONS.map((q) => ({
      question: q,
      progress: state.progress[q.id],
    }))
      .filter(
        (item) =>
          item.progress &&
          (item.progress.level === 'struggling' || item.progress.needsReview)
      )
      .sort((a, b) => {
        // Ưu tiên câu chưa sửa đúng (streak === 0) lên trước, sau đó theo số lần sai
        const aUnfixed = (a.progress?.streak ?? 0) === 0 ? 1 : 0;
        const bUnfixed = (b.progress?.streak ?? 0) === 0 ? 1 : 0;
        if (bUnfixed !== aUnfixed) return bUnfixed - aUnfixed;
        const wrongDiff = (b.progress?.wrongCount ?? 0) - (a.progress?.wrongCount ?? 0);
        if (wrongDiff !== 0) return wrongDiff;
        return (b.progress?.lastAttemptAt ?? 0) - (a.progress?.lastAttemptAt ?? 0);
      });
  }, [state.progress]);

  const unfixedCount = useMemo(
    () => wrongItems.filter((it) => (it.progress?.streak ?? 0) === 0).length,
    [wrongItems]
  );
  const fixedSavedCount = wrongItems.length - unfixedCount;

  const filteredItems = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return wrongItems.filter(({ question, progress }) => {
      if (filterChapter !== 'all' && question.chapter !== filterChapter) {
        return false;
      }
      const isFixed = (progress?.streak ?? 0) > 0;
      if (filterStatus === 'unfixed' && isFixed) return false;
      if (filterStatus === 'fixed' && !isFixed) return false;
      if (!qLower) return true;
      return (
        question.question.toLowerCase().includes(qLower) ||
        question.explanation.core.toLowerCase().includes(qLower) ||
        question.tags.some((t) => t.toLowerCase().includes(qLower))
      );
    });
  }, [wrongItems, filterChapter, filterStatus, searchQuery]);

  const chapterCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of wrongItems) {
      counts[item.question.chapter] = (counts[item.question.chapter] ?? 0) + 1;
    }
    return counts;
  }, [wrongItems]);

  const allExpanded =
    filteredItems.length > 0 &&
    filteredItems.every((it) => expandedIds.has(it.question.id));

  const toggleExpandAll = () => {
    if (allExpanded) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(filteredItems.map((it) => it.question.id)));
    }
  };

  const toggleItem = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (wrongItems.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 44, maxWidth: 640, margin: '0 auto' }}>
        <CheckCircle2 size={48} color="#10b981" style={{ marginBottom: 12 }} />
        <h2 style={{ margin: '0 0 8px' }}>Mục đã sai đang trống!</h2>
        <p style={{ color: '#475569', marginBottom: 22, fontSize: 14.5 }}>
          Mỗi khi bạn chọn nhầm câu nào lúc <strong>Học & Củng cố</strong> hoặc{' '}
          <strong>Thi thử</strong> (hoặc bấm "Đoán bừa / Chưa hiểu kỹ"), câu đó sẽ tự động rơi
          thẳng vào mục này để bạn xem lại đáp án, đọc giải thích 3 tầng và luyện lại đến khi chắc.
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={onStartSmartStudy}
        >
          <Play size={15} /> Bắt đầu Học thông minh ngay
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* HEADER BANNER */}
      <div
        className="card"
        style={{
          marginBottom: 16,
          background: 'linear-gradient(135deg, #fff5f5 0%, #fef2f2 100%)',
          borderColor: '#fecaca',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 14,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <AlertCircle size={20} color="#dc2626" />
              <h2 style={{ margin: 0, fontSize: 20, color: '#991b1b' }}>
                Mục đã sai ({wrongItems.length} câu cần xem lại)
              </h2>
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: '#7f1d1d' }}>
              Mọi câu bạn từng làm sai đều được <strong>lưu lại cố định tại đây</strong> (kể cả sau
              khi bạn đã sửa đúng lại trong phiên học) để tiện ôn lại — chỉ biến mất khi bạn tự bấm{' '}
              <em>"Đã hiểu — Bỏ khỏi mục sai"</em>.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() =>
                onPracticeQuestions(
                  filteredItems.map((it) => it.question.id),
                  filterChapter === 'all'
                    ? `Luyện lại ${filteredItems.length} câu đã sai`
                    : `Luyện lại ${filteredItems.length} câu sai (${CHAPTER_MAP[filterChapter]?.shortName})`
                )
              }
              disabled={filteredItems.length === 0}
            >
              <RefreshCw size={15} /> Luyện lại ngay {filteredItems.length} câu này
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={toggleExpandAll}
              disabled={filteredItems.length === 0}
            >
              {allExpanded ? 'Thu gọn giải thích' : 'Mở hết giải thích 3 tầng'}
            </button>
          </div>
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div
        className="card"
        style={{
          padding: 14,
          marginBottom: 16,
          display: 'flex',
          gap: 12,
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: 11,
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#94a3b8',
            }}
          />
          <input
            id="wrong-search"
            name="wrongSearch"
            type="text"
            className="input"
            style={{ width: '100%', paddingLeft: 34 }}
            placeholder="Tìm trong danh sách câu đã sai..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', width: '100%' }}>
          <button
            type="button"
            className={`btn btn-sm ${
              filterStatus === 'all' ? 'btn-soft-primary' : 'btn-outline'
            }`}
            onClick={() => setFilterStatus('all')}
          >
            Tất cả trạng thái ({wrongItems.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${
              filterStatus === 'unfixed' ? 'btn-soft-danger' : 'btn-outline'
            }`}
            onClick={() => setFilterStatus('unfixed')}
          >
            Chưa sửa đúng ({unfixedCount})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${
              filterStatus === 'fixed' ? 'btn-soft-warning' : 'btn-outline'
            }`}
            onClick={() => setFilterStatus('fixed')}
          >
            Đã sửa đúng — lưu ôn ({fixedSavedCount})
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${
              filterChapter === 'all' ? 'btn-danger' : 'btn-outline'
            }`}
            onClick={() => setFilterChapter('all')}
          >
            Tất cả ({wrongItems.length})
          </button>
          {CHAPTERS.filter((ch) => (chapterCounts[ch.id] ?? 0) > 0).map((ch) => (
            <button
              key={ch.id}
              type="button"
              className={`btn btn-sm ${
                filterChapter === ch.id ? 'btn-danger' : 'btn-outline'
              }`}
              onClick={() => setFilterChapter(ch.id)}
            >
              {ch.shortName} ({chapterCounts[ch.id]})
            </button>
          ))}
        </div>
      </div>

      {/* WRONG QUESTIONS LIST */}
      {filteredItems.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 28, color: '#64748b' }}>
          Không tìm thấy câu sai nào khớp bộ lọc hiện tại.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filteredItems.map(({ question: q, progress }, idx) => {
            const chMeta = CHAPTER_MAP[q.chapter];
            const isOpen = expandedIds.has(q.id);
            const correctText = q.options[q.correctIndex];

            return (
              <div
                key={q.id}
                className="card"
                style={{
                  borderColor: '#fecaca',
                  padding: 18,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 240 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        flexWrap: 'wrap',
                        marginBottom: 8,
                      }}
                    >
                      <span className="badge badge-danger">
                        <XCircle size={12} /> Từng sai {progress?.wrongCount ?? 1} lần
                      </span>
                      {(progress?.streak ?? 0) > 0 ? (
                        <span className="badge badge-success">
                          <CheckCircle2 size={12} /> Đã sửa đúng (chuỗi {progress?.streak}) • Lưu ôn
                        </span>
                      ) : (
                        <span className="badge badge-warning">Chưa sửa đúng</span>
                      )}
                      <span
                        className="badge"
                        style={{
                          background: `${chMeta?.color ?? '#4f46e5'}18`,
                          color: chMeta?.color ?? '#4f46e5',
                        }}
                      >
                        {chMeta?.shortName}
                      </span>
                      {q.isCalculation && (
                        <span className="badge badge-warning">
                          <Calculator size={12} /> Tính nhanh
                        </span>
                      )}
                      {progress?.lastAttemptAt ? (
                        <span style={{ fontSize: 12, color: '#94a3b8' }}>
                          Lần gần nhất: {new Date(progress.lastAttemptAt).toLocaleString('vi-VN')}
                        </span>
                      ) : null}
                    </div>

                    <div
                      style={{
                        fontSize: 15.5,
                        fontWeight: 700,
                        color: '#0f172a',
                        marginBottom: 10,
                        cursor: 'pointer',
                      }}
                      onClick={() => toggleItem(q.id)}
                    >
                      #{idx + 1}. {q.question}
                    </div>

                    {progress?.lastWrongOptionText && (
                      <div
                        style={{
                          fontSize: 13.5,
                          color: '#b91c1c',
                          background: '#fef2f2',
                          border: '1px solid #fee2e2',
                          borderRadius: 8,
                          padding: '7px 10px',
                          marginBottom: 6,
                        }}
                      >
                        <strong>Bạn từng chọn nhầm:</strong> {progress.lastWrongOptionText}
                      </div>
                    )}

                    <div
                      style={{
                        fontSize: 13.5,
                        color: '#065f46',
                        background: '#ecfdf5',
                        border: '1px solid #d1fae5',
                        borderRadius: 8,
                        padding: '7px 10px',
                      }}
                    >
                      <strong>Đáp án đúng:</strong> {correctText}
                    </div>
                  </div>
                </div>

                {/* ACTION BAR PER QUESTION */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    flexWrap: 'wrap',
                    marginTop: 12,
                    paddingTop: 10,
                    borderTop: '1px solid #f1f5f9',
                  }}
                >
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-soft-primary btn-sm"
                      onClick={() => toggleItem(q.id)}
                    >
                      {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                      {isOpen ? 'Ẩn giải thích' : 'Xem giải thích 3 tầng'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-soft-danger btn-sm"
                      onClick={() =>
                        onPracticeQuestions([q.id], `Luyện lại câu sai (${chMeta?.shortName})`)
                      }
                    >
                      <RefreshCw size={14} /> Làm lại câu này
                    </button>
                    {q.chapter !== 'ml_basics' && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onOpenChapterGuide(q.chapter)}
                      >
                        <BookOpen size={14} /> Cẩm nang
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => onMarkCleared(q.id)}
                    title="Đánh dấu bạn đã hiểu câu này và bỏ khỏi danh sách câu sai"
                  >
                    <CheckCircle2 size={14} color="#059669" /> Đã hiểu — Bỏ khỏi mục sai
                  </button>
                </div>

                {isOpen && (
                  <ExplanationCard
                    question={q}
                    isCorrect={false}
                    reviewOnly
                    onOpenChapterGuide={onOpenChapterGuide}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
