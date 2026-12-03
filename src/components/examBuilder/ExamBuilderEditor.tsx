import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Building2,
  CheckCircle2,
  Columns3,
  Copy,
  FileText,
  Image as ImageIcon,
  Import,
  Palette,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ALL_KURDISH_WEEKDAYS,
  getKurdishWeekdayFromDate,
  QUICK_GRADE_GROUP_TEMPLATES,
  READY_MADE_GUIDELINES,
} from '../../data/examBuilderPresets';
import {
  ExamBuilderState,
  ExamGuidelineItem,
  ExamScheduleRow,
  GradeColumn,
  LogoPosition,
  SheetThemeId,
} from '../../types/examBuilder';
import { toKurdishDigits } from '../../utils/kurdishNumbers';

type EditorSection = 'header' | 'rows' | 'guidelines' | 'appearance';

interface ExamBuilderEditorProps {
  state: ExamBuilderState;
  onChange: React.Dispatch<React.SetStateAction<ExamBuilderState>>;
  onNotify: (message: string) => void;
  isOverflowing: boolean;
  pageUsagePercent: number;
  onAutoFitOnePage: () => void;
  canImportInvigilationDays?: boolean;
  onImportInvigilationDays?: () => void;
}

const FONT_SCALE_STEPS = [0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15];
const ROW_PADDING_STEPS = [4, 6, 8, 10, 12, 14];
const LOGO_SIZE_STEPS = [48, 60, 74, 88, 104];

function snapToStep(value: number, steps: number[]): number {
  return steps.reduce((prev, curr) =>
    Math.abs(curr - value) < Math.abs(prev - value) ? curr : prev
  );
}

export const ExamBuilderEditor: React.FC<ExamBuilderEditorProps> = ({
  state,
  onChange,
  onNotify,
  isOverflowing,
  pageUsagePercent,
  onAutoFitOnePage,
  canImportInvigilationDays = false,
  onImportInvigilationDays,
}) => {
  const [activeSection, setActiveSection] = useState<EditorSection>('rows');
  const [showPresetRulesPicker, setShowPresetRulesPicker] = useState(false);
  const [showGradeColumnsPanel, setShowGradeColumnsPanel] = useState(true);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const sectionTabs: Array<{
    id: EditorSection;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'header', label: 'سەرپەڕە و لۆگۆ', icon: <Building2 className="w-3.5 h-3.5" /> },
    { id: 'rows', label: 'پۆل و وانەکان', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'guidelines', label: 'ڕێنمایی و واژۆ', icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'appearance', label: 'دیزاین و پەڕە', icon: <Palette className="w-3.5 h-3.5" /> },
  ];

  // Header handlers
  const updateHeader = (updates: Partial<ExamBuilderState['header']>) => {
    onChange((prev) => ({
      ...prev,
      header: { ...prev.header, ...updates },
    }));
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('تکایە تەنها فایلی وێنە هەڵبژێرە بۆ لۆگۆ');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      onNotify('قەبارەی وێنەی لۆگۆ دەبێت لە ٤ مێگابایت کەمتر بێت');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateHeader({ logoDataUrl: reader.result, showLogo: true });
        onNotify('لۆگۆ بە سەرکەوتوویی بارکرا');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Grade / Stage Columns handlers
  const handleAddGradeColumn = () => {
    const nextNumber = state.gradeColumns.length + 1;
    const defaultLabel =
      state.stagePreset === 'university'
        ? `قۆناغی ${toKurdishDigits(nextNumber)}`
        : `پۆلی ${toKurdishDigits(nextNumber)}`;
    const newCol: GradeColumn = {
      id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      label: defaultLabel,
    };

    onChange((prev) => {
      const nextCols = [...prev.gradeColumns, newCol];
      return {
        ...prev,
        gradeColumns: nextCols,
        appearance:
          nextCols.length >= 5 && prev.appearance.orientation === 'portrait'
            ? { ...prev.appearance, orientation: 'landscape' }
            : prev.appearance,
      };
    });
    onNotify(`ستوونی «${defaultLabel}» زیاد کرا`);
  };

  const handleRenameGradeColumn = (id: string, label: string) => {
    onChange((prev) => ({
      ...prev,
      gradeColumns: prev.gradeColumns.map((col) =>
        col.id === id ? { ...col, label } : col
      ),
    }));
  };

  const handleMoveGradeColumn = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= state.gradeColumns.length) return;
    onChange((prev) => {
      const next = [...prev.gradeColumns];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, gradeColumns: next };
    });
  };

  const handleDeleteGradeColumn = (id: string) => {
    if (state.gradeColumns.length <= 1) {
      onNotify('دەبێت لانیکەم یەک پۆل یان قۆناغ لە خشتەکەدا بمێنێتەوە');
      return;
    }
    onChange((prev) => ({
      ...prev,
      gradeColumns: prev.gradeColumns.filter((col) => col.id !== id),
      rows: prev.rows.map((row) => {
        const nextSubjects = { ...row.subjectsByGrade };
        delete nextSubjects[id];
        return { ...row, subjectsByGrade: nextSubjects };
      }),
    }));
  };

  const handleApplyGradeGroupTemplate = (
    columns: GradeColumn[],
    stageLabel: string
  ) => {
    onChange((prev) => {
      const shouldLandscape = columns.length >= 4;
      const compactScale = columns.length >= 7 ? 0.9 : columns.length >= 5 ? 0.95 : 1;
      const compactPadding = columns.length >= 7 ? 6 : 8;

      const updatedRows = prev.rows.map((row) => {
        const nextSubjects: Record<string, string> = {};
        columns.forEach((col, colIdx) => {
          if (row.subjectsByGrade[col.id] !== undefined) {
            nextSubjects[col.id] = row.subjectsByGrade[col.id];
          } else {
            const fallbackCol = prev.gradeColumns[colIdx];
            nextSubjects[col.id] = fallbackCol
              ? row.subjectsByGrade[fallbackCol.id] ?? ''
              : '';
          }
        });
        return { ...row, subjectsByGrade: nextSubjects };
      });

      return {
        ...prev,
        header: {
          ...prev.header,
          stageLabel,
        },
        gradeColumns: columns.map((c) => ({ ...c })),
        rows: updatedRows,
        appearance: {
          ...prev.appearance,
          orientation: shouldLandscape ? 'landscape' : 'portrait',
          fontScale: compactScale,
          rowPadding: compactPadding,
        },
      };
    });
    onNotify(`ستوونەکان بۆ «${stageLabel}» نوێ کرانەوە`);
  };

  // Row handlers
  const handleAddRow = () => {
    const lastRow = state.rows[state.rows.length - 1];
    let nextDate = '';
    let nextDay = 'یەکشەممە';

    if (lastRow && /^\d{4}-\d{2}-\d{2}$/.test(lastRow.date)) {
      const [y, m, d] = lastRow.date.split('-').map(Number);
      const dt = new Date(y, m - 1, d + 1);
      // Skip Friday automatically when auto-advancing exam dates
      if (dt.getDay() === 5) {
        dt.setDate(dt.getDate() + 1);
      }
      const yyyy = dt.getFullYear();
      const mm = String(dt.getMonth() + 1).padStart(2, '0');
      const dd = String(dt.getDate()).padStart(2, '0');
      nextDate = `${yyyy}-${mm}-${dd}`;
      nextDay = getKurdishWeekdayFromDate(nextDate) ?? nextDay;
    }

    const emptySubjects: Record<string, string> = {};
    for (const col of state.gradeColumns) {
      emptySubjects[col.id] = '';
    }

    const newRow: ExamScheduleRow = {
      id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: nextDate,
      dayName: nextDay,
      subjectsByGrade: emptySubjects,
      extraNote: '',
    };

    onChange((prev) => ({ ...prev, rows: [...prev.rows, newRow] }));
  };

  const handleUpdateRow = (id: string, updates: Partial<ExamScheduleRow>) => {
    onChange((prev) => ({
      ...prev,
      rows: prev.rows.map((row) => (row.id === id ? { ...row, ...updates } : row)),
    }));
  };

  const handleUpdateRowSubject = (
    rowId: string,
    gradeColId: string,
    subject: string
  ) => {
    onChange((prev) => ({
      ...prev,
      rows: prev.rows.map((row) =>
        row.id === rowId
          ? {
              ...row,
              subjectsByGrade: {
                ...row.subjectsByGrade,
                [gradeColId]: subject,
              },
            }
          : row
      ),
    }));
  };

  const handleDateChange = (id: string, isoDate: string) => {
    const detectedWeekday = getKurdishWeekdayFromDate(isoDate);
    onChange((prev) => ({
      ...prev,
      rows: prev.rows.map((row) =>
        row.id === id
          ? {
              ...row,
              date: isoDate,
              dayName: detectedWeekday ?? row.dayName,
            }
          : row
      ),
    }));
  };

  const handleMoveRow = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= state.rows.length) return;
    onChange((prev) => {
      const next = [...prev.rows];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, rows: next };
    });
  };

  const handleDuplicateRow = (index: number) => {
    const source = state.rows[index];
    if (!source) return;
    const copy: ExamScheduleRow = {
      ...source,
      subjectsByGrade: { ...source.subjectsByGrade },
      id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    onChange((prev) => {
      const next = [...prev.rows];
      next.splice(index + 1, 0, copy);
      return { ...prev, rows: next };
    });
    onNotify('ڕیزەکە کۆپی کرا');
  };

  const handleDeleteRow = (id: string) => {
    onChange((prev) => ({
      ...prev,
      rows: prev.rows.filter((row) => row.id !== id),
    }));
  };

  // Guidelines handlers
  const handleAddGuideline = (text = '') => {
    const newItem: ExamGuidelineItem = {
      id: `guide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text,
    };
    onChange((prev) => ({
      ...prev,
      showGuidelines: true,
      guidelines: [...prev.guidelines, newItem],
    }));
  };

  const handleInsertReadyRule = (ruleText: string) => {
    const exists = state.guidelines.some((g) => g.text.trim() === ruleText.trim());
    if (exists) {
      onNotify('ئەم ڕێنماییە پێشتر لە لیستەکەدا هەیە');
      return;
    }
    handleAddGuideline(ruleText);
    onNotify('ڕێنماییەکە زیاد کرا');
  };

  const handleInsertAllStandardRules = () => {
    const existingSet = new Set(state.guidelines.map((g) => g.text.trim()));
    const toAdd = READY_MADE_GUIDELINES.filter((rule) => !existingSet.has(rule.trim()));
    if (toAdd.length === 0) {
      onNotify('هەموو ڕێنماییە ئامادەکراوەکان پێشتر زیاد کراون');
      return;
    }
    const now = Date.now();
    const additions: ExamGuidelineItem[] = toAdd.map((text, i) => ({
      id: `guide-${now}-${i}`,
      text,
    }));
    onChange((prev) => ({
      ...prev,
      showGuidelines: true,
      guidelines: [...prev.guidelines, ...additions],
    }));
    setShowPresetRulesPicker(false);
    onNotify(`${toKurdishDigits(additions.length)} ڕێنمایی ئامادەکراو زیاد کران`);
  };

  const handleUpdateGuideline = (id: string, text: string) => {
    onChange((prev) => ({
      ...prev,
      guidelines: prev.guidelines.map((g) => (g.id === id ? { ...g, text } : g)),
    }));
  };

  const handleMoveGuideline = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= state.guidelines.length) return;
    onChange((prev) => {
      const next = [...prev.guidelines];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, guidelines: next };
    });
  };

  const handleDeleteGuideline = (id: string) => {
    onChange((prev) => ({
      ...prev,
      guidelines: prev.guidelines.filter((g) => g.id !== id),
    }));
  };

  // Appearance & Signatures handlers
  const updateSignatures = (updates: Partial<ExamBuilderState['signatures']>) => {
    onChange((prev) => ({
      ...prev,
      signatures: { ...prev.signatures, ...updates },
    }));
  };

  const updateAppearance = (updates: Partial<ExamBuilderState['appearance']>) => {
    onChange((prev) => ({
      ...prev,
      appearance: { ...prev.appearance, ...updates },
    }));
  };

  const themeOptions: Array<{
    id: SheetThemeId;
    name: string;
    desc: string;
  }> = [
    {
      id: 'navy',
      name: 'مۆدێرن و فەرمی',
      desc: 'شینی تۆخ و هێڵی زێڕین بۆ خشتەی فەرمی',
    },
    {
      id: 'minimal',
      name: 'سادە و کلاسیک',
      desc: 'ڕەش و سپی پوخت و گونجاو بۆ چاپی کەم‌حیبر',
    },
    {
      id: 'academic',
      name: 'ڕەنگاوڕەنگی هێمن',
      desc: 'سەوزی ئەکادیمی هێمن بۆ بنەڕەتی و زانکۆ',
    },
  ];

  const logoPositions: Array<{ id: LogoPosition; label: string }> = [
    { id: 'right', label: 'لای ڕاست' },
    { id: 'center', label: 'ناوەڕاست' },
    { id: 'both', label: 'هەردوو لا' },
  ];

  const currentFontStepIndex = FONT_SCALE_STEPS.indexOf(
    snapToStep(state.appearance.fontScale, FONT_SCALE_STEPS)
  );
  const currentPaddingStepIndex = ROW_PADDING_STEPS.indexOf(
    snapToStep(state.appearance.rowPadding, ROW_PADDING_STEPS)
  );
  const currentLogoStepIndex = LOGO_SIZE_STEPS.indexOf(
    snapToStep(state.header.logoSize, LOGO_SIZE_STEPS)
  );

  const stageQuickTemplates = QUICK_GRADE_GROUP_TEMPLATES[state.stagePreset] ?? [];

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
      {/* Segmented Editor Section Switcher */}
      <div
        className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-2 bg-slate-50 border-b border-slate-200"
        role="tablist"
        aria-label="بەشەکانی دەستکاریکردنی خشتە"
      >
        {sectionTabs.map((tab) => {
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveSection(tab.id)}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#0F2447] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Section Content */}
      <div className="p-4 sm:p-5 space-y-5">
        {/* SECTION 1: HEADER & LOGO */}
        {activeSection === 'header' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#0F2447]">
                زانیارییەکانی دامەزراوە و سەرپەڕە
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                هەموو گۆڕانکارییەکان ڕاستەوخۆ لەسەر پەڕەی پێشبینین دەردەکەون.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  وەزارەت / بەڕێوەبەرایەتی (ئارەزوومەندانە)
                </label>
                <input
                  type="text"
                  value={state.header.directorateSubtitle}
                  onChange={(e) => updateHeader({ directorateSubtitle: e.target.value })}
                  placeholder="نموونە: بەڕێوەبەرایەتی پەروەردەی ڕانیە"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2447]/20 focus:border-[#0F2447]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ناوی قوتابخانە / خوێندنگە / کۆلێژ
                </label>
                <input
                  type="text"
                  value={state.header.institutionName}
                  onChange={(e) => updateHeader({ institutionName: e.target.value })}
                  placeholder="نموونە: ئامادەیی (زەند)ی وێژەیی"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2447]/20 focus:border-[#0F2447]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ناونیشانی خشتەی تاقیکردنەوە
                </label>
                <input
                  type="text"
                  value={state.header.examTitle}
                  onChange={(e) => updateHeader({ examTitle: e.target.value })}
                  placeholder="نموونە: خشتەی تاقیکردنەوەکانی کۆتایی وەرزی دووەم"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2447]/20 focus:border-[#0F2447]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ساڵی خوێندن
                  </label>
                  <input
                    type="text"
                    value={state.header.academicYear}
                    onChange={(e) => updateHeader({ academicYear: e.target.value })}
                    placeholder="٢٠٢٥ - ٢٠٢٦"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2447]/20 focus:border-[#0F2447]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    قۆناغ / پۆل / بەش
                  </label>
                  <input
                    type="text"
                    value={state.header.stageLabel}
                    onChange={(e) => updateHeader({ stageLabel: e.target.value })}
                    placeholder="نموونە: هەموو پۆلەکانی ئامادەیی"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2447]/20 focus:border-[#0F2447]"
                  />
                </div>
              </div>
            </div>

            {/* Logo Uploader */}
            <div className="border-t border-slate-200 pt-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-[#0F2447]" />
                  <h4 className="text-sm font-bold text-[#0F2447]">لۆگۆی دامەزراوە</h4>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 select-none">
                  <input
                    type="checkbox"
                    checked={state.header.showLogo}
                    onChange={(e) => updateHeader({ showLogo: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 accent-[#0F2447]"
                  />
                  <span>پیشاندانی لۆگۆ</span>
                </label>
              </div>

              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoFileChange}
                className="hidden"
              />

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F2447] hover:bg-[#16325C] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {state.header.logoDataUrl ? 'گۆڕینی لۆگۆ' : 'بارکردنی لۆگۆ لە ئامێرەوە'}
                  </span>
                </button>

                {state.header.logoDataUrl && (
                  <>
                    <img
                      src={state.header.logoDataUrl}
                      alt="پێشبینینی لۆگۆ"
                      referrerPolicy="no-referrer"
                      className="h-10 w-10 object-contain rounded border border-slate-200 bg-slate-50 p-1"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        updateHeader({ logoDataUrl: null, showLogo: false });
                        onNotify('لۆگۆ لابرا');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-lg border border-rose-200 transition-colors whitespace-nowrap shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>لابردن</span>
                    </button>
                  </>
                )}
              </div>

              {state.header.logoDataUrl && state.header.showLogo && (
                <div className="space-y-3 pt-2">
                  <div>
                    <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                      شوێنی لۆگۆ لە سەرپەڕەدا
                    </span>
                    <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
                      {logoPositions.map((pos) => {
                        const selected = state.header.logoPosition === pos.id;
                        return (
                          <button
                            key={pos.id}
                            type="button"
                            onClick={() => updateHeader({ logoPosition: pos.id })}
                            className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                              selected
                                ? 'bg-white text-[#0F2447] shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {pos.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-700">قەبارەی لۆگۆ</span>
                      <span className="text-slate-500 tabular-nums">
                        {toKurdishDigits(state.header.logoSize)} پیکسڵ
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={LOGO_SIZE_STEPS.length - 1}
                      step={1}
                      value={currentLogoStepIndex === -1 ? 2 : currentLogoStepIndex}
                      onChange={(e) =>
                        updateHeader({
                          logoSize: LOGO_SIZE_STEPS[Number(e.target.value)] ?? 74,
                        })
                      }
                      className="w-full accent-[#0F2447]"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SECTION 2: MULTI-GRADE COLUMNS & EXAM ROWS */}
        {activeSection === 'rows' && (
          <div className="space-y-4">
            {/* Grade / Stage Columns Manager */}
            <div className="border border-slate-200 rounded-lg bg-slate-50/70 overflow-hidden">
              <div className="px-3 py-2.5 flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setShowGradeColumnsPanel((v) => !v)}
                  className="flex items-center gap-2 text-xs font-bold text-[#0F2447] text-right"
                >
                  <Columns3 className="w-4 h-4 shrink-0" />
                  <span>
                    پۆل و قۆناغەکانی ناو خشتە ({toKurdishDigits(state.gradeColumns.length)})
                  </span>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleAddGradeColumn}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-[#0F2447] hover:bg-[#16325C] rounded-md transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3 h-3" />
                    <span>زیادکردنی پۆل/قۆناغ</span>
                  </button>
                </div>
              </div>

              {showGradeColumnsPanel && (
                <div className="p-3 space-y-3">
                  {/* Quick Stage Grade Group Shortcuts */}
                  {stageQuickTemplates.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="block text-[11px] font-semibold text-slate-500">
                        دابەشکردنی خێرای پۆلەکان لەسەر یەک پەڕە:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {stageQuickTemplates.map((tpl) => (
                          <button
                            key={tpl.label}
                            type="button"
                            onClick={() =>
                              handleApplyGradeGroupTemplate(tpl.columns, tpl.stageLabel)
                            }
                            className="px-2.5 py-1 text-[11px] font-semibold text-[#0F2447] bg-white hover:bg-[#0F2447] hover:text-white border border-slate-300 rounded-md transition-colors whitespace-nowrap"
                          >
                            {tpl.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Editable Column Names */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {state.gradeColumns.map((col, idx) => (
                      <div
                        key={col.id}
                        className="flex items-center gap-1 bg-white border border-slate-200 rounded-md px-2 py-1"
                      >
                        <span className="text-[11px] font-bold text-slate-400 tabular-nums w-4 text-center shrink-0">
                          {toKurdishDigits(idx + 1)}
                        </span>
                        <input
                          type="text"
                          value={col.label}
                          onChange={(e) =>
                            handleRenameGradeColumn(col.id, e.target.value)
                          }
                          aria-label={`ناوی ستوونی ${idx + 1}`}
                          className="flex-1 min-w-0 text-xs font-medium text-slate-800 bg-transparent focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleMoveGradeColumn(idx, -1)}
                          disabled={idx === 0}
                          title="بردنە پێش"
                          aria-label="بردنە پێش"
                          className="p-0.5 text-slate-400 hover:text-[#0F2447] disabled:opacity-25"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveGradeColumn(idx, 1)}
                          disabled={idx === state.gradeColumns.length - 1}
                          title="بردنە دواوە"
                          aria-label="بردنە دواوە"
                          className="p-0.5 text-slate-400 hover:text-[#0F2447] disabled:opacity-25"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteGradeColumn(col.id)}
                          disabled={state.gradeColumns.length <= 1}
                          title="سڕینەوەی ستوون"
                          aria-label="سڕینەوەی ستوون"
                          className="p-0.5 text-slate-400 hover:text-rose-600 disabled:opacity-25"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Rows Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#0F2447]">
                  ڕۆژ و وانەکانی تاقیکردنەوە ({toKurdishDigits(state.rows.length)} ڕۆژ)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  بە هەڵبژاردنی بەروار، ڕۆژەکە خۆکارانە بە کوردی دیاری دەکرێت.
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {canImportInvigilationDays && onImportInvigilationDays && (
                  <button
                    type="button"
                    onClick={onImportInvigilationDays}
                    title="هاوردەکردنی ڕۆژ و وانەکان لە بەشی خشتەی چاودێرییەوە"
                    className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-[#0F2447] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Import className="w-3.5 h-3.5" />
                    <span>هاوردە لە چاودێری</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#0F2447] hover:bg-[#16325C] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>زیادکردنی ڕۆژ</span>
                </button>
              </div>
            </div>

            {/* Optional Extra Column Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-lg">
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 select-none">
                <input
                  type="checkbox"
                  checked={state.showExtraColumn}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, showExtraColumn: e.target.checked }))
                  }
                  className="w-4 h-4 rounded border-slate-300 accent-[#0F2447]"
                />
                <span>ستوونی زیادە (هۆڵ / تێبینی)</span>
              </label>

              {state.showExtraColumn && (
                <input
                  type="text"
                  value={state.extraColumnTitle}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, extraColumnTitle: e.target.value }))
                  }
                  aria-label="ناونیشانی ستوونی زیادە"
                  placeholder="هۆڵ / تێبینی"
                  className="w-36 px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
                />
              )}
            </div>

            {/* Exam Rows List */}
            {state.rows.length === 0 ? (
              <div className="text-center py-8 px-4 border border-dashed border-slate-300 rounded-lg space-y-2">
                <p className="text-sm font-medium text-slate-600">
                  هیچ ڕۆژێک لە خشتەکەدا نییە
                </p>
                <p className="text-xs text-slate-500">
                  بۆ دەستپێکردن، ڕۆژێکی نوێ زیاد بکە یان قاڵبێکی قۆناغ لە سەرەوە هەڵبژێرە.
                </p>
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="inline-flex items-center gap-1.5 mt-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F2447] hover:bg-[#16325C] rounded-lg transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>زیادکردنی یەکەم ڕۆژ</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                {state.rows.map((row, index) => (
                  <div
                    key={row.id}
                    className="p-3 bg-white hover:bg-slate-50/70 transition-colors space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0F2447] tabular-nums">
                        ڕۆژی {toKurdishDigits(index + 1)}
                        {row.dayName ? ` · ${row.dayName}` : ''}
                      </span>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveRow(index, -1)}
                          disabled={index === 0}
                          title="بردنە سەرەوە"
                          aria-label="بردنە سەرەوە"
                          className="p-1.5 text-slate-500 hover:text-[#0F2447] hover:bg-slate-100 rounded disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveRow(index, 1)}
                          disabled={index === state.rows.length - 1}
                          title="بردنە خوارەوە"
                          aria-label="بردنە خوارەوە"
                          className="p-1.5 text-slate-500 hover:text-[#0F2447] hover:bg-slate-100 rounded disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateRow(index)}
                          title="کۆپیکردنی ڕیز"
                          aria-label="کۆپیکردنی ڕیز"
                          className="p-1.5 text-slate-500 hover:text-[#0F2447] hover:bg-slate-100 rounded transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(row.id)}
                          title="سڕینەوەی ڕیز"
                          aria-label="سڕینەوەی ڕیز"
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Date & Weekday */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 mb-0.5">
                          بەروار
                        </label>
                        <input
                          type="date"
                          value={/^\d{4}-\d{2}-\d{2}$/.test(row.date) ? row.date : ''}
                          onChange={(e) => handleDateChange(row.id, e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#0F2447] tabular-nums"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 mb-0.5">
                          ڕۆژ
                        </label>
                        <select
                          value={row.dayName}
                          onChange={(e) => handleUpdateRow(row.id, { dayName: e.target.value })}
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#0F2447]"
                        >
                          {!ALL_KURDISH_WEEKDAYS.includes(
                            row.dayName as (typeof ALL_KURDISH_WEEKDAYS)[number]
                          ) &&
                            row.dayName && <option value={row.dayName}>{row.dayName}</option>}
                          {ALL_KURDISH_WEEKDAYS.map((day) => (
                            <option key={day} value={day}>
                              {day}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Subjects per Grade / Stage Column */}
                    <div
                      className={`grid gap-2 pt-1 ${
                        state.gradeColumns.length === 1
                          ? 'grid-cols-1'
                          : state.gradeColumns.length >= 6
                            ? 'grid-cols-2 sm:grid-cols-3'
                            : 'grid-cols-1 sm:grid-cols-2'
                      }`}
                    >
                      {state.gradeColumns.map((col) => (
                        <div key={col.id}>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-0.5 truncate">
                            {col.label || 'قۆناغ'}
                          </label>
                          <input
                            type="text"
                            value={row.subjectsByGrade[col.id] ?? ''}
                            onChange={(e) =>
                              handleUpdateRowSubject(row.id, col.id, e.target.value)
                            }
                            placeholder="وانە (بەتاڵ = —)"
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#0F2447]"
                          />
                        </div>
                      ))}
                    </div>

                    {state.showExtraColumn && (
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 mb-0.5">
                          {state.extraColumnTitle.trim() || 'هۆڵ / تێبینی'}
                        </label>
                        <input
                          type="text"
                          value={row.extraNote}
                          onChange={(e) =>
                            handleUpdateRow(row.id, { extraNote: e.target.value })
                          }
                          placeholder="تێبینی یان ژمارەی هۆڵ"
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#0F2447]"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {state.rows.length > 0 && (
              <button
                type="button"
                onClick={handleAddRow}
                className="w-full py-2.5 border border-dashed border-slate-300 hover:border-[#0F2447] hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-600 hover:text-[#0F2447] flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>زیادکردنی ڕۆژی نوێ لە خوارەوە</span>
              </button>
            )}
          </div>
        )}

        {/* SECTION 3: GUIDELINES & SIGNATURES */}
        {activeSection === 'guidelines' && (
          <div className="space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#0F2447]">
                  سندوقی ڕێنماییەکانی لیژنەی تاقیکردنەوەکان
                </h3>
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 select-none">
                  <input
                    type="checkbox"
                    checked={state.showGuidelines}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, showGuidelines: e.target.checked }))
                    }
                    className="w-4 h-4 rounded border-slate-300 accent-[#0F2447]"
                  />
                  <span>پیشاندان</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ناونیشانی سندوقی ڕێنماییەکان
                </label>
                <input
                  type="text"
                  value={state.guidelinesTitle}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, guidelinesTitle: e.target.value }))
                  }
                  placeholder="ڕێنماییەکانی لیژنەی تاقیکردنەوەکان"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2447]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({ ...prev, guidelinesStyle: 'numbered' }))
                    }
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      state.guidelinesStyle === 'numbered'
                        ? 'bg-white text-[#0F2447] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    ژمارەیی (١، ٢، ٣)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({ ...prev, guidelinesStyle: 'bulleted' }))
                    }
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      state.guidelinesStyle === 'bulleted'
                        ? 'bg-white text-[#0F2447] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    خاڵبەندی (•)
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowPresetRulesPicker((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F2447] bg-[#E5C16C]/30 hover:bg-[#E5C16C]/50 border border-[#C9A24B]/50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>زیادکردنی ڕێنمایی ئامادەکراو</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddGuideline('')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#0F2447] hover:bg-[#16325C] rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>نوێ</span>
                  </button>
                </div>
              </div>

              {/* Ready-made Kurdish Guidelines Picker */}
              {showPresetRulesPicker && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F2447]">
                      ڕێنماییە ستانداردەکان (کرتە بکە بۆ زیادکردن)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleInsertAllStandardRules}
                        className="text-xs font-semibold text-[#0F2447] underline underline-offset-2 hover:text-[#16325C]"
                      >
                        زیادکردنی هەموویان
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowPresetRulesPicker(false)}
                        aria-label="داخستن"
                        className="p-1 text-slate-400 hover:text-slate-700"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 max-h-52 overflow-y-auto">
                    {READY_MADE_GUIDELINES.map((rule, idx) => {
                      const alreadyAdded = state.guidelines.some(
                        (g) => g.text.trim() === rule.trim()
                      );
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleInsertReadyRule(rule)}
                          disabled={alreadyAdded}
                          className={`w-full text-right p-2 rounded-md border text-xs leading-relaxed transition-colors ${
                            alreadyAdded
                              ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-default'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-[#0F2447] hover:bg-[#0F2447]/[0.03]'
                          }`}
                        >
                          {rule}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Current Guidelines List */}
              {state.guidelines.length === 0 ? (
                <div className="text-center py-5 px-3 border border-dashed border-slate-300 rounded-lg text-xs text-slate-500">
                  هیچ ڕێنماییەک زیاد نەکراوە. دەتوانیت ڕێنمایی نوێ بنووسیت یان لە ڕێنماییە
                  ئامادەکراوەکان هەڵبژێریت.
                </div>
              ) : (
                <div className="space-y-2">
                  {state.guidelines.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-start gap-2 p-2 border border-slate-200 rounded-lg bg-white"
                    >
                      <span className="text-xs font-bold text-slate-400 pt-1.5 w-5 text-center shrink-0 tabular-nums">
                        {state.guidelinesStyle === 'numbered'
                          ? `${toKurdishDigits(idx + 1)}.`
                          : '•'}
                      </span>
                      <textarea
                        rows={2}
                        value={item.text}
                        onChange={(e) => handleUpdateGuideline(item.id, e.target.value)}
                        placeholder="دەقی ڕێنماییەکە لێرە بنووسە..."
                        className="flex-1 text-xs leading-relaxed p-1.5 border border-slate-200 rounded-md focus:outline-none focus:border-[#0F2447] resize-y"
                      />
                      <div className="flex flex-col gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveGuideline(idx, -1)}
                          disabled={idx === 0}
                          title="بردنە سەرەوە"
                          aria-label="بردنە سەرەوە"
                          className="p-1 text-slate-400 hover:text-[#0F2447] disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveGuideline(idx, 1)}
                          disabled={idx === state.guidelines.length - 1}
                          title="بردنە خوارەوە"
                          aria-label="بردنە خوارەوە"
                          className="p-1 text-slate-400 hover:text-[#0F2447] disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteGuideline(item.id)}
                          title="سڕینەوە"
                          aria-label="سڕینەوەی ڕێنمایی"
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Signatures */}
            <div className="border-t border-slate-200 pt-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0F2447]">واژۆی خوارەوەی پەڕە</h4>
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 select-none">
                  <input
                    type="checkbox"
                    checked={state.signatures.showSignatures}
                    onChange={(e) =>
                      updateSignatures({ showSignatures: e.target.checked })
                    }
                    className="w-4 h-4 rounded border-slate-300 accent-[#0F2447]"
                  />
                  <span>پیشاندانی واژۆکان</span>
                </label>
              </div>

              {state.signatures.showSignatures && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-2 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                    <span className="block text-[11px] font-bold text-slate-500">
                      واژۆی لای ڕاست
                    </span>
                    <input
                      type="text"
                      value={state.signatures.rightRole}
                      onChange={(e) => updateSignatures({ rightRole: e.target.value })}
                      placeholder="سەرۆکی لیژنەی تاقیکردنەوەکان"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
                    />
                    <input
                      type="text"
                      value={state.signatures.rightName}
                      onChange={(e) => updateSignatures({ rightName: e.target.value })}
                      placeholder="ناو (ئارەزوومەندانە)"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
                    />
                  </div>

                  <div className="space-y-2 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                    <span className="block text-[11px] font-bold text-slate-500">
                      واژۆی لای چەپ
                    </span>
                    <input
                      type="text"
                      value={state.signatures.leftRole}
                      onChange={(e) => updateSignatures({ leftRole: e.target.value })}
                      placeholder="بەڕێوەبەری خوێندنگە"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
                    />
                    <input
                      type="text"
                      value={state.signatures.leftName}
                      onChange={(e) => updateSignatures({ leftName: e.target.value })}
                      placeholder="ناو (ئارەزوومەندانە)"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SECTION 4: THEMES & PAGE FIT */}
        {activeSection === 'appearance' && (
          <div className="space-y-5">
            {/* Visual Themes */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-[#0F2447]">شێوازی ڕووکار (Theme)</h3>
              <div className="grid grid-cols-1 gap-2.5">
                {themeOptions.map((theme) => {
                  const selected = state.appearance.theme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => updateAppearance({ theme: theme.id })}
                      className={`w-full text-right p-3 rounded-lg border transition-colors flex items-center justify-between gap-3 ${
                        selected
                          ? 'border-[#0F2447] bg-[#0F2447]/[0.04]'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-900">{theme.name}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{theme.desc}</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                        <span
                          className={`w-5 h-5 rounded border border-slate-300 ${
                            theme.id === 'navy'
                              ? 'bg-[#0F2447]'
                              : theme.id === 'minimal'
                                ? 'bg-[#0F172A]'
                                : 'bg-[#115E59]'
                          }`}
                        />
                        <span
                          className={`w-5 h-5 rounded border border-slate-300 ${
                            theme.id === 'navy'
                              ? 'bg-[#C9A24B]'
                              : theme.id === 'minimal'
                                ? 'bg-slate-400'
                                : 'bg-[#0D9488]'
                          }`}
                        />
                        <span
                          className={`w-5 h-5 rounded border border-slate-300 ${
                            theme.id === 'navy'
                              ? 'bg-[#F8FAFC]'
                              : theme.id === 'minimal'
                                ? 'bg-white'
                                : 'bg-[#F0FDFA]'
                          }`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Orientation */}
            <div className="border-t border-slate-200 pt-4 space-y-2">
              <span className="block text-sm font-bold text-[#0F2447]">ئاڕاستەی پەڕەی A4</span>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => updateAppearance({ orientation: 'portrait' })}
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    state.appearance.orientation === 'portrait'
                      ? 'bg-white text-[#0F2447] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ستوونی (Portrait)
                </button>
                <button
                  type="button"
                  onClick={() => updateAppearance({ orientation: 'landscape' })}
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    state.appearance.orientation === 'landscape'
                      ? 'bg-white text-[#0F2447] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ئاسۆیی (Landscape)
                </button>
              </div>
            </div>

            {/* Font Size & Row Padding Fit Sliders + Live Overflow Status */}
            <div className="border-t border-slate-200 pt-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#0F2447]">
                  گونجاندن لەسەر یەک پەڕەی A4
                </span>
                <button
                  type="button"
                  onClick={() => updateAppearance({ fontScale: 1, rowPadding: 8 })}
                  className="text-xs font-medium text-slate-500 hover:text-[#0F2447] underline underline-offset-2"
                >
                  قەبارەی ئاسایی
                </button>
              </div>

              {/* Real-time Single-Page Overflow Detection Banner */}
              <div
                className={`p-3 rounded-lg border text-xs flex flex-col gap-2 ${
                  isOverflowing
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold">
                    {isOverflowing ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                    <span>
                      {isOverflowing
                        ? 'ئاگاداری: ناوەڕۆکەکە لە یەک پەڕەی A4 تێپەڕیوە'
                        : 'خشتەکە بەتەواوی لەسەر یەک پەڕەی A4 دەگونجێت'}
                    </span>
                  </div>
                  {pageUsagePercent > 0 && (
                    <span className="font-bold tabular-nums shrink-0">
                      {toKurdishDigits(pageUsagePercent)}٪
                    </span>
                  )}
                </div>

                {isOverflowing && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <span className="text-[11px] text-amber-800">
                      قەبارەی فۆنت یان بۆشایی ڕیزەکان کەم بکەرەوە تا نەچێتە پەڕەی دووەم.
                    </span>
                    <button
                      type="button"
                      onClick={onAutoFitOnePage}
                      className="px-2.5 py-1 text-[11px] font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      گونجاندنی خۆکار لەسەر ١ پەڕە
                    </button>
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-slate-700">قەبارەی فۆنت</span>
                  <span className="text-slate-600 tabular-nums">
                    {toKurdishDigits(Math.round(state.appearance.fontScale * 100))}٪
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={FONT_SCALE_STEPS.length - 1}
                  step={1}
                  value={currentFontStepIndex === -1 ? 3 : currentFontStepIndex}
                  onChange={(e) =>
                    updateAppearance({
                      fontScale: FONT_SCALE_STEPS[Number(e.target.value)] ?? 1,
                    })
                  }
                  className="w-full accent-[#0F2447]"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-0.5">
                  <span>بچووکتر (پۆل و وانەی زۆر)</span>
                  <span>گەورەتر</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-slate-700">بۆشایی ناو ڕیزەکانی خشتە</span>
                  <span className="text-slate-600 tabular-nums">
                    {toKurdishDigits(state.appearance.rowPadding)} پیکسڵ
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={ROW_PADDING_STEPS.length - 1}
                  step={1}
                  value={currentPaddingStepIndex === -1 ? 2 : currentPaddingStepIndex}
                  onChange={(e) =>
                    updateAppearance({
                      rowPadding: ROW_PADDING_STEPS[Number(e.target.value)] ?? 8,
                    })
                  }
                  className="w-full accent-[#0F2447]"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-0.5">
                  <span>چڕوپڕ</span>
                  <span>کراوە و فراوان</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
