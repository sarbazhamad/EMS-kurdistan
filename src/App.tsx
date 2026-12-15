/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import { BackupScheduleManager } from './components/BackupScheduleManager';
import { ConflictSolverWorkspace } from './components/ConflictSolverWorkspace';
import { ExamFormsManager } from './components/ExamFormsManager';
import { ExamScheduleBuilder } from './components/ExamScheduleBuilder';
import { FirestoreErrorBoundary } from './components/FirestoreErrorBoundary';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProctoringScheduler } from './components/ProctoringScheduler';
import { PWAInstallBanner, PWAInstallButton } from './components/PWAInstallButton';
import { StudentHallLookup } from './components/StudentHallLookup';
import { StudentSeatingManager } from './components/StudentSeatingManager';
import { WelcomeSplash } from './components/WelcomeSplash';
import { AuthProvider } from './contexts/AuthContext';
import { useLanguage } from './contexts/LanguageContext';
import {
  buildCloudShareUrl,
  getCachedShareIdForUser,
  getExistingSchoolShareId,
  publishSchoolLookupToCloud,
} from './data/firebaseLookupService';
import {
  loadPublishedExamSchedule,
  loadPublishedSeatingData,
} from './data/studentLookupEngine';
import { auth } from './firebase';
import { AppLanguage, LANGUAGE_OPTIONS } from './i18n/translations';

type ActiveModule =
  | 'proctoring'
  | 'exam-schedule'
  | 'exam-forms'
  | 'student-seating'
  | 'student-lookup'
  | 'backup-manager'
  | 'conflict-solver';

function isStudentUrlActive(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (
    params.has('student') ||
    params.get('mode') === 'student' ||
    params.has('s') ||
    params.has('school')
  ) {
    return true;
  }
  const h = window.location.hash;
  return h === '#student' || h.startsWith('#student') || h.startsWith('#d=');
}

function AppContent() {
  const { lang, setLang, dir, t } = useLanguage();
  const [isStandaloneStudentMode, setIsStandaloneStudentMode] = useState<boolean>(() =>
    isStudentUrlActive()
  );
  const [showSplash, setShowSplash] = useState<boolean>(() => !isStudentUrlActive());
  const [activeModule, setActiveModule] = useState<ActiveModule>('proctoring');
  const [solverInitialTab, setSolverInitialTab] = useState<'proctoring' | 'seating'>('proctoring');
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    const syncFromUrl = () => {
      const next = isStudentUrlActive();
      setIsStandaloneStudentMode(next);
      if (next) setShowSplash(false);
    };
    const handleOpenModule = (event: Event) => {
      const detail = (
        event as CustomEvent<{ module?: ActiveModule; solverTab?: 'proctoring' | 'seating' }>
      ).detail;
      if (!detail?.module) return;
      if (detail.solverTab) {
        setSolverInitialTab(detail.solverTab);
      }
      setActiveModule(detail.module);
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    window.addEventListener('zend-open-module', handleOpenModule);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
      window.removeEventListener('zend-open-module', handleOpenModule);
    };
  }, []);

  const openStandaloneStudentMode = useCallback(() => {
    const currentUser = auth.currentUser;
    const cachedShareId = currentUser ? getCachedShareIdForUser(currentUser.uid) : null;

    try {
      const url = new URL(window.location.href);
      url.searchParams.set('student', '1');
      if (cachedShareId) {
        url.searchParams.set('s', cachedShareId);
        url.hash = '';
      }
      window.history.pushState({}, '', url.toString());
    } catch {
      // Fallback to state transition only if pushState fails
    }
    setShowSplash(false);
    setIsStandaloneStudentMode(true);

    if (currentUser) {
      const seating = loadPublishedSeatingData();
      const schedule = loadPublishedExamSchedule();
      if (seating.hasPlacements || seating.hasStudents) {
        void publishSchoolLookupToCloud(currentUser, seating, schedule)
          .then(({ shareUrl }) => {
            try {
              window.history.replaceState(null, '', shareUrl);
            } catch {
              // ignore history restrictions
            }
          })
          .catch(() => {
            void getExistingSchoolShareId(currentUser).then((id) => {
              if (!id) return;
              try {
                window.history.replaceState(null, '', buildCloudShareUrl(id));
              } catch {
                // ignore
              }
            });
          });
        return;
      }
    }
  }, []);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  if (isStandaloneStudentMode) {
    return (
      <>
        <StudentHallLookup />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div dir={dir} className="min-h-screen flex flex-col bg-slate-50 text-slate-900 print:block print:min-h-0 print:bg-white">
      {showSplash && <WelcomeSplash onComplete={handleSplashComplete} />}

      {/* 3-Zone Top Navigation Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-700/80 bg-gradient-to-l from-slate-900 via-[#0f1e38] to-indigo-950 text-white shadow-sm backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 sm:gap-6 px-3 py-3 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Title */}
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink">
            <div className="h-8 w-8 sm:h-10 sm:w-10 overflow-hidden rounded-xl shrink-0 drop-shadow-sm">
              {!logoError ? (
                <img
                  src="/app-icon.png"
                  alt={t.shell.iconAlt}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center rounded-xl bg-indigo-950 border border-amber-400/50 text-xs font-bold text-amber-300">
                  {t.shell.brandFallbackLetter}
                </div>
              )}
            </div>
            <span className="font-naskh text-xs sm:text-lg font-bold tracking-tight text-white truncate">
              {t.shell.brandTitle}
            </span>
          </div>

          {/* Zone 2: Module Navigation Links (Desktop) */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5 text-xs xl:text-sm font-semibold">
            <button
              type="button"
              onClick={() => setActiveModule('proctoring')}
              className={`rounded-lg px-2 xl:px-2.5 py-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === 'proctoring'
                  ? 'bg-sky-400 text-slate-950 font-bold shadow-md ring-2 ring-sky-200/80'
                  : 'bg-white/10 text-slate-100 hover:bg-sky-500/25 hover:text-white'
              }`}
            >
              <span className="hidden 2xl:inline">{t.shell.nav.proctoring}</span>
              <span className="2xl:hidden">{t.shell.nav.proctoringShort}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModule('exam-schedule')}
              className={`rounded-lg px-2 xl:px-2.5 py-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === 'exam-schedule'
                  ? 'bg-emerald-400 text-slate-950 font-bold shadow-md ring-2 ring-emerald-200/80'
                  : 'bg-white/10 text-slate-100 hover:bg-emerald-500/25 hover:text-white'
              }`}
            >
              <span className="hidden 2xl:inline">{t.shell.nav.examSchedule}</span>
              <span className="2xl:hidden">{t.shell.nav.examScheduleShort}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModule('exam-forms')}
              className={`rounded-lg px-2 xl:px-2.5 py-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === 'exam-forms'
                  ? 'bg-amber-400 text-slate-950 font-bold shadow-md ring-2 ring-amber-200/80'
                  : 'bg-white/10 text-slate-100 hover:bg-amber-500/25 hover:text-white'
              }`}
            >
              <span className="hidden 2xl:inline">{t.shell.nav.examForms}</span>
              <span className="2xl:hidden">{t.shell.nav.examFormsShort}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModule('student-seating')}
              className={`rounded-lg px-2 xl:px-2.5 py-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === 'student-seating'
                  ? 'bg-violet-400 text-slate-950 font-bold shadow-md ring-2 ring-violet-200/80'
                  : 'bg-white/10 text-slate-100 hover:bg-violet-500/25 hover:text-white'
              }`}
            >
              <span className="hidden 2xl:inline">{t.shell.nav.studentSeating}</span>
              <span className="2xl:hidden">{t.shell.nav.studentSeatingShort}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModule('student-lookup')}
              className={`rounded-lg px-2 xl:px-2.5 py-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === 'student-lookup'
                  ? 'bg-teal-400 text-slate-950 font-bold shadow-md ring-2 ring-teal-200/80'
                  : 'bg-white/10 text-slate-100 hover:bg-teal-500/25 hover:text-white'
              }`}
            >
              <span className="hidden 2xl:inline">{t.shell.nav.studentLookup}</span>
              <span className="2xl:hidden">{t.shell.nav.studentLookupShort}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModule('backup-manager')}
              className={`rounded-lg px-2 xl:px-2.5 py-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === 'backup-manager'
                  ? 'bg-rose-400 text-slate-950 font-bold shadow-md ring-2 ring-rose-200/80'
                  : 'bg-white/10 text-slate-100 hover:bg-rose-500/25 hover:text-white'
              }`}
            >
              <span className="hidden 2xl:inline">{t.shell.nav.backupManager}</span>
              <span className="2xl:hidden">{t.shell.nav.backupManagerShort}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModule('conflict-solver')}
              className={`rounded-lg px-2 xl:px-2.5 py-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeModule === 'conflict-solver'
                  ? 'bg-indigo-300 text-slate-950 font-bold shadow-md ring-2 ring-indigo-100/80'
                  : 'bg-white/10 text-slate-100 hover:bg-indigo-500/25 hover:text-white'
              }`}
            >
              <span className="hidden 2xl:inline">{t.shell.nav.conflictSolver}</span>
              <span className="2xl:hidden">{t.shell.nav.conflictSolverShort}</span>
            </button>
          </nav>

          {/* Zone 3: Language Switcher & Primary PWA Install Action */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative flex items-center rounded-lg border border-white/20 bg-white/10 px-2 py-1.5 text-xs sm:text-sm text-white hover:bg-white/15 transition-colors">
              <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0 me-1.5 pointer-events-none" />
              <label htmlFor="app-language-select" className="sr-only">
                {t.meta.selectLanguage}
              </label>
              <select
                id="app-language-select"
                value={lang}
                onChange={(e) => setLang(e.target.value as AppLanguage)}
                aria-label={t.meta.selectLanguage}
                className="bg-transparent text-white font-semibold text-xs sm:text-sm focus:outline-none cursor-pointer pe-1"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code} className="bg-slate-900 text-white">
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </div>
            <PWAInstallButton variant="primary" />
          </div>
        </div>

        {/* Compact / Mobile Module Switcher Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:hidden border-t border-slate-700/60 bg-slate-900/60 px-3 py-1.5 gap-1.5">
          <button
            type="button"
            onClick={() => setActiveModule('proctoring')}
            className={`rounded-md py-1.5 px-2 text-xs font-bold transition-colors truncate cursor-pointer ${
              activeModule === 'proctoring'
                ? 'bg-sky-400 text-slate-950 shadow-xs'
                : 'bg-white/10 text-slate-100 hover:bg-white/20'
            }`}
          >
            {t.shell.nav.proctoringShort}
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('exam-schedule')}
            className={`rounded-md py-1.5 px-2 text-xs font-bold transition-colors truncate cursor-pointer ${
              activeModule === 'exam-schedule'
                ? 'bg-emerald-400 text-slate-950 shadow-xs'
                : 'bg-white/10 text-slate-100 hover:bg-white/20'
            }`}
          >
            {t.shell.nav.examScheduleShort}
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('exam-forms')}
            className={`rounded-md py-1.5 px-2 text-xs font-bold transition-colors truncate cursor-pointer ${
              activeModule === 'exam-forms'
                ? 'bg-amber-400 text-slate-950 shadow-xs'
                : 'bg-white/10 text-slate-100 hover:bg-white/20'
            }`}
          >
            {t.shell.nav.examFormsShort}
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('student-seating')}
            className={`rounded-md py-1.5 px-2 text-xs font-bold transition-colors truncate cursor-pointer ${
              activeModule === 'student-seating'
                ? 'bg-violet-400 text-slate-950 shadow-xs'
                : 'bg-white/10 text-slate-100 hover:bg-white/20'
            }`}
          >
            {t.shell.nav.studentSeatingShort}
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('student-lookup')}
            className={`rounded-md py-1.5 px-2 text-xs font-bold transition-colors truncate cursor-pointer ${
              activeModule === 'student-lookup'
                ? 'bg-teal-400 text-slate-950 shadow-xs'
                : 'bg-white/10 text-slate-100 hover:bg-white/20'
            }`}
          >
            {t.shell.nav.studentLookupShort}
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('backup-manager')}
            className={`rounded-md py-1.5 px-2 text-xs font-bold transition-colors truncate cursor-pointer ${
              activeModule === 'backup-manager'
                ? 'bg-rose-400 text-slate-950 shadow-xs'
                : 'bg-white/10 text-slate-100 hover:bg-white/20'
            }`}
          >
            {t.shell.nav.backupManagerShort}
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('conflict-solver')}
            className={`rounded-md py-1.5 px-2 text-xs font-bold transition-colors truncate cursor-pointer ${
              activeModule === 'conflict-solver'
                ? 'bg-indigo-300 text-slate-950 shadow-xs'
                : 'bg-white/10 text-slate-100 hover:bg-white/20'
            }`}
          >
            {t.shell.nav.conflictSolverShort}
          </button>
        </div>
      </header>

      {/* Active Workspace */}
      <main className="flex-1">
        {activeModule === 'proctoring' ? (
          <ProctoringScheduler />
        ) : activeModule === 'exam-schedule' ? (
          <ExamScheduleBuilder />
        ) : activeModule === 'exam-forms' ? (
          <ExamFormsManager />
        ) : activeModule === 'student-seating' ? (
          <StudentSeatingManager onOpenStudentMode={openStandaloneStudentMode} />
        ) : activeModule === 'student-lookup' ? (
          <StudentHallLookup />
        ) : activeModule === 'backup-manager' ? (
          <BackupScheduleManager />
        ) : (
          <ConflictSolverWorkspace initialTab={solverInitialTab} />
        )}
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="no-print border-t border-slate-200 bg-white px-4 py-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="font-semibold text-slate-700">{t.shell.footer.schoolName}</span>
            <span aria-hidden="true">·</span>
            <span>{t.shell.footer.principal}</span>
            <span aria-hidden="true">·</span>
            <span>{t.shell.footer.autoSaveNote}</span>
          </div>
          <PWAInstallButton variant="subtle" />
        </div>
      </footer>

      <PWAInstallBanner visible={!showSplash} />
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <FirestoreErrorBoundary>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </FirestoreErrorBoundary>
  );
}
