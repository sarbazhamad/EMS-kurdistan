import React from 'react';
import { formatKurdishDate } from '../../data/examBuilderPresets';
import { ExamBuilderState, SheetThemeId } from '../../types/examBuilder';
import { toKurdishDigits } from '../../utils/kurdishNumbers';

interface ExamSheetPreviewProps {
  state: ExamBuilderState;
  sheetRef: React.RefObject<HTMLDivElement | null>;
  contentRef?: React.RefObject<HTMLDivElement | null>;
}

function getLogoSizeClass(size: number): string {
  if (size <= 54) return 'h-12 w-12';
  if (size <= 67) return 'h-15 w-15';
  if (size <= 81) return 'h-18 w-18';
  if (size <= 96) return 'h-22 w-22';
  return 'h-26 w-26';
}

function getFontScaleClasses(scale: number): {
  base: string;
  title: string;
  subtitle: string;
  examTitle: string;
  meta: string;
  tableCell: string;
  guideText: string;
} {
  if (scale <= 0.87) {
    return {
      base: 'text-[11px]',
      title: 'text-[17px]',
      subtitle: 'text-[11px]',
      examTitle: 'text-[13px]',
      meta: 'text-[11px]',
      tableCell: 'text-[11px]',
      guideText: 'text-[10.5px]',
    };
  }
  if (scale <= 0.92) {
    return {
      base: 'text-[12px]',
      title: 'text-[18px]',
      subtitle: 'text-[11.5px]',
      examTitle: 'text-[14px]',
      meta: 'text-[11.5px]',
      tableCell: 'text-[12px]',
      guideText: 'text-[11px]',
    };
  }
  if (scale <= 0.97) {
    return {
      base: 'text-[12.5px]',
      title: 'text-[19px]',
      subtitle: 'text-[12px]',
      examTitle: 'text-[15px]',
      meta: 'text-[12px]',
      tableCell: 'text-[12.5px]',
      guideText: 'text-[11.5px]',
    };
  }
  if (scale <= 1.02) {
    return {
      base: 'text-[13px]',
      title: 'text-[20px]',
      subtitle: 'text-[12.5px]',
      examTitle: 'text-[16px]',
      meta: 'text-[12.5px]',
      tableCell: 'text-[13px]',
      guideText: 'text-[12px]',
    };
  }
  if (scale <= 1.07) {
    return {
      base: 'text-[14px]',
      title: 'text-[22px]',
      subtitle: 'text-[13px]',
      examTitle: 'text-[17px]',
      meta: 'text-[13px]',
      tableCell: 'text-[13.5px]',
      guideText: 'text-[12.5px]',
    };
  }
  if (scale <= 1.12) {
    return {
      base: 'text-[14.5px]',
      title: 'text-[23px]',
      subtitle: 'text-[13.5px]',
      examTitle: 'text-[18px]',
      meta: 'text-[13.5px]',
      tableCell: 'text-[14px]',
      guideText: 'text-[13px]',
    };
  }
  return {
    base: 'text-[15px]',
    title: 'text-[24px]',
    subtitle: 'text-[14px]',
    examTitle: 'text-[19px]',
    meta: 'text-[14px]',
    tableCell: 'text-[14.5px]',
    guideText: 'text-[13.5px]',
  };
}

function getRowPaddingClass(padding: number): string {
  if (padding <= 5) return 'py-1';
  if (padding <= 7) return 'py-1.5';
  if (padding <= 9) return 'py-2';
  if (padding <= 11) return 'py-2.5';
  if (padding <= 13) return 'py-3';
  return 'py-3.5';
}

interface ThemePalette {
  sheetBorder: string;
  topAccentBar: string;
  headerSurface: string;
  headerSubtitle: string;
  headerInstitution: string;
  headerExamTitle: string;
  headerMetaBar: string;
  headerMetaText: string;
  tableOuterBorder: string;
  theadRow: string;
  thBorder: string;
  tbodyRowEven: string;
  tbodyRowOdd: string;
  tdBorder: string;
  subjectText: string;
  guideBox: string;
  guideHeaderBorder: string;
  guideTitle: string;
  guideIndex: string;
  guideBody: string;
  sigLine: string;
  sigRole: string;
  sigName: string;
}

const THEME_STYLES: Record<SheetThemeId, ThemePalette> = {
  navy: {
    sheetBorder: 'border border-slate-300',
    topAccentBar: 'h-2 bg-[#0F2447] border-b-2 border-[#C9A24B]',
    headerSurface: 'bg-[#0F2447] text-white border-b-2 border-[#C9A24B]',
    headerSubtitle: 'text-slate-200',
    headerInstitution: 'text-white',
    headerExamTitle: 'text-[#F3D78B]',
    headerMetaBar: 'bg-[#F8FAFC] border-b border-slate-200',
    headerMetaText: 'text-[#0F2447]',
    tableOuterBorder: 'border border-[#1E3A63]/30',
    theadRow: 'bg-[#0F2447] text-white',
    thBorder: 'border-[#254470]',
    tbodyRowEven: 'bg-[#F8FAFC]',
    tbodyRowOdd: 'bg-white',
    tdBorder: 'border-slate-200',
    subjectText: 'text-[#0F2447] font-bold',
    guideBox: 'bg-[#F8FAFC] border border-slate-300 rounded-lg',
    guideHeaderBorder: 'border-b border-slate-200',
    guideTitle: 'text-[#0F2447]',
    guideIndex: 'text-[#9A742B] font-bold',
    guideBody: 'text-slate-700',
    sigLine: 'border-t border-slate-300',
    sigRole: 'text-[#0F2447]',
    sigName: 'text-slate-700',
  },
  minimal: {
    sheetBorder: 'border border-slate-400',
    topAccentBar: 'h-1 bg-slate-900',
    headerSurface: 'bg-white text-slate-950 border-b-2 border-slate-900',
    headerSubtitle: 'text-slate-600',
    headerInstitution: 'text-slate-950',
    headerExamTitle: 'text-slate-800',
    headerMetaBar: 'bg-white border-b border-slate-300',
    headerMetaText: 'text-slate-900',
    tableOuterBorder: 'border border-slate-800',
    theadRow: 'bg-slate-100 text-slate-950 border-b-2 border-slate-900',
    thBorder: 'border-slate-400',
    tbodyRowEven: 'bg-slate-50/70',
    tbodyRowOdd: 'bg-white',
    tdBorder: 'border-slate-300',
    subjectText: 'text-slate-950 font-bold',
    guideBox: 'bg-white border border-slate-400 rounded-md',
    guideHeaderBorder: 'border-b border-slate-300',
    guideTitle: 'text-slate-950',
    guideIndex: 'text-slate-900 font-bold',
    guideBody: 'text-slate-800',
    sigLine: 'border-t border-slate-400',
    sigRole: 'text-slate-950',
    sigName: 'text-slate-700',
  },
  academic: {
    sheetBorder: 'border border-[#99F6E4]',
    topAccentBar: 'h-2 bg-[#115E59] border-b-2 border-[#5EEAD4]',
    headerSurface: 'bg-[#F0FDFA] text-[#134E4A] border-b border-[#99F6E4]',
    headerSubtitle: 'text-[#0F766E]',
    headerInstitution: 'text-[#134E4A]',
    headerExamTitle: 'text-[#0F766E]',
    headerMetaBar: 'bg-white border-b border-[#CCFBF1]',
    headerMetaText: 'text-[#134E4A]',
    tableOuterBorder: 'border border-[#99F6E4]',
    theadRow: 'bg-[#115E59] text-white',
    thBorder: 'border-[#0F766E]',
    tbodyRowEven: 'bg-[#F7FEFC]',
    tbodyRowOdd: 'bg-white',
    tdBorder: 'border-[#CCFBF1]',
    subjectText: 'text-[#134E4A] font-bold',
    guideBox: 'bg-[#F0FDFA]/80 border border-[#99F6E4] rounded-lg',
    guideHeaderBorder: 'border-b border-[#CCFBF1]',
    guideTitle: 'text-[#115E59]',
    guideIndex: 'text-[#0D9488] font-bold',
    guideBody: 'text-slate-700',
    sigLine: 'border-t border-[#99F6E4]',
    sigRole: 'text-[#134E4A]',
    sigName: 'text-slate-700',
  },
};

export const ExamSheetPreview: React.FC<ExamSheetPreviewProps> = ({
  state,
  sheetRef,
  contentRef,
}) => {
  const { header, rows, guidelines, signatures, appearance } = state;
  const palette = THEME_STYLES[appearance.theme];
  const fontClasses = getFontScaleClasses(appearance.fontScale);
  const cellPy = getRowPaddingClass(appearance.rowPadding);
  const logoSizeClass = getLogoSizeClass(header.logoSize);
  const isLandscape = appearance.orientation === 'landscape';

  const hasVisibleLogo = Boolean(header.showLogo && header.logoDataUrl);
  const visibleGuidelines = guidelines.filter((g) => g.text.trim().length > 0);
  const showMetaRow =
    header.academicYear.trim().length > 0 || header.stageLabel.trim().length > 0;

  const renderLogoImg = (altSuffix: string) =>
    header.logoDataUrl ? (
      <img
        src={header.logoDataUrl}
        alt={`لۆگۆی ${header.institutionName || 'دامەزراوە'} ${altSuffix}`}
        referrerPolicy="no-referrer"
        className={`${logoSizeClass} object-contain shrink-0 rounded-md ${
          appearance.theme === 'navy' ? 'bg-white/95 p-1' : ''
        }`}
      />
    ) : null;

  return (
    <div
      ref={sheetRef}
      dir="rtl"
      lang="ckb"
      className={`exam-sheet-page bg-white text-slate-900 shadow-sm rounded-xl overflow-hidden mx-auto flex flex-col justify-between ${palette.sheetBorder} ${fontClasses.base} ${
        isLandscape
          ? 'w-full min-w-[680px] max-w-[1060px] min-h-[600px]'
          : 'w-full min-w-[540px] max-w-[794px] min-h-[900px]'
      }`}
    >
      <div ref={contentRef} className="flex flex-col flex-1 justify-between">
      <div>
        {/* Top Accent Strip (only for minimal & academic; navy header is itself solid navy) */}
        {appearance.theme !== 'navy' && <div className={palette.topAccentBar} />}

        {/* Official Sheet Header */}
        <div
          className={`${palette.headerSurface} ${
            isLandscape ? 'px-7 py-4' : 'px-7 py-5'
          }`}
        >
          {hasVisibleLogo && header.logoPosition === 'center' ? (
            <div className="flex flex-col items-center text-center gap-2">
              {renderLogoImg('ناوەڕاست')}
              <div className="space-y-1">
                {header.directorateSubtitle.trim() && (
                  <p className={`${fontClasses.subtitle} font-medium ${palette.headerSubtitle}`}>
                    {header.directorateSubtitle}
                  </p>
                )}
                <h1
                  className={`font-formal font-bold leading-snug ${fontClasses.title} ${palette.headerInstitution}`}
                >
                  {header.institutionName.trim() || 'ناوی قوتابخانە / دامەزراوە'}
                </h1>
                {header.examTitle.trim() && (
                  <p className={`font-bold ${fontClasses.examTitle} ${palette.headerExamTitle}`}>
                    {header.examTitle}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-4">
              {/* Right slot (start in RTL) */}
              <div className="w-24 flex items-center justify-start shrink-0">
                {hasVisibleLogo &&
                  (header.logoPosition === 'right' || header.logoPosition === 'both') &&
                  renderLogoImg('لای ڕاست')}
              </div>

              {/* Center Titles */}
              <div className="flex-1 text-center space-y-1">
                {header.directorateSubtitle.trim() && (
                  <p className={`${fontClasses.subtitle} font-medium ${palette.headerSubtitle}`}>
                    {header.directorateSubtitle}
                  </p>
                )}
                <h1
                  className={`font-formal font-bold leading-snug ${fontClasses.title} ${palette.headerInstitution}`}
                >
                  {header.institutionName.trim() || 'ناوی قوتابخانە / دامەزراوە'}
                </h1>
                {header.examTitle.trim() && (
                  <p className={`font-bold ${fontClasses.examTitle} ${palette.headerExamTitle}`}>
                    {header.examTitle}
                  </p>
                )}
              </div>

              {/* Left slot (end in RTL) */}
              <div className="w-24 flex items-center justify-end shrink-0">
                {hasVisibleLogo &&
                  header.logoPosition === 'both' &&
                  renderLogoImg('لای چەپ')}
              </div>
            </div>
          )}
        </div>

        {/* Clean Unboxed Metadata Strip */}
        {showMetaRow && (
          <div
            className={`${palette.headerMetaBar} px-7 py-2.5 flex flex-wrap items-center justify-between gap-3 ${fontClasses.meta}`}
          >
            <div className={`font-semibold ${palette.headerMetaText}`}>
              {header.stageLabel.trim() && (
                <span>
                  <span className="text-slate-500 font-normal">قۆناغ / پۆل / بەش: </span>
                  {header.stageLabel}
                </span>
              )}
            </div>
            <div className={`font-semibold tabular-nums ${palette.headerMetaText}`}>
              {header.academicYear.trim() && (
                <span>
                  <span className="text-slate-500 font-normal">ساڵی خوێندن: </span>
                  {toKurdishDigits(header.academicYear)}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Main Multi-Grade Exam Schedule Table (no Time/Duration column) */}
        <div className={isLandscape ? 'px-6 pt-4 pb-3' : 'px-6 pt-5 pb-4'}>
          {(() => {
            const denseGrades = state.gradeColumns.length >= 6;
            const mediumGrades = state.gradeColumns.length >= 4 && state.gradeColumns.length < 6;
            const cellPx = denseGrades ? 'px-1.5' : mediumGrades ? 'px-2' : 'px-3';
            const totalCols = 3 + state.gradeColumns.length + (state.showExtraColumn ? 1 : 0);

            return (
              <div className={`rounded-lg overflow-hidden ${palette.tableOuterBorder}`}>
                <table className="w-full border-collapse text-right">
                  <thead>
                    <tr className={palette.theadRow}>
                      <th
                        className={`w-8 text-center font-bold border-l ${palette.thBorder} px-1.5 ${cellPy} ${fontClasses.tableCell}`}
                      >
                        ژ
                      </th>
                      <th
                        className={`font-bold border-l ${palette.thBorder} ${cellPx} ${cellPy} whitespace-nowrap ${fontClasses.tableCell}`}
                      >
                        ڕۆژ
                      </th>
                      <th
                        className={`font-bold border-l ${palette.thBorder} ${cellPx} ${cellPy} whitespace-nowrap ${fontClasses.tableCell}`}
                      >
                        بەروار
                      </th>
                      {state.gradeColumns.map((col, colIdx) => {
                        const isLastCol =
                          !state.showExtraColumn && colIdx === state.gradeColumns.length - 1;
                        return (
                          <th
                            key={col.id}
                            className={`text-center font-bold ${
                              isLastCol ? '' : `border-l ${palette.thBorder}`
                            } ${cellPx} ${cellPy} ${
                              denseGrades ? 'text-[11px] leading-tight' : fontClasses.tableCell
                            }`}
                          >
                            {col.label.trim() || `پۆلی ${toKurdishDigits(colIdx + 1)}`}
                          </th>
                        );
                      })}
                      {state.showExtraColumn && (
                        <th
                          className={`text-center font-bold ${cellPx} ${cellPy} ${fontClasses.tableCell}`}
                        >
                          {state.extraColumnTitle.trim() || 'هۆڵ / تێبینی'}
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={totalCols}
                          className="text-center py-8 text-slate-400 text-xs"
                        >
                          هیچ ڕۆژ و وانەیەک بۆ ئەم خشتەیە زیاد نەکراوە
                        </td>
                      </tr>
                    ) : (
                      rows.map((row, idx) => (
                        <tr
                          key={row.id}
                          className={`border-t ${palette.tdBorder} ${
                            idx % 2 === 1 ? palette.tbodyRowEven : palette.tbodyRowOdd
                          }`}
                        >
                          <td
                            className={`text-center font-semibold text-slate-500 border-l ${palette.tdBorder} px-1.5 ${cellPy} tabular-nums ${fontClasses.tableCell}`}
                          >
                            {toKurdishDigits(idx + 1)}
                          </td>
                          <td
                            className={`font-semibold text-slate-800 border-l ${palette.tdBorder} ${cellPx} ${cellPy} whitespace-nowrap ${
                              denseGrades ? 'text-[11px]' : fontClasses.tableCell
                            }`}
                          >
                            {row.dayName || '—'}
                          </td>
                          <td
                            className={`text-slate-700 border-l ${palette.tdBorder} ${cellPx} ${cellPy} whitespace-nowrap tabular-nums ${
                              denseGrades ? 'text-[11px]' : fontClasses.tableCell
                            }`}
                          >
                            {formatKurdishDate(row.date)}
                          </td>
                          {state.gradeColumns.map((col, colIdx) => {
                            const isLastCol =
                              !state.showExtraColumn &&
                              colIdx === state.gradeColumns.length - 1;
                            const subjectVal = (row.subjectsByGrade[col.id] ?? '').trim();
                            return (
                              <td
                                key={col.id}
                                className={`text-center ${
                                  subjectVal ? palette.subjectText : 'text-slate-400 font-normal'
                                } ${
                                  isLastCol ? '' : `border-l ${palette.tdBorder}`
                                } ${cellPx} ${cellPy} ${
                                  denseGrades ? 'text-[11px] leading-snug' : fontClasses.tableCell
                                }`}
                              >
                                {subjectVal ? toKurdishDigits(subjectVal) : '—'}
                              </td>
                            );
                          })}
                          {state.showExtraColumn && (
                            <td
                              className={`text-center text-slate-700 ${cellPx} ${cellPy} ${fontClasses.tableCell}`}
                            >
                              {row.extraNote.trim() ? toKurdishDigits(row.extraNote) : '—'}
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </div>

        {/* Dedicated Examination Committee Guidelines Box */}
        {state.showGuidelines && visibleGuidelines.length > 0 && (
          <div className={isLandscape ? 'px-7 pb-3' : 'px-7 pb-5'}>
            <div className={`${palette.guideBox} overflow-hidden`}>
              <div
                className={`px-4 py-2 ${palette.guideHeaderBorder} flex items-center justify-between`}
              >
                <h2 className={`font-formal font-bold ${fontClasses.meta} ${palette.guideTitle}`}>
                  {state.guidelinesTitle.trim() || 'ڕێنماییەکانی لیژنەی تاقیکردنەوەکان'}
                </h2>
              </div>
              <div className="px-4 py-3">
                <ul className="space-y-1.5">
                  {visibleGuidelines.map((rule, idx) => (
                    <li
                      key={rule.id}
                      className={`flex items-start gap-2 leading-relaxed ${fontClasses.guideText} ${palette.guideBody}`}
                    >
                      <span className={`shrink-0 tabular-nums ${palette.guideIndex}`}>
                        {state.guidelinesStyle === 'numbered'
                          ? `${toKurdishDigits(idx + 1)}-`
                          : '•'}
                      </span>
                      <span>{toKurdishDigits(rule.text)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Optional Footer Signature Block */}
      {signatures.showSignatures && (
        <div className={isLandscape ? 'px-7 pb-5 pt-2' : 'px-7 pb-7 pt-4'}>
          <div
            className={`${palette.sigLine} pt-4 grid grid-cols-2 gap-8 text-center`}
          >
            <div className="space-y-1">
              <p className={`font-bold ${fontClasses.meta} ${palette.sigRole}`}>
                {signatures.rightRole.trim() || 'سەرۆکی لیژنەی تاقیکردنەوەکان'}
              </p>
              {signatures.rightName.trim() ? (
                <p className={`${fontClasses.meta} font-medium ${palette.sigName}`}>
                  {signatures.rightName}
                </p>
              ) : (
                <p className="text-[11px] text-slate-400 pt-3">واژۆ: .........................</p>
              )}
            </div>

            <div className="space-y-1">
              <p className={`font-bold ${fontClasses.meta} ${palette.sigRole}`}>
                {signatures.leftRole.trim() || 'بەڕێوەبەری خوێندنگە'}
              </p>
              {signatures.leftName.trim() ? (
                <p className={`${fontClasses.meta} font-medium ${palette.sigName}`}>
                  {signatures.leftName}
                </p>
              ) : (
                <p className="text-[11px] text-slate-400 pt-3">واژۆ: .........................</p>
              )}
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
