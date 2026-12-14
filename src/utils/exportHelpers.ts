import { jsPDF } from 'jspdf';
import { toPng } from 'html-to-image';
import {
  AppLanguage,
  formatDigits,
  getLanguageDir,
  getLanguageHtmlLang,
  localizeBuiltInText,
  TRANSLATIONS,
} from '../i18n/translations';
import { ProctoringState } from '../types/proctoring';
import { getUploadedFontsCss, syncUploadedFontsStyleTag } from './fontRegistry';

export function getWeekday(dateString: string, lang: AppLanguage = 'ckb'): string {
  if (!dateString) return '';
  const parsed = new Date(`${dateString}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return '';
  return TRANSLATIONS[lang].weekdays[parsed.getDay()] ?? '';
}

export function getKurdishWeekday(dateString: string): string {
  return getWeekday(dateString, 'ckb');
}

export function formatKurdishDate(dateString: string, lang: AppLanguage = 'ckb'): string {
  if (!dateString) return '';
  const clean = dateString.replace(/-/g, '/');
  return lang === 'en' ? clean : formatDigits(clean, lang);
}

export function generateSequentialDates(
  startDate: string,
  count: number,
  skipFriday = true,
  lang: AppLanguage = 'ckb'
): Array<{ date: string; dayName: string }> {
  if (!startDate || count <= 0) return [];
  const base = new Date(`${startDate}T12:00:00`);
  if (Number.isNaN(base.getTime())) return [];

  const results: Array<{ date: string; dayName: string }> = [];
  const cursor = new Date(base.getTime());

  while (results.length < count) {
    if (skipFriday && cursor.getDay() === 5 && results.length > 0) {
      cursor.setDate(cursor.getDate() + 1);
      continue;
    }
    const yyyy = cursor.getFullYear();
    const mm = String(cursor.getMonth() + 1).padStart(2, '0');
    const dd = String(cursor.getDate()).padStart(2, '0');
    const iso = `${yyyy}-${mm}-${dd}`;
    results.push({
      date: iso,
      dayName: getWeekday(iso, lang),
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  return results;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportProctoringCSV(state: ProctoringState, lang: AppLanguage = 'ckb') {
  const t = TRANSLATIONS[lang].proctoring.exports;
  const teacherMap = new Map(state.teachers.map((item) => [item.id, item.name]));
  const escapeCSV = (val: string) => `"${(val ?? '').replace(/"/g, '""')}"`;

  const headers = [
    t.csvHeaders.day,
    t.csvHeaders.date,
    ...state.halls.map((h) => localizeBuiltInText(h.name, lang)),
  ];

  const rows = state.days
    .filter((day) => !day.isOff)
    .map((day) => {
      const hallCells = state.halls.map((hall) => {
        const slotIds = state.assignments[day.id]?.[hall.id] ?? [];
        const names = slotIds
          .map((id) => (id ? teacherMap.get(id) ?? t.unassigned : t.empty))
          .join(' / ');
        return names;
      });
      const dayTitle = day.date
        ? getWeekday(day.date, lang) || localizeBuiltInText(day.title, lang)
        : localizeBuiltInText(day.title, lang);
      return [
        dayTitle,
        day.date,
        ...hallCells,
      ];
    });

  const metaLines = [
    [localizeBuiltInText(state.header.directorate, lang)],
    [localizeBuiltInText(state.header.schoolName, lang)],
    [
      localizeBuiltInText(state.header.examType, lang),
      `${t.academicYearPrefix} ${localizeBuiltInText(state.header.academicYear, lang)}`,
    ],
    [],
    headers,
    ...rows,
  ];

  const csvContent =
    '\uFEFF' + metaLines.map((line) => line.map(escapeCSV).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, t.csvFileName);
}

export function exportProctoringExcel(state: ProctoringState, lang: AppLanguage = 'ckb') {
  const t = TRANSLATIONS[lang].proctoring.exports;
  const dir = getLanguageDir(lang);
  const htmlLang = getLanguageHtmlLang(lang);
  const teacherMap = new Map(state.teachers.map((item) => [item.id, item.name]));
  const esc = (s: string) =>
    (s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const hallHeaders = state.halls
    .map(
      (h) =>
        `<th style="background:#0f1e38;color:#ffffff;padding:10px;border:1px solid #cbd5e1;font-weight:bold;">${esc(
          localizeBuiltInText(h.name, lang)
        )}</th>`
    )
    .join('');

  const bodyRows = state.days
    .filter((day) => !day.isOff)
    .map((day, idx) => {
      const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
      const hallCells = state.halls
        .map((hall) => {
          const slotIds = state.assignments[day.id]?.[hall.id] ?? [];
          const names = slotIds
            .map((id) => (id ? esc(teacherMap.get(id) ?? t.unassigned) : '—'))
            .join('<br/>');
          return `<td style="background:${bg};padding:8px;border:1px solid #cbd5e1;text-align:center;vertical-align:middle;">${names}</td>`;
        })
        .join('');

      const dayTitle = day.date
        ? getWeekday(day.date, lang) || localizeBuiltInText(day.title, lang)
        : localizeBuiltInText(day.title, lang);

      return `
        <tr>
          <td style="background:${bg};padding:8px;border:1px solid #cbd5e1;font-weight:bold;text-align:center;">${esc(
        dayTitle
      )}</td>
          <td style="background:${bg};padding:8px;border:1px solid #cbd5e1;text-align:center;">${esc(
        formatKurdishDate(day.date, lang)
      )}</td>
          ${hallCells}
        </tr>
      `;
    })
    .join('');

  const colSpan = 2 + state.halls.length;
  const endAlign = dir === 'rtl' ? 'left' : 'right';

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" dir="${dir}" lang="${htmlLang}">
    <head>
      <meta charset="UTF-8" />
    </head>
    <body style="font-family:Tahoma, Arial, sans-serif; direction:${dir};">
      <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;direction:${dir};">
        <tr>
          <td colspan="${colSpan}" style="text-align:center;font-size:14pt;font-weight:bold;background:#f1f5f9;padding:10px;">
            ${esc(localizeBuiltInText(state.header.directorate, lang))} — ${esc(
    localizeBuiltInText(state.header.schoolName, lang)
  )}
          </td>
        </tr>
        <tr>
          <td colspan="${colSpan}" style="text-align:center;font-size:12pt;font-weight:bold;background:#fefce8;padding:8px;">
            ${esc(localizeBuiltInText(state.header.examType, lang))} (${esc(
    localizeBuiltInText(state.header.academicYear, lang)
  )})
          </td>
        </tr>
        <tr>
          <th style="background:#0f1e38;color:#ffffff;padding:10px;border:1px solid #cbd5e1;">${esc(
            t.csvHeaders.day
          )}</th>
          <th style="background:#0f1e38;color:#ffffff;padding:10px;border:1px solid #cbd5e1;">${esc(
            t.csvHeaders.date
          )}</th>
          ${hallHeaders}
        </tr>
        ${bodyRows}
        <tr>
          <td colspan="${colSpan}" style="padding:12px;text-align:${endAlign};font-weight:bold;">
            ${esc(t.principalPrefix)} ${esc(localizeBuiltInText(state.header.principalName, lang))}
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(['\uFEFF' + html], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  downloadBlob(blob, t.excelFileName);
}

const rawStylesheetCache = new Map<string, string>();
const embeddedFontBlockCache = new Map<string, string>();

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read blob'));
    reader.readAsDataURL(blob);
  });
}

function extractElementFontFamilies(element: HTMLElement): Set<string> {
  const families = new Set<string>();
  const addFromCssList = (cssList: string) => {
    cssList.split(',').forEach((part) => {
      const clean = part.trim().replace(/^['"]|['"]$/g, '').toLowerCase();
      if (clean && !['sans-serif', 'serif', 'monospace', 'system-ui'].includes(clean)) {
        families.add(clean);
      }
    });
  };

  if (typeof window !== 'undefined') {
    addFromCssList(window.getComputedStyle(element).fontFamily || '');
  }
  if (element.style?.fontFamily) {
    addFromCssList(element.style.fontFamily);
  }
  element.querySelectorAll<HTMLElement>('[style]').forEach((child) => {
    if (child.style.fontFamily) {
      addFromCssList(child.style.fontFamily);
    }
  });
  families.add('vazirmatn');
  return families;
}

async function getSafeFontEmbedCss(neededFamilies?: Set<string>): Promise<string> {
  const uploadedCss = getUploadedFontsCss();
  const targetFamilies = neededFamilies && neededFamilies.size > 0
    ? neededFamilies
    : new Set<string>(['vazirmatn', 'noto naskh arabic', 'noto sans arabic']);

  try {
    const fontLinks = Array.from(
      document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')
    )
      .map((el) => el.href)
      .filter((href) => href.includes('fonts.googleapis.com'));

    if (fontLinks.length === 0) {
      return uploadedCss;
    }

    const activeBlocks: string[] = [];

    for (const href of fontLinks) {
      let cssText = rawStylesheetCache.get(href);
      if (cssText === undefined) {
        const res = await fetch(href, { mode: 'cors' });
        if (!res.ok) continue;
        cssText = await res.text();
        rawStylesheetCache.set(href, cssText);
      }

      const blocks = cssText.match(/@font-face\s*\{[^}]*\}/g) ?? [];
      const matchingBlocks = blocks.filter((block) => {
        const famMatch = block.match(/font-family:\s*['"]?([^;'"]+)['"]?/i);
        if (!famMatch) return false;
        return targetFamilies.has(famMatch[1].trim().toLowerCase());
      });

      const resolved = await Promise.all(
        matchingBlocks.map(async (block) => {
          const cached = embeddedFontBlockCache.get(block);
          if (cached !== undefined) return cached;

          let nextBlock = block;
          const urlMatches = Array.from(block.matchAll(/url\((["']?)(https?:\/\/[^"')]+)\1\)/g));
          const uniqueUrls = Array.from(new Set(urlMatches.map((m) => m[2])));

          await Promise.all(
            uniqueUrls.map(async (fontUrl) => {
              try {
                const fontRes = await fetch(fontUrl, { mode: 'cors' });
                if (!fontRes.ok) return;
                const dataUrl = await blobToDataUrl(await fontRes.blob());
                nextBlock = nextBlock.split(fontUrl).join(dataUrl);
              } catch {
                // Skip individual unreachable font files cleanly
              }
            })
          );

          embeddedFontBlockCache.set(block, nextBlock);
          return nextBlock;
        })
      );

      activeBlocks.push(...resolved);
    }

    return [uploadedCss, ...activeBlocks].filter(Boolean).join('\n');
  } catch {
    return uploadedCss;
  }
}

async function waitForPaint(): Promise<void> {
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  );
}

const TRANSPARENT_IMAGE_PLACEHOLDER =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

function loadImageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error('Failed to load captured image dimensions'));
    img.src = dataUrl;
  });
}

async function captureElementAsDataUrl(
  element: HTMLElement,
  fontEmbedCSS: string,
  pixelRatio = 2.5
): Promise<string> {
  const hadClass = element.classList.contains('export-capture-mode');
  if (!hadClass) {
    element.classList.add('export-capture-mode');
  }
  await waitForPaint();
  const isFixedPage =
    element.classList.contains('exam-form-single-page') ||
    element.classList.contains('exam-form-cover');
  const captureWidth = isFixedPage
    ? Math.max(element.offsetWidth, element.clientWidth, 1)
    : Math.max(element.scrollWidth, element.offsetWidth, element.clientWidth, 1);
  const captureHeight = isFixedPage
    ? Math.max(element.offsetHeight, element.clientHeight, 1)
    : Math.max(element.scrollHeight, element.offsetHeight, element.clientHeight, 1);
  const baseOptions = {
    quality: 1.0,
    width: captureWidth,
    height: captureHeight,
    canvasWidth: captureWidth,
    canvasHeight: captureHeight,
    backgroundColor: '#ffffff',
    cacheBust: false,
    imagePlaceholder: TRANSPARENT_IMAGE_PLACEHOLDER,
    onImageErrorHandler: () => undefined,
    style: {
      margin: '0',
      marginLeft: '0',
      marginRight: '0',
      marginTop: '0',
      marginBottom: '0',
      transform: 'none',
      boxShadow: 'none',
      borderRadius: '0',
      maxWidth: 'none',
      maxHeight: 'none',
    },
  };
  try {
    try {
      return await toPng(element, {
        ...baseOptions,
        pixelRatio,
        fontEmbedCSS,
      });
    } catch {
      // Fallback 1: retry without embedded webfont CSS (prevents oversized SVG decode Event rejections)
      try {
        return await toPng(element, {
          ...baseOptions,
          pixelRatio,
          skipFonts: true,
          fontEmbedCSS: '',
        });
      } catch (err) {
        // Fallback 2: reduce pixelRatio cleanly for very large sheets (e.g., A3)
        try {
          return await toPng(element, {
            ...baseOptions,
            pixelRatio: Math.min(pixelRatio, 1.5),
            skipFonts: true,
            fontEmbedCSS: '',
          });
        } catch (finalErr) {
          throw finalErr instanceof Error
            ? finalErr
            : err instanceof Error
            ? err
            : new Error('Failed to render export image');
        }
      }
    }
  } finally {
    if (!hadClass) {
      element.classList.remove('export-capture-mode');
    }
  }
}

function padDataUrlWithMargin(dataUrl: string, padPx: number): Promise<string> {
  if (padPx <= 0) return Promise.resolve(dataUrl);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth + padPx * 2;
        canvas.height = img.naturalHeight + padPx * 2;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, padPx, padPx);
        resolve(canvas.toDataURL('image/png', 1.0));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export async function exportElementAsPng(
  element: HTMLElement,
  filename: string,
  pixelRatio = 3,
  outerMarginRatioPx = 27
) {
  syncUploadedFontsStyleTag();
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  const maxDim = Math.max(element.scrollWidth, element.scrollHeight, 1);
  const safeRatio =
    maxDim * pixelRatio > 11000
      ? Math.max(1.25, Math.floor((11000 / maxDim) * 10) / 10)
      : pixelRatio;
  const fontEmbedCSS = await getSafeFontEmbedCss(extractElementFontFamilies(element));
  const rawDataUrl = await captureElementAsDataUrl(element, fontEmbedCSS, safeRatio);
  const padPx = Math.round(outerMarginRatioPx * safeRatio);
  const dataUrl = await padDataUrlWithMargin(rawDataUrl, padPx);
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export interface PdfExportOptions {
  format?: 'a4' | 'a3';
  orientation?: 'landscape' | 'portrait';
  pixelRatio?: number;
  marginMm?: number;
}

export async function exportElementAsPdf(
  element: HTMLElement,
  filename: string,
  options?: PdfExportOptions
) {
  syncUploadedFontsStyleTag();
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  const format = options?.format ?? 'a4';
  const orientation = options?.orientation ?? 'landscape';
  const requestedRatio = options?.pixelRatio ?? (format === 'a3' ? 2.0 : 2.6);
  const marginMm = options?.marginMm ?? 7;

  const sheetNodes = element.classList.contains('print-only-sheet')
    ? [element]
    : Array.from(element.querySelectorAll<HTMLElement>('.print-only-sheet'));
  const targets = sheetNodes.length > 0 ? sheetNodes : [element];

  const neededFamilies = new Set<string>();
  targets.forEach((node) => {
    extractElementFontFamilies(node).forEach((f) => neededFamilies.add(f));
  });
  const fontEmbedCSS = await getSafeFontEmbedCss(neededFamilies);

  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format,
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const availWidth = pageWidth - marginMm * 2;
  const availHeight = pageHeight - marginMm * 2;

  for (let i = 0; i < targets.length; i++) {
    if (i > 0) {
      doc.addPage(format, orientation);
    }
    const target = targets[i];
    const maxDim = Math.max(target.scrollWidth, target.scrollHeight, 1);
    const safeRatio =
      maxDim * requestedRatio > 11000
        ? Math.max(1.25, Math.floor((11000 / maxDim) * 10) / 10)
        : requestedRatio;
    const dataUrl = await captureElementAsDataUrl(target, fontEmbedCSS, safeRatio);
    const { width: imgW, height: imgH } = await loadImageDimensions(dataUrl);

    const scale = Math.min(availWidth / imgW, availHeight / imgH);
    const drawW = imgW * scale;
    const drawH = imgH * scale;
    const x = (pageWidth - drawW) / 2;
    const y = drawH >= availHeight * 0.88 ? (pageHeight - drawH) / 2 : marginMm;

    doc.addImage(dataUrl, 'PNG', x, y, drawW, drawH, undefined, 'FAST');
  }

  doc.save(filename);
}

export function triggerPrintWithPdfFallback(
  onBlockedFallback?: () => void | Promise<void>
): void {
  if (typeof window === 'undefined') return;

  let printStarted = false;
  const markStarted = () => {
    printStarted = true;
  };

  const mediaQuery =
    typeof window.matchMedia === 'function' ? window.matchMedia('print') : null;
  const onMediaChange = (e: MediaQueryListEvent) => {
    if (e.matches) markStarted();
  };
  const onVisibilityChange = () => {
    if (document.hidden) markStarted();
  };

  window.addEventListener('beforeprint', markStarted, { once: true });
  document.addEventListener('visibilitychange', onVisibilityChange, { once: true });
  if (mediaQuery?.addEventListener) {
    mediaQuery.addEventListener('change', onMediaChange);
  }

  const startedAt = typeof performance !== 'undefined' ? performance.now() : 0;
  try {
    window.print();
  } catch {
    // Embedded webviews / sandboxed iframes may block window.print()
  }
  const elapsed =
    typeof performance !== 'undefined' ? performance.now() - startedAt : 0;
  if (elapsed > 80) {
    markStarted();
  }

  window.setTimeout(() => {
    window.removeEventListener('beforeprint', markStarted);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    if (mediaQuery?.removeEventListener) {
      mediaQuery.removeEventListener('change', onMediaChange);
    }
    if (!printStarted && onBlockedFallback) {
      void onBlockedFallback();
    }
  }, 450);
}


