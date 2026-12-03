import React, { useCallback, useEffect, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  FileDown,
  FileUp,
  ImageDown,
  Loader2,
  PenLine,
  Printer,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  createEmptyExamBuilderState,
  createStagePreset,
  EXAM_BUILDER_STORAGE_KEY,
  normalizeExamBuilderState,
  STAGE_PRESET_META,
} from '../../data/examBuilderPresets';
import { EducationStageId, ExamBuilderState } from '../../types/examBuilder';
import { ExamDay } from '../../types/schedule';
import { fromKurdishDigits, toKurdishDigits } from '../../utils/kurdishNumbers';
import { ExamBuilderEditor } from './ExamBuilderEditor';
import { ExamSheetPreview } from './ExamSheetPreview';

interface ExamScheduleBuilderViewProps {
  onNotify: (message: string) => void;
  printTriggerRef?: React.MutableRefObject<(() => void) | null>;
  invigilationDays?: ExamDay[];
}

function loadExamBuilderState(): ExamBuilderState {
  try {
    const raw = window.localStorage.getItem(EXAM_BUILDER_STORAGE_KEY);
    if (!raw) return createStagePreset('highschool');
    const parsed: unknown = JSON.parse(raw);
    return normalizeExamBuilderState(parsed) ?? createStagePreset('highschool');
  } catch {
    return createStagePreset('highschool');
  }
}

export const ExamScheduleBuilderView: React.FC<ExamScheduleBuilderViewProps> = ({
  onNotify,
  printTriggerRef,
  invigilationDays = [],
}) => {
  const [state, setState] = useState<ExamBuilderState>(() => loadExamBuilderState());
  const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit');
  const [exportingPng, setExportingPng] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [pageMetrics, setPageMetrics] = useState<{
    isOverflowing: boolean;
    usagePercent: number;
  }>({ isOverflowing: false, usagePercent: 0 });
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  // Measure live single-page A4 height fit using ResizeObserver
  const measureSinglePageFit = useCallback(() => {
    const sheetEl = sheetRef.current;
    const contentEl = contentRef.current;
    if (!sheetEl || !contentEl) return;

    const sheetWidth = sheetEl.getBoundingClientRect().width;
    if (sheetWidth < 100) return;

    // Printable single-page A4 aspect height accounting for 8mm margins
    const aspectRatio =
      state.appearance.orientation === 'landscape' ? 210 / 297 : 297 / 210;
    const maxSinglePageHeight = sheetWidth * aspectRatio * 0.94;

    // Sum intrinsic height of direct child blocks (header+table+guidelines + signatures)
    let intrinsicHeight = 0;
    for (let i = 0; i < contentEl.children.length; i++) {
      const child = contentEl.children[i] as HTMLElement;
      intrinsicHeight += child.getBoundingClientRect().height;
    }

    const usagePercent = Math.max(
      1,
      Math.round((intrinsicHeight / maxSinglePageHeight) * 100)
    );
    const isOverflowing = intrinsicHeight > maxSinglePageHeight + 4;

    setPageMetrics((prev) =>
      prev.isOverflowing === isOverflowing && prev.usagePercent === usagePercent
        ? prev
        : { isOverflowing, usagePercent }
    );
  }, [state.appearance.orientation]);

  useEffect(() => {
    measureSinglePageFit();
    const raf = window.requestAnimationFrame(measureSinglePageFit);

    const sheetEl = sheetRef.current;
    const contentEl = contentRef.current;
    if (!sheetEl || !contentEl || typeof ResizeObserver === 'undefined') {
      return () => window.cancelAnimationFrame(raf);
    }

    const observer = new ResizeObserver(() => {
      measureSinglePageFit();
    });
    observer.observe(sheetEl);
    observer.observe(contentEl);
    for (let i = 0; i < contentEl.children.length; i++) {
      observer.observe(contentEl.children[i]);
    }

    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [state, mobileView, measureSinglePageFit]);

  const handleAutoFitOnePage = () => {
    setState((prev) => {
      const nextPadding = Math.max(4, prev.appearance.rowPadding - 2);
      const nextFont =
        prev.appearance.rowPadding <= 6
          ? Math.max(0.85, Number((prev.appearance.fontScale - 0.05).toFixed(2)))
          : prev.appearance.fontScale;

      if (
        nextPadding === prev.appearance.rowPadding &&
        nextFont === prev.appearance.fontScale &&
        prev.appearance.orientation === 'landscape'
      ) {
        return {
          ...prev,
          appearance: {
            ...prev.appearance,
            orientation: 'portrait',
            rowPadding: 4,
            fontScale: 0.85,
          },
        };
      }

      return {
        ...prev,
        appearance: {
          ...prev.appearance,
          rowPadding: nextPadding,
          fontScale: nextFont,
        },
      };
    });
    onNotify('قەبارەی فۆنت و بۆشایی ڕیزەکان بۆ گونجاندن لەسەر یەک پەڕە ڕێکخران');
  };

  const handleImportFromInvigilation = () => {
    if (invigilationDays.length === 0) {
      onNotify('هیچ ڕۆژێکی تاقیکردنەوە لە بەشی خشتەی چاودێریدا نییە');
      return;
    }

    setState((prev) => {
      const convertedRows = invigilationDays.map((day, idx) => {
        const asciiDate = fromKurdishDigits(day.date).trim();
        const slashMatch = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(asciiDate);
        const isoDate = slashMatch
          ? `${slashMatch[1]}-${slashMatch[2].padStart(2, '0')}-${slashMatch[3].padStart(2, '0')}`
          : day.date;

        const subjectsByGrade: Record<string, string> = {};
        prev.gradeColumns.forEach((col, colIdx) => {
          subjectsByGrade[col.id] = colIdx === 0 ? day.subject : '';
        });

        return {
          id: `imp-${Date.now()}-${idx}`,
          date: isoDate,
          dayName: day.dayName,
          subjectsByGrade,
          extraNote: '',
        };
      });

      return {
        ...prev,
        rows: convertedRows,
      };
    });
    onNotify(
      `${toKurdishDigits(invigilationDays.length)} ڕۆژی تاقیکردنەوە لە خشتەی چاودێرییەوە هاوردە کران`
    );
  };

  // Auto-save to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(EXAM_BUILDER_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Gracefully ignore storage quota errors (e.g. very large logos)
    }
  }, [state]);

  const handlePrint = () => {
    window.print();
  };

  useEffect(() => {
    if (printTriggerRef) {
      printTriggerRef.current = handlePrint;
    }
    return () => {
      if (printTriggerRef) {
        printTriggerRef.current = null;
      }
    };
  }, [printTriggerRef]);

  const handleApplyStagePreset = (stage: EducationStageId) => {
    const preset = createStagePreset(stage);
    setState((prev) => ({
      ...preset,
      header: {
        ...preset.header,
        // Preserve already uploaded local logo if user had one
        logoDataUrl: prev.header.logoDataUrl,
        showLogo: prev.header.showLogo && Boolean(prev.header.logoDataUrl),
        logoPosition: prev.header.logoPosition,
        logoSize: prev.header.logoSize,
      },
    }));
    const label = STAGE_PRESET_META.find((s) => s.id === stage)?.label ?? '';
    onNotify(`قاڵبی ${label} بارکرا`);
  };

  const handleExportPng = async () => {
    if (exportingPng) return;

    // Ensure the preview node is visible on mobile before capturing
    const switchedOnMobile =
      window.innerWidth < 1024 && mobileView !== 'preview';
    if (switchedOnMobile) {
      setMobileView('preview');
      await new Promise((resolve) => window.setTimeout(resolve, 160));
    }

    const node = sheetRef.current;
    if (!node) {
      onNotify('تکایە سەرەتا پێشبینینی پەڕەکە بکەرەوە');
      return;
    }

    setExportingPng(true);
    try {
      if ('fonts' in document && document.fonts?.ready) {
        await document.fonts.ready;
      }

      const captureOptions = {
        cacheBust: true,
        pixelRatio: 3,
        backgroundColor: '#ffffff',
        skipAutoScale: true,
        style: {
          margin: '0',
          boxShadow: 'none',
          borderRadius: '0',
        },
      };

      let dataUrl: string;
      try {
        dataUrl = await toPng(node, captureOptions);
      } catch {
        dataUrl = await toPng(node, { ...captureOptions, skipFonts: true });
      }

      const safeTitle = (state.header.examTitle || 'خشتەی-تاقیکردنەوە')
        .trim()
        .replace(/[^\u0600-\u06FFa-zA-Z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .slice(0, 50);

      const link = document.createElement('a');
      link.download = `${safeTitle || 'خشتەی-تاقیکردنەوە'}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onNotify('وێنەی خشتەکە بە کوالێتی بەرز (PNG) دابەزێنرا');
    } catch {
      onNotify('هەڵەیەک لە دروستکردنی وێنەی PNG ڕوویدا، تکایە دووبارە هەوڵبدەرەوە');
    } finally {
      setExportingPng(false);
    }
  };

  const handleExportJson = () => {
    try {
      const jsonString = JSON.stringify(state, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `پاشەکەوتی-خشتەی-تاقیکردنەوە-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      onNotify('فایلی پاشەکەوتی JSON دابەزێنرا');
    } catch {
      onNotify('هەڵەیەک لە هەناردەکردنی فایلەکە ڕوویدا');
    }
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(String(reader.result ?? ''));
        const normalized = normalizeExamBuilderState(parsed);
        if (!normalized) {
          onNotify('فایلەکە پێکهاتەی دروستی خشتەی تاقیکردنەوەی تێدا نییە');
          return;
        }
        setState(normalized);
        onNotify('پاشەکەوتی خشتەکە بە سەرکەوتوویی هاوردە کرا');
      } catch {
        onNotify('نەتوانرا فایلی JSON بخوێنرێتەوە');
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleRestoreStageDefault = () => {
    setState(createStagePreset(state.stagePreset));
    setResetModalOpen(false);
    onNotify('قاڵبی نموونەیی قۆناغەکە گەڕێنرایەوە');
  };

  const handleClearBlank = () => {
    setState((prev) => createEmptyExamBuilderState(prev));
    setResetModalOpen(false);
    onNotify('ڕیزەکان و ڕێنماییەکان پاک کرانەوە');
  };

  return (
    <div className="space-y-5 print:space-y-0">
      {/* Dynamic @page orientation for Exam Schedule Builder printing */}
      <style>{`
        @media print {
          @page {
            size: A4 ${state.appearance.orientation};
            margin: 8mm;
          }
        }
      `}</style>

      {/* Workspace Header & Actions Bar (hidden in print) */}
      <section className="no-print bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-formal text-lg sm:text-xl font-bold text-[#0F2447]">
              خشتەساز — دروستکردنی خشتەی تاقیکردنەوەکان
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              دیزاین، ڕێکخستن، پشکنینی گونجاندنی یەک‌پەڕەی A4، دابەزاندنی وێنەی PNG و چاپی فەرمی بۆ هەموو قۆناغەکانی خوێندن.
            </p>
          </div>

          {/* Primary Export & Print Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportPng}
              disabled={exportingPng}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F2447] hover:bg-[#16325C] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {exportingPng ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ImageDown className="w-4 h-4" />
              )}
              <span>{exportingPng ? 'ئامادەکردنی وێنە...' : 'دابەزاندن وەک وێنە (PNG)'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#0F2447] bg-[#E5C16C] hover:bg-[#DFB654] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              <span>چاپکردن / PDF</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              title="هەناردەکردنی پاشەکەوتی JSON"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>پاشەکەوت (JSON)</span>
            </button>

            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              title="هاوردەکردنی پاشەکەوتی JSON"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <FileUp className="w-3.5 h-3.5" />
              <span>هاوردەکردن</span>
            </button>
            <input
              ref={jsonInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportJson}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              title="پاککردنەوە یان نوێکردنەوەی خشتە"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>پاککردنەوە / نوێکردنەوە</span>
            </button>
          </div>
        </div>

        {/* Quick Stage Presets Bar */}
        <div className="border-t border-slate-200 pt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">
              قاڵبی خێرای قۆناغەکان:
            </span>
            <div className="inline-flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
              {STAGE_PRESET_META.map((stage) => {
                const active = state.stagePreset === stage.id;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => handleApplyStagePreset(stage.id)}
                    title={stage.description}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-[#0F2447] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {stage.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="text-xs text-slate-500 flex items-center gap-2 tabular-nums">
            <span>{toKurdishDigits(state.gradeColumns.length)} پۆل / قۆناغ</span>
            <span aria-hidden="true">·</span>
            <span>{toKurdishDigits(state.rows.length)} ڕۆژ</span>
            <span aria-hidden="true">·</span>
            <span>
              A4 {state.appearance.orientation === 'portrait' ? 'ستوونی' : 'ئاسۆیی'}
            </span>
          </div>
        </div>
      </section>

      {/* Mobile View Switcher (Edit vs Live Preview) */}
      <div className="no-print lg:hidden bg-white border border-slate-200 rounded-xl p-1.5 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setMobileView('edit')}
          className={`flex items-center justify-center gap-2 py-2.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            mobileView === 'edit'
              ? 'bg-[#0F2447] text-white'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <PenLine className="w-4 h-4" />
          <span>دەستکاریکردنی خشتە</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileView('preview')}
          className={`flex items-center justify-center gap-2 py-2.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            mobileView === 'preview'
              ? 'bg-[#0F2447] text-white'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Eye className="w-4 h-4" />
          <span>پیشاندانی پەڕەی A4</span>
        </button>
      </div>

      {/* Main Responsive Split-Screen Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start print:block">
        {/* Editor Side (Right in RTL, hidden on print) */}
        <div
          className={`no-print lg:col-span-5 xl:col-span-4 ${
            mobileView === 'edit' ? 'block' : 'hidden lg:block'
          }`}
        >
          <ExamBuilderEditor
            state={state}
            onChange={setState}
            onNotify={onNotify}
            isOverflowing={pageMetrics.isOverflowing}
            pageUsagePercent={pageMetrics.usagePercent}
            onAutoFitOnePage={handleAutoFitOnePage}
            canImportInvigilationDays={invigilationDays.length > 0}
            onImportInvigilationDays={handleImportFromInvigilation}
          />
        </div>

        {/* Real-Time A4 Document Preview Side (Left in RTL, 100% full width in print) */}
        <div
          className={`lg:col-span-7 xl:col-span-8 lg:sticky lg:top-4 print:static print:w-full ${
            mobileView === 'preview' ? 'block' : 'hidden lg:block print:block'
          }`}
        >
          <div className="exam-sheet-preview-viewport bg-slate-200/70 border border-slate-300/80 rounded-xl p-3 sm:p-5 print:p-0">
            <div className="no-print flex flex-wrap items-center justify-between gap-2 mb-3 text-xs text-slate-600">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[#0F2447]">پێشبینینی ڕاستەوخۆی پەڕە</span>
                <span aria-hidden="true">·</span>
                <span>
                  {state.appearance.orientation === 'portrait'
                    ? 'A4 ستوونی (Portrait)'
                    : 'A4 ئاسۆیی (Landscape)'}
                </span>
                {pageMetrics.usagePercent > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold tabular-nums ${
                        pageMetrics.isOverflowing ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      {pageMetrics.isOverflowing ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {pageMetrics.isOverflowing
                          ? `لە یەک پەڕە تێپەڕیوە (${toKurdishDigits(pageMetrics.usagePercent)}٪)`
                          : `گونجاوە بۆ ١ پەڕە (${toKurdishDigits(pageMetrics.usagePercent)}٪)`}
                      </span>
                    </span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={handleExportPng}
                disabled={exportingPng}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2447] hover:underline underline-offset-2 disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>داگرتن بۆ تێلێگرام و واتسئاپ</span>
              </button>
            </div>

            {pageMetrics.isOverflowing && (
              <div className="no-print mb-3 px-3.5 py-2.5 bg-amber-50 border border-amber-300 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    ناوەڕۆکی خشتەکە لە بەرزی یەک پەڕەی A4 تێپەڕیوە و لە کاتی چاپدا دەچێتە پەڕەی دووەم.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleAutoFitOnePage}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  گونجاندنی خۆکار لەسەر ١ پەڕە
                </button>
              </div>
            )}

            <div className="exam-sheet-scale-frame overflow-x-auto pb-1 print:overflow-visible print:pb-0">
              <ExamSheetPreview
                state={state}
                sheetRef={sheetRef}
                contentRef={contentRef}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Reset / Restore Confirmation Modal */}
      {resetModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exam-builder-reset-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-amber-50 text-amber-700 shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    id="exam-builder-reset-title"
                    className="font-formal text-base font-bold text-[#0F2447]"
                  >
                    پاککردنەوە و نوێکردنەوەی خشتە
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    شێوازی دڵخوازت هەڵبژێرە بۆ نوێکردنەوەی خشتەی تاقیکردنەوەکان.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                aria-label="داخستن"
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleRestoreStageDefault}
                className="w-full text-right p-3 rounded-lg border border-slate-200 hover:border-[#0F2447] hover:bg-slate-50 transition-colors"
              >
                <div className="text-xs font-bold text-[#0F2447]">
                  گەڕاندنەوەی قاڵبی ئامادەکراو
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  خشتە و ڕێنماییەکان دەگەڕێنێتەوە بۆ داتای نموونەیی قۆناغی ئێستا.
                </div>
              </button>

              <button
                type="button"
                onClick={handleClearBlank}
                className="w-full text-right p-3 rounded-lg border border-rose-200 hover:border-rose-400 hover:bg-rose-50/60 transition-colors"
              >
                <div className="text-xs font-bold text-rose-700">
                  پاککردنەوەی تەواوی وانە و ڕێنماییەکان
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  هەموو ڕیزەکانی خشتەکە دەسڕێتەوە تا لە سەرەتاوە بە خۆت بینووسیتەوە.
                </div>
              </button>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                پاشگەزبوونەوە
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
