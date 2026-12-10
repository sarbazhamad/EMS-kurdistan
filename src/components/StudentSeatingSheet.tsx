import React from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { getPresetFormPalette } from '../data/examFormsData';
import {
  buildGradeColorMap,
  computeHallSummary,
  makePlacementKey,
  normalizeTextKey,
} from '../data/studentSeatingEngine';
import { AppLanguage } from '../i18n/types';
import { SeatingStudent, StudentSeatingState } from '../types/studentSeating';
import { resolveFontStacks } from '../utils/fontRegistry';
import { AnchoredLogo } from './AnchoredLogo';

interface StudentSeatingSheetProps {
  state: StudentSeatingState;
  sheetRef?: React.RefObject<HTMLDivElement | null>;
  selectedCell?: { hallId: string; slotIndex: number } | null;
  onCellClick?: (hallId: string, slotIndex: number) => void;
  onRemoveFromCell?: (hallId: string, slotIndex: number) => void;
  onSwapOrMoveCells?: (
    from: { hallId: string; slotIndex: number },
    to: { hallId: string; slotIndex: number }
  ) => void;
}

const SHEET_COPY: Record<
  AppLanguage,
  {
    sheetTitle: string;
    boardLabel: string;
    rowWord: string;
    colWord: string;
    deskWord: string;
    emptyDesk: string;
    gradePrefix: string;
    branchPrefix: string;
    stageSummaryTitle: string;
    totalParticipants: string;
    emptySeats: string;
    hallCapacity: string;
    noParticipantsYet: string;
    removeTitle: string;
    nameAndSign: string;
    signAndStamp: string;
  }
> = {
  ckb: {
    sheetTitle: 'نەخشەی دابەشکردنی خوێندکاران لە هۆڵی تاقیکردنەوە',
    boardLabel: 'تەختە و مێزی چاودێری هۆڵ (پێشەوە)',
    rowWord: 'ڕیز',
    colWord: 'ستوون',
    deskWord: 'مێز',
    emptyDesk: 'بەتاڵ',
    gradePrefix: 'پۆل:',
    branchPrefix: 'لق:',
    stageSummaryTitle: 'ئاماری بەشداربووانی هۆڵ بەپێی قۆناغ:',
    totalParticipants: 'کۆی بەشداربووان',
    emptySeats: 'بەتاڵ',
    hallCapacity: 'کۆی مێز',
    noParticipantsYet: 'هێشتا هیچ خوێندکارێک لەم هۆڵە دانەنراوە.',
    removeTitle: 'لابردن و گەڕاندنەوە بۆ لیستی ماوەکان',
    nameAndSign: 'ناو و واژۆ',
    signAndStamp: 'واژۆ و مۆر',
  },
  badini: {
    sheetTitle: 'نەخشێ دابەشکرنا قوتابیان ل هۆلا ئەزموونێ',
    boardLabel: 'تەختە و مێزێ چاڤدێرێ هۆلێ (پێشی)',
    rowWord: 'رێز',
    colWord: 'ستوون',
    deskWord: 'مێز',
    emptyDesk: 'ڤالا',
    gradePrefix: 'پۆل:',
    branchPrefix: 'لق:',
    stageSummaryTitle: 'ئامارا پشکدارێن هۆلێ ل دویڤ قۆناغێ:',
    totalParticipants: 'کۆیا پشکداران',
    emptySeats: 'ڤالا',
    hallCapacity: 'کۆیا مێزان',
    noParticipantsYet: 'هێشتا چو قوتابی د ڤێ هۆلێ دا نەهاتینە دانان.',
    removeTitle: 'لادان و ڤەگەڕاندن بۆ لیستا ماویان',
    nameAndSign: 'ناڤ و ئیمزا',
    signAndStamp: 'ئیمزا و مۆر',
  },
  ar: {
    sheetTitle: 'مخطط توزيع الطلاب في قاعة الامتحان',
    boardLabel: 'السبورة ومكتب المراقب (الأمام)',
    rowWord: 'صف',
    colWord: 'عمود',
    deskWord: 'مقعد',
    emptyDesk: 'شاغر',
    gradePrefix: 'الصف:',
    branchPrefix: 'الفرع:',
    stageSummaryTitle: 'إحصائية المشاركين في القاعة حسب المرحلة:',
    totalParticipants: 'إجمالي المشاركين',
    emptySeats: 'شاغر',
    hallCapacity: 'السعة',
    noParticipantsYet: 'لم يتم تعيين أي طالب في هذه القاعة بعد.',
    removeTitle: 'إزالة وإرجاع لقائمة المتبقين',
    nameAndSign: 'الاسم والتوقيع',
    signAndStamp: 'التوقيع والختم',
  },
  en: {
    sheetTitle: 'Examination Hall Student Seating Chart',
    boardLabel: 'Front Board & Proctor Desk',
    rowWord: 'Row',
    colWord: 'Col',
    deskWord: 'Desk',
    emptyDesk: 'Empty',
    gradePrefix: 'Grade:',
    branchPrefix: 'Branch:',
    stageSummaryTitle: 'Hall Participants by Stage / Grade:',
    totalParticipants: 'Total Seated',
    emptySeats: 'Empty',
    hallCapacity: 'Capacity',
    noParticipantsYet: 'No students placed in this hall yet.',
    removeTitle: 'Remove and return to remaining list',
    nameAndSign: 'Name & Sign',
    signAndStamp: 'Sign & Stamp',
  },
};

export const StudentSeatingSheet: React.FC<StudentSeatingSheetProps> = ({
  state,
  sheetRef,
  selectedCell,
  onCellClick,
  onRemoveFromCell,
  onSwapOrMoveCells,
}) => {
  const { lang, dir, isRtl, t, localizeText, formatNum } = useLanguage();
  const [dragOverKey, setDragOverKey] = React.useState<string | null>(null);
  const copy = SHEET_COPY[lang];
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

  const isA3 = (state.paperSize ?? 'a4') === 'a3';
  const isLandscape = state.orientation === 'landscape';
  const paperScale = isA3 ? 1.25 : 1;
  const sheetWidth = isA3
    ? isLandscape
      ? 1520
      : 1080
    : isLandscape
    ? 1080
    : 780;
  const sheetHeight = isA3
    ? isLandscape
      ? 1060
      : 1540
    : isLandscape
    ? 748
    : 1115;
  const sheetPadX = isA3 ? (isLandscape ? 28 : 26) : isLandscape ? 22 : 20;
  const sheetPadY = isA3 ? (isLandscape ? 22 : 24) : isLandscape ? 16 : 20;

  const studentMap = new Map<string, SeatingStudent>(
    state.students.map((s) => [s.id, s])
  );
  const useStageColors = state.colorByGrade !== false;
  const gradeColorMap = useStageColors
    ? buildGradeColorMap(state.students)
    : new Map<string, ReturnType<typeof buildGradeColorMap> extends Map<string, infer V> ? V : never>();

  const hallsToRender = state.printAllHalls
    ? state.halls
    : state.halls.filter((h) => h.id === state.activeHallId);

  const renderHalls = hallsToRender.length > 0 ? hallsToRender : state.halls.slice(0, 1);

  const hasLogo = Boolean(state.logo?.show && state.logo?.dataUrl);
  const logoPos = state.logo?.position ?? 'right';

  const renderLogo = () => {
    if (!state.logo?.show || !state.logo?.dataUrl) return null;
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
        slotSize={52}
        borderRadius="6px"
        backgroundColor={showLightBacking ? 'rgba(255,255,255,0.92)' : 'transparent'}
        padding={showLightBacking ? '2px' : '0px'}
      />
    );
  };

  // Precompute cumulative seat offsets for continuous numbering
  const hallOffsets = new Map<string, number>();
  let running = 0;
  for (const h of state.halls) {
    hallOffsets.set(h.id, running);
    running += Math.max(1, h.rows) * Math.max(1, h.columns);
  }

  return (
    <div ref={sheetRef} dir={dir} className="space-y-6">
      <style media="print">{`
        @page {
          size: ${isA3 ? 'A3' : 'A4'} ${isLandscape ? 'landscape' : 'portrait'};
          margin: 5mm;
        }
        .seating-sheet-auto {
          height: auto !important;
          min-height: 95vh !important;
          width: 100% !important;
          max-width: none !important;
          margin: 0 !important;
          box-shadow: none !important;
          border: none !important;
          overflow: visible !important;
        }
      `}</style>
      {renderHalls.map((hall, pageIdx) => {
        const rows = Math.max(1, hall.rows);
        const cols = Math.max(1, hall.columns);
        const offset = hallOffsets.get(hall.id) ?? 0;
        const summary = computeHallSummary(hall, state.placements, studentMap);

        // Compute available grid box and auto-scale rows, columns, font sizes & padding to fill the selected page
        const logoReserve = state.logo?.show && state.logo?.dataUrl ? Math.max(64, (state.logo.size || 56) + 20) : 64;
        const headerEst = Math.max(88 * paperScale, logoReserve + (state.header.subHeaderNote?.trim() ? 22 : 10));
        const boardBarEst = 38 * paperScale;
        const footerEst = (summary.stageBreakdown.length > 0 ? 148 : 106) * paperScale;
        const rowHeaderWidth = Math.round(
          Math.max(40, Math.min(72, 52 * paperScale * (cols >= 7 ? 0.85 : 1)))
        );
        const gridGap = rows >= 8 || cols >= 8 ? 4 : isA3 ? 8 : 6;
        const availGridH = Math.max(240, sheetHeight - sheetPadY * 2 - headerEst - boardBarEst - footerEst);
        const availGridW = Math.max(240, sheetWidth - sheetPadX * 2 - rowHeaderWidth - gridGap * cols);
        const estColHeaderH = Math.round(24 * paperScale);
        const estRowH = (availGridH - estColHeaderH - gridGap * rows) / rows;
        const estColW = availGridW / cols;

        const maxByHeight = Math.max(7.5, estRowH * 0.21);
        const maxByWidth = Math.max(7.5, estColW * 0.115);
        const spaciousBoost = Math.min(
          4.5,
          Math.max(0, (Math.min(estRowH, estColW) - 86) * 0.05)
        );
        const effectiveNameSize =
          Math.round(
            Math.max(
              7.5,
              Math.min(state.fontSize * paperScale + spaciousBoost, maxByHeight, maxByWidth)
            ) * 10
          ) / 10;
        const effectiveMetaSize = Math.round(Math.max(6.5, effectiveNameSize - 2) * 10) / 10;
        const effectiveDeskSize = Math.round(Math.max(6.5, effectiveNameSize - 2.5) * 10) / 10;
        const effectiveAxisSize =
          Math.round(
            Math.max(
              7.5,
              Math.min(13 * paperScale, (state.fontSize - 1.5) * paperScale, estColW * 0.14)
            ) * 10
          ) / 10;
        const effectiveCellPadY = Math.max(
          2,
          Math.min(16, Math.round(Math.min(state.cellPadding * paperScale, estRowH * 0.11)))
        );
        const effectiveCellPadX = Math.max(3, Math.min(12, Math.round(6 * paperScale)));
        const chromeFontSize = Math.round(Math.max(9.5, (state.fontSize - 1) * paperScale) * 10) / 10;
        const minRowTrackPx = Math.max(40, Math.floor(Math.max(40, estRowH)));

        return (
          <div
            key={hall.id}
            dir={dir}
            className="print-only-sheet seating-sheet-auto mx-auto flex flex-col bg-white shadow-md border border-slate-300"
            style={{
              width: `${sheetWidth}px`,
              minHeight: `${sheetHeight}px`,
              padding: `${sheetPadY}px ${sheetPadX}px`,
              fontFamily: bodyFont,
              color: palette.rowText,
              boxSizing: 'border-box',
            }}
          >
            {/* Official 3-Zone Header */}
            <div
              style={{
                backgroundColor: palette.headerBg,
                color: palette.headerText,
                borderBottom: `3px solid ${palette.accent}`,
                borderRadius:
                  state.printTheme === 'formal-bw' && !cs?.useCustomColors ? '0px' : '8px',
                padding:
                  state.printTheme === 'formal-bw' && !cs?.useCustomColors
                    ? '4px 4px 10px 4px'
                    : '10px 16px',
                marginBottom: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div
                style={{
                  flex: '0 0 30%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  fontSize: `${chromeFontSize}px`,
                  lineHeight: 1.55,
                }}
              >
                {hasLogo && (logoPos === 'right' || logoPos === 'both') && renderLogo()}
                <div className="min-w-0">
                  <div style={{ fontWeight: 700 }}>
                    {t.examForms.headerEditor.directorate}:{' '}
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
                    fontSize: `${Math.round((state.fontSize + 3.5) * paperScale * 10) / 10}px`,
                    fontWeight: 800,
                    color: palette.subTitleColor,
                    fontFamily: headingFont,
                    lineHeight: 1.35,
                  }}
                >
                  {copy.sheetTitle} — {hall.name}
                </div>
                {state.header.subHeaderNote?.trim() && (
                  <div
                    style={{
                      fontSize: `${Math.max(9.5, chromeFontSize - 0.5)}px`,
                      opacity: 0.9,
                    }}
                  >
                    {localizeText(state.header.subHeaderNote)}
                  </div>
                )}
              </div>

              <div
                style={{
                  flex: '0 0 28%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: '10px',
                  textAlign: isRtl ? 'left' : 'right',
                  fontSize: `${chromeFontSize}px`,
                  lineHeight: 1.55,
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

            {/* Front Board / Proctor Bar */}
            <div
              style={{
                backgroundColor: palette.thBg,
                color: palette.thText,
                border: `1px solid ${palette.strongBorder}`,
                borderBottom: `2px solid ${palette.accent}`,
                borderRadius: '6px',
                padding: `${Math.round(5 * paperScale)}px ${Math.round(12 * paperScale)}px`,
                marginBottom: `${Math.round(8 * paperScale)}px`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: `${chromeFontSize}px`,
                fontWeight: 700,
              }}
            >
              <span>{copy.boardLabel}</span>
              <span className="tabular-nums">
                {hall.name} ({formatNum(rows)} × {formatNum(cols)}) ·{' '}
                {(state.paperSize ?? 'a4').toUpperCase()} ·{' '}
                {formatNum(pageIdx + 1)} / {formatNum(renderHalls.length)}
              </span>
            </div>

            {/* Hall Grid (Auto-Stretches Rows & Columns to Fill A4 / A3 Page) */}
            <div
              className="grow shrink-0 basis-auto grid items-stretch"
              style={{
                gap: `${gridGap}px`,
                gridTemplateColumns: `${rowHeaderWidth}px repeat(${cols}, minmax(0, 1fr))`,
                gridTemplateRows: `auto repeat(${rows}, minmax(${minRowTrackPx}px, 1fr))`,
              }}
            >
              {/* Top-Left Corner Spacer + Column Headers */}
              <div />
              {Array.from({ length: cols }).map((_, cIdx) => (
                <div
                  key={`col_h_${cIdx}`}
                  className="rounded border py-1 text-center font-bold tabular-nums flex items-center justify-center"
                  style={{
                    backgroundColor: palette.softBg,
                    borderColor: palette.border,
                    color: palette.primary,
                    fontSize: `${effectiveAxisSize}px`,
                  }}
                >
                  {copy.colWord} {formatNum(cIdx + 1)}
                </div>
              ))}

              {/* Rows & Desk Cells */}
              {Array.from({ length: rows }).map((_, rIdx) => (
                <React.Fragment key={`row_${rIdx}`}>
                  {/* Row Header */}
                  <div
                    className="rounded border flex items-center justify-center text-center px-1 font-bold tabular-nums"
                    style={{
                      backgroundColor: palette.softBg,
                      borderColor: palette.border,
                      color: palette.primary,
                      fontSize: `${effectiveAxisSize}px`,
                    }}
                  >
                    {copy.rowWord} {formatNum(rIdx + 1)}
                  </div>

                  {/* Desk Cells */}
                  {Array.from({ length: cols }).map((__, cIdx) => {
                    const slotIdx = rIdx * cols + cIdx;
                    const stuId = state.placements[makePlacementKey(hall.id, slotIdx)];
                    const stu = stuId ? studentMap.get(stuId) : undefined;
                    const deskNum = state.continuousDeskNumbering
                      ? offset + slotIdx + 1
                      : slotIdx + 1;
                    const isSelected =
                      selectedCell?.hallId === hall.id &&
                      selectedCell?.slotIndex === slotIdx;

                    const cellKey = makePlacementKey(hall.id, slotIdx);
                    const isDragTarget = dragOverKey === cellKey;
                    const stageColor =
                      useStageColors && stu
                        ? gradeColorMap.get(normalizeTextKey(stu.grade))
                        : undefined;

                    return (
                      <div
                        key={`cell_${slotIdx}`}
                        draggable={Boolean(stu && onSwapOrMoveCells)}
                        onDragStart={(e) => {
                          if (!stu || !onSwapOrMoveCells) return;
                          e.dataTransfer.setData(
                            'application/x-seating-cell',
                            JSON.stringify({ hallId: hall.id, slotIndex: slotIdx })
                          );
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragOver={(e) => {
                          if (!onSwapOrMoveCells) return;
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          if (dragOverKey !== cellKey) setDragOverKey(cellKey);
                        }}
                        onDragLeave={() => {
                          if (dragOverKey === cellKey) setDragOverKey(null);
                        }}
                        onDrop={(e) => {
                          if (!onSwapOrMoveCells) return;
                          e.preventDefault();
                          setDragOverKey(null);
                          try {
                            const raw = e.dataTransfer.getData('application/x-seating-cell');
                            if (!raw) return;
                            const parsed = JSON.parse(raw) as {
                              hallId: string;
                              slotIndex: number;
                            };
                            if (
                              parsed.hallId === hall.id &&
                              parsed.slotIndex === slotIdx
                            ) {
                              return;
                            }
                            onSwapOrMoveCells(parsed, { hallId: hall.id, slotIndex: slotIdx });
                          } catch {
                            // ignore invalid drag payload
                          }
                        }}
                        onClick={onCellClick ? () => onCellClick(hall.id, slotIdx) : undefined}
                        className={`group relative rounded-md border flex flex-col justify-between min-w-0 transition-colors ${
                          onCellClick ? 'cursor-pointer hover:ring-2 hover:ring-indigo-400' : ''
                        } ${isSelected || isDragTarget ? 'ring-2 ring-indigo-600' : ''}`}
                        style={{
                          borderColor:
                            isSelected || isDragTarget
                              ? '#4f46e5'
                              : stageColor
                              ? stageColor.border
                              : stu
                              ? palette.strongBorder
                              : palette.border,
                          borderWidth:
                            stageColor && !isSelected && !isDragTarget ? '1.5px' : undefined,
                          backgroundColor:
                            isSelected || isDragTarget
                              ? '#eef2ff'
                              : stageColor
                              ? stageColor.bg
                              : stu
                              ? palette.evenRowBg
                              : palette.oddRowBg,
                          padding: `${effectiveCellPadY}px ${effectiveCellPadX}px`,
                        }}
                      >
                        {/* Top row: Desk # + quick remove button */}
                        <div className="flex items-center justify-between gap-1 shrink-0">
                          <span
                            className="font-bold tabular-nums leading-none"
                            style={{
                              fontSize: `${effectiveDeskSize}px`,
                              color: stageColor ? stageColor.accent : palette.primary,
                            }}
                          >
                            {copy.deskWord} #{formatNum(deskNum)}
                          </span>

                          {stu && onRemoveFromCell && (
                            <button
                              type="button"
                              title={copy.removeTitle}
                              onClick={(e) => {
                                e.stopPropagation();
                                onRemoveFromCell(hall.id, slotIdx);
                              }}
                              className="no-print opacity-70 group-hover:opacity-100 rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </div>

                        {/* Cell Body: Student Name, Grade & Branch */}
                        {stu ? (
                          <div className="my-auto py-0.5 text-center space-y-0.5 min-w-0">
                            <div
                              className="font-bold leading-snug break-words"
                              style={{
                                fontSize: `${effectiveNameSize}px`,
                                color: stageColor ? stageColor.text : palette.rowText,
                              }}
                            >
                              {stu.fullName}
                            </div>
                            <div
                              className="leading-tight break-words"
                              style={{
                                fontSize: `${effectiveMetaSize}px`,
                                color: stageColor ? stageColor.accent : '#334155',
                              }}
                            >
                              <span className="font-semibold">
                                {stu.grade || '—'}
                              </span>
                              {stu.branch && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span className="font-medium opacity-90">
                                    {stu.branch}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div
                            className="my-auto text-center text-slate-400 font-medium"
                            style={{ fontSize: `${effectiveMetaSize}px` }}
                          >
                            {copy.emptyDesk}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>

            {/* Bottom of Page: Per-Stage Hall Participants Summary + Official Signatures */}
            <div
              className="mt-2.5 pt-2 space-y-2 shrink-0"
              style={{ borderTop: `2px solid ${palette.border}` }}
            >
              {/* Per-Stage Count Strip */}
              <div
                className="rounded-md border px-3 py-1.5"
                style={{
                  backgroundColor: palette.softBg,
                  borderColor: palette.border,
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <span
                    className="font-bold"
                    style={{
                      color: palette.primary,
                      fontSize: `${chromeFontSize}px`,
                    }}
                  >
                    {copy.stageSummaryTitle}
                  </span>
                  <div
                    className="flex flex-wrap items-center gap-2 font-bold tabular-nums"
                    style={{ fontSize: `${chromeFontSize}px` }}
                  >
                    <span>
                      {copy.totalParticipants}: {formatNum(summary.seatedCount)}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="text-slate-600">
                      {copy.emptySeats}: {formatNum(summary.emptyCount)}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="text-slate-600">
                      {copy.hallCapacity}: {formatNum(summary.capacity)}
                    </span>
                  </div>
                </div>

                {summary.stageBreakdown.length === 0 ? (
                  <div
                    className="text-slate-500"
                    style={{ fontSize: `${Math.max(9.5, chromeFontSize - 0.5)}px` }}
                  >
                    {copy.noParticipantsYet}
                  </div>
                ) : (
                  <table
                    className="w-full border-collapse tabular-nums"
                    style={{ fontSize: `${Math.max(9.5, chromeFontSize - 0.5)}px` }}
                  >
                    <thead>
                      <tr>
                        {summary.stageBreakdown.map((st) => {
                          const stColor = useStageColors
                            ? gradeColorMap.get(normalizeTextKey(st.grade))
                            : undefined;
                          return (
                            <th
                              key={`st_h_${st.grade}`}
                              style={{
                                border: `1px solid ${stColor ? stColor.border : palette.border}`,
                                backgroundColor: stColor ? stColor.bg : '#ffffff',
                                color: stColor ? stColor.text : palette.primary,
                                padding: `${Math.round(3 * paperScale)}px ${Math.round(8 * paperScale)}px`,
                                fontWeight: 700,
                                textAlign: 'center',
                              }}
                            >
                              {st.grade}
                            </th>
                          );
                        })}
                        <th
                          style={{
                            border: `1px solid ${palette.border}`,
                            backgroundColor: palette.thBg,
                            color: palette.thText,
                            padding: `${Math.round(3 * paperScale)}px ${Math.round(8 * paperScale)}px`,
                            fontWeight: 700,
                            textAlign: 'center',
                          }}
                        >
                          {copy.totalParticipants}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        {summary.stageBreakdown.map((st) => {
                          const stColor = useStageColors
                            ? gradeColorMap.get(normalizeTextKey(st.grade))
                            : undefined;
                          return (
                            <td
                              key={`st_c_${st.grade}`}
                              style={{
                                border: `1px solid ${stColor ? stColor.border : palette.border}`,
                                backgroundColor: '#ffffff',
                                padding: `${Math.round(3 * paperScale)}px ${Math.round(8 * paperScale)}px`,
                                textAlign: 'center',
                                fontWeight: 700,
                              }}
                            >
                            <div>{formatNum(st.count)}</div>
                            {st.branches.length > 0 && (
                              <div
                                style={{
                                  fontSize: `${Math.max(8.5, chromeFontSize - 1.5)}px`,
                                  fontWeight: 500,
                                  color: '#64748b',
                                }}
                              >
                                {st.branches
                                  .map((b) => `${b.branch}: ${formatNum(b.count)}`)
                                  .join(' · ')}
                              </div>
                            )}
                          </td>
                          );
                        })}
                        <td
                          style={{
                            border: `1px solid ${palette.border}`,
                            backgroundColor: '#ffffff',
                            padding: `${Math.round(3 * paperScale)}px ${Math.round(8 * paperScale)}px`,
                            textAlign: 'center',
                            fontWeight: 800,
                            color: palette.primary,
                          }}
                        >
                          {formatNum(summary.seatedCount)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                )}
              </div>

              {/* Official Signatures */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: '16px',
                  paddingTop: '4px',
                  fontSize: `${chromeFontSize}px`,
                }}
              >
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontWeight: 700, color: palette.primary }}>
                    {localizeText(state.header.committeeChairName)}
                  </div>
                  <div
                    style={{
                      marginTop: `${Math.round(10 * paperScale)}px`,
                      color: '#64748b',
                      fontSize: `${Math.max(9.5, chromeFontSize - 0.5)}px`,
                    }}
                  >
                    {copy.nameAndSign}: ....................................
                  </div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontWeight: 700, color: palette.primary }}>
                    {t.examForms.sheet.principalTitle} — {localizeText(state.header.principalName)}
                  </div>
                  <div
                    style={{
                      marginTop: `${Math.round(10 * paperScale)}px`,
                      color: '#64748b',
                      fontSize: `${Math.max(9.5, chromeFontSize - 0.5)}px`,
                    }}
                  >
                    {copy.signAndStamp}: ....................................
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
