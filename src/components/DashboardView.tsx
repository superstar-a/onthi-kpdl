import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  Brain,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Flame,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Target,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { ChapterId, UserState } from '../types';
import { ALL_QUESTIONS } from '../data';
import { CHAPTERS } from '../data/chapters';
import {
  getChapterStats,
  getQuestionLevel,
  StudyModeType,
} from '../utils/adaptiveEngine';

interface DashboardViewProps {
  state: UserState;
  onStartStudy: (mode: StudyModeType, chapterId?: ChapterId) => void;
  onGoWrongTab: () => void;
  onGoExam: () => void;
  onGoGuide: (chapterId?: string) => void;
  onUpdateSettings: (patch: Partial<UserState['settings']>) => void;
  onResetChapter: (chapterId: ChapterId) => void;
  onResetAll: () => void;
  onImportJson: (text: string) => boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onStartStudy,
  onGoWrongTab,
  onGoExam,
  onGoGuide,
  onUpdateSettings,
  onResetChapter,
  onResetAll,
  onImportJson,
}) => {
  const [showSettings, setShowSettings] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const coreQuestions = useMemo(
    () => ALL_QUESTIONS.filter((q) => q.chapter !== 'ml_basics'),
    []
  );

  const summary = useMemo(() => {
    let mastered = 0;
    let learning = 0;
    let struggling = 0;
    let newCount = 0;

    for (const q of coreQuestions) {
      const lvl = getQuestionLevel(state.progress[q.id]);
      if (lvl === 'mastered') mastered++;
      else if (lvl === 'learning') learning++;
      else if (lvl === 'struggling') struggling++;
      else newCount++;
    }

    // Tổng số câu cần làm lại (bao gồm cả MĐT101 nếu từng sai)
    const totalWeak = ALL_QUESTIONS.filter((q) => {
      const p = state.progress[q.id];
      return p && (p.level === 'struggling' || p.needsReview);
    }).length;

    const readiness = Math.round(
      ((mastered + learning * 0.5) / Math.max(1, coreQuestions.length)) * 100
    );

    const calcCount = ALL_QUESTIONS.filter((q) => q.isCalculation).length;

    return {
      mastered,
      learning,
      struggling,
      newCount,
      totalWeak,
      readiness,
      coreTotal: coreQuestions.length,
      calcCount,
    };
  }, [coreQuestions, state.progress]);

  const chapterStatsList = useMemo(
    () =>
      CHAPTERS.map((ch) => ({
        meta: ch,
        stats: getChapterStats(ch.id, state.progress),
      })),
    [state.progress]
  );

  const weakestExamChapter = useMemo(() => {
    const examChs = chapterStatsList.filter((c) => c.meta.id !== 'ml_basics');
    return [...examChs].sort(
      (a, b) => a.stats.masteryPercent - b.stats.masteryPercent
    )[0];
  }, [chapterStatsList]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tien-do-onthi-kpdl-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportJson(String(reader.result ?? ''));
      setImportMsg(
        ok
          ? 'Khôi phục tiến độ thành công!'
          : 'File JSON không hợp lệ, vui lòng kiểm tra lại.'
      );
      setTimeout(() => setImportMsg(null), 4000);
    };
    reader.readAsText(file);
  };

  return (
    <div>
      {/* HERO BANNER */}
      <div className="card hero-card">
        <div className="hero-grid">
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: 'rgba(255,255,255,0.16)',
                padding: '4px 12px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 700,
                marginBottom: 12,
              }}
            >
              <Sparkles size={14} /> Khai phá dữ liệu (IT1.231.3) • FIT-UTC2 • ThS. Nguyễn Thiên Dương
            </div>
            <h1 className="hero-title">
              Học thích ứng: Vững thì lướt qua, sai thì đào sâu đến khi hiểu!
            </h1>
            <p className="hero-desc">
              Tổng hợp <strong>{ALL_QUESTIONS.length} câu hỏi</strong> từ trọn bộ{' '}
              <strong>7 Slide Tóm tắt</strong> + <strong>File Word UTC & MĐT101</strong>. Câu đúng
              liên tiếp {state.settings.strictMasteryStreak} lần sẽ tự động giảm lặp lại; câu sai
              quay lại với đáp án xáo trộn và giải thích 3 tầng.
            </p>
            <div className="hero-actions">
              {summary.totalWeak > 0 && (
                <button
                  type="button"
                  className="btn hero-btn-alert"
                  onClick={onGoWrongTab}
                >
                  <AlertCircle size={17} /> Xem Mục đã sai ({summary.totalWeak} câu)
                </button>
              )}
              <button
                type="button"
                className="btn hero-btn-white"
                onClick={() => onStartStudy('smart_adaptive')}
              >
                <Play size={16} /> Học thông minh ngay
              </button>
              <button
                type="button"
                className="btn hero-btn-glass"
                onClick={onGoExam}
              >
                <ClipboardCheck size={16} /> Thi thử chuẩn 15 câu
              </button>
              <button
                type="button"
                className="btn hero-btn-glass"
                onClick={() => onStartStudy('calculation_drill')}
              >
                <Calculator size={16} /> Luyện {summary.calcCount} câu tính nhanh
              </button>
            </div>
          </div>

          {/* READINESS WIDGET */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.28)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: 16,
              padding: 20,
              backdropFilter: 'blur(8px)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                marginBottom: 8,
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 600, opacity: 0.9 }}>
                Độ sẵn sàng thi IT1.231.3
              </span>
              <span style={{ fontSize: 30, fontWeight: 800 }}>
                {summary.readiness}%
              </span>
            </div>
            <div
              style={{
                height: 10,
                borderRadius: 999,
                background: 'rgba(255,255,255,0.2)',
                overflow: 'hidden',
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  width: `${summary.readiness}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #34d399, #fde047)',
                  borderRadius: 999,
                  transition: 'width 0.35s ease',
                }}
              />
            </div>
            <div
              style={{
                fontSize: 12.5,
                color: 'rgba(255,255,255,0.9)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Câu trọng tâm đã vững:</span>
                <strong>
                  {summary.mastered} / {summary.coreTotal}
                </strong>
              </div>
              {weakestExamChapter && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Ưu tiên ôn tiếp theo:</span>
                  <strong>
                    {weakestExamChapter.meta.shortName} ({weakestExamChapter.stats.masteryPercent}%)
                  </strong>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Chuỗi ngày học liên tiếp:</span>
                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Flame size={14} color="#fde047" /> {state.dailyStreak} ngày
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 KPI CARDS */}
      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
            <CheckCircle2 size={22} />
          </div>
          <div>
            <div className="stat-value" style={{ color: '#059669' }}>
              {summary.mastered}
            </div>
            <div className="stat-label">Đã nắm vững (ít cần ôn)</div>
          </div>
        </div>

        <div
          className="card stat-card card-hover"
          style={{ cursor: 'pointer' }}
          onClick={onGoWrongTab}
          title="Bấm để mở Mục đã sai"
        >
          <div className="stat-icon" style={{ background: '#fef2f2', color: '#dc2626' }}>
            <AlertCircle size={22} />
          </div>
          <div>
            <div className="stat-value" style={{ color: '#dc2626' }}>
              {summary.totalWeak}
            </div>
            <div className="stat-label">Mục đã sai (bấm để xem lại)</div>
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
            <TrendingUp size={22} />
          </div>
          <div>
            <div className="stat-value" style={{ color: '#d97706' }}>
              {summary.learning}
            </div>
            <div className="stat-label">Đang củng cố (mới đúng 1 lần)</div>
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon" style={{ background: '#eef2ff', color: '#4f46e5' }}>
            <Award size={22} />
          </div>
          <div>
            <div className="stat-value" style={{ color: '#4f46e5' }}>
              {state.examHistory.length}
            </div>
            <div className="stat-label">Đề thi thử đã hoàn thành</div>
          </div>
        </div>
      </div>

      {/* CHAPTER MASTERY MAP */}
      <div className="section-header">
        <h2 className="section-title">
          <Target size={19} color="#4f46e5" /> Bản đồ thành thạo từng chương (Phạm vi thi IT1.231.3)
        </h2>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => setShowSettings((v) => !v)}
        >
          <Settings size={15} /> Cài đặt & Sao lưu
        </button>
      </div>

      {showSettings && (
        <div
          className="card"
          style={{
            marginBottom: 16,
            background: '#f8fafc',
            borderColor: '#cbd5e1',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                <input
                  type="checkbox"
                  checked={state.settings.shuffleOptions}
                  onChange={(e) =>
                    onUpdateSettings({ shuffleOptions: e.target.checked })
                  }
                />
                <span>
                  <strong>Luôn xáo trộn đáp án A/B/C/D</strong> (Khuyên bật vì file Word gốc toàn
                  đáp án A và B)
                </span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                <input
                  type="checkbox"
                  checked={state.settings.includeMdt101InSmartStudy}
                  onChange={(e) =>
                    onUpdateSettings({
                      includeMdt101InSmartStudy: e.target.checked,
                    })
                  }
                />
                <span>
                  Trộn thêm 40 câu <strong>MĐT101 (Học máy cơ bản)</strong> vào chế độ Học thông
                  minh
                </span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                <span>Số lần đúng liên tiếp để đánh dấu "Đã nắm vững":</span>
                <select
                  className="input"
                  style={{ padding: '4px 10px' }}
                  value={state.settings.strictMasteryStreak}
                  onChange={(e) =>
                    onUpdateSettings({
                      strictMasteryStreak: Number(e.target.value),
                    })
                  }
                >
                  <option value={2}>2 lần (Khuyên dùng)</option>
                  <option value={3}>3 lần (Siêu chắc chắn)</option>
                  <option value={1}>1 lần (Ôn nhanh)</option>
                </select>
              </label>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleExport}>
                <Download size={14} /> Xuất tiến độ (.json)
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={14} /> Nhập tiến độ
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                style={{ display: 'none' }}
                onChange={handleImportFile}
              />
              <button
                type="button"
                className="btn btn-soft-danger btn-sm"
                onClick={() => {
                  if (
                    window.confirm(
                      'Bạn chắc chắn muốn xóa toàn bộ tiến độ học và lịch sử thi thử?'
                    )
                  ) {
                    onResetAll();
                  }
                }}
              >
                <RotateCcw size={14} /> Reset toàn bộ
              </button>
            </div>
          </div>
          {importMsg && (
            <div style={{ marginTop: 10, fontSize: 13, fontWeight: 600, color: '#059669' }}>
              {importMsg}
            </div>
          )}
        </div>
      )}

      <div className="chapter-grid">
        {chapterStatsList.map(({ meta, stats }) => {
          const statusBadge =
            stats.status === 'strong' ? (
              <span className="badge badge-success">
                <CheckCircle2 size={12} /> Đã vững — Ít cần ôn
              </span>
            ) : stats.status === 'weak' ? (
              <span className="badge badge-danger">
                <AlertCircle size={12} /> Phần yếu — Cần tập trung
              </span>
            ) : stats.status === 'in_progress' ? (
              <span className="badge badge-warning">Đang củng cố</span>
            ) : (
              <span className="badge badge-neutral">Chưa ôn</span>
            );

          return (
            <div key={meta.id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 999,
                        background: meta.color,
                        display: 'inline-block',
                      }}
                    />
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: meta.color }}>
                      {meta.shortName}
                    </span>
                    <span style={{ fontSize: 12, color: '#64748b' }}>• {meta.examWeight}</span>
                  </div>
                  <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0f172a' }}>
                    {meta.title}
                  </div>
                </div>
                {statusBadge}
              </div>

              <div style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.45 }}>
                {meta.scopeNote}
              </div>

              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 12.5,
                    marginBottom: 6,
                    fontWeight: 600,
                  }}
                >
                  <span style={{ color: '#475569' }}>
                    Vững: <strong style={{ color: '#059669' }}>{stats.masteredCount}</strong>/{stats.total} câu
                    {stats.strugglingCount > 0 && (
                      <span style={{ color: '#dc2626', marginLeft: 8 }}>
                        • Hay sai: {stats.strugglingCount}
                      </span>
                    )}
                  </span>
                  <span style={{ color: meta.color }}>{stats.masteryPercent}%</span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${stats.masteryPercent}%`,
                      background:
                        stats.status === 'strong'
                          ? '#10b981'
                          : stats.status === 'weak'
                          ? '#ef4444'
                          : meta.color,
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  paddingTop: 4,
                  marginTop: 'auto',
                }}
              >
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-soft-primary btn-sm"
                    onClick={() => onStartStudy('chapter_focus', meta.id)}
                  >
                    <Brain size={14} /> Ôn chương này
                  </button>
                  {meta.id !== 'ml_basics' && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onGoGuide(meta.id)}
                    >
                      <BookOpen size={14} /> Cẩm nang
                    </button>
                  )}
                </div>

                {stats.masteredCount + stats.learningCount + stats.strugglingCount > 0 && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ fontSize: 12, color: '#94a3b8' }}
                    title="Reset tiến độ chương này"
                    onClick={() => {
                      if (window.confirm(`Reset tiến độ của ${meta.shortName}?`)) {
                        onResetChapter(meta.id);
                      }
                    }}
                  >
                    <RotateCcw size={13} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
