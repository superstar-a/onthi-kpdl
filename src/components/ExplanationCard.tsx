import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Question } from '../types';

interface ExplanationCardProps {
  question: Question;
  isCorrect: boolean;
  /** Nếu sai trong phiên học thì thông báo đã xếp lịch làm lại */
  willRetryInSession?: boolean;
  /** Đang xem lại trong kết quả thi thử (không cần hiện nút hành động phiên học) */
  reviewOnly?: boolean;
  /** Số lần đúng liên tiếp mới cập nhật */
  newStreak?: number;
  strictMasteryStreak?: number;
  onContinue?: () => void;
  onMarkStillConfused?: () => void;
  onOpenChapterGuide?: (chapterId: string) => void;
}

export const ExplanationCard: React.FC<ExplanationCardProps> = ({
  question,
  isCorrect,
  willRetryInSession = false,
  reviewOnly = false,
  newStreak = 0,
  strictMasteryStreak = 2,
  onContinue,
  onMarkStillConfused,
  onOpenChapterGuide,
}) => {
  // Tầng 1 luôn mở sẵn; Tầng 2 và Tầng 3 mở dần khi bấm "Chưa hiểu? Giải thích thêm!"
  const [layer, setLayer] = useState<1 | 2 | 3>(reviewOnly ? 3 : 1);

  useEffect(() => {
    setLayer(reviewOnly ? 3 : 1);
  }, [question.id, reviewOnly]);

  useEffect(() => {
    if (reviewOnly) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setLayer((prev) => (prev < 3 ? ((prev + 1) as 1 | 2 | 3) : prev));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reviewOnly]);

  const isMasteredNow = isCorrect && newStreak >= strictMasteryStreak;

  return (
    <div className={`explain-box ${isCorrect ? 'correct' : 'wrong'}`}>
      <div className="explain-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {isCorrect ? (
            <CheckCircle2 size={22} color="#059669" />
          ) : (
            <XCircle size={22} color="#dc2626" />
          )}
          <div>
            <div
              style={{
                fontWeight: 800,
                fontSize: 15,
                color: isCorrect ? '#065f46' : '#991b1b',
              }}
            >
              {isCorrect
                ? isMasteredNow
                  ? 'Chính xác! Bạn đã NẮM VỮNG câu này (sẽ giảm lặp lại)'
                  : 'Chính xác! Làm tốt lắm'
                : 'Chưa chính xác — Cùng hiểu rõ bản chất ngay nhé!'}
            </div>
            {!reviewOnly && !isCorrect && willRetryInSession && (
              <div style={{ fontSize: 12.5, color: '#b91c1c', marginTop: 2 }}>
                Hệ thống đã đưa câu này vào hàng đợi làm lại sau 2–3 câu nữa (đáp án sẽ xáo trộn mới).
              </div>
            )}
            {!reviewOnly && isCorrect && !isMasteredNow && newStreak > 0 && (
              <div style={{ fontSize: 12.5, color: '#047857', marginTop: 2 }}>
                Đúng liên tiếp {newStreak}/{strictMasteryStreak} lần — đúng thêm{' '}
                {strictMasteryStreak - newStreak} lần nữa sẽ đánh dấu Đã nắm vững!
              </div>
            )}
          </div>
        </div>

        <span className="badge badge-neutral" style={{ fontSize: 11.5 }}>
          <BookOpen size={13} /> {question.explanation.reference}
        </span>
      </div>

      <div className="explain-body">
        {/* TẦNG 1: GIẢI THÍCH CỐT LÕI */}
        <div className="explain-layer">
          <div className="explain-layer-title" style={{ color: '#4f46e5' }}>
            <Sparkles size={15} /> Tầng 1 • Giải thích cốt lõi
          </div>
          <p>{question.explanation.core}</p>
        </div>

        {/* TẦNG 2: GIẢI THÍCH DỄ HIỂU TỪNG BƯỚC & VÍ DỤ */}
        {layer >= 2 && (
          <div className="explain-layer" style={{ borderColor: '#bfdbfe', background: '#f8fbff' }}>
            <div className="explain-layer-title" style={{ color: '#0284c7' }}>
              <Lightbulb size={15} /> Tầng 2 • Phân tích sâu & Ví dụ trực quan
            </div>
            <p>{question.explanation.deep}</p>
          </div>
        )}

        {/* TẦNG 3: BẪY THI & MẸO NHỚ 3 GIÂY */}
        {layer >= 3 && (
          <div className="explain-layer" style={{ borderColor: '#fde68a', background: '#fffdf5' }}>
            <div className="explain-layer-title" style={{ color: '#b45309' }}>
              <AlertTriangle size={15} /> Tầng 3 • Bẫy hay nhầm & Mẹo nhớ đi thi
            </div>
            <p>{question.explanation.trapAndTip}</p>
          </div>
        )}

        {/* THANH HÀNH ĐỘNG: GIẢI THÍCH ĐẾN KHI HIỂU */}
        {!reviewOnly && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
              paddingTop: 4,
            }}
          >
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {layer === 1 && (
                <button
                  type="button"
                  className="btn btn-soft-primary btn-sm"
                  onClick={() => setLayer(2)}
                >
                  <HelpCircle size={15} /> Chưa hiểu rõ? Giải thích sâu & ví dụ hơn (H)
                </button>
              )}
              {layer === 2 && (
                <button
                  type="button"
                  className="btn btn-soft-warning btn-sm"
                  onClick={() => setLayer(3)}
                >
                  <AlertTriangle size={15} /> Vẫn còn lấn cấn? Xem Bẫy thi & Mẹo nhớ (H)
                </button>
              )}
              {onOpenChapterGuide && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onOpenChapterGuide(question.chapter)}
                >
                  <BookOpen size={14} /> Tra Cẩm nang chương này
                </button>
              )}
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {isCorrect && onMarkStillConfused && (
                <button
                  type="button"
                  className="btn btn-soft-warning btn-sm"
                  onClick={onMarkStillConfused}
                  title="Nếu bạn chỉ đoán trúng hoặc chưa chắc chắn, bấm nút này để hệ thống cho làm lại sau!"
                >
                  <RotateCcw size={14} /> Đoán bừa / Chưa hiểu kỹ → Ôn lại
                </button>
              )}

              {onContinue && (
                <button
                  type="button"
                  className={`btn btn-sm ${isCorrect ? 'btn-success' : 'btn-primary'}`}
                  onClick={onContinue}
                >
                  {isCorrect
                    ? 'Đã hiểu chắc → Câu tiếp (Enter)'
                    : 'Đã hiểu lý do sai → Sẵn sàng làm lại sau (Enter)'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
