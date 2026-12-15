import React from 'react';
import { DoorOpen, Plus, Trash2, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { getPresetFormPalette } from '../data/examFormsData';
import {
  buildGradeColorMap,
  computeHallSummary,
  getDoorRelativeRowCol,
  getHallDisabledSet,
  makePlacementKey,
  normalizeTextKey,
  resolveSelectedHalls,
} from '../data/studentSeatingEngine';
import { AppLanguage } from '../i18n/types';
import {
  SeatingDoorPosition,
  SeatingStudent,
  StudentSeatingState,
} from '../types/studentSeating';
import { resolveFontStacks } from '../utils/fontRegistry';
import { AnchoredLogo } from './AnchoredLogo';

interface StudentSeatingSheetProps {
  state: StudentSeatingState;
  sheetRef?: React.RefObject<HTMLDivElement | null>;
  selectedCell?: { hallId: string; slotIndex: number } | null;
  onCellClick?: (hallId: string, slotIndex: number) => void;
  onRemoveFromCell?: (hallId: string, slotIndex: number) => void;
  onDeleteDesk?: (hallId: string, slotIndex: number) => void;
  onRestoreDesk?: (hallId: string, slotIndex: number) => void;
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
    doorLabel: string;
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
    deleteDeskTitle: string;
    restoreDeskTitle: string;
    nameAndSign: string;
    signAndStamp: string;
  }
> = {
  ckb: {
    sheetTitle: 'نەخشەی دابەشکردنی خوێندکاران لە هۆڵی تاقیکردنەوە',
    boardLabel: 'تەختە و مێزی چاودێری',
    doorLabel: 'دەرگای هۆڵ',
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
    deleteDeskTitle: 'سڕینەوەی ئەم مێزە لە نەخشەی هۆڵ',
    restoreDeskTitle: 'گەڕاندنەوەی ئەم مێزە',
    nameAndSign: 'ناو و واژۆ',
    signAndStamp: 'واژۆ و مۆر',
  },
  badini: {
    sheetTitle: 'نەخشێ دابەشکرنا قوتابیان ل هۆلا ئەزموونێ',
    boardLabel: 'تەختە و مێزێ چاڤدێری',
    doorLabel: 'دەرگەهێ هۆلێ',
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
    deleteDeskTitle: 'ژێبرنا ڤی مێزی ژ نەخشەی',
    restoreDeskTitle: 'ڤەگەڕاندنا ڤی مێزی',
    nameAndSign: 'ناڤ و ئیمزا',
    signAndStamp: 'ئیمزا و مۆر',
  },
  ar: {
    sheetTitle: 'مخطط توزيع الطلاب في قاعة الامتحان',
    boardLabel: 'السبورة ومكتب المراقب',
    doorLabel: 'باب القاعة',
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
    deleteDeskTitle: 'حذف هذا المقعد من مخطط القاعة',
    restoreDeskTitle: 'استعادة هذا المقعد',
    nameAndSign: 'الاسم والتوقيع',
    signAndStamp: 'التوقيع والختم',
  },
  en: {
    sheetTitle: 'Examination Hall Student Seating Chart',
    boardLabel: 'Board & Proctor Desk',
    doorLabel: 'Hall Door',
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
    deleteDeskTitle: 'Delete this desk from the hall chart',
    restoreDeskTitle: 'Restore this desk',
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
  onDeleteDesk,
  onRestoreDesk,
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
    ? 740
    : 1110;
  const sheetPadX = isA3 ? (isLandscape ? 28 : 26) : isLandscape ? 22 : 20;
  const sheetPadY = isA3 ? (isLandscape ? 22 : 24) : isLandscape ? 16 : 20;

  const studentMap = new Map<string, SeatingStudent>(
    state.students.map((s) => [s.id, s])
  );
  const useStageColors = state.colorByGrade !== false;
  const gradeColorMap = useStageColors
    ? buildGradeColorMap(state.students)
    : new Map<
        string,
        ReturnType<typeof buildGradeColorMap> extends Map<string, infer V>
          ? V
          : never
      >();

  const hallsToRender = resolveSelectedHalls(state);

  const renderHalls =
    hallsToRender.length > 0 ? hallsToRender : state.halls.slice(0, 1);

  const hasLogo = Boolean(state.logo?.show && state.logo?.dataUrl);
  const logoPos = state.logo?.position ?? 'right';

  const renderLogo = (maxLogoSize?: number) => {
    if (!state.logo?.show || !state.logo?.dataUrl) return null;
    const rawSz = Math.max(16, Math.min(200, state.logo.size || 56));
    const sz = maxLogoSize ? Math.min(rawSz, maxLogoSize) : rawSz;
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
        backgroundColor={
          showLightBacking ? 'rgba(255,255,255,0.92)' : 'transparent'
        }
        padding={showLightBacking ? '2px' : '0px'}
      />
    );
  };

  return (
    <div ref={sheetRef} dir={dir} className="space-y-6">
      <style media="print">{`
        @page {
          size: ${isA3 ? 'A3' : 'A4'} ${isLandscape ? 'landscape' : 'portrait'};
          margin: 7mm;
        }
        .seating-sheet-auto {
          height: 97vh !important;
          max-height: 97vh !important;
          min-height: 0 !important;
          width: 100% !important;
          max-width: none !important;
          margin: 0 !important;
          box-shadow: none !important;
          border: none !important;
          overflow: hidden !important;
          break-inside: avoid !important;
          page-break-inside: avoid !important;
        }
      `}</style>
      {renderHalls.map((hall, pageIdx) => {
        const rows = Math.max(1, hall.rows);
        const cols = Math.max(1, hall.columns);
        const disabledSet = getHallDisabledSet(hall);
        const summary = computeHallSummary(hall, state.placements, studentMap);
        const doorPosition: SeatingDoorPosition = hall.doorPosition ?? 'right';

        // Compact chrome automatically when row count grows so EVERY hall always stays on 1 page
        const isDense = rows >= 8;
        const isUltraDense = rows >= 14;
        const effectiveSheetPadY = isUltraDense
          ? Math.max(10, sheetPadY - 6)
          : isDense
          ? Math.max(12, sheetPadY - 3)
          : sheetPadY;

        const maxLogoSize = isUltraDense ? 34 : isDense ? 44 : undefined;
        const activeLogoSize =
          state.logo?.show && state.logo?.dataUrl
            ? Math.min(
                Math.max(16, Math.min(200, state.logo.size || 56)),
                maxLogoSize ?? 200
              )
            : 44;
        const logoReserve = hasLogo ? Math.max(52, activeLogoSize + 14) : 52;
        const headerEst = isUltraDense
          ? Math.max(62 * paperScale, logoReserve + 12)
          : isDense
          ? Math.max(74 * paperScale, logoReserve + 14)
          : Math.max(
              88 * paperScale,
              logoReserve + (state.header.subHeaderNote?.trim() ? 22 : 12)
            );
        const boardDoorEst = (isUltraDense ? 30 : isDense ? 34 : 38) * paperScale;
        const footerEst =
          (summary.stageBreakdown.length > 0
            ? isUltraDense
              ? 104
              : isDense
              ? 122
              : 146
            : isUltraDense
            ? 74
            : isDense
            ? 88
            : 104) * paperScale;

        const rowHeaderWidth = Math.round(
          Math.max(
            30,
            Math.min(
              70,
              (isUltraDense ? 38 : 50) * paperScale * (cols >= 7 ? 0.85 : 1)
            )
          )
        );
        const gridGap = isUltraDense ? 2 : rows >= 8 || cols >= 8 ? 3 : isA3 ? 7 : 5;
        const availGridH = Math.max(
          180,
          sheetHeight -
            effectiveSheetPadY * 2 -
            headerEst -
            boardDoorEst -
            footerEst
        );
        const availGridW = Math.max(
          240,
          sheetWidth - sheetPadX * 2 - rowHeaderWidth - gridGap * cols
        );
        const estColHeaderH = isUltraDense
          ? 18
          : isDense
          ? 21
          : Math.round(24 * paperScale);
        const estRowH = (availGridH - estColHeaderH - gridGap * rows) / rows;
        const estColW = availGridW / cols;

        const cellLayoutMode: 'normal' | 'compact' | 'ultra' =
          estRowH >= 52 ? 'normal' : estRowH >= 30 ? 'compact' : 'ultra';

        const spaciousBoost = Math.min(
          4.5,
          Math.max(0, (Math.min(estRowH, estColW) - 86) * 0.05)
        );

        let effectiveNameSize: number;
        let effectiveMetaSize: number;

        if (cellLayoutMode === 'ultra') {
          effectiveNameSize =
            Math.round(
              Math.max(
                6,
                Math.min(
                  16,
                  state.fontSize * paperScale,
                  estRowH * 0.48,
                  estColW * 0.12
                )
              ) * 10
            ) / 10;
          effectiveMetaSize =
            Math.round(
              Math.max(5.5, Math.min(11, effectiveNameSize - 1.5)) * 10
            ) / 10;
        } else if (cellLayoutMode === 'compact') {
          effectiveNameSize =
            Math.round(
              Math.max(
                6.5,
                Math.min(
                  20 * paperScale,
                  state.fontSize * paperScale,
                  estRowH * 0.38,
                  estColW * 0.14
                )
              ) * 10
            ) / 10;
          effectiveMetaSize =
            Math.round(
              Math.max(6, Math.min(13 * paperScale, effectiveNameSize - 2)) * 10
            ) / 10;
        } else {
          const maxByHeight = Math.max(9, estRowH * 0.34);
          const maxByWidth = Math.max(9, estColW * 0.16);
          effectiveNameSize =
            Math.round(
              Math.max(
                8,
                Math.min(
                  state.fontSize * paperScale + spaciousBoost,
                  maxByHeight,
                  maxByWidth
                )
              ) * 10
            ) / 10;
          effectiveMetaSize =
            Math.round(
              Math.max(7, Math.min(15 * paperScale, effectiveNameSize - 2.5)) * 10
            ) / 10;
        }

        const effectiveAxisSize =
          Math.round(
            Math.max(
              6.5,
              Math.min(
                13.5 * paperScale,
                (state.fontSize - 1.5) * paperScale,
                estColW * 0.14,
                estRowH * 0.42
              )
            ) * 10
          ) / 10;

        const effectiveCellPadY =
          cellLayoutMode === 'ultra'
            ? 1
            : cellLayoutMode === 'compact'
            ? 2
            : Math.max(
                2,
                Math.min(
                  16,
                  Math.round(Math.min(state.cellPadding * paperScale, estRowH * 0.1))
                )
              );
        const effectiveCellPadX =
          cellLayoutMode === 'ultra'
            ? 4
            : Math.max(3, Math.min(12, Math.round(6 * paperScale)));

        const baseChromeFont =
          Math.round(
            Math.max(
              7.5,
              Math.min(14.5 * paperScale, (state.fontSize - 1) * paperScale)
            ) * 10
          ) / 10;
        const chromeFontSize = isUltraDense
          ? Math.min(baseChromeFont, 9.5)
          : isDense
          ? Math.min(baseChromeFont, 10.5)
          : baseChromeFont;

        const doorBadge =
          doorPosition !== 'none' ? (
            <div
              dir={dir}
              className="inline-flex items-center gap-1.5 rounded-md border-2 font-bold whitespace-nowrap shrink-0"
              style={{
                borderColor: '#d97706',
                backgroundColor: '#fef3c7',
                color: '#78350f',
                padding: `${isUltraDense ? 2 : 3}px ${Math.round(9 * paperScale)}px`,
                fontSize: `${Math.max(9, chromeFontSize - 0.5)}px`,
                lineHeight: 1.2,
              }}
            >
              <DoorOpen className="h-3.5 w-3.5 shrink-0" />
              <span>{copy.doorLabel}</span>
            </div>
          ) : null;

        const boardBar = (
          <div
            dir={dir}
            className="inline-flex items-center justify-center gap-2 rounded-md font-bold whitespace-nowrap"
            style={{
              backgroundColor: palette.thBg,
              color: palette.thText,
              border: `1px solid ${palette.strongBorder}`,
              borderTop: `2.5px solid ${palette.accent}`,
              padding: `${isUltraDense ? 2 : 4}px ${Math.round(18 * paperScale)}px`,
              fontSize: `${chromeFontSize}px`,
              lineHeight: 1.25,
              minWidth: isUltraDense ? '180px' : '240px',
            }}
          >
            <span>{copy.boardLabel}</span>
          </div>
        );

        return (
          <div
            key={hall.id}
            dir={dir}
            className="print-only-sheet seating-sheet-auto mx-auto flex flex-col bg-white shadow-md border border-slate-300"
            style={{
              width: `${sheetWidth}px`,
              height: `${sheetHeight}px`,
              minHeight: `${sheetHeight}px`,
              maxHeight: `${sheetHeight}px`,
              overflow: 'hidden',
              padding: `${effectiveSheetPadY}px ${sheetPadX}px`,
              fontFamily: bodyFont,
              color: palette.rowText,
              boxSizing: 'border-box',
            }}
          >
            {/* Official 3-Zone Header */}
            <div
              className="shrink-0"
              style={{
                backgroundColor: palette.headerBg,
                color: palette.headerText,
                borderBottom: `3px solid ${palette.accent}`,
                borderRadius:
                  state.printTheme === 'formal-bw' && !cs?.useCustomColors
                    ? '0px'
                    : '8px',
                padding:
                  state.printTheme === 'formal-bw' && !cs?.useCustomColors
                    ? isUltraDense
                      ? '2px 4px 5px 4px'
                      : '4px 4px 8px 4px'
                    : isUltraDense
                    ? '5px 12px'
                    : isDense
                    ? '7px 14px'
                    : '9px 16px',
                marginBottom: isUltraDense ? '4px' : isDense ? '6px' : '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <div
                style={{
                  flex: '0 0 29%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: `${chromeFontSize}px`,
                  lineHeight: isUltraDense ? 1.3 : 1.45,
                }}
              >
                {hasLogo &&
                  (logoPos === 'right' || logoPos === 'both') &&
                  renderLogo(maxLogoSize)}
                <div className="min-w-0">
                  <div style={{ fontWeight: 700 }}>
                    {localizeText(state.header.directorate) || '................'}
                  </div>
                  <div>
                    {t.examForms.headerEditor.schoolName}:{' '}
                    <strong>
                      {localizeText(state.header.schoolName) || '................'}
                    </strong>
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
                  gap: '1px',
                }}
              >
                {hasLogo && logoPos === 'center' && renderLogo(maxLogoSize)}
                <div
                  style={{
                    fontSize: `${
                      Math.round(
                        (state.fontSize + (isUltraDense ? 1.5 : isDense ? 2.5 : 3.5)) *
                          paperScale *
                          10
                      ) / 10
                    }px`,
                    fontWeight: 800,
                    color: palette.subTitleColor,
                    fontFamily: headingFont,
                    lineHeight: 1.25,
                  }}
                >
                  {copy.sheetTitle} — {hall.name}
                </div>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: `${Math.max(8.5, chromeFontSize - 1)}px`,
                    opacity: 0.9,
                  }}
                >
                  {formatNum(rows)} × {formatNum(cols)} ·{' '}
                  {(state.paperSize ?? 'a4').toUpperCase()} ·{' '}
                  {formatNum(pageIdx + 1)} / {formatNum(renderHalls.length)}
                  {state.header.subHeaderNote?.trim()
                    ? ` · ${localizeText(state.header.subHeaderNote)}`
                    : ''}
                </div>
              </div>

              <div
                style={{
                  flex: '0 0 28%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: '8px',
                  textAlign: isRtl ? 'left' : 'right',
                  fontSize: `${chromeFontSize}px`,
                  lineHeight: isUltraDense ? 1.3 : 1.45,
                }}
              >
                <div className="min-w-0">
                  <div>
                    {t.examForms.headerEditor.examCycle}:{' '}
                    <strong>{localizeText(state.header.examCycle)}</strong>
                  </div>
                  <div className="tabular-nums">
                    {t.examForms.headerEditor.academicYear}:{' '}
                    <strong>
                      {formatNum(localizeText(state.header.academicYear))}
                    </strong>
                  </div>
                </div>
                {hasLogo && logoPos === 'both' && renderLogo(maxLogoSize)}
              </div>
            </div>

            {/* Hall Grid (Locked Strictly Inside Available Single-Page Height) */}
            <div
              className="flex-1 min-h-0 grid items-stretch overflow-hidden"
              style={{
                gap: `${gridGap}px`,
                gridTemplateColumns: `${rowHeaderWidth}px repeat(${cols}, minmax(0, 1fr))`,
                gridTemplateRows: `auto repeat(${rows}, minmax(0, 1fr))`,
              }}
            >
              {/* Top-Left Corner Spacer + Column Headers (Col 1 starts from door side) */}
              <div />
              {Array.from({ length: cols }).map((_, cIdx) => {
                const colNum = getDoorRelativeRowCol(
                  cIdx,
                  rows,
                  cols,
                  doorPosition,
                  isRtl
                ).column;
                return (
                  <div
                    key={`col_h_${cIdx}`}
                    className={`rounded border text-center font-bold tabular-nums flex items-center justify-center overflow-hidden ${
                      isUltraDense ? 'py-0.5' : 'py-1'
                    }`}
                    style={{
                      backgroundColor: palette.softBg,
                      borderColor: palette.border,
                      color: palette.primary,
                      fontSize: `${effectiveAxisSize}px`,
                      lineHeight: 1.1,
                    }}
                  >
                    {copy.colWord} {formatNum(colNum)}
                  </div>
                );
              })}

              {/* Rows & Desk Cells (Row 1 starts from bottom / door side) */}
              {Array.from({ length: rows }).map((_, rIdx) => {
                const rowNum = rows - rIdx;
                return (
                  <React.Fragment key={`row_${rIdx}`}>
                    {/* Row Header */}
                    <div
                      className="rounded border flex items-center justify-center text-center px-1 font-bold tabular-nums min-h-0 overflow-hidden whitespace-nowrap"
                      style={{
                        backgroundColor: palette.softBg,
                        borderColor: palette.border,
                        color: palette.primary,
                        fontSize: `${effectiveAxisSize}px`,
                        lineHeight: 1.05,
                      }}
                    >
                      {estRowH < 22
                        ? formatNum(rowNum)
                        : `${copy.rowWord} ${formatNum(rowNum)}`}
                    </div>

                  {/* Desk Cells */}
                  {Array.from({ length: cols }).map((__, cIdx) => {
                    const slotIdx = rIdx * cols + cIdx;
                    const isDisabled = disabledSet.has(slotIdx);
                    const stuId = isDisabled
                      ? undefined
                      : state.placements[makePlacementKey(hall.id, slotIdx)];
                    const stu = stuId ? studentMap.get(stuId) : undefined;
                    const isSelected =
                      !isDisabled &&
                      selectedCell?.hallId === hall.id &&
                      selectedCell?.slotIndex === slotIdx;

                    const cellKey = makePlacementKey(hall.id, slotIdx);
                    const isDragTarget = !isDisabled && dragOverKey === cellKey;
                    const stageColor =
                      useStageColors && stu
                        ? gradeColorMap.get(normalizeTextKey(stu.grade))
                        : undefined;

                    if (isDisabled) {
                      return (
                        <div
                          key={`cell_${slotIdx}`}
                          className="group relative rounded-md min-h-0 min-w-0 overflow-hidden"
                          style={{
                            borderColor: 'transparent',
                            backgroundColor: 'transparent',
                          }}
                        >
                          {onRestoreDesk && (
                            <button
                              type="button"
                              title={copy.restoreDeskTitle}
                              onClick={() => onRestoreDesk(hall.id, slotIdx)}
                              className="no-print absolute inset-0 w-full h-full rounded-md border border-dashed border-slate-300/70 bg-slate-50/40 hover:border-indigo-400 hover:bg-indigo-50/60 flex items-center justify-center text-slate-300 hover:text-indigo-600 transition-colors cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </button>
                          )}
                        </div>
                      );
                    }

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
                            const raw = e.dataTransfer.getData(
                              'application/x-seating-cell'
                            );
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
                            onSwapOrMoveCells(parsed, {
                              hallId: hall.id,
                              slotIndex: slotIdx,
                            });
                          } catch {
                            // ignore invalid drag payload
                          }
                        }}
                        onClick={
                          onCellClick ? () => onCellClick(hall.id, slotIdx) : undefined
                        }
                        className={`group relative rounded-md border flex min-h-0 min-w-0 overflow-hidden transition-colors ${
                          cellLayoutMode === 'ultra'
                            ? 'flex-row items-center justify-between gap-1'
                            : 'flex-col justify-between'
                        } ${
                          onCellClick
                            ? 'cursor-pointer hover:ring-2 hover:ring-indigo-400'
                            : ''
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
                            stageColor && !isSelected && !isDragTarget
                              ? '1.5px'
                              : undefined,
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
                        {cellLayoutMode === 'ultra' ? (
                          stu ? (
                            <>
                              <span
                                className="font-bold truncate flex-1 text-center leading-none"
                                style={{
                                  fontSize: `${effectiveNameSize}px`,
                                  color: stageColor
                                    ? stageColor.text
                                    : palette.rowText,
                                }}
                              >
                                {stu.fullName}
                              </span>
                              {stu.grade && (
                                <span
                                  className="font-semibold truncate shrink-0 leading-none opacity-85"
                                  style={{
                                    fontSize: `${effectiveMetaSize}px`,
                                    color: stageColor
                                      ? stageColor.accent
                                      : '#334155',
                                    maxWidth: '30%',
                                  }}
                                >
                                  {stu.grade}
                                </span>
                              )}
                              {onRemoveFromCell && (
                                <button
                                  type="button"
                                  title={copy.removeTitle}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onRemoveFromCell(hall.id, slotIdx);
                                  }}
                                  className="no-print opacity-0 group-hover:opacity-100 rounded p-0 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                                >
                                  <X className="h-2.5 w-2.5" />
                                </button>
                              )}
                            </>
                          ) : (
                            <>
                              <span
                                className="flex-1 text-center text-slate-400 font-medium leading-none truncate"
                                style={{ fontSize: `${effectiveMetaSize}px` }}
                              >
                                {copy.emptyDesk}
                              </span>
                              {onDeleteDesk && (
                                <button
                                  type="button"
                                  title={copy.deleteDeskTitle}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteDesk(hall.id, slotIdx);
                                  }}
                                  className="no-print opacity-0 group-hover:opacity-100 rounded p-0 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                                >
                                  <Trash2 className="h-2.5 w-2.5" />
                                </button>
                              )}
                            </>
                          )
                        ) : cellLayoutMode === 'compact' ? (
                          stu ? (
                            <>
                              <div className="flex items-center justify-between gap-1 shrink-0 min-w-0">
                                <span
                                  className="font-semibold truncate leading-none"
                                  style={{
                                    fontSize: `${effectiveMetaSize}px`,
                                    color: stageColor
                                      ? stageColor.accent
                                      : '#334155',
                                  }}
                                >
                                  {stu.grade || '—'}
                                  {stu.branch ? ` · ${stu.branch}` : ''}
                                </span>
                                {onRemoveFromCell && (
                                  <button
                                    type="button"
                                    title={copy.removeTitle}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onRemoveFromCell(hall.id, slotIdx);
                                    }}
                                    className="no-print opacity-60 group-hover:opacity-100 rounded p-0 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                                  >
                                    <X className="h-2.5 w-2.5" />
                                  </button>
                                )}
                              </div>
                              <div
                                className="my-auto font-bold text-center truncate leading-tight"
                                style={{
                                  fontSize: `${effectiveNameSize}px`,
                                  color: stageColor
                                    ? stageColor.text
                                    : palette.rowText,
                                }}
                              >
                                {stu.fullName}
                              </div>
                            </>
                          ) : (
                            <>
                              {onDeleteDesk && (
                                <button
                                  type="button"
                                  title={copy.deleteDeskTitle}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteDesk(hall.id, slotIdx);
                                  }}
                                  className="no-print absolute top-0.5 left-0.5 opacity-0 group-hover:opacity-100 rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                                >
                                  <Trash2 className="h-2.5 w-2.5" />
                                </button>
                              )}
                              <div
                                className="my-auto text-center text-slate-400 font-medium leading-none"
                                style={{ fontSize: `${effectiveMetaSize}px` }}
                              >
                                {copy.emptyDesk}
                              </div>
                            </>
                          )
                        ) : (
                          <>
                            {stu && onRemoveFromCell && (
                              <button
                                type="button"
                                title={copy.removeTitle}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onRemoveFromCell(hall.id, slotIdx);
                                }}
                                className="no-print absolute top-1 left-1 opacity-60 group-hover:opacity-100 rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            )}
                            {!stu && onDeleteDesk && (
                              <button
                                type="button"
                                title={copy.deleteDeskTitle}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteDesk(hall.id, slotIdx);
                                }}
                                className="no-print absolute top-1 left-1 opacity-60 group-hover:opacity-100 rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}

                            {/* Cell Body: Student Name, Grade & Branch */}
                            {stu ? (
                              <div className="my-auto py-0.5 text-center space-y-0.5 min-w-0">
                                <div
                                  className="font-bold leading-snug break-words"
                                  style={{
                                    fontSize: `${effectiveNameSize}px`,
                                    color: stageColor
                                      ? stageColor.text
                                      : palette.rowText,
                                  }}
                                >
                                  {stu.fullName}
                                </div>
                                <div
                                  className="leading-tight break-words"
                                  style={{
                                    fontSize: `${effectiveMetaSize}px`,
                                    color: stageColor
                                      ? stageColor.accent
                                      : '#334155',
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
                          </>
                        )}
                      </div>
                    );
                  })}
                </React.Fragment>
                );
              })}
            </div>

            {/* Bottom of Grid: Board & Proctor Desk + Physical Door (Left / Center / Right / None) */}
            <div
              dir="ltr"
              className="shrink-0"
              style={{
                marginTop: isUltraDense ? '4px' : isDense ? '5px' : '7px',
                display: 'grid',
                gridTemplateColumns: '1fr auto 1fr',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <div style={{ justifySelf: 'start' }}>
                {doorPosition === 'left' && doorBadge}
              </div>
              <div
                style={{
                  justifySelf: 'center',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                }}
              >
                {boardBar}
                {doorPosition === 'center' && doorBadge}
              </div>
              <div style={{ justifySelf: 'end' }}>
                {doorPosition === 'right' && doorBadge}
              </div>
            </div>

            {/* Bottom of Page: Per-Stage Hall Participants Summary + Official Signatures */}
            <div
              className={`shrink-0 ${
                isUltraDense
                  ? 'mt-1 pt-1 space-y-1'
                  : isDense
                  ? 'mt-1.5 pt-1.5 space-y-1.5'
                  : 'mt-2 pt-1.5 space-y-1.5'
              }`}
              style={{ borderTop: `2px solid ${palette.border}` }}
            >
              {/* Per-Stage Count Strip */}
              <div
                className={`rounded-md border ${
                  isUltraDense ? 'px-2 py-1' : 'px-3 py-1.5'
                }`}
                style={{
                  backgroundColor: palette.softBg,
                  borderColor: palette.border,
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-0.5">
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
                    style={{
                      fontSize: `${Math.max(8.5, chromeFontSize - 0.5)}px`,
                    }}
                  >
                    {copy.noParticipantsYet}
                  </div>
                ) : (
                  <table
                    className="w-full border-collapse tabular-nums"
                    style={{
                      fontSize: `${Math.max(8.5, chromeFontSize - 0.5)}px`,
                    }}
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
                                border: `1px solid ${
                                  stColor ? stColor.border : palette.border
                                }`,
                                backgroundColor: stColor
                                  ? stColor.bg
                                  : '#ffffff',
                                color: stColor
                                  ? stColor.text
                                  : palette.primary,
                                padding: `${Math.round(
                                  (isUltraDense ? 1.5 : 2.5) * paperScale
                                )}px ${Math.round(6 * paperScale)}px`,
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
                            padding: `${Math.round(
                              (isUltraDense ? 1.5 : 2.5) * paperScale
                            )}px ${Math.round(6 * paperScale)}px`,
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
                                border: `1px solid ${
                                  stColor ? stColor.border : palette.border
                                }`,
                                backgroundColor: '#ffffff',
                                padding: `${Math.round(
                                  (isUltraDense ? 1.5 : 2.5) * paperScale
                                )}px ${Math.round(6 * paperScale)}px`,
                                textAlign: 'center',
                                fontWeight: 700,
                              }}
                            >
                              <div>{formatNum(st.count)}</div>
                              {st.branches.length > 0 && (
                                <div
                                  style={{
                                    fontSize: `${Math.max(
                                      7.5,
                                      chromeFontSize - 1.5
                                    )}px`,
                                    fontWeight: 500,
                                    color: '#64748b',
                                  }}
                                >
                                  {st.branches
                                    .map(
                                      (b) => `${b.branch}: ${formatNum(b.count)}`
                                    )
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
                            padding: `${Math.round(
                              (isUltraDense ? 1.5 : 2.5) * paperScale
                            )}px ${Math.round(6 * paperScale)}px`,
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
                  gap: '14px',
                  paddingTop: isUltraDense ? '1px' : '3px',
                  fontSize: `${chromeFontSize}px`,
                }}
              >
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontWeight: 700, color: palette.primary }}>
                    {localizeText(state.header.committeeChairName)}
                  </div>
                  <div
                    style={{
                      marginTop: `${Math.round(
                        (isUltraDense ? 4 : isDense ? 6 : 9) * paperScale
                      )}px`,
                      color: '#64748b',
                      fontSize: `${Math.max(8.5, chromeFontSize - 0.5)}px`,
                    }}
                  >
                    {copy.nameAndSign}: ....................................
                  </div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontWeight: 700, color: palette.primary }}>
                    {t.examForms.sheet.principalTitle} —{' '}
                    {localizeText(state.header.principalName)}
                  </div>
                  <div
                    style={{
                      marginTop: `${Math.round(
                        (isUltraDense ? 4 : isDense ? 6 : 9) * paperScale
                      )}px`,
                      color: '#64748b',
                      fontSize: `${Math.max(8.5, chromeFontSize - 0.5)}px`,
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
