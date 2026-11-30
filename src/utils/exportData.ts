import {
  ExamDay,
  ExamHall,
  OfficialHeader,
  ScheduleMap,
  Teacher,
  TeacherStats,
} from '../types/schedule';
import { getLoadTypeLabel, toKurdishDigits } from './kurdishNumbers';

function escapeCsvCell(value: string): string {
  const cleaned = value.replace(/\r?\n/g, ' ');
  if (cleaned.includes(',') || cleaned.includes('"') || cleaned.includes(';')) {
    return `"${cleaned.replace(/"/g, '""')}"`;
  }
  return cleaned;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportScheduleToCsv(
  header: OfficialHeader,
  schedule: ScheduleMap,
  teachers: Teacher[],
  halls: ExamHall[],
  days: ExamDay[],
  proctorsPerHall: number
) {
  const teacherMap = new Map(teachers.map((t) => [t.id, t.name]));
  const rows: string[][] = [];

  rows.push([header.regionTitle, header.ministryTitle, header.directorateName]);
  rows.push([header.schoolName, header.examType, `ساڵی خوێندن: ${header.academicYear}`]);
  rows.push([]);

  const tableHeader = ['ڕۆژ', 'بەروار', 'وانە / دانیشتن', ...halls.map((h) => h.name)];
  rows.push(tableHeader);

  for (const day of days) {
    const row: string[] = [
      day.dayName,
      day.date,
      day.session ? `${day.subject} (${day.session})` : day.subject,
    ];

    for (const hall of halls) {
      const slots = schedule[day.id]?.[hall.id] ?? [];
      const names: string[] = [];
      for (let i = 0; i < proctorsPerHall; i++) {
        const tid = slots[i];
        names.push(tid && teacherMap.has(tid) ? teacherMap.get(tid)! : '—');
      }
      row.push(names.join(' / '));
    }

    rows.push(row);
  }

  const csvContent =
    '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  triggerDownload(csvContent, `خشتەی-چاودێری-${header.schoolName.replace(/\s+/g, '-')}.csv`, 'text/csv;charset=utf-8;');
}

export function exportScheduleToExcel(
  header: OfficialHeader,
  schedule: ScheduleMap,
  teachers: Teacher[],
  halls: ExamHall[],
  days: ExamDay[],
  proctorsPerHall: number,
  stats: TeacherStats[]
) {
  const teacherMap = new Map(teachers.map((t) => [t.id, t.name]));
  const totalCols = 3 + halls.length;

  const scheduleRowsHtml = days
    .map((day) => {
      const hallCells = halls
        .map((hall) => {
          const slots = schedule[day.id]?.[hall.id] ?? [];
          const names: string[] = [];
          for (let i = 0; i < proctorsPerHall; i++) {
            const tid = slots[i];
            names.push(
              tid && teacherMap.has(tid)
                ? escapeHtml(teacherMap.get(tid)!)
                : '<span style="color:#94a3b8;">بەتاڵ</span>'
            );
          }
          return `<td style="border:1px solid #334155;padding:8px;text-align:center;vertical-align:middle;line-height:1.7;">${names.join('<br/>')}</td>`;
        })
        .join('');

      return `
        <tr>
          <td style="border:1px solid #334155;padding:8px;font-weight:bold;background:#f8fafc;text-align:center;">${escapeHtml(day.dayName)}</td>
          <td style="border:1px solid #334155;padding:8px;text-align:center;">${escapeHtml(day.date)}</td>
          <td style="border:1px solid #334155;padding:8px;text-align:center;">${escapeHtml(day.subject)}${day.session ? `<br/><span style="font-size:11px;color:#475569;">${escapeHtml(day.session)}</span>` : ''}</td>
          ${hallCells}
        </tr>
      `;
    })
    .join('');

  const statsRowsHtml = stats
    .map(
      (s, idx) => `
      <tr>
        <td style="border:1px solid #334155;padding:6px;text-align:center;">${toKurdishDigits(idx + 1)}</td>
        <td style="border:1px solid #334155;padding:6px;font-weight:bold;">${escapeHtml(s.teacher.name)}</td>
        <td style="border:1px solid #334155;padding:6px;text-align:center;">${escapeHtml(getLoadTypeLabel(s.teacher.loadType))}</td>
        <td style="border:1px solid #334155;padding:6px;text-align:center;font-weight:bold;background:#f1f5f9;">${toKurdishDigits(s.totalDuties)}</td>
        <td style="border:1px solid #334155;padding:6px;">${escapeHtml(s.teacher.note || '—')}</td>
      </tr>
    `
    )
    .join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" dir="rtl" lang="ckb">
      <head>
        <meta charset="UTF-8" />
        <style>
          body { font-family: 'Noto Naskh Arabic', 'Tahoma', Arial, sans-serif; direction: rtl; }
          table { border-collapse: collapse; width: 100%; }
        </style>
      </head>
      <body>
        <table>
          <tr>
            <td colspan="${totalCols}" style="text-align:center;font-size:15px;font-weight:bold;padding:6px;">
              ${escapeHtml(header.regionTitle)} — ${escapeHtml(header.ministryTitle)} — ${escapeHtml(header.directorateName)}
            </td>
          </tr>
          <tr>
            <td colspan="${totalCols}" style="text-align:center;font-size:17px;font-weight:bold;color:#0f2447;padding:6px;">
              ${escapeHtml(header.schoolName)} — ${escapeHtml(header.examType)}
            </td>
          </tr>
          <tr>
            <td colspan="${totalCols}" style="text-align:center;font-size:13px;padding:4px 6px 12px 6px;color:#334155;">
              ساڵی خوێندن: ${escapeHtml(header.academicYear)} | ژمارە: ${escapeHtml(header.docNumber)} | ڕێکەوت: ${escapeHtml(header.issueDate)}
            </td>
          </tr>
          <thead>
            <tr style="background:#0f2447;color:#ffffff;">
              <th style="border:1px solid #0f2447;padding:9px;">ڕۆژ</th>
              <th style="border:1px solid #0f2447;padding:9px;">بەروار</th>
              <th style="border:1px solid #0f2447;padding:9px;">وانە و دانیشتن</th>
              ${halls
                .map(
                  (h) =>
                    `<th style="border:1px solid #0f2447;padding:9px;">${escapeHtml(h.name)}${h.location ? `<br/><span style="font-size:10px;font-weight:normal;">${escapeHtml(h.location)}</span>` : ''}</th>`
                )
                .join('')}
            </tr>
          </thead>
          <tbody>
            ${scheduleRowsHtml}
          </tbody>
        </table>

        <br /><br />

        <table>
          <tr>
            <td colspan="5" style="font-size:14px;font-weight:bold;padding:8px 4px;color:#0f2447;">
              پوختەی ئاماری چاودێری مامۆستایان
            </td>
          </tr>
          <thead>
            <tr style="background:#1e3a5f;color:#ffffff;">
              <th style="border:1px solid #1e3a5f;padding:7px;">ژ</th>
              <th style="border:1px solid #1e3a5f;padding:7px;">ناوی مامۆستا</th>
              <th style="border:1px solid #1e3a5f;padding:7px;">بارودۆخی ئەرک</th>
              <th style="border:1px solid #1e3a5f;padding:7px;">کۆی چاودێری</th>
              <th style="border:1px solid #1e3a5f;padding:7px;">تێبینی</th>
            </tr>
          </thead>
          <tbody>
            ${statsRowsHtml}
          </tbody>
        </table>
      </body>
    </html>
  `;

  triggerDownload(
    '\uFEFF' + html,
    `خشتەی-چاودێری-${header.schoolName.replace(/\s+/g, '-')}.xls`,
    'application/vnd.ms-excel;charset=utf-8;'
  );
}

export function exportStatsToCsv(header: OfficialHeader, stats: TeacherStats[]) {
  const rows: string[][] = [
    ['ژمارە', 'ناوی مامۆستا', 'بارودۆخی ئەرک', 'کۆی چاودێری', 'ژمارەی هۆڵی جیاواز', 'ڕۆژانی مۆڵەت', 'تێبینی'],
    ...stats.map((s, idx) => [
      String(idx + 1),
      s.teacher.name,
      getLoadTypeLabel(s.teacher.loadType),
      String(s.totalDuties),
      String(s.uniqueHallsCount),
      String(s.teacher.unavailableDayIds.length),
      s.teacher.note || '',
    ]),
  ];

  const csvContent =
    '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  triggerDownload(
    csvContent,
    `ئاماری-چاودێری-${header.schoolName.replace(/\s+/g, '-')}.csv`,
    'text/csv;charset=utf-8;'
  );
}
