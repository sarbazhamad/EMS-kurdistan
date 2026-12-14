import { computeHallSummary, normalizeTextKey } from '../data/studentSeatingEngine';
import {
  formatDigits,
  getLanguageDir,
  getLanguageHtmlLang,
  localizeBuiltInText,
} from '../i18n/translations';
import { AppLanguage } from '../i18n/types';
import { SeatingStudent, StudentSeatingState } from '../types/studentSeating';

export interface HallReportBranchItem {
  branch: string;
  count: number;
}

export interface HallReportGradeItem {
  grade: string;
  gradeTotal: number;
  branches: HallReportBranchItem[];
}

export interface HallReportEntry {
  hallId: string;
  hallName: string;
  rows: number;
  columns: number;
  capacity: number;
  seatedCount: number;
  emptyCount: number;
  grades: HallReportGradeItem[];
  totalDetailRows: number;
}

export interface SchoolBranchSummaryItem {
  branch: string;
  seatedCount: number;
  registeredCount: number;
}

export interface SchoolGradeSummaryItem {
  grade: string;
  seatedCount: number;
  registeredCount: number;
  branches: SchoolBranchSummaryItem[];
}

export interface HallStageReportData {
  halls: HallReportEntry[];
  schoolGrades: SchoolGradeSummaryItem[];
  totalHalls: number;
  totalCapacity: number;
  totalSeated: number;
  totalEmpty: number;
  totalRegistered: number;
  totalUnseated: number;
  distinctGradesCount: number;
}

function compareLabelsNaturally(a: string, b: string): number {
  const rankMap: Record<string, number> = {
    'حەوتەم': 7,
    'حەفتێ': 7,
    'السابع': 7,
    'grade 7': 7,
    'هەشتەم': 8,
    'هەشتێ': 8,
    'الثامن': 8,
    'grade 8': 8,
    'نۆیەم': 9,
    'نەھێ': 9,
    'نەهێ': 9,
    'التاسع': 9,
    'grade 9': 9,
    'دەیەم': 10,
    'دەھێ': 10,
    'دەهێ': 10,
    'العاشر': 10,
    'grade 10': 10,
    'یازدەیەم': 11,
    'یازدەھێ': 11,
    'یازدەهێ': 11,
    'الحادي عشر': 11,
    'grade 11': 11,
    'دوازدەیەم': 12,
    'دوازدەھێ': 12,
    'دوازدەهێ': 12,
    'الثاني عشر': 12,
    'grade 12': 12,
  };
  const ka = normalizeTextKey(a);
  const kb = normalizeTextKey(b);
  const ra = rankMap[ka];
  const rb = rankMap[kb];
  if (ra !== undefined && rb !== undefined && ra !== rb) {
    return ra - rb;
  }
  if (ra !== undefined && rb === undefined) return -1;
  if (ra === undefined && rb !== undefined) return 1;
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

export function buildHallStageReportData(state: StudentSeatingState): HallStageReportData {
  const studentMap = new Map<string, SeatingStudent>(
    state.students.map((s) => [s.id, s])
  );

  const schoolGradeMap = new Map<
    string,
    {
      label: string;
      seatedCount: number;
      registeredCount: number;
      branchMap: Map<
        string,
        { label: string; seatedCount: number; registeredCount: number }
      >;
    }
  >();

  const ensureGradeBranch = (gradeRaw: string, branchRaw: string) => {
    const gradeLabel = gradeRaw.trim() || '—';
    const gradeKey = normalizeTextKey(gradeLabel) || '__none__';
    let gEntry = schoolGradeMap.get(gradeKey);
    if (!gEntry) {
      gEntry = {
        label: gradeLabel,
        seatedCount: 0,
        registeredCount: 0,
        branchMap: new Map(),
      };
      schoolGradeMap.set(gradeKey, gEntry);
    }

    const branchLabel = branchRaw.trim() || '—';
    const branchKey = normalizeTextKey(branchLabel) || '__none__';
    let bEntry = gEntry.branchMap.get(branchKey);
    if (!bEntry) {
      bEntry = { label: branchLabel, seatedCount: 0, registeredCount: 0 };
      gEntry.branchMap.set(branchKey, bEntry);
    }
    return { gEntry, bEntry };
  };

  for (const stu of state.students) {
    const { gEntry, bEntry } = ensureGradeBranch(stu.grade, stu.branch);
    gEntry.registeredCount += 1;
    bEntry.registeredCount += 1;
  }

  let totalCapacity = 0;
  let totalSeated = 0;
  let totalEmpty = 0;

  const halls: HallReportEntry[] = state.halls.map((hall) => {
    const summary = computeHallSummary(hall, state.placements, studentMap);
    totalCapacity += summary.capacity;
    totalSeated += summary.seatedCount;
    totalEmpty += summary.emptyCount;

    const grades: HallReportGradeItem[] = [...summary.stageBreakdown]
      .sort((a, b) => compareLabelsNaturally(a.grade, b.grade))
      .map((st) => {
        const sortedBranches = [...st.branches].sort((a, b) =>
          a.branch.localeCompare(b.branch, undefined, {
            numeric: true,
            sensitivity: 'base',
          })
        );
        for (const br of sortedBranches) {
          const { gEntry, bEntry } = ensureGradeBranch(st.grade, br.branch);
          gEntry.seatedCount += br.count;
          bEntry.seatedCount += br.count;
        }
        return {
          grade: st.grade,
          gradeTotal: st.count,
          branches: sortedBranches,
        };
      });

    const totalDetailRows = Math.max(
      1,
      grades.reduce((sum, g) => sum + Math.max(1, g.branches.length), 0)
    );

    return {
      hallId: summary.hallId,
      hallName: summary.hallName,
      rows: summary.rows,
      columns: summary.columns,
      capacity: summary.capacity,
      seatedCount: summary.seatedCount,
      emptyCount: summary.emptyCount,
      grades,
      totalDetailRows,
    };
  });

  const schoolGrades: SchoolGradeSummaryItem[] = Array.from(schoolGradeMap.values())
    .sort((a, b) => compareLabelsNaturally(a.label, b.label))
    .map((g) => ({
      grade: g.label,
      seatedCount: g.seatedCount,
      registeredCount: g.registeredCount,
      branches: Array.from(g.branchMap.values())
        .sort((a, b) =>
          a.label.localeCompare(b.label, undefined, {
            numeric: true,
            sensitivity: 'base',
          })
        )
        .map((b) => ({
          branch: b.label,
          seatedCount: b.seatedCount,
          registeredCount: b.registeredCount,
        })),
    }));

  const totalRegistered = state.students.length;

  return {
    halls,
    schoolGrades,
    totalHalls: halls.length,
    totalCapacity,
    totalSeated,
    totalEmpty,
    totalRegistered,
    totalUnseated: Math.max(0, totalRegistered - totalSeated),
    distinctGradesCount: schoolGrades.filter((g) => g.seatedCount > 0 || g.registeredCount > 0)
      .length,
  };
}

export interface HallReportCopy {
  reportTitle: string;
  reportSubtitle: string;
  kpiHalls: string;
  kpiCapacity: string;
  kpiSeated: string;
  kpiEmpty: string;
  kpiGrades: string;
  detailSectionTitle: string;
  summarySectionTitle: string;
  colHall: string;
  colGrade: string;
  colBranch: string;
  colBranchCount: string;
  colGradeTotalInHall: string;
  colHallTotal: string;
  colSeatedCount: string;
  colRegisteredCount: string;
  colUnseatedCount: string;
  emptyHallText: string;
  grandTotalLabel: string;
  seatsOutOfWord: string;
  emptyWord: string;
  chairTitleFallback: string;
  principalTitle: string;
  signAndStamp: string;
  signatureLine: string;
}

export const HALL_REPORT_COPY: Record<AppLanguage, HallReportCopy> = {
  ckb: {
    reportTitle: 'ڕاپۆرتی دابەشبوونی هۆڵ و قۆناغ و گرووپەکانی خوێندکاران',
    reportSubtitle:
      'ئاماری وردی دانیشتنی خوێندکاران بەپێی هۆڵ، پۆل/قۆناغ و گرووپ/لق لەگەڵ کۆی گشتی قوتابخانە',
    kpiHalls: 'کۆی هۆڵەکان',
    kpiCapacity: 'کۆی مێزەکان',
    kpiSeated: 'کۆی دانیشتووان',
    kpiEmpty: 'مێزی بەتاڵ',
    kpiGrades: 'ژمارەی قۆناغەکان',
    detailSectionTitle: '١. وردەکاری هۆڵەکان بەپێی قۆناغ و گرووپ / لق',
    summarySectionTitle: '٢. کۆی گشتی قوتابخانە بەپێی قۆناغ و گرووپ / لق',
    colHall: 'هۆڵ',
    colGrade: 'پۆل / قۆناغ',
    colBranch: 'گرووپ / لق',
    colBranchCount: 'ژمارەی گرووپ',
    colGradeTotalInHall: 'کۆی قۆناغ لە هۆڵ',
    colHallTotal: 'کۆی هۆڵ (دانیشتوو / مێز)',
    colSeatedCount: 'دانیشتوون لە هۆڵ',
    colRegisteredCount: 'تۆمارکراوان',
    colUnseatedCount: 'ماوە / بێ شوێن',
    emptyHallText: 'هیچ خوێندکارێک لەم هۆڵە دانەنراوە',
    grandTotalLabel: 'کۆی گشتی',
    seatsOutOfWord: 'لە',
    emptyWord: 'بەتاڵ',
    chairTitleFallback: 'سەرۆکی لیژنەی تاقیکردنەوەکان',
    principalTitle: 'بەڕێوەبەری قوتابخانە',
    signAndStamp: 'واژۆ و مۆر',
    signatureLine: 'واژۆ:',
  },
  badini: {
    reportTitle: 'راپۆرتا دابەشبوونا هۆڵ و قۆناغ و گرووپێن قوتابیان',
    reportSubtitle:
      'ئامارا هویر یا روینشتنا قوتابیان ل دویڤ هۆڵ، پۆل/قۆناغ و گرووپ/لق دگەل کۆیا گشتی یا قوتابخانێ',
    kpiHalls: 'کۆیا هۆلان',
    kpiCapacity: 'کۆیا مێزان',
    kpiSeated: 'کۆیا روینشتیان',
    kpiEmpty: 'مێزێن ڤالا',
    kpiGrades: 'هژمارا قۆناغان',
    detailSectionTitle: '١. هویرکاریێن هۆلان ل دویڤ قۆناغ و گرووپ / لقان',
    summarySectionTitle: '٢. کۆیا گشتی یا قوتابخانێ ل دویڤ قۆناغ و گرووپ / لقان',
    colHall: 'هۆڵ',
    colGrade: 'پۆل / قۆناغ',
    colBranch: 'گرووپ / لق',
    colBranchCount: 'هژمارا گرووپی',
    colGradeTotalInHall: 'کۆیا قۆناغێ ل هۆلێ',
    colHallTotal: 'کۆیا هۆلێ (روینشتی / مێز)',
    colSeatedCount: 'روینشتی ل هۆلێ',
    colRegisteredCount: 'تۆمارکری',
    colUnseatedCount: 'ماوی / بێ جھ',
    emptyHallText: 'چو قوتابی د ڤێ هۆلێ دا نەهاتینە دانان',
    grandTotalLabel: 'کۆیا گشتی',
    seatsOutOfWord: 'ژ',
    emptyWord: 'ڤالا',
    chairTitleFallback: 'سەرۆکێ لیژنا ئەزموونان',
    principalTitle: 'رێڤەبەرێ قوتابخانێ',
    signAndStamp: 'ئیمزا و مۆر',
    signatureLine: 'ئیمزا:',
  },
  ar: {
    reportTitle: 'تقرير توزيع القاعات والمراحل والفروع للطلاب',
    reportSubtitle:
      'إحصائية تفصيلية لتوزيع الطلاب حسب القاعة والصف/المرحلة والمجموعة/الفرع مع المجموع العام للمدرسة',
    kpiHalls: 'إجمالي القاعات',
    kpiCapacity: 'إجمالي المقاعد',
    kpiSeated: 'الطلاب الموزعون',
    kpiEmpty: 'مقاعد شاغرة',
    kpiGrades: 'عدد المراحل',
    detailSectionTitle: '١. تفاصيل القاعات حسب المرحلة والمجموعة / الفرع',
    summarySectionTitle: '٢. الملخص العام للمدرسة حسب المرحلة والمجموعة / الفرع',
    colHall: 'القاعة',
    colGrade: 'الصف / المرحلة',
    colBranch: 'المجموعة / الفرع',
    colBranchCount: 'عدد المجموعة',
    colGradeTotalInHall: 'مجموع المرحلة بالقاعة',
    colHallTotal: 'إجمالي القاعة (موزع / سعة)',
    colSeatedCount: 'الموزعون بالقاعات',
    colRegisteredCount: 'المسجلون',
    colUnseatedCount: 'المتبقي',
    emptyHallText: 'لا يوجد طلاب معينون في هذه القاعة',
    grandTotalLabel: 'المجموع الكلي',
    seatsOutOfWord: 'من',
    emptyWord: 'شاغر',
    chairTitleFallback: 'رئيس اللجنة الامتحانية',
    principalTitle: 'مدير المدرسة',
    signAndStamp: 'التوقيع والختم',
    signatureLine: 'التوقيع:',
  },
  en: {
    reportTitle: 'Halls, Grades & Branches Seating Report',
    reportSubtitle:
      'Detailed breakdown of seated students by Hall, Grade/Stage, and Group/Branch with school-wide totals',
    kpiHalls: 'Total Halls',
    kpiCapacity: 'Total Desks',
    kpiSeated: 'Seated Students',
    kpiEmpty: 'Empty Desks',
    kpiGrades: 'Stages / Grades',
    detailSectionTitle: '1. Hall-by-Hall Breakdown by Grade & Group / Branch',
    summarySectionTitle: '2. School-Wide Totals by Grade & Group / Branch',
    colHall: 'Hall',
    colGrade: 'Grade / Stage',
    colBranch: 'Group / Branch',
    colBranchCount: 'Group Count',
    colGradeTotalInHall: 'Grade Total in Hall',
    colHallTotal: 'Hall Total (Seated / Cap.)',
    colSeatedCount: 'Seated in Halls',
    colRegisteredCount: 'Registered',
    colUnseatedCount: 'Unplaced',
    emptyHallText: 'No students placed in this hall',
    grandTotalLabel: 'Grand Total',
    seatsOutOfWord: 'of',
    emptyWord: 'empty',
    chairTitleFallback: 'Exam Committee Chair',
    principalTitle: 'School Principal',
    signAndStamp: 'Sign & Stamp',
    signatureLine: 'Signature:',
  },
};

function escHtml(s: string): string {
  return (s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function downloadBlobFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildOfficeReportTablesHtml(
  state: StudentSeatingState,
  lang: AppLanguage,
  isWord: boolean
): string {
  const dir = getLanguageDir(lang);
  const copy = HALL_REPORT_COPY[lang];
  const report = buildHallStageReportData(state);
  const num = (n: number | string) => formatDigits(n, lang);
  const loc = (s: string) => localizeBuiltInText(s, lang);

  const thStyle =
    'background:#0f1e38;color:#ffffff;font-weight:bold;padding:7px 8px;border:1px solid #94a3b8;text-align:center;font-size:10.5pt;';
  const tdStyle =
    'padding:6px 8px;border:1px solid #cbd5e1;text-align:center;vertical-align:middle;font-size:10pt;';

  const detailRowsHtml = report.halls
    .map((hall, hallIdx) => {
      const rowBg = hallIdx % 2 === 0 ? '#ffffff' : '#f8fafc';
      const hallTotalText = `${num(hall.seatedCount)} / ${num(hall.capacity)} (${num(hall.emptyCount)} ${escHtml(copy.emptyWord)})`;

      if (hall.grades.length === 0) {
        return `
          <tr>
            <td style="${tdStyle}background:${rowBg};font-weight:bold;color:#0f1e38;">${escHtml(hall.hallName)}</td>
            <td colspan="4" style="${tdStyle}background:${rowBg};color:#64748b;">${escHtml(copy.emptyHallText)}</td>
            <td style="${tdStyle}background:${rowBg};font-weight:bold;">${hallTotalText}</td>
          </tr>
        `;
      }

      let hallCellDone = false;
      return hall.grades
        .map((g) => {
          const branchCount = Math.max(1, g.branches.length);
          let gradeCellDone = false;
          return g.branches
            .map((b) => {
              const cells: string[] = [];
              if (!hallCellDone) {
                cells.push(
                  `<td rowspan="${hall.totalDetailRows}" style="${tdStyle}background:${rowBg};font-weight:bold;color:#0f1e38;">${escHtml(hall.hallName)}</td>`
                );
              }
              if (!gradeCellDone) {
                cells.push(
                  `<td rowspan="${branchCount}" style="${tdStyle}background:${rowBg};font-weight:bold;">${escHtml(g.grade)}</td>`
                );
              }
              cells.push(
                `<td style="${tdStyle}background:${rowBg};">${escHtml(b.branch)}</td>`
              );
              cells.push(
                `<td style="${tdStyle}background:${rowBg};font-weight:bold;">${escHtml(num(b.count))}</td>`
              );
              if (!gradeCellDone) {
                cells.push(
                  `<td rowspan="${branchCount}" style="${tdStyle}background:#f1f5f9;font-weight:bold;color:#1e3a8a;">${escHtml(num(g.gradeTotal))}</td>`
                );
                gradeCellDone = true;
              }
              if (!hallCellDone) {
                cells.push(
                  `<td rowspan="${hall.totalDetailRows}" style="${tdStyle}background:#eef2ff;font-weight:bold;color:#0f1e38;">${hallTotalText}</td>`
                );
                hallCellDone = true;
              }
              return `<tr>${cells.join('')}</tr>`;
            })
            .join('');
        })
        .join('');
    })
    .join('');

  const summaryRowsHtml = report.schoolGrades
    .map((g, gIdx) => {
      const rowBg = gIdx % 2 === 0 ? '#ffffff' : '#f8fafc';
      const branchLen = Math.max(1, g.branches.length);
      let gradeDone = false;
      return g.branches
        .map((b) => {
          const unseated = Math.max(0, b.registeredCount - b.seatedCount);
          const cells: string[] = [];
          if (!gradeDone) {
            cells.push(
              `<td rowspan="${branchLen}" style="${tdStyle}background:${rowBg};font-weight:bold;color:#0f1e38;">${escHtml(g.grade)}</td>`
            );
          }
          cells.push(`<td style="${tdStyle}background:${rowBg};">${escHtml(b.branch)}</td>`);
          cells.push(
            `<td style="${tdStyle}background:${rowBg};font-weight:bold;color:#0f1e38;">${escHtml(num(b.seatedCount))}</td>`
          );
          cells.push(
            `<td style="${tdStyle}background:${rowBg};">${escHtml(num(b.registeredCount))}</td>`
          );
          cells.push(
            `<td style="${tdStyle}background:${rowBg};">${escHtml(num(unseated))}</td>`
          );
          if (!gradeDone) {
            cells.push(
              `<td rowspan="${branchLen}" style="${tdStyle}background:#eef2ff;font-weight:bold;color:#1e3a8a;">${escHtml(num(g.seatedCount))} / ${escHtml(num(g.registeredCount))}</td>`
            );
            gradeDone = true;
          }
          return `<tr>${cells.join('')}</tr>`;
        })
        .join('');
    })
    .join('');

  return `
    <div dir="${dir}" style="direction:${dir};font-family:Tahoma, Arial, sans-serif;color:#0f172a;">
      <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;margin-bottom:12px;direction:${dir};">
        <tr>
          <td colspan="3" style="background:#0f1e38;color:#ffffff;padding:10px 14px;text-align:center;border:1px solid #0f1e38;">
            <div style="font-size:11pt;font-weight:bold;">${escHtml(loc(state.header.directorate))} — ${escHtml(loc(state.header.schoolName))}</div>
            <div style="font-size:14pt;font-weight:bold;margin-top:4px;color:#fef08a;">${escHtml(copy.reportTitle)}</div>
            <div style="font-size:10pt;margin-top:3px;">${escHtml(loc(state.header.examCycle))} · ${escHtml(num(loc(state.header.academicYear)))}</div>
          </td>
        </tr>
        <tr>
          <td style="${tdStyle}background:#f8fafc;font-weight:bold;">${escHtml(copy.kpiHalls)}: ${escHtml(num(report.totalHalls))} | ${escHtml(copy.kpiGrades)}: ${escHtml(num(report.distinctGradesCount))}</td>
          <td style="${tdStyle}background:#f8fafc;font-weight:bold;">${escHtml(copy.kpiSeated)}: ${escHtml(num(report.totalSeated))} / ${escHtml(num(report.totalCapacity))}</td>
          <td style="${tdStyle}background:#f8fafc;font-weight:bold;">${escHtml(copy.kpiEmpty)}: ${escHtml(num(report.totalEmpty))}</td>
        </tr>
      </table>

      <div style="font-size:11.5pt;font-weight:bold;color:#0f1e38;margin:10px 0 6px 0;">${escHtml(copy.detailSectionTitle)}</div>
      <table border="1" cellspacing="0" cellpadding="5" style="border-collapse:collapse;width:100%;margin-bottom:16px;direction:${dir};">
        <thead>
          <tr>
            <th style="${thStyle}">${escHtml(copy.colHall)}</th>
            <th style="${thStyle}">${escHtml(copy.colGrade)}</th>
            <th style="${thStyle}">${escHtml(copy.colBranch)}</th>
            <th style="${thStyle}">${escHtml(copy.colBranchCount)}</th>
            <th style="${thStyle}">${escHtml(copy.colGradeTotalInHall)}</th>
            <th style="${thStyle}">${escHtml(copy.colHallTotal)}</th>
          </tr>
        </thead>
        <tbody>
          ${detailRowsHtml}
          <tr>
            <td colspan="3" style="${tdStyle}background:#0f1e38;color:#ffffff;font-weight:bold;">${escHtml(copy.grandTotalLabel)}</td>
            <td colspan="2" style="${tdStyle}background:#f1f5f9;font-weight:bold;color:#0f1e38;">${escHtml(num(report.totalSeated))}</td>
            <td style="${tdStyle}background:#e0e7ff;font-weight:bold;color:#0f1e38;">${escHtml(num(report.totalSeated))} / ${escHtml(num(report.totalCapacity))} (${escHtml(num(report.totalEmpty))} ${escHtml(copy.emptyWord)})</td>
          </tr>
        </tbody>
      </table>

      ${
        isWord
          ? `<br clear="all" style="page-break-before:always;mso-special-character:line-break;" />
             <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;margin-bottom:12px;direction:${dir};">
               <tr>
                 <td style="background:#0f1e38;color:#ffffff;padding:10px 14px;text-align:center;border:1px solid #0f1e38;">
                   <div style="font-size:11pt;font-weight:bold;">${escHtml(loc(state.header.directorate))} — ${escHtml(loc(state.header.schoolName))}</div>
                   <div style="font-size:14pt;font-weight:bold;margin-top:4px;color:#fef08a;">${escHtml(copy.reportTitle)}</div>
                   <div style="font-size:10pt;margin-top:3px;">${escHtml(loc(state.header.examCycle))} · ${escHtml(num(loc(state.header.academicYear)))}</div>
                 </td>
               </tr>
             </table>`
          : ''
      }
      <div style="font-size:11.5pt;font-weight:bold;color:#0f1e38;margin:10px 0 6px 0;">${escHtml(copy.summarySectionTitle)}</div>
      <table border="1" cellspacing="0" cellpadding="5" style="border-collapse:collapse;width:100%;margin-bottom:18px;direction:${dir};">
        <thead>
          <tr>
            <th style="${thStyle}">${escHtml(copy.colGrade)}</th>
            <th style="${thStyle}">${escHtml(copy.colBranch)}</th>
            <th style="${thStyle}">${escHtml(copy.colSeatedCount)}</th>
            <th style="${thStyle}">${escHtml(copy.colRegisteredCount)}</th>
            <th style="${thStyle}">${escHtml(copy.colUnseatedCount)}</th>
            <th style="${thStyle}">${escHtml(copy.grandTotalLabel)}</th>
          </tr>
        </thead>
        <tbody>
          ${summaryRowsHtml}
          <tr>
            <td colspan="2" style="${tdStyle}background:#0f1e38;color:#ffffff;font-weight:bold;">${escHtml(copy.grandTotalLabel)}</td>
            <td style="${tdStyle}background:#e0e7ff;font-weight:bold;color:#0f1e38;">${escHtml(num(report.totalSeated))}</td>
            <td style="${tdStyle}background:#f1f5f9;font-weight:bold;">${escHtml(num(report.totalRegistered))}</td>
            <td style="${tdStyle}background:#f1f5f9;font-weight:bold;">${escHtml(num(report.totalUnseated))}</td>
            <td style="${tdStyle}background:#e0e7ff;font-weight:bold;color:#1e3a8a;">${escHtml(num(report.totalSeated))} / ${escHtml(num(report.totalRegistered))}</td>
          </tr>
        </tbody>
      </table>

      ${
        isWord
          ? `<table border="0" cellspacing="0" cellpadding="8" style="width:100%;margin-top:18px;border-top:1px solid #cbd5e1;direction:${dir};">
              <tr>
                <td style="width:50%;text-align:center;font-weight:bold;font-size:10.5pt;">
                  <div>${escHtml(loc(state.header.committeeChairName) || copy.chairTitleFallback)}</div>
                  <div style="margin-top:22px;color:#475569;font-weight:normal;">${escHtml(copy.signatureLine)} ........................</div>
                </td>
                <td style="width:50%;text-align:center;font-weight:bold;font-size:10.5pt;">
                  <div>${escHtml(copy.principalTitle)}: ${escHtml(loc(state.header.principalName))}</div>
                  <div style="margin-top:22px;color:#475569;font-weight:normal;">${escHtml(copy.signAndStamp)}: ........................</div>
                </td>
              </tr>
            </table>`
          : `<table border="1" cellspacing="0" cellpadding="8" style="border-collapse:collapse;width:100%;direction:${dir};">
              <tr>
                <td colspan="3" style="${tdStyle}font-weight:bold;">${escHtml(loc(state.header.committeeChairName) || copy.chairTitleFallback)}</td>
                <td colspan="3" style="${tdStyle}font-weight:bold;">${escHtml(copy.principalTitle)}: ${escHtml(loc(state.header.principalName))}</td>
              </tr>
            </table>`
      }
    </div>
  `;
}

export function exportHallReportWord(
  state: StudentSeatingState,
  lang: AppLanguage = 'ckb'
) {
  const dir = getLanguageDir(lang);
  const htmlLang = getLanguageHtmlLang(lang);
  const isLandscape = state.orientation === 'landscape';
  const paperW = (state.paperSize ?? 'a4') === 'a3' ? (isLandscape ? '42cm' : '29.7cm') : isLandscape ? '29.7cm' : '21cm';
  const paperH = (state.paperSize ?? 'a4') === 'a3' ? (isLandscape ? '29.7cm' : '42cm') : isLandscape ? '21cm' : '29.7cm';
  const bodyHtml = buildOfficeReportTablesHtml(state, lang, true);

  const docHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40"
          dir="${dir}" lang="${htmlLang}">
      <head>
        <meta charset="UTF-8" />
        <!--[if gte mso 9]>
        <xml>
          <w:WordDocument>
            <w:View>Print</w:View>
            <w:Zoom>100</w:Zoom>
            <w:DoNotOptimizeForBrowser/>
          </w:WordDocument>
        </xml>
        <![endif]-->
        <style>
          @page WordSection1 {
            size: ${paperW} ${paperH};
            margin: 0.7cm 0.7cm 0.7cm 0.7cm;
            mso-header-margin: 0.4cm;
            mso-footer-margin: 0.4cm;
          }
          div.WordSection1 { page: WordSection1; }
          body { font-family: Tahoma, Arial, sans-serif; direction: ${dir}; margin: 0; }
        </style>
      </head>
      <body>
        <div class="WordSection1">${bodyHtml}</div>
      </body>
    </html>
  `;

  const blob = new Blob(['\uFEFF' + docHtml], {
    type: 'application/msword;charset=utf-8;',
  });
  downloadBlobFile(blob, `halls-grades-report-${Date.now()}.doc`);
}

export function exportHallReportExcel(
  state: StudentSeatingState,
  lang: AppLanguage = 'ckb'
) {
  const dir = getLanguageDir(lang);
  const htmlLang = getLanguageHtmlLang(lang);
  const bodyHtml = buildOfficeReportTablesHtml(state, lang, false);

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          dir="${dir}" lang="${htmlLang}">
      <head><meta charset="UTF-8" /></head>
      <body style="font-family:Tahoma, Arial, sans-serif; direction:${dir};">
        ${bodyHtml}
      </body>
    </html>
  `;

  const blob = new Blob(['\uFEFF' + html], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  downloadBlobFile(blob, `halls-grades-report-${Date.now()}.xls`);
}
