import React from 'react';
import { Lock } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { getPresetFormPalette } from '../data/examFormsData';
import { getTableHeadersForLang } from '../data/studentDistributionEngine';
import { AppLanguage } from '../i18n/types';
import {
  AssignedSeat,
  HallAssignmentSummary,
  HallTargetGroup,
  StudentDistributionResult,
  StudentDistributionState,
} from '../types/studentDistribution';
import { resolveFontStacks } from '../utils/fontRegistry';
import { AnchoredLogo } from './AnchoredLogo';

interface StudentSeatingSheetProps {
  state: StudentDistributionState;
  result: StudentDistributionResult;
  sheetRef?: React.RefObject<HTMLDivElement | null>;
  interactiveMode?: boolean;
  selectedSlot?: { hallId: string; slotIndex: number } | null;
  onSlotClick?: (hallId: string, slotIndex: number, seat?: AssignedSeat) => void;
  onUnpinStudent?: (studentId: string) => void;
}

interface SheetCopy {
  masterTitle: string;
  perHallTitle: string;
  seatMapTitle: string;
  totalStudents: string;
  totalCapacity: string;
  assigned: string;
  unassignedWarning: string;
  pageWord: string;
  ofWord: string;
  hallCountLabel: string;
  gradesLabel: string;
  emptySeat: string;
  reservedSeat: string;
  deskLabel: string;
  benchLabel: string;
  rowLabel: string;
  colLabel: string;
  rowsWord: string;
  colsWord: string;
  principalSign: string;
  committeeSign: string;
  noStudentsInHall: string;
  continuationNote: string;
  frontBoardLabel: string;
  maleTag: string;
  femaleTag: string;
  externalTag: string;
  groupLabels: Record<HallTargetGroup, string>;
  unpinTitle: string;
}

const SHEET_COPY: Record<AppLanguage, SheetCopy> = {
  ckb: {
    masterTitle: 'لیستی گشتی دابەشکردنی قوتابیان بەسەر هۆڵەکان و سەر مێزەکان',
    perHallTitle: 'لیستی قوتابیانی هۆڵی تاقیکردنەوە',
    seatMapTitle: 'نەخشەی ڕیزبەندی مێزەکانی هۆڵی تاقیکردنەوە',
    totalStudents: 'کۆی گشتی قوتابیان',
    totalCapacity: 'کۆی توانای هۆڵەکان',
    assigned: 'دابەشکراو',
    unassignedWarning: 'قوتابی جێیان نەبووەتەوە',
    pageWord: 'لاپەڕە',
    ofWord: 'لە',
    hallCountLabel: 'ژمارەی قوتابیانی هۆڵ',
    gradesLabel: 'پۆل و هۆبەکان',
    emptySeat: 'بەتاڵ',
    reservedSeat: 'دەرەوەی توانا',
    deskLabel: 'مێزی',
    benchLabel: 'تەختەی',
    rowLabel: 'ڕیزی',
    colLabel: 'ستوونی',
    rowsWord: 'ڕیز',
    colsWord: 'ستوون',
    principalSign: 'بەڕێوەبەری خوێندنگا',
    committeeSign: 'لیژنەی تاقیکردنەوەکان',
    noStudentsInHall: 'هیچ قوتابییەک بۆ ئەم هۆڵە دابەش نەکراوە.',
    continuationNote: 'درێژەی خشتە',
    frontBoardLabel: 'پێشەوەی هۆڵ (تەختە و مێزی چاودێر)',
    maleTag: 'کوڕ',
    femaleTag: 'کچ',
    externalTag: 'دەرەکی',
    groupLabels: {
      all: '',
      male: 'تایبەت بە کوڕان',
      female: 'تایبەت بە کچان',
      external: 'تایبەت بە دەرەکی',
    },
    unpinTitle: 'لابردنی جێگیرکردنی دەستی',
  },
  badini: {
    masterTitle: 'لیستا گشتی یا دابەشکرنا قوتابیان ل سەر هۆلان و سەر مێزان',
    perHallTitle: 'لیستا قوتابیێن هۆڵا ئەزموونێ',
    seatMapTitle: 'نەخشێ ڕێزبەندا مێزێن هۆڵا ئەزموونێ',
    totalStudents: 'کۆیا گشتی یا قوتابیان',
    totalCapacity: 'کۆیا شیانا هۆلان',
    assigned: 'دابەشکری',
    unassignedWarning: 'قوتابی جهێ وان نەبوویە',
    pageWord: 'لاپەڕ',
    ofWord: 'ژ',
    hallCountLabel: 'ژمارا قوتابیێن هۆڵێ',
    gradesLabel: 'پۆل و هۆبە',
    emptySeat: 'ڤالا',
    reservedSeat: 'دەرڤەی شیانێ',
    deskLabel: 'مێزێ',
    benchLabel: 'مێزێ دوو کەسی',
    rowLabel: 'رێزا',
    colLabel: 'ستوونا',
    rowsWord: 'رێز',
    colsWord: 'ستوون',
    principalSign: 'رێڤەبەرێ خواندنگەهێ',
    committeeSign: 'لیژنا ئەزموونان',
    noStudentsInHall: 'چو قوتابی بۆ ڤێ هۆڵێ نەهاتینە دابەشکرن.',
    continuationNote: 'بەردەوامیا خشتەی',
    frontBoardLabel: 'پێشیا هۆڵێ (تەختە و مێزێ چاڤدێری)',
    maleTag: 'کوڕ',
    femaleTag: 'کچ',
    externalTag: 'دەرەکی',
    groupLabels: {
      all: '',
      male: 'تایبەت بۆ کوڕان',
      female: 'تایبەت بۆ کچان',
      external: 'تایبەت بۆ دەرەکیان',
    },
    unpinTitle: 'ژێبرنا جێگیرکرنا دەستی',
  },
  ar: {
    masterTitle: 'القائمة العامة لتوزيع الطلاب على القاعات والمقاعد الامتحانية',
    perHallTitle: 'قائمة طلاب القاعة الامتحانية',
    seatMapTitle: 'مخطط ترتيب مقاعد القاعة الامتحانية',
    totalStudents: 'إجمالي الطلاب',
    totalCapacity: 'السعة الكلية',
    assigned: 'الموزعون',
    unassignedWarning: 'طالب لم يُوزّع',
    pageWord: 'صفحة',
    ofWord: 'من',
    hallCountLabel: 'عدد طلاب القاعة',
    gradesLabel: 'الصفوف والشعب',
    emptySeat: 'شاغر',
    reservedSeat: 'خارج السعة',
    deskLabel: 'مقعد',
    benchLabel: 'مقعد مزدوج',
    rowLabel: 'صف',
    colLabel: 'عمود',
    rowsWord: 'صفوف',
    colsWord: 'أعمدة',
    principalSign: 'مدير المدرسة',
    committeeSign: 'اللجنة الامتحانية',
    noStudentsInHall: 'لم يتم توزيع أي طالب في هذه القاعة.',
    continuationNote: 'تتمة الجدول',
    frontBoardLabel: 'مقدمة القاعة (السبورة ومنصة المراقب)',
    maleTag: 'بنين',
    femaleTag: 'بنات',
    externalTag: 'خارجي',
    groupLabels: {
      all: '',
      male: 'مخصصة للبنين',
      female: 'مخصصة للبنات',
      external: 'مخصصة للخارجي',
    },
    unpinTitle: 'إلغاء التثبيت اليدوي',
  },
  en: {
    masterTitle: 'Master Student Hall & Desk Seating Distribution',
    perHallTitle: 'Examination Hall Student Roster',
    seatMapTitle: 'Examination Hall Desk Seating Map',
    totalStudents: 'Total Students',
    totalCapacity: 'Total Capacity',
    assigned: 'Assigned',
    unassignedWarning: 'students unassigned',
    pageWord: 'Page',
    ofWord: 'of',
    hallCountLabel: 'Hall Students',
    gradesLabel: 'Grades & Sections',
    emptySeat: 'Empty',
    reservedSeat: 'Unused',
    deskLabel: 'Desk',
    benchLabel: 'Bench',
    rowLabel: 'Row',
    colLabel: 'Col',
    rowsWord: 'rows',
    colsWord: 'cols',
    principalSign: 'School Principal',
    committeeSign: 'Examination Committee',
    noStudentsInHall: 'No students assigned to this hall.',
    continuationNote: 'Continued',
    frontBoardLabel: 'Front of Hall (Board & Proctor Desk)',
    maleTag: 'Male',
    femaleTag: 'Female',
    externalTag: 'Ext',
    groupLabels: {
      all: '',
      male: 'Male Hall',
      female: 'Female Hall',
      external: 'External Students',
    },
    unpinTitle: 'Remove manual seat pin',
  },
};

function chunkArray<T>(items: T[], size: number): T[][] {
  if (items.length === 0) return [[]];
  const safeSize = Math.max(1, size);
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += safeSize) {
    chunks.push(items.slice(i, i + safeSize));
  }
  return chunks;
}

export const StudentSeatingSheet: React.FC<StudentSeatingSheetProps> = ({
  state,
  result,
  sheetRef,
  interactiveMode = false,
  selectedSlot = null,
  onSlotClick,
  onUnpinStudent,
}) => {
  const { lang, dir, isRtl, formatNum } = useLanguage();
  const copy = SHEET_COPY[lang];
  const palette = getPresetFormPalette(state.printTheme);
  const { bodyFont, headingFont } = resolveFontStacks(state.fontFamily, lang);
  const tableHeaders = getTableHeadersForLang(lang);

  const sheetWidth = state.orientation === 'landscape' ? 1080 : 780;
  const sheetMinHeight = state.orientation === 'landscape' ? 745 : 1085;
  const rowsPerPage = Math.max(15, Math.min(40, state.rowsPerPage || 25));

  const formatStudentFlags = (seat: AssignedSeat) => {
    const parts: string[] = [];
    if (seat.student.gender === 'female') parts.push(copy.femaleTag);
    if (seat.student.gender === 'male') parts.push(copy.maleTag);
    if (seat.student.isExternal) parts.push(copy.externalTag);
    return parts.join(' · ');
  };

  const renderHeaderBlock = (titleText: string, subtitleBadge?: string) => {
    const logoCfg = state.logo;
    const showLogo = Boolean(logoCfg?.show && logoCfg.dataUrl);
    const logoSize = logoCfg?.size ?? 56;
    const pos = logoCfg?.position ?? 'right';

    return (
      <div
        className="mb-3 rounded-lg border px-4 py-3"
        style={{
          backgroundColor: palette.headerBg,
          color: palette.headerText,
          borderColor: palette.strongBorder,
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center justify-center shrink-0" style={{ width: '56px', height: '56px' }}>
            {showLogo && logoCfg?.dataUrl && (pos === 'right' || pos === 'both') && (
              <AnchoredLogo
                src={logoCfg.dataUrl}
                alt={state.header.schoolName}
                size={logoSize}
                slotSize={56}
              />
            )}
          </div>

          <div className="flex-1 text-center space-y-0.5 min-w-0">
            {showLogo && logoCfg?.dataUrl && pos === 'center' && (
              <div className="flex justify-center mb-1">
                <AnchoredLogo
                  src={logoCfg.dataUrl}
                  alt={state.header.schoolName}
                  size={logoSize}
                  slotSize={48}
                />
              </div>
            )}
            {state.header.directorate && (
              <p className="text-[11px] font-semibold opacity-90 truncate">
                {state.header.directorate}
              </p>
            )}
            <h2
              className="text-base font-bold leading-snug truncate"
              style={{ fontFamily: headingFont }}
            >
              {state.header.schoolName || '—'}
            </h2>
            <p className="text-xs font-bold" style={{ color: palette.subTitleColor }}>
              {titleText}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] opacity-90">
              {state.header.examType && <span>{state.header.examType}</span>}
              {state.header.examType && state.header.academicYear && <span aria-hidden="true">·</span>}
              {state.header.academicYear && <span>{formatNum(state.header.academicYear)}</span>}
              {subtitleBadge && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-bold">{subtitleBadge}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center justify-center shrink-0" style={{ width: '56px', height: '56px' }}>
            {showLogo && logoCfg?.dataUrl && pos === 'both' && (
              <AnchoredLogo
                src={logoCfg.dataUrl}
                alt={state.header.schoolName}
                size={logoSize}
                slotSize={56}
              />
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderFooterBlock = (pageIndex: number, totalPages: number) => (
    <div
      className="mt-auto pt-3 flex items-end justify-between gap-4 border-t text-[11px]"
      style={{ borderColor: palette.border, color: palette.rowText }}
    >
      <div className="space-y-0.5">
        <div className="font-bold">{copy.committeeSign}</div>
        {state.header.committeeNote && (
          <div className="text-[10px] opacity-80">{state.header.committeeNote}</div>
        )}
      </div>

      <div className="text-[11px] font-semibold tabular-nums opacity-80">
        {copy.pageWord} {formatNum(pageIndex + 1)} {copy.ofWord} {formatNum(totalPages)}
      </div>

      <div className="text-end space-y-0.5">
        <div className="font-bold">{copy.principalSign}</div>
        {state.header.principalName && (
          <div className="text-[11px] opacity-90">{state.header.principalName}</div>
        )}
      </div>
    </div>
  );

  const renderSeatTable = (seats: AssignedSeat[]) => (
    <div className="w-full overflow-hidden">
      <table
        className="w-full border-collapse tabular-nums"
        style={{
          fontSize: `${state.fontSize}px`,
          borderColor: palette.border,
        }}
      >
        <thead>
          <tr>
            <th
              className="border px-2 py-2 text-center font-bold w-[52px]"
              style={{
                backgroundColor: palette.thBg,
                color: palette.thText,
                borderColor: palette.strongBorder,
              }}
            >
              {tableHeaders[0]}
            </th>
            <th
              className="border px-3 py-2 text-start font-bold"
              style={{
                backgroundColor: palette.thBg,
                color: palette.thText,
                borderColor: palette.strongBorder,
              }}
            >
              {tableHeaders[1]}
            </th>
            <th
              className="border px-2.5 py-2 text-center font-bold w-[24%]"
              style={{
                backgroundColor: palette.thBg,
                color: palette.thText,
                borderColor: palette.strongBorder,
              }}
            >
              {tableHeaders[2]}
            </th>
            <th
              className="border px-2.5 py-2 text-center font-bold w-[16%]"
              style={{
                backgroundColor: palette.thBg,
                color: palette.thText,
                borderColor: palette.strongBorder,
              }}
            >
              {tableHeaders[3]}
            </th>
            <th
              className="border px-2 py-2 text-center font-bold w-[108px]"
              style={{
                backgroundColor: palette.thBg,
                color: palette.thText,
                borderColor: palette.strongBorder,
              }}
            >
              {tableHeaders[4]}
            </th>
          </tr>
        </thead>
        <tbody>
          {seats.length === 0 ? (
            <tr>
              <td
                colSpan={5}
                className="border px-4 py-8 text-center text-sm opacity-75"
                style={{ borderColor: palette.border, color: palette.rowText }}
              >
                {copy.noStudentsInHall}
              </td>
            </tr>
          ) : (
            seats.map((seat, idx) => {
              const flags = formatStudentFlags(seat);
              return (
                <tr
                  key={`${seat.student.id}_${seat.globalIndex}`}
                  style={{
                    backgroundColor: idx % 2 === 0 ? palette.evenRowBg : palette.oddRowBg,
                    color: palette.rowText,
                  }}
                >
                  <td
                    className="border px-2 py-1.5 text-center font-semibold tabular-nums"
                    style={{ borderColor: palette.border }}
                  >
                    {formatNum(seat.globalIndex)}
                  </td>
                  <td
                    className={`border px-3 py-1.5 font-semibold ${
                      isRtl ? 'text-right' : 'text-left'
                    }`}
                    style={{ borderColor: palette.border }}
                  >
                    <span>{seat.student.fullName}</span>
                    {seat.student.isExternal && (
                      <span className="ms-1.5 text-[10px] font-bold opacity-75">
                        ({copy.externalTag})
                      </span>
                    )}
                  </td>
                  <td
                    className="border px-2.5 py-1.5 text-center"
                    style={{ borderColor: palette.border }}
                  >
                    <div>{seat.student.gradeSection || '—'}</div>
                    {flags && <div className="text-[10px] opacity-65">{flags}</div>}
                  </td>
                  <td
                    className="border px-2.5 py-1.5 text-center font-semibold"
                    style={{ borderColor: palette.border }}
                  >
                    {seat.hallName}
                  </td>
                  <td
                    className="border px-2 py-1.5 text-center font-bold tabular-nums"
                    style={{ borderColor: palette.border }}
                  >
                    {formatNum(seat.deskNumber)}
                    {seat.seatSide ? ` (${seat.seatSide})` : ''}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );

  // VIEW 1: MASTER TABLE
  if (state.printView === 'master') {
    const pages = chunkArray(result.assignedSeats, rowsPerPage);

    return (
      <div ref={sheetRef} dir={dir} className="space-y-6">
        {pages.map((pageRows, pageIdx) => (
          <div
            key={`master_p_${pageIdx}`}
            className="print-only-sheet mx-auto flex flex-col bg-white p-6 shadow-md border border-slate-300"
            style={{
              width: `${sheetWidth}px`,
              minHeight: `${sheetMinHeight}px`,
              fontFamily: bodyFont,
            }}
          >
            {renderHeaderBlock(
              copy.masterTitle,
              pages.length > 1 && pageIdx > 0 ? copy.continuationNote : undefined
            )}

            {state.showHallSummaryInPrint && pageIdx === 0 && (
              <div
                className="mb-3 rounded-md border px-3 py-2 text-xs tabular-nums"
                style={{
                  backgroundColor: palette.softBg,
                  borderColor: palette.border,
                  color: palette.rowText,
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold mb-1">
                  <span>
                    {copy.totalStudents}: {formatNum(result.totalStudents)}
                    {' · '}
                    {copy.assigned}: {formatNum(result.assignedCount)}
                    {' · '}
                    {copy.totalCapacity}: {formatNum(result.totalCapacity)}
                  </span>
                  {result.overflowStudents.length > 0 && (
                    <span className="text-rose-700">
                      {formatNum(result.overflowStudents.length)} {copy.unassignedWarning}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px]">
                  {result.hallSummaries.map((h, i) => (
                    <span key={h.hallId}>
                      {i > 0 && <span className="me-3 opacity-40">·</span>}
                      <span className="font-bold">{h.hallName}</span>
                      {copy.groupLabels[h.targetGroup] && (
                        <span className="opacity-75"> ({copy.groupLabels[h.targetGroup]})</span>
                      )}
                      : <span>{formatNum(h.assignedCount)}</span>
                      <span className="opacity-65"> / {formatNum(h.capacity)}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex-1">{renderSeatTable(pageRows)}</div>

            {renderFooterBlock(pageIdx, pages.length)}
          </div>
        ))}
      </div>
    );
  }

  // VIEW 2: PER-HALL PAGES
  if (state.printView === 'per-hall') {
    const hallPages: Array<{
      hall: HallAssignmentSummary;
      rows: AssignedSeat[];
      subIdx: number;
      subTotal: number;
    }> = [];
    for (const hall of result.hallSummaries) {
      const chunks = chunkArray(hall.seats, rowsPerPage);
      chunks.forEach((rows, subIdx) => {
        hallPages.push({ hall, rows, subIdx, subTotal: chunks.length });
      });
    }
    const totalPages = Math.max(1, hallPages.length);

    return (
      <div ref={sheetRef} dir={dir} className="space-y-6">
        {hallPages.map(({ hall, rows, subIdx, subTotal }, globalPageIdx) => (
          <div
            key={`hall_${hall.hallId}_${subIdx}`}
            className="print-only-sheet mx-auto flex flex-col bg-white p-6 shadow-md border border-slate-300"
            style={{
              width: `${sheetWidth}px`,
              minHeight: `${sheetMinHeight}px`,
              fontFamily: bodyFont,
            }}
          >
            {renderHeaderBlock(
              `${copy.perHallTitle} — ${hall.hallName}`,
              copy.groupLabels[hall.targetGroup] ||
                (subTotal > 1 ? `${formatNum(subIdx + 1)} / ${formatNum(subTotal)}` : undefined)
            )}

            {subIdx === 0 && (
              <div
                className="mb-3 rounded-md border px-3 py-2 text-xs tabular-nums"
                style={{
                  backgroundColor: palette.softBg,
                  borderColor: palette.border,
                  color: palette.rowText,
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                  <span>
                    {copy.hallCountLabel}: {formatNum(hall.assignedCount)} / {formatNum(hall.capacity)}{' '}
                    ({formatNum(hall.rows)} {copy.rowsWord} × {formatNum(hall.columns)}{' '}
                    {copy.colsWord})
                  </span>
                  {hall.gradeBreakdown.length > 0 && (
                    <span className="text-[11px] font-semibold">
                      {copy.gradesLabel}:{' '}
                      {hall.gradeBreakdown
                        .map((g) => `${g.grade} (${formatNum(g.count)})`)
                        .join(' · ')}
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="flex-1">{renderSeatTable(rows)}</div>

            {renderFooterBlock(globalPageIdx, totalPages)}
          </div>
        ))}
      </div>
    );
  }

  // VIEW 3: INTERACTIVE & PRINTABLE SEAT MAP
  const totalMapPages = Math.max(1, result.hallSummaries.length);

  return (
    <div ref={sheetRef} dir={dir} className="space-y-6">
      {result.hallSummaries.map((hall, pageIdx) => {
        const isPaired = state.benchMode === 'paired';
        const seatsPerUnit = isPaired ? 2 : 1;
        const cols = Math.max(1, Math.min(12, hall.columns || 4));
        const configuredRows = Math.max(1, hall.rows || 1);
        const minRowsForData = Math.ceil(Math.max(hall.capacity, 1) / (cols * seatsPerUnit));
        const displayRows = Math.max(configuredRows, minRowsForData, 1);

        const seatsBySlot = new Map<number, AssignedSeat>();
        for (const s of hall.seats) {
          seatsBySlot.set(s.slotIndex, s);
        }

        const renderSlotCardInner = (slotIdx: number, seat: AssignedSeat | undefined, withinCap: boolean) => {
          const isSelected =
            interactiveMode &&
            selectedSlot?.hallId === hall.hallId &&
            selectedSlot?.slotIndex === slotIdx;
          const flags = seat ? formatStudentFlags(seat) : '';

          const deskDisplayNumber =
            state.deskNumberingMode === 'continuous'
              ? seat?.deskNumber ?? slotIdx + 1
              : slotIdx + 1;

          return { isSelected, flags, deskDisplayNumber, withinCap };
        };

        return (
          <div
            key={`map_${hall.hallId}`}
            className="print-only-sheet mx-auto flex flex-col bg-white p-6 shadow-md border border-slate-300"
            style={{
              width: `${sheetWidth}px`,
              minHeight: `${sheetMinHeight}px`,
              fontFamily: bodyFont,
            }}
          >
            {renderHeaderBlock(
              `${copy.seatMapTitle} — ${hall.hallName}`,
              copy.groupLabels[hall.targetGroup] || undefined
            )}

            <div
              className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-1.5 text-xs font-bold tabular-nums"
              style={{
                backgroundColor: palette.softBg,
                borderColor: palette.border,
                color: palette.rowText,
              }}
            >
              <span>
                {copy.hallCountLabel}: {formatNum(hall.assignedCount)} / {formatNum(hall.capacity)}{' '}
                ({formatNum(hall.rows)} {copy.rowsWord} × {formatNum(cols)} {copy.colsWord})
              </span>
              {hall.gradeBreakdown.length > 0 && (
                <span className="text-[11px] font-semibold">
                  {hall.gradeBreakdown
                    .map((g) => `${g.grade} (${formatNum(g.count)})`)
                    .join(' · ')}
                </span>
              )}
            </div>

            <div
              className="mb-2.5 rounded border py-1.5 text-center text-[11px] font-bold"
              style={{
                backgroundColor: palette.thBg,
                color: palette.thText,
                borderColor: palette.strongBorder,
              }}
            >
              {copy.frontBoardLabel}
            </div>

            <div className="flex-1 space-y-2">
              <div
                className="grid gap-2 items-center"
                style={{
                  gridTemplateColumns: `56px repeat(${cols}, minmax(0, 1fr))`,
                }}
              >
                <div />
                {Array.from({ length: cols }).map((_, cIdx) => (
                  <div
                    key={`col_h_${cIdx}`}
                    className="rounded border py-1 text-center text-[10px] font-bold tabular-nums"
                    style={{
                      backgroundColor: palette.softBg,
                      borderColor: palette.border,
                      color: palette.primary,
                    }}
                  >
                    {copy.colLabel} {formatNum(cIdx + 1)}
                  </div>
                ))}
              </div>

              {Array.from({ length: displayRows }).map((_, rIdx) => (
                <div
                  key={`row_${rIdx}`}
                  className="grid gap-2 items-stretch"
                  style={{
                    gridTemplateColumns: `56px repeat(${cols}, minmax(0, 1fr))`,
                  }}
                >
                  <div
                    className="rounded border flex items-center justify-center text-center px-1 text-[10px] font-bold tabular-nums"
                    style={{
                      backgroundColor: palette.softBg,
                      borderColor: palette.border,
                      color: palette.primary,
                    }}
                  >
                    {copy.rowLabel} {formatNum(rIdx + 1)}
                  </div>

                  {Array.from({ length: cols }).map((__, cIdx) => {
                    const unitIdx = rIdx * cols + cIdx;
                    if (isPaired) {
                      const slotA = unitIdx * 2;
                      const slotB = unitIdx * 2 + 1;
                      const seatA = seatsBySlot.get(slotA);
                      const seatB = seatsBySlot.get(slotB);
                      const capA = slotA < hall.capacity;
                      const capB = slotB < hall.capacity;

                      return (
                        <div
                          key={`bench_${unitIdx}`}
                          className="rounded border flex flex-col overflow-hidden"
                          style={{
                            borderColor: seatA || seatB ? palette.strongBorder : palette.border,
                            backgroundColor: capA || capB ? '#ffffff' : palette.boxBg,
                          }}
                        >
                          <div
                            className="px-1.5 py-0.5 text-[9px] font-bold text-center tabular-nums"
                            style={{
                              backgroundColor: palette.softBg,
                              color: palette.primary,
                              borderBottom: `1px solid ${palette.border}`,
                            }}
                          >
                            {copy.benchLabel} {formatNum(unitIdx + 1)}
                          </div>
                          <div className="grid grid-cols-2 divide-x divide-slate-200 rtl:divide-x-reverse min-h-[62px]">
                            {[
                              { slotIdx: slotA, seat: seatA, withinCap: capA },
                              { slotIdx: slotB, seat: seatB, withinCap: capB },
                            ].map((slot) => {
                              const { isSelected, flags, deskDisplayNumber } = renderSlotCardInner(
                                slot.slotIdx,
                                slot.seat,
                                slot.withinCap
                              );
                              const clickable = interactiveMode && slot.withinCap && onSlotClick;

                              return (
                                <div
                                  key={slot.slotIdx}
                                  onClick={
                                    clickable
                                      ? () => onSlotClick(hall.hallId, slot.slotIdx, slot.seat)
                                      : undefined
                                  }
                                  className={`p-1 flex flex-col justify-center text-center relative transition-colors ${
                                    clickable ? 'cursor-pointer hover:bg-indigo-50/70' : ''
                                  } ${
                                    isSelected ? 'ring-2 ring-inset ring-indigo-600 bg-indigo-50' : ''
                                  }`}
                                >
                                  <div className="flex items-center justify-center gap-1">
                                    <span
                                      className="text-[9px] font-bold tabular-nums"
                                      style={{ color: palette.primary }}
                                    >
                                      #{formatNum(deskDisplayNumber)}
                                    </span>
                                    {interactiveMode && slot.seat?.isPinned && onUnpinStudent && (
                                      <button
                                        type="button"
                                        title={copy.unpinTitle}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onUnpinStudent(slot.seat!.student.id);
                                        }}
                                        className="no-print text-indigo-600 hover:text-rose-600 cursor-pointer"
                                      >
                                        <Lock className="h-2.5 w-2.5" />
                                      </button>
                                    )}
                                  </div>
                                  {slot.seat ? (
                                    <>
                                      <span
                                        className="text-[10px] font-bold leading-tight mt-0.5"
                                        style={{ color: palette.rowText }}
                                      >
                                        {slot.seat.student.fullName}
                                      </span>
                                      <span className="text-[9px] text-slate-600 mt-0.5">
                                        {slot.seat.student.gradeSection}
                                      </span>
                                      {flags && (
                                        <span className="text-[8px] font-semibold text-slate-500">
                                          {flags}
                                        </span>
                                      )}
                                    </>
                                  ) : (
                                    <span className="text-[9px] text-slate-400">
                                      {slot.withinCap ? copy.emptySeat : copy.reservedSeat}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }

                    const slotIdx = unitIdx;
                    const seat = seatsBySlot.get(slotIdx);
                    const withinCapacity = slotIdx < hall.capacity;
                    const { isSelected, flags, deskDisplayNumber } = renderSlotCardInner(
                      slotIdx,
                      seat,
                      withinCapacity
                    );
                    const clickable = interactiveMode && withinCapacity && onSlotClick;

                    return (
                      <div
                        key={`desk_${slotIdx}`}
                        onClick={
                          clickable ? () => onSlotClick(hall.hallId, slotIdx, seat) : undefined
                        }
                        className={`rounded border p-1.5 flex flex-col justify-between min-h-[68px] transition-colors ${
                          clickable ? 'cursor-pointer hover:bg-indigo-50/70' : ''
                        } ${isSelected ? 'ring-2 ring-indigo-600 bg-indigo-50' : ''}`}
                        style={{
                          borderColor: seat ? palette.strongBorder : palette.border,
                          backgroundColor: isSelected
                            ? undefined
                            : seat
                              ? '#ffffff'
                              : withinCapacity
                                ? '#fafafa'
                                : palette.boxBg,
                        }}
                      >
                        <div className="flex items-center justify-between text-[9px] font-bold tabular-nums">
                          <span style={{ color: palette.primary }}>
                            {copy.deskLabel} {formatNum(deskDisplayNumber)}
                          </span>
                          <div className="flex items-center gap-1">
                            {interactiveMode && seat?.isPinned && onUnpinStudent && (
                              <button
                                type="button"
                                title={copy.unpinTitle}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUnpinStudent(seat.student.id);
                                }}
                                className="no-print text-indigo-600 hover:text-rose-600 cursor-pointer"
                              >
                                <Lock className="h-2.5 w-2.5" />
                              </button>
                            )}
                            {seat && (
                              <span className="text-slate-500">#{formatNum(seat.globalIndex)}</span>
                            )}
                          </div>
                        </div>
                        {seat ? (
                          <div className="my-0.5 text-center">
                            <div
                              className="text-[10px] font-bold leading-snug"
                              style={{ color: palette.rowText }}
                            >
                              {seat.student.fullName}
                            </div>
                            <div className="text-[9px] text-slate-600 mt-0.5">
                              {seat.student.gradeSection}
                            </div>
                            {flags && (
                              <div className="text-[8px] font-semibold text-slate-500 mt-0.5">
                                {flags}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="my-auto text-center text-[9px] text-slate-400">
                            {withinCapacity ? copy.emptySeat : copy.reservedSeat}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            {renderFooterBlock(pageIdx, totalMapPages)}
          </div>
        );
      })}
    </div>
  );
};
