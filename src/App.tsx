import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Brain,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
} from 'lucide-react';
import { AppTab, ChapterId } from './types';
import { ALL_QUESTIONS } from './data';
import { StudyModeType } from './utils/adaptiveEngine';
import { useStudyStore } from './hooks/useStudyStore';
import { DashboardView } from './components/DashboardView';
import { StudyLaunchRequest, StudyView } from './components/StudyView';
import { ExamView } from './components/ExamView';
import { GuideView } from './components/GuideView';

export const App: React.FC = () => {
  const {
    state,
    recordAnswer,
    markQuestionNeedsReview,
    recordExamResult,
    addStudySeconds,
    updateSettings,
    resetChapterProgress,
    resetAllProgress,
    importStateJson,
  } = useStudyStore();

  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [studyLaunch, setStudyLaunch] = useState<StudyLaunchRequest | null>(null);
  const [guideChapter, setGuideChapter] = useState<string | null>(null);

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

          <nav className="nav-tabs" aria-label="Điều hướng chính">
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
        </div>
      </header>

      <main className="main-container">
        {activeTab === 'dashboard' && (
          <DashboardView
            state={state}
            onStartStudy={handleStartStudy}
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
    </div>
  );
};

export default App;
