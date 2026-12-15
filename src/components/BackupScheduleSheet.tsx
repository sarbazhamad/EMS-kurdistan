import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { BACKUP_MANAGER_COPY } from '../i18n/backupManagerCopy';
import { BackupManagerState } from '../types/backupSchedule';
import { ExamScheduleState } from '../types/examSchedule';
import { ProctoringState } from '../types/proctoring';
import { buildProctoringDutyIndex } from '../data/backupScheduleEngine';
import { formatKurdishDate, getWeekday } from '../utils/exportHelpers';
import { resolveFontStacks } from '../utils/fontRegistry';
import { AnchoredLogo } from './AnchoredLogo';

interface BackupScheduleSheetProps {
  sheetRef: React.RefObject<HTMLDivElement | null>;
  proctoring: ProctoringState;
  examSchedule: ExamScheduleState | null;
  backupState: BackupManagerState;
  isExporting?: boolean;
}

export const BackupScheduleSheet: React.FC<BackupScheduleSheetProps> = ({
  sheetRef,
  proctoring,
  examSchedule,
  backupState,
  isExporting = false,
}) => {
  const { lang, dir, t, localizeText, formatNum } = useLanguage();
  const copy = BACKUP_MANAGER_COPY[lang];

  const activeDays = proctoring.days.filter((d) => !d.isOff);
  const teacherMap = new Map(proctoring.teachers.map((item) => [item.id, item]));
  const hallMap = new Map(
    proctoring.halls.map((h) => [h.id, localizeText(h.name)])
  );
  const dayMap = new Map(proctoring.days.map((d) => [d.id, d]));
  const dutyIndex = buildProctoringDutyIndex(proctoring);

  const fontSpec = resolveFontStacks(
    backupState.fontFamily ?? proctoring.fontFamily ?? 'vazirmatn'
  );
  const effectiveFontSizePx = backupState.fontSize ?? 12;
  const headerFooterScale = Math.max(0.75, Math.min(1.35, effectiveFontSizePx / 12));

  const paperSize = backupState.paperSize ?? 'A4';
  const orientation = backupState.orientation ?? 'landscape';
  const exportWidthPx =
    paperSize === 'A3'
      ? orientation === 'landscape'
        ? 1480
        : 1040
      : orientation === 'landscape'
      ? 1060
      : 750;

  const logoConfig =
    proctoring.logo?.show && proctoring.logo?.dataUrl
      ? proctoring.logo
      : examSchedule?.logo?.show && examSchedule?.logo?.dataUrl
      ? examSchedule.logo
      : null;
  const logoSize = Math.max(16, Math.min(200, logoConfig?.size ?? 54));

  const sheetTitle = backupState.sheetTitle?.trim() || copy.sheet.defaultTitle;
  const footerNote = backupState.footerNote?.trim() || copy.sheet.defaultFooterNote;

  const renderLogo = () =>
    logoConfig?.dataUrl ? (
      <AnchoredLogo
        src={logoConfig.dataUrl}
        alt={t.examForms.headerEditor.logoTitle}
        size={logoSize}
        slotSize={52}
        borderRadius="6px"
      />
    ) : null;

  return (
    <>
      <style>{`
        @media print {
          @page {
            size: ${paperSize} ${orientation};
            margin: 7mm;
          }
        }
      `}</style>

      <div
        ref={sheetRef}
        dir={dir}
        style={{
          ...(isExporting
            ? {
                width: `${exportWidthPx}px`,
                padding: '16px 20px',
              }
            : {}),
          fontFamily: fontSpec.bodyFont,
        }}
        className={`print-only-sheet overflow-hidden print:overflow-visible export-overflow-visible rounded-xl border border-slate-200 bg-white shadow-sm ${
          isExporting ? 'export-capture-mode' : 'p-5 sm:p-8'
        }`}
      >
        {/* Official School Header */}
        <div
          className={`relative overflow-visible border-b-2 border-[#0f1e38] ${
            isExporting ? 'pb-3 mb-4' : 'pb-4 mb-5 print:pb-3 print:mb-3'
          }`}
        >
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-start">
            <div className="flex items-center gap-3">
              {logoConfig && (logoConfig.position === 'right' || logoConfig.position === 'both') && renderLogo()}
              <div className="space-y-0.5">
                <p
                  style={{ fontSize: `${Math.round(13 * headerFooterScale * 10) / 10}px` }}
                  className="font-semibold text-slate-700"
                >
                  {localizeText(proctoring.header.directorate) ||
                    t.proctoring.printSection.directorateFallback}
                </p>
                <h2
                  style={{
                    fontFamily: fontSpec.headingFont,
                    fontSize: `${Math.round(20 * headerFooterScale * 10) / 10}px`,
                  }}
                  className="font-bold text-[#0f1e38]"
                >
                  {localizeText(proctoring.header.schoolName) ||
                    t.proctoring.printSection.schoolFallback}
                </h2>
              </div>
            </div>

            <div className="text-center flex flex-col items-center">
              {logoConfig && logoConfig.position === 'center' && (
                <div className="mb-1.5">{renderLogo()}</div>
              )}
              <h1
                style={{
                  fontFamily: fontSpec.headingFont,
                  fontSize: `${Math.round(18 * headerFooterScale * 10) / 10}px`,
                }}
                className="font-bold text-[#0f1e38]"
              >
                {sheetTitle}
              </h1>
              <p
                style={{ fontSize: `${Math.round(12.5 * headerFooterScale * 10) / 10}px` }}
                className="font-semibold text-amber-700 mt-0.5"
              >
                {localizeText(proctoring.header.examType)}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div
                style={{ fontSize: `${Math.round(12.5 * headerFooterScale * 10) / 10}px` }}
                className="text-center sm:text-end space-y-0.5 text-slate-700"
              >
                <p>
                  {t.proctoring.printSection.academicYearPrefix}{' '}
                  <strong className="text-slate-900 tabular-nums">
                    {localizeText(proctoring.header.academicYear)}
                  </strong>
                </p>
                <p>
                  {copy.reserves.countPerDayLabel}{' '}
                  <strong className="text-slate-900 tabular-nums">
                    {formatNum(backupState.reserveCountPerDay)}
                  </strong>
                </p>
              </div>
              {logoConfig && logoConfig.position === 'both' && renderLogo()}
            </div>
          </div>
        </div>

        {/* Section 1: Daily Standby Reserve Supervisors */}
        <div className="mb-5">
          <h3
            style={{
              fontFamily: fontSpec.headingFont,
              fontSize: `${Math.round((effectiveFontSizePx + 1.5) * 10) / 10}px`,
            }}
            className="font-bold text-[#0f1e38] mb-2"
          >
            {copy.sheet.reserveTableTitle}
          </h3>

          <table
            className="w-full border-collapse"
            style={{ fontSize: `${effectiveFontSizePx}px` }}
          >
            <thead>
              <tr className="bg-[#0f1e38] text-white">
                <th className="border border-slate-300 px-2.5 py-2 text-center font-semibold">
                  {copy.sheet.dayCol}
                </th>
                <th className="border border-slate-300 px-2.5 py-2 text-center font-semibold">
                  {copy.sheet.dateCol}
                </th>
                <th className="border border-slate-300 px-2.5 py-2 text-center font-semibold">
                  {copy.sheet.sessionCol}
                </th>
                <th className="border border-slate-300 px-2.5 py-2 text-center font-semibold">
                  {copy.sheet.activeSupervisorsCol}
                </th>
                <th className="border border-slate-300 px-3 py-2 text-start font-semibold">
                  {copy.sheet.reservesCol}
                </th>
              </tr>
            </thead>
            <tbody>
              {activeDays.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="border border-slate-300 px-3 py-4 text-center text-slate-500"
                  >
                    {copy.sheet.nonePlanned}
                  </td>
                </tr>
              ) : (
                activeDays.map((day, idx) => {
                  const dayTitle = day.date
                    ? getWeekday(day.date, lang) || localizeText(day.title)
                    : localizeText(day.title);
                  const assignedCount = dutyIndex.assignedByDay[day.id]?.size ?? 0;
                  const reserveIds = backupState.reservesByDay[day.id] ?? [];
                  const reserveNames = reserveIds
                    .map((id, rIdx) => {
                      const teacher = teacherMap.get(id);
                      if (!teacher) return '';
                      return `${formatNum(rIdx + 1)}. ${teacher.name}`;
                    })
                    .filter(Boolean);

                  const absentToday = proctoring.teachers
                    .filter((item) => item.absentDayIds.includes(day.id))
                    .map((item) => item.name);

                  return (
                    <tr
                      key={day.id}
                      className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}
                    >
                      <td className="border border-slate-300 px-2.5 py-2 text-center font-bold text-slate-900 whitespace-nowrap">
                        {dayTitle}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 text-center tabular-nums text-slate-700 whitespace-nowrap">
                        {day.date ? formatKurdishDate(day.date, lang) : '—'}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 text-center text-slate-700 whitespace-nowrap">
                        {localizeText(day.session) || '—'}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 text-center tabular-nums font-semibold text-slate-800">
                        {formatNum(assignedCount)}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-slate-900">
                        {reserveNames.length > 0 ? (
                          <div className="font-medium leading-relaxed">
                            {reserveNames.join('   ·   ')}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                        {absentToday.length > 0 && (
                          <div
                            style={{ fontSize: `${Math.max(9, effectiveFontSizePx - 1.5)}px` }}
                            className="mt-1 text-rose-700"
                          >
                            {copy.coverage.absentOnLeaveLabel}: {absentToday.join('، ')}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Section 2: Confirmed Absence & Substitution Log */}
        {backupState.substitutions.length > 0 && (
          <div className="mb-5">
            <h3
              style={{
                fontFamily: fontSpec.headingFont,
                fontSize: `${Math.round((effectiveFontSizePx + 1.5) * 10) / 10}px`,
              }}
              className="font-bold text-[#0f1e38] mb-2"
            >
              {copy.sheet.substitutionTableTitle}
            </h3>
            <table
              className="w-full border-collapse"
              style={{ fontSize: `${effectiveFontSizePx}px` }}
            >
              <thead>
                <tr className="bg-slate-800 text-white">
                  <th className="border border-slate-300 px-2.5 py-1.5 text-center font-semibold">
                    {copy.sheet.dayCol}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-center font-semibold">
                    {copy.sheet.hallCol}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-start font-semibold">
                    {copy.sheet.absentCol}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-start font-semibold">
                    {copy.sheet.replacementCol}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-start font-semibold">
                    {copy.coverage.columns.reason}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-center font-semibold">
                    {copy.sheet.statusCol}
                  </th>
                </tr>
              </thead>
              <tbody>
                {backupState.substitutions.map((sub, idx) => {
                  const day = dayMap.get(sub.dayId);
                  const dayTitle = day
                    ? day.date
                      ? `${getWeekday(day.date, lang) || localizeText(day.title)} (${formatKurdishDate(day.date, lang)})`
                      : localizeText(day.title)
                    : sub.dayId;
                  return (
                    <tr
                      key={sub.id}
                      className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}
                    >
                      <td className="border border-slate-300 px-2.5 py-1.5 text-center tabular-nums">
                        {dayTitle}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-center font-medium">
                        {hallMap.get(sub.hallId) ?? sub.hallId}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-rose-800">
                        {sub.absentTeacherName || copy.coverage.emptySlotLabel}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 font-bold text-emerald-900">
                        {sub.substituteTeacherName || '—'}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-slate-700">
                        {sub.reason || '—'}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-center font-semibold">
                        {sub.status === 'applied'
                          ? copy.coverage.statusApplied
                          : copy.coverage.statusPlanned}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Section 3: Exam Contingency Overrides */}
        {backupState.examContingencies.length > 0 && (
          <div className="mb-5">
            <h3
              style={{
                fontFamily: fontSpec.headingFont,
                fontSize: `${Math.round((effectiveFontSizePx + 1.5) * 10) / 10}px`,
              }}
              className="font-bold text-[#0f1e38] mb-2"
            >
              {copy.sheet.contingencyTableTitle}
            </h3>
            <table
              className="w-full border-collapse"
              style={{ fontSize: `${effectiveFontSizePx}px` }}
            >
              <thead>
                <tr className="bg-slate-800 text-white">
                  <th className="border border-slate-300 px-2.5 py-1.5 text-center font-semibold">
                    {copy.contingency.originalCol}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-center font-semibold">
                    {copy.contingency.backupDateCol}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-start font-semibold">
                    {copy.contingency.subjectGradeCol}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-start font-semibold">
                    {copy.contingency.supervisorCol}
                  </th>
                  <th className="border border-slate-300 px-2.5 py-1.5 text-start font-semibold">
                    {copy.contingency.reasonCol}
                  </th>
                </tr>
              </thead>
              <tbody>
                {backupState.examContingencies.map((item, idx) => (
                  <tr
                    key={item.id}
                    className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}
                  >
                    <td className="border border-slate-300 px-2.5 py-1.5 text-center tabular-nums">
                      {item.originalDayName}{' '}
                      {item.originalDate ? `(${formatKurdishDate(item.originalDate, lang)})` : ''}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-center font-bold tabular-nums text-[#0f1e38]">
                      {item.backupDayName}{' '}
                      {item.backupDate ? `(${formatKurdishDate(item.backupDate, lang)})` : ''}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5 font-medium">
                      {item.gradeLabel}
                      {item.subject ? ` — ${item.subject}` : ''}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5">
                      {item.backupSupervisorName || '—'}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-1.5 text-slate-700">
                      {item.reason || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Official Footer & Signatures */}
        <div
          style={{ fontSize: `${Math.round(12 * headerFooterScale * 10) / 10}px` }}
          className="mt-6 pt-4 border-t border-slate-300 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6"
        >
          <p className="text-slate-700 max-w-xl leading-relaxed">{footerNote}</p>

          <div className="flex items-center gap-10 shrink-0 self-end">
            <div className="text-center space-y-6">
              <div className="font-bold text-slate-800">{copy.sheet.committeeSignature}</div>
              <div className="h-px w-36 bg-slate-400 mx-auto" />
            </div>
            <div className="text-center space-y-6">
              <div className="font-bold text-slate-800">{copy.sheet.principalSignature}</div>
              <div className="font-semibold text-slate-700">
                {localizeText(proctoring.header.principalName)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
