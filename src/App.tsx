import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Brain,
  ClipboardCheck,
  Cloud,
  CloudOff,
  GraduationCap,
  LayoutDashboard,
  LogIn,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import { AppTab, ChapterId } from './types';
import { ALL_QUESTIONS } from './data';
import { StudyModeType } from './utils/adaptiveEngine';
import { useAuth } from './hooks/useAuth';
import { useStudyStore } from './hooks/useStudyStore';
import { DashboardView } from './components/DashboardView';
import { StudyLaunchRequest, StudyView } from './components/StudyView';
import { WrongQuestionsView } from './components/WrongQuestionsView';
import { ExamView } from './components/ExamView';
import { GuideView } from './components/GuideView';
import { AuthModal } from './components/AuthModal';

export const App: React.FC = () => {
  const { user, isSupabaseConfigured, signIn, signUp, signOut } = useAuth();

  const {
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
  } = useStudyStore(user);

  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [studyLaunch, setStudyLaunch] = useState<StudyLaunchRequest | null>(null);
  const [guideChapter, setGuideChapter] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const weakCount = useMemo(
    () =>
      ALL_QUESTIONS.filter((q) => {
        const p = state.progress[q.id];
        return p && (p.level === 'struggling' || p.needsReview);
      }).length,
    [state.progress]
  );

  const handleStartStudy = (mode: StudyModeType, chapterId?: ChapterId) => {
    setStudyLaunch({
      mode,
      chapterId,
      nonce: Date.now(),
    });
    setActiveTab('study');
  };

  const handlePracticeWrongQuestions = (questionIds: string[], title: string) => {
    setStudyLaunch({
      mode: 'retry_weak',
      customQuestionIds: questionIds,
      title,
      nonce: Date.now(),
    });
    setActiveTab('study');
  };

  const handleOpenChapterGuide = (chapterId?: string) => {
    setGuideChapter(chapterId ?? null);
    setActiveTab('guide');
  };

  const userDisplayLabel =
    (typeof user?.user_metadata?.display_name === 'string' &&
      user.user_metadata.display_name) ||
    user?.email?.split('@')[0] ||
    'Tài khoản';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand" onClick={() => setActiveTab('dashboard')}>
            <div className="brand-icon">
              <GraduationCap size={21} />
            </div>
            <div>
              <div className="brand-title">Ôn Thi Khai Phá Dữ Liệu</div>
              <div className="brand-sub">IT1.231.3 • FIT-UTC2 • Adaptive Quiz</div>
            </div>
          </div>

          <nav className="nav-tabs desktop-nav-tabs" aria-label="Điều hướng chính">
            <button
              type="button"
              className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              <LayoutDashboard size={16} /> Tổng quan
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'study' ? 'active' : ''}`}
              onClick={() => setActiveTab('study')}
            >
              <Brain size={16} /> Học & Củng cố
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'wrong' ? 'active' : ''}`}
              onClick={() => setActiveTab('wrong')}
            >
              <AlertCircle size={16} /> Mục đã sai
              {weakCount > 0 && <span className="nav-badge">{weakCount}</span>}
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'exam' ? 'active' : ''}`}
              onClick={() => setActiveTab('exam')}
            >
              <ClipboardCheck size={16} /> Thi thử
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'guide' ? 'active' : ''}`}
              onClick={() => setActiveTab('guide')}
            >
              <BookOpen size={16} /> Cẩm nang & Tự luận
            </button>
          </nav>

          {/* CLOUD SYNC & AUTH BAR */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {!isSupabaseConfigured ? (
              <span
                className="badge badge-neutral"
                title="Chưa cấu hình VITE_SUPABASE_URL — đang lưu cục bộ trên trình duyệt"
              >
                <CloudOff size={13} /> Lưu cục bộ
              </span>
            ) : user ? (
              <>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    syncStatus === 'error'
                      ? 'btn-soft-danger'
                      : syncStatus === 'synced'
                      ? 'btn-soft-primary'
                      : 'btn-outline'
                  }`}
                  onClick={() => void syncWithCloud()}
                  title={
                    syncError
                      ? `Lỗi đồng bộ: ${syncError} (bấm để thử lại)`
                      : `Đang đăng nhập: ${user.email} — bấm để đồng bộ ngay`
                  }
                >
                  {syncStatus === 'syncing' ? (
                    <RefreshCw size={14} />
                  ) : (
                    <Cloud size={14} />
                  )}
                  <span style={{ maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {userDisplayLabel}
                  </span>
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => void signOut()}
                  title="Đăng xuất"
                  aria-label="Đăng xuất"
                  style={{ padding: '6px 8px' }}
                >
                  <LogOut size={15} />
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-soft-primary btn-sm"
                onClick={() => setAuthModalOpen(true)}
              >
                <LogIn size={14} /> Đăng nhập Cloud
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="main-container">
        {activeTab === 'dashboard' && (
          <DashboardView
            state={state}
            onStartStudy={handleStartStudy}
            onGoWrongTab={() => setActiveTab('wrong')}
            onGoExam={() => setActiveTab('exam')}
            onGoGuide={handleOpenChapterGuide}
            onUpdateSettings={updateSettings}
            onResetChapter={resetChapterProgress}
            onResetAll={resetAllProgress}
            onImportJson={importStateJson}
          />
        )}

        {activeTab === 'study' && (
          <StudyView
            state={state}
            launchRequest={studyLaunch}
            onRecordAnswer={recordAnswer}
            onMarkNeedsReview={markQuestionNeedsReview}
            onAddStudySeconds={addStudySeconds}
            onOpenChapterGuide={handleOpenChapterGuide}
            onGoExam={() => setActiveTab('exam')}
            onGoWrongTab={() => setActiveTab('wrong')}
          />
        )}

        {activeTab === 'wrong' && (
          <WrongQuestionsView
            state={state}
            onPracticeQuestions={handlePracticeWrongQuestions}
            onMarkCleared={markQuestionCleared}
            onOpenChapterGuide={handleOpenChapterGuide}
            onStartSmartStudy={() => handleStartStudy('smart_adaptive')}
          />
        )}

        {activeTab === 'exam' && (
          <ExamView
            state={state}
            onRecordExamResult={recordExamResult}
            onPracticeWrongQuestions={handlePracticeWrongQuestions}
            onOpenChapterGuide={handleOpenChapterGuide}
          />
        )}

        {activeTab === 'guide' && <GuideView initialChapterId={guideChapter} />}
      </main>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSignIn={signIn}
        onSignUp={signUp}
      />

      {/* THANH ĐIỀU HƯỚNG DƯỚI ĐÁY CHO ĐIỆN THOẠI */}
      <nav className="mobile-bottom-nav" aria-label="Điều hướng di động">
        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <LayoutDashboard size={19} />
          <span>Tổng quan</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'study' ? 'active' : ''}`}
          onClick={() => setActiveTab('study')}
        >
          <Brain size={19} />
          <span>Học bài</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'wrong' ? 'active' : ''}`}
          onClick={() => setActiveTab('wrong')}
        >
          <AlertCircle size={19} />
          <span>Đã sai</span>
          {weakCount > 0 && (
            <span className="mobile-nav-badge">{weakCount > 99 ? '99+' : weakCount}</span>
          )}
        </button>
        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'exam' ? 'active' : ''}`}
          onClick={() => setActiveTab('exam')}
        >
          <ClipboardCheck size={19} />
          <span>Thi thử</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'guide' ? 'active' : ''}`}
          onClick={() => setActiveTab('guide')}
        >
          <BookOpen size={19} />
          <span>Cẩm nang</span>
        </button>
      </nav>
    </div>
  );
};

export default App;
