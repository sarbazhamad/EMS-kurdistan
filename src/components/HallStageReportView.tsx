import React, { useMemo, useRef, useState } from 'react';
import {
  Building2,
  FileDown,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Printer,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { getPresetFormPalette } from '../data/examFormsData';
import { buildGradeColorMap, normalizeTextKey } from '../data/studentSeatingEngine';
import { StudentSeatingState } from '../types/studentSeating';
import {
  exportElementAsPdf,
  exportElementAsPng,
  triggerPrintWithPdfFallback,
} from '../utils/exportHelpers';
import { resolveFontStacks } from '../utils/fontRegistry';
import {
  buildHallStageReportData,
  exportHallReportExcel,
  exportHallReportWord,
  HALL_REPORT_COPY,
  HallReportEntry,
} from '../utils/seatingReportExports';
import { AnchoredLogo } from './AnchoredLogo';
import { FontSizeControl } from './FontSizeControl';

interface HallStageReportViewProps {
  state: StudentSeatingState;
  onChangeOrientation: (orientation: 'landscape' | 'portrait') => void;
  onChangePaperSize: (paperSize: 'a4' | 'a3') => void;
  onChangeFontSize: (fontSize: number) => void;
}

export const HallStageReportView: React.FC<HallStageReportViewProps> = ({
  state,
  onChangeOrientation,
  onChangePaperSize,
  onChangeFontSize,
}) => {
  const { lang, dir, isRtl, t, localizeText, formatNum } = useLanguage();
  const copy = HALL_REPORT_COPY[lang];
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);

  const report = useMemo(() => buildHallStageReportData(state), [state]);
  const { bodyFont, headingFont } = resolveFontStacks(state.fontFamily, lang);

  const basePalette = getPresetFormPalette(state.printTheme);
  const cs = state.colorSettings;
  const palette = cs?.useCustomColors
    ? {
        ...basePalette,
        primary: cs.columnHeaderBg,
        accent: cs.accentColor,
        headerBg: cs.headerBg,
        headerText: cs.headerText,
        subTitleColor: cs.headerText,
        thBg: cs.columnHeaderBg,
        thText: cs.columnHeaderText,
        evenRowBg: cs.cellBg,
        oddRowBg: cs.emptyCellBg,
        boxBg: cs.emptyCellBg,
        rowText: cs.cellTextColor,
        border: cs.borderColor,
        strongBorder: cs.columnHeaderBg,
      }
    : {
        ...basePalette,
        evenRowBg: '#ffffff',
      };

  const useStageColors = state.colorByGrade !== false;
  const gradeColorMap = useMemo(
    () => (useStageColors ? buildGradeColorMap(state.students) : new Map()),
    [state.students, useStageColors]
  );

  const isA3 = (state.paperSize ?? 'a4') === 'a3';
  const isLandscape = state.orientation === 'landscape';
  const paperScale = isA3 ? 1.24 : 1;
  const sheetWidth = isA3
    ? isLandscape
      ? 1540
      : 1100
    : isLandscape
    ? 1080
    : 780;
  const sheetMinHeight = isA3
    ? isLandscape
      ? 1065
      : 1555
    : isLandscape
    ? 740
    : 1110;

  // Section 1 gets its own dedicated page(s), separate from Section 2
  const userFontSize = Math.max(8, Math.min(22, Number(state.fontSize) || 12));
  const totalAllDetailRows = useMemo(
    () => report.halls.reduce((s, h) => s + h.totalDetailRows, 0),
    [report.halls]
  );
  const isDenseDetail = totalAllDetailRows > (isLandscape ? 10 : 15);
  const detailCellPadY = isDenseDetail ? 4 : 7;
  const detailFontSize = isDenseDetail
    ? Math.max(7.5, Math.round((userFontSize - 1.2) * paperScale * 10) / 10)
    : Math.round(userFontSize * paperScale * 10) / 10;

  const maxDetailRowsPerPage = isA3
    ? isLandscape
      ? 26
      : 40
    : isLandscape
    ? 16
    : 28;

  const detailPages = useMemo(() => {
    const chunks: HallReportEntry[][] = [];
    let currentChunk: HallReportEntry[] = [];
    let currentRows = 0;

    for (const hall of report.halls) {
      if (
        currentChunk.length > 0 &&
        currentRows + hall.totalDetailRows > maxDetailRowsPerPage
      ) {
        chunks.push(currentChunk);
        currentChunk = [];
        currentRows = 0;
      }
      currentChunk.push(hall);
      currentRows += hall.totalDetailRows;
    }
    if (currentChunk.length > 0 || chunks.length === 0) {
      chunks.push(currentChunk);
    }
    return chunks;
  }, [report.halls, maxDetailRowsPerPage]);

  const totalReportPages = detailPages.length + 1;

  const hasLogo = Boolean(state.logo?.show && state.logo?.dataUrl);
  const logoPos = state.logo?.position ?? 'right';

  const renderLogo = () => {
    if (!hasLogo || !state.logo?.dataUrl) return null;
    const sz = Math.max(16, Math.min(200, state.logo.size || 56));
    const isLightHeader =
      palette.headerBg.toLowerCase() === '#ffffff' ||
      palette.headerBg.toLowerCase() === '#fff';
    const showLightBacking = !isLightHeader && sz <= 72;
    return (
      <AnchoredLogo
        src={state.logo.dataUrl}
        alt={t.examForms.headerEditor.logoTitle}
        size={sz}
        slotSize={Math.min(52, sz)}
        borderRadius="6px"
        backgroundColor={showLightBacking ? 'rgba(255,255,255,0.92)' : 'transparent'}
        padding={showLightBacking ? '2px' : '0px'}
      />
    );
  };

  const handleExportPdf = async () => {
    if (!sheetRef.current || isExportingPdf) return;
    setIsExportingPdf(true);
    const fmt = state.paperSize ?? 'a4';
    try {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      );
      await exportElementAsPdf(
        sheetRef.current,
        `halls-grades-report-${fmt}-${Date.now()}.pdf`,
        { format: fmt, orientation: state.orientation, marginMm: 7 }
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportPng = async () => {
    if (!sheetRef.current || isExportingPng) return;
    setIsExportingPng(true);
    const fmt = state.paperSize ?? 'a4';
    try {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      );
      const sheets = Array.from(
        sheetRef.current.querySelectorAll<HTMLElement>('.print-only-sheet')
      );
      const target = sheets.length === 1 ? sheets[0] : sheetRef.current;
      await exportElementAsPng(
        target,
        `halls-grades-report-${fmt}-${Date.now()}.png`,
        fmt === 'a3' ? 2.1 : 2.8
      );
    } finally {
      setIsExportingPng(false);
    }
  };

  const baseFontSize = Math.round(userFontSize * paperScale * 10) / 10;
  const thFontSize = Math.max(7.5, Math.round((userFontSize - 0.5) * paperScale * 10) / 10);
  const headerFontSize = Math.max(7.5, Math.round((userFontSize - 0.5) * paperScale * 10) / 10);

  const renderOfficialHeader = (pageNumber: number) => (
    <div
      style={{
        backgroundColor: palette.headerBg,
        color: palette.headerText,
        borderBottom: `3px solid ${palette.accent}`,
        borderRadius:
          state.printTheme === 'formal-bw' && !cs?.useCustomColors ? '0px' : '8px',
        padding:
          state.printTheme === 'formal-bw' && !cs?.useCustomColors
            ? '6px 4px 10px 4px'
            : '10px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
      }}
    >
      <div
        style={{
          flex: '0 0 29%',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: `${headerFontSize}px`,
          lineHeight: 1.5,
        }}
      >
        {hasLogo && (logoPos === 'right' || logoPos === 'both') && renderLogo()}
        <div className="min-w-0">
          <div style={{ fontWeight: 700 }}>
            {localizeText(state.header.directorate) || '................'}
          </div>
          <div>
            {t.examForms.headerEditor.schoolName}:{' '}
            <strong>{localizeText(state.header.schoolName) || '................'}</strong>
          </div>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '2px',
        }}
      >
        {hasLogo && logoPos === 'center' && renderLogo()}
        <div
          style={{
            fontSize: `${Math.round((baseFontSize + 4) * 10) / 10}px`,
            fontWeight: 800,
            color: palette.subTitleColor,
            fontFamily: headingFont,
            lineHeight: 1.3,
          }}
        >
          {copy.reportTitle}
        </div>
        <div
          style={{
            fontSize: `${Math.max(7, headerFontSize - 1)}px`,
            opacity: 0.9,
          }}
        >
          {copy.reportSubtitle} · {formatNum(pageNumber)} / {formatNum(totalReportPages)}
        </div>
      </div>

      <div
        style={{
          flex: '0 0 28%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: '10px',
          textAlign: isRtl ? 'left' : 'right',
          fontSize: `${headerFontSize}px`,
          lineHeight: 1.5,
        }}
      >
        <div className="min-w-0">
          <div>
            {t.examForms.headerEditor.examCycle}:{' '}
            <strong>{localizeText(state.header.examCycle)}</strong>
          </div>
          <div className="tabular-nums">
            {t.examForms.headerEditor.academicYear}:{' '}
            <strong>{formatNum(localizeText(state.header.academicYear))}</strong>
          </div>
        </div>
        {hasLogo && logoPos === 'both' && renderLogo()}
      </div>
    </div>
  );

  const renderSignaturesFooter = () => (
    <div
      className="grid grid-cols-2 gap-6 pt-3 mt-4"
      style={{
        borderTop: `1.5px solid ${palette.border}`,
        fontSize: `${baseFontSize}px`,
      }}
    >
      <div className="text-center">
        <div className="font-bold" style={{ color: palette.primary }}>
          {localizeText(state.header.committeeChairName) || copy.chairTitleFallback}
        </div>
        <div
          className="mt-5 text-slate-500"
          style={{ fontSize: `${Math.max(7.5, Math.round((baseFontSize - 1) * 10) / 10)}px` }}
        >
          {copy.signatureLine} ....................................
        </div>
      </div>
      <div className="text-center">
        <div className="font-bold" style={{ color: palette.primary }}>
          {copy.principalTitle}
        </div>
        <div className="mt-0.5 font-bold">{localizeText(state.header.principalName)}</div>
        <div
          className="mt-3 text-slate-500"
          style={{ fontSize: `${Math.max(7.5, Math.round((baseFontSize - 1) * 10) / 10)}px` }}
        >
          {copy.signAndStamp}: ....................................
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-3">
      <style media="print">{`
        @page {
          size: ${isA3 ? 'A3' : 'A4'} ${isLandscape ? 'landscape' : 'portrait'};
          margin: 7mm;
        }
        .hall-report-sheet {
          min-height: 98vh !important;
          display: flex !important;
          flex-direction: column !important;
          justify-content: space-between !important;
          width: 100% !important;
          max-width: none !important;
          margin: 0 !important;
          box-shadow: none !important;
        }
      `}</style>

      {/* Report Export & Print Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              triggerPrintWithPdfFallback(() => {
                void handleExportPdf();
              });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f1e38] px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>
              {t.common.print} ({(state.paperSize ?? 'a4').toUpperCase()})
            </span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-800 hover:bg-rose-100 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>
              {isExportingPdf
                ? '...'
                : `PDF (${(state.paperSize ?? 'a4').toUpperCase()})`}
            </span>
          </button>

          <button
            type="button"
            onClick={handleExportPng}
            disabled={isExportingPng}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-1.5 text-xs font-bold text-sky-800 hover:bg-sky-100 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>{isExportingPng ? '...' : 'PNG'}</span>
          </button>

          <button
            type="button"
            onClick={() => exportHallReportWord(state, lang)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-800 hover:bg-indigo-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Word (.doc)</span>
          </button>

          <button
            type="button"
            onClick={() => exportHallReportExcel(state, lang)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Excel (.xls)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <FontSizeControl
            variant="compact"
            min={8}
            max={22}
            step={0.5}
            value={userFontSize}
            onChange={onChangeFontSize}
          />
          <div className="flex items-center gap-0.5 p-1 bg-slate-100 rounded-lg">
            {(['a4', 'a3'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onChangePaperSize(sz)}
                className={`px-2 py-1 text-[11px] font-bold rounded-md cursor-pointer whitespace-nowrap ${
                  (state.paperSize ?? 'a4') === sz
                    ? 'bg-[#0f1e38] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sz.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5 p-1 bg-slate-100 rounded-lg">
            {(['portrait', 'landscape'] as const).map((ori) => (
              <button
                key={ori}
                type="button"
                onClick={() => onChangeOrientation(ori)}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                  state.orientation === ori
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {ori === 'landscape' ? t.common.landscape : t.common.portrait}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Scaled Printable Preview */}
      <div className="rounded-xl border border-slate-200 bg-slate-200/70 p-2 sm:p-4 overflow-x-auto print:border-none print:bg-transparent print:p-0 print:overflow-visible">
        <div ref={sheetRef} dir={dir} className="space-y-6">
          {/* SECTION 1 PAGE(S): Hall -> Grade/Stage -> Group/Branch */}
          {detailPages.map((chunkHalls, pageIdx) => {
            const isFirstPage = pageIdx === 0;
            const isLastDetailPage = pageIdx === detailPages.length - 1;

            return (
              <div
                key={`report_detail_page_${pageIdx}`}
                dir={dir}
                className="print-only-sheet hall-report-sheet mx-auto flex flex-col justify-between bg-white shadow-md border border-slate-300"
                style={{
                  width: `${sheetWidth}px`,
                  minHeight: `${sheetMinHeight}px`,
                  padding: isA3 ? '24px 28px' : '18px 22px',
                  fontFamily: bodyFont,
                  color: palette.rowText,
                  boxSizing: 'border-box',
                }}
              >
                <div className="space-y-3">
                  {renderOfficialHeader(pageIdx + 1)}

                  {/* Summary KPI Cards on First Page */}
                  {isFirstPage && (
                    <div
                      className="grid grid-cols-5 gap-2 tabular-nums"
                      style={{ fontSize: `${baseFontSize}px` }}
                    >
                      {[
                        { label: copy.kpiHalls, val: formatNum(report.totalHalls) },
                        { label: copy.kpiCapacity, val: formatNum(report.totalCapacity) },
                        { label: copy.kpiSeated, val: formatNum(report.totalSeated) },
                        { label: copy.kpiEmpty, val: formatNum(report.totalEmpty) },
                        { label: copy.kpiGrades, val: formatNum(report.distinctGradesCount) },
                      ].map((kpi) => (
                        <div
                          key={kpi.label}
                          className="rounded-md border px-2.5 py-2 text-center"
                          style={{
                            borderColor: palette.border,
                            backgroundColor: palette.softBg,
                          }}
                        >
                          <div
                            className="font-semibold text-slate-600"
                            style={{ fontSize: `${Math.max(7.5, Math.round((baseFontSize - 1) * 10) / 10)}px` }}
                          >
                            {kpi.label}
                          </div>
                          <div
                            className="font-extrabold mt-0.5"
                            style={{
                              color: palette.primary,
                              fontSize: `${Math.round((baseFontSize + 3.5) * 10) / 10}px`,
                            }}
                          >
                            {kpi.val}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* TABLE 1: Hall -> Grade/Stage -> Group/Branch */}
                  <div>
                    <div
                      className="flex items-center gap-1.5 font-extrabold mb-1.5"
                      style={{
                        color: palette.primary,
                        fontSize: `${Math.round((baseFontSize + 1) * 10) / 10}px`,
                      }}
                    >
                      <Building2 className="h-4 w-4 shrink-0" />
                      <span>{copy.detailSectionTitle}</span>
                    </div>

                    <table
                      className="w-full border-collapse tabular-nums"
                      style={{
                        fontSize: `${detailFontSize}px`,
                        tableLayout: 'fixed',
                      }}
                    >
                      <colgroup>
                        <col style={{ width: '16%' }} />
                        <col style={{ width: '18%' }} />
                        <col style={{ width: '21%' }} />
                        <col style={{ width: '13%' }} />
                        <col style={{ width: '14%' }} />
                        <col style={{ width: '18%' }} />
                      </colgroup>
                      <thead>
                        <tr>
                          {[
                            copy.colHall,
                            copy.colGrade,
                            copy.colBranch,
                            copy.colBranchCount,
                            copy.colGradeTotalInHall,
                            copy.colHallTotal,
                          ].map((hLabel) => (
                            <th
                              key={hLabel}
                              style={{
                                backgroundColor: palette.thBg,
                                color: palette.thText,
                                border: `1px solid ${palette.border}`,
                                borderBottom: `2px solid ${palette.accent}`,
                                padding: '7px 6px',
                                fontSize: `${thFontSize}px`,
                                fontWeight: 700,
                                textAlign: 'center',
                              }}
                            >
                              {hLabel}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {chunkHalls.map((hall, hIdx) => {
                          const rowBg =
                            hIdx % 2 === 0 ? palette.evenRowBg : palette.oddRowBg;
                          const hallSummaryStr = `${formatNum(hall.seatedCount)} / ${formatNum(hall.capacity)} (${formatNum(hall.emptyCount)} ${copy.emptyWord})`;

                          if (hall.grades.length === 0) {
                            return (
                              <tr key={hall.hallId} style={{ backgroundColor: rowBg }}>
                                <td
                                  style={{
                                    border: `1px solid ${palette.border}`,
                                    borderBottom: `2px solid ${palette.strongBorder}`,
                                    padding: '7px 6px',
                                    textAlign: 'center',
                                    fontWeight: 800,
                                    color: palette.primary,
                                  }}
                                >
                                  {hall.hallName}
                                </td>
                                <td
                                  colSpan={4}
                                  style={{
                                    border: `1px solid ${palette.border}`,
                                    borderBottom: `2px solid ${palette.strongBorder}`,
                                    padding: '7px 6px',
                                    textAlign: 'center',
                                    color: '#64748b',
                                  }}
                                >
                                  {copy.emptyHallText}
                                </td>
                                <td
                                  style={{
                                    border: `1px solid ${palette.border}`,
                                    borderBottom: `2px solid ${palette.strongBorder}`,
                                    padding: '7px 6px',
                                    textAlign: 'center',
                                    fontWeight: 700,
                                  }}
                                >
                                  {hallSummaryStr}
                                </td>
                              </tr>
                            );
                          }

                          let hallCellRendered = false;

                          return hall.grades.map((g, gIdx) => {
                            const branchLen = Math.max(1, g.branches.length);
                            const isLastGradeOfHall = gIdx === hall.grades.length - 1;
                            const stColor = useStageColors
                              ? gradeColorMap.get(normalizeTextKey(g.grade))
                              : undefined;
                            let gradeCellRendered = false;

                            return g.branches.map((b, bIdx) => {
                              const isLastBranchOfGrade = bIdx === branchLen - 1;
                              const rowBottom =
                                isLastGradeOfHall && isLastBranchOfGrade
                                  ? `2px solid ${palette.strongBorder}`
                                  : `1px solid ${palette.border}`;

                              const showHallCell = !hallCellRendered;
                              const showGradeCell = !gradeCellRendered;
                              hallCellRendered = true;
                              gradeCellRendered = true;

                              return (
                                <tr
                                  key={`${hall.hallId}_${g.grade}_${b.branch}_${bIdx}`}
                                  style={{ backgroundColor: rowBg }}
                                >
                                  {showHallCell && (
                                    <td
                                      rowSpan={hall.totalDetailRows}
                                      style={{
                                        border: `1px solid ${palette.border}`,
                                        borderBottom: `2px solid ${palette.strongBorder}`,
                                        padding: `${detailCellPadY}px 6px`,
                                        textAlign: 'center',
                                        verticalAlign: 'middle',
                                        fontWeight: 800,
                                        color: palette.primary,
                                      }}
                                    >
                                      <div>{hall.hallName}</div>
                                      <div
                                        className="font-medium text-slate-500 mt-0.5"
                                        style={{ fontSize: `${Math.max(7, Math.round((detailFontSize - 1.5) * 10) / 10)}px` }}
                                      >
                                        {formatNum(hall.rows)}×{formatNum(hall.columns)}
                                      </div>
                                    </td>
                                  )}

                                  {showGradeCell && (
                                    <td
                                      rowSpan={branchLen}
                                      style={{
                                        border: `1px solid ${palette.border}`,
                                        borderBottom: isLastGradeOfHall
                                          ? `2px solid ${palette.strongBorder}`
                                          : `1px solid ${palette.border}`,
                                        padding: `${detailCellPadY}px 6px`,
                                        textAlign: 'center',
                                        verticalAlign: 'middle',
                                        fontWeight: 800,
                                        backgroundColor: stColor ? stColor.bg : rowBg,
                                        color: stColor ? stColor.text : palette.rowText,
                                      }}
                                    >
                                      {g.grade}
                                    </td>
                                  )}

                                  <td
                                    style={{
                                      border: `1px solid ${palette.border}`,
                                      borderBottom: rowBottom,
                                      padding: `${detailCellPadY}px 6px`,
                                      textAlign: 'center',
                                      fontWeight: 600,
                                    }}
                                  >
                                    {b.branch}
                                  </td>

                                  <td
                                    style={{
                                      border: `1px solid ${palette.border}`,
                                      borderBottom: rowBottom,
                                      padding: `${detailCellPadY}px 6px`,
                                      textAlign: 'center',
                                      fontWeight: 800,
                                      color: palette.primary,
                                    }}
                                  >
                                    {formatNum(b.count)}
                                  </td>

                                  {showGradeCell && (
                                    <td
                                      rowSpan={branchLen}
                                      style={{
                                        border: `1px solid ${palette.border}`,
                                        borderBottom: isLastGradeOfHall
                                          ? `2px solid ${palette.strongBorder}`
                                          : `1px solid ${palette.border}`,
                                        padding: `${detailCellPadY}px 6px`,
                                        textAlign: 'center',
                                        verticalAlign: 'middle',
                                        fontWeight: 800,
                                        backgroundColor: palette.softBg,
                                        color: palette.primary,
                                      }}
                                    >
                                      {formatNum(g.gradeTotal)}
                                    </td>
                                  )}

                                  {showHallCell && (
                                    <td
                                      rowSpan={hall.totalDetailRows}
                                      style={{
                                        border: `1px solid ${palette.border}`,
                                        borderBottom: `2px solid ${palette.strongBorder}`,
                                        padding: `${detailCellPadY}px 6px`,
                                        textAlign: 'center',
                                        verticalAlign: 'middle',
                                        fontWeight: 800,
                                        backgroundColor: palette.boxBg,
                                        color: palette.primary,
                                      }}
                                    >
                                      <div>
                                        {formatNum(hall.seatedCount)} /{' '}
                                        {formatNum(hall.capacity)}
                                      </div>
                                      <div
                                        className="font-semibold text-slate-600 mt-0.5"
                                        style={{ fontSize: `${Math.max(7, Math.round((detailFontSize - 1.2) * 10) / 10)}px` }}
                                      >
                                        {formatNum(hall.emptyCount)} {copy.emptyWord}
                                      </div>
                                    </td>
                                  )}
                                </tr>
                              );
                            });
                          });
                        })}

                        {isLastDetailPage && (
                          <tr
                            style={{
                              backgroundColor: palette.softBg,
                              fontWeight: 800,
                            }}
                          >
                            <td
                              colSpan={3}
                              style={{
                                border: `1px solid ${palette.border}`,
                                borderTop: `2px solid ${palette.strongBorder}`,
                                padding: '7px 6px',
                                textAlign: 'center',
                                color: palette.primary,
                              }}
                            >
                              {copy.grandTotalLabel}
                            </td>
                            <td
                              colSpan={2}
                              style={{
                                border: `1px solid ${palette.border}`,
                                borderTop: `2px solid ${palette.strongBorder}`,
                                padding: '7px 6px',
                                textAlign: 'center',
                                color: palette.primary,
                              }}
                            >
                              {formatNum(report.totalSeated)}
                            </td>
                            <td
                              style={{
                                border: `1px solid ${palette.border}`,
                                borderTop: `2px solid ${palette.strongBorder}`,
                                padding: '7px 6px',
                                textAlign: 'center',
                                color: palette.primary,
                              }}
                            >
                              {formatNum(report.totalSeated)} /{' '}
                              {formatNum(report.totalCapacity)} ({formatNum(report.totalEmpty)}{' '}
                              {copy.emptyWord})
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {renderSignaturesFooter()}
              </div>
            );
          })}

          {/* SECTION 2 DEDICATED PAGE: School-Wide Summary by Grade & Branch */}
          <div
            key="report_summary_page"
            dir={dir}
            className="print-only-sheet hall-report-sheet mx-auto flex flex-col justify-between bg-white shadow-md border border-slate-300"
            style={{
              width: `${sheetWidth}px`,
              minHeight: `${sheetMinHeight}px`,
              padding: isA3 ? '24px 28px' : '18px 22px',
              fontFamily: bodyFont,
              color: palette.rowText,
              boxSizing: 'border-box',
              pageBreakBefore: 'always',
              breakBefore: 'page',
            }}
          >
            <div className="space-y-4">
              {renderOfficialHeader(totalReportPages)}

              <div>
                <div
                  className="font-extrabold mb-2"
                  style={{
                    color: palette.primary,
                    fontSize: `${Math.round((baseFontSize + 1.5) * 10) / 10}px`,
                  }}
                >
                  {copy.summarySectionTitle}
                </div>

                <table
                  className="w-full border-collapse tabular-nums"
                  style={{
                    fontSize: `${baseFontSize}px`,
                    tableLayout: 'fixed',
                  }}
                >
                  <colgroup>
                    <col style={{ width: '20%' }} />
                    <col style={{ width: '24%' }} />
                    <col style={{ width: '14%' }} />
                    <col style={{ width: '14%' }} />
                    <col style={{ width: '13%' }} />
                    <col style={{ width: '15%' }} />
                  </colgroup>
                  <thead>
                    <tr>
                      {[
                        copy.colGrade,
                        copy.colBranch,
                        copy.colSeatedCount,
                        copy.colRegisteredCount,
                        copy.colUnseatedCount,
                        copy.grandTotalLabel,
                      ].map((hLabel) => (
                        <th
                          key={`sum_h_${hLabel}`}
                          style={{
                            backgroundColor: palette.thBg,
                            color: palette.thText,
                            border: `1px solid ${palette.border}`,
                            borderBottom: `2px solid ${palette.accent}`,
                            padding: '8px 6px',
                            fontSize: `${thFontSize}px`,
                            fontWeight: 700,
                            textAlign: 'center',
                          }}
                        >
                          {hLabel}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {report.schoolGrades.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          style={{
                            border: `1px solid ${palette.border}`,
                            padding: '14px 8px',
                            textAlign: 'center',
                            color: '#64748b',
                          }}
                        >
                          {copy.emptyHallText}
                        </td>
                      </tr>
                    ) : (
                      report.schoolGrades.map((g, gIdx) => {
                        const rowBg =
                          gIdx % 2 === 0 ? palette.evenRowBg : palette.oddRowBg;
                        const branchLen = Math.max(1, g.branches.length);
                        const stColor = useStageColors
                          ? gradeColorMap.get(normalizeTextKey(g.grade))
                          : undefined;
                        let gradeDone = false;

                        return g.branches.map((b, bIdx) => {
                          const isLastB = bIdx === branchLen - 1;
                          const unseated = Math.max(
                            0,
                            b.registeredCount - b.seatedCount
                          );
                          const rowBottom = isLastB
                            ? `2px solid ${palette.strongBorder}`
                            : `1px solid ${palette.border}`;
                          const showGrade = !gradeDone;
                          gradeDone = true;

                          return (
                            <tr
                              key={`sum_${g.grade}_${b.branch}_${bIdx}`}
                              style={{ backgroundColor: rowBg }}
                            >
                              {showGrade && (
                                <td
                                  rowSpan={branchLen}
                                  style={{
                                    border: `1px solid ${palette.border}`,
                                    borderBottom: `2px solid ${palette.strongBorder}`,
                                    padding: '8px 6px',
                                    textAlign: 'center',
                                    verticalAlign: 'middle',
                                    fontWeight: 800,
                                    backgroundColor: stColor ? stColor.bg : rowBg,
                                    color: stColor ? stColor.text : palette.rowText,
                                  }}
                                >
                                  {g.grade}
                                </td>
                              )}
                              <td
                                style={{
                                  border: `1px solid ${palette.border}`,
                                  borderBottom: rowBottom,
                                  padding: '8px 6px',
                                  textAlign: 'center',
                                  fontWeight: 600,
                                }}
                              >
                                {b.branch}
                              </td>
                              <td
                                style={{
                                  border: `1px solid ${palette.border}`,
                                  borderBottom: rowBottom,
                                  padding: '8px 6px',
                                  textAlign: 'center',
                                  fontWeight: 800,
                                  color: palette.primary,
                                }}
                              >
                                {formatNum(b.seatedCount)}
                              </td>
                              <td
                                style={{
                                  border: `1px solid ${palette.border}`,
                                  borderBottom: rowBottom,
                                  padding: '8px 6px',
                                  textAlign: 'center',
                                }}
                              >
                                {formatNum(b.registeredCount)}
                              </td>
                              <td
                                style={{
                                  border: `1px solid ${palette.border}`,
                                  borderBottom: rowBottom,
                                  padding: '8px 6px',
                                  textAlign: 'center',
                                  color: unseated > 0 ? '#b45309' : '#64748b',
                                  fontWeight: unseated > 0 ? 700 : 500,
                                }}
                              >
                                {formatNum(unseated)}
                              </td>
                              {showGrade && (
                                <td
                                  rowSpan={branchLen}
                                  style={{
                                    border: `1px solid ${palette.border}`,
                                    borderBottom: `2px solid ${palette.strongBorder}`,
                                    padding: '8px 6px',
                                    textAlign: 'center',
                                    verticalAlign: 'middle',
                                    fontWeight: 800,
                                    backgroundColor: palette.softBg,
                                    color: palette.primary,
                                  }}
                                >
                                  {formatNum(g.seatedCount)} /{' '}
                                  {formatNum(g.registeredCount)}
                                </td>
                              )}
                            </tr>
                          );
                        });
                      })
                    )}

                    <tr
                      style={{
                        backgroundColor: palette.softBg,
                        fontWeight: 800,
                      }}
                    >
                      <td
                        colSpan={2}
                        style={{
                          border: `1px solid ${palette.border}`,
                          padding: '8px 6px',
                          textAlign: 'center',
                          color: palette.primary,
                        }}
                      >
                        {copy.grandTotalLabel}
                      </td>
                      <td
                        style={{
                          border: `1px solid ${palette.border}`,
                          padding: '8px 6px',
                          textAlign: 'center',
                          color: palette.primary,
                        }}
                      >
                        {formatNum(report.totalSeated)}
                      </td>
                      <td
                        style={{
                          border: `1px solid ${palette.border}`,
                          padding: '8px 6px',
                          textAlign: 'center',
                        }}
                      >
                        {formatNum(report.totalRegistered)}
                      </td>
                      <td
                        style={{
                          border: `1px solid ${palette.border}`,
                          padding: '8px 6px',
                          textAlign: 'center',
                        }}
                      >
                        {formatNum(report.totalUnseated)}
                      </td>
                      <td
                        style={{
                          border: `1px solid ${palette.border}`,
                          padding: '8px 6px',
                          textAlign: 'center',
                          color: palette.primary,
                        }}
                      >
                        {formatNum(report.totalSeated)} /{' '}
                        {formatNum(report.totalRegistered)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {renderSignaturesFooter()}
          </div>
        </div>
      </div>
    </div>
  );
};
