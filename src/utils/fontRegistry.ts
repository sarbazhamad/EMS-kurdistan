import { AppLanguage } from '../i18n/types';

export type BuiltInFontId =
  | 'parwarda-2026'
  | 'calibri'
  | 'vazirmatn'
  | 'kufi'
  | 'naskh'
  | 'cairo'
  | 'amiri'
  | 'tajawal'
  | 'ibm-plex'
  | 'readex'
  | 'almarai'
  | 'sans';

export type SheetFontFamily = BuiltInFontId | `custom:${string}`;

export interface FontPresetDefinition {
  id: BuiltInFontId;
  labels: Record<AppLanguage, string>;
  stack: string;
  headingStack: string;
}

export const BUILT_IN_FONT_PRESETS: FontPresetDefinition[] = [
  {
    id: 'parwarda-2026',
    labels: {
      ckb: 'PARWARDA 2026 (وەزارەتی پەروەردە)',
      badini: 'PARWARDA 2026 (وەزارەتا پەروەردێ)',
      ar: 'PARWARDA 2026 (وزارة التربية)',
      en: 'PARWARDA 2026 (Official)',
    },
    stack:
      "'PARWARDA 2026', 'PARWARDA-2026', 'Parwarda 2026', 'Parwarda2026', 'Parwarda', 'Noto Kufi Arabic', 'Vazirmatn', sans-serif",
    headingStack:
      "'PARWARDA 2026', 'PARWARDA-2026', 'Parwarda 2026', 'Parwarda2026', 'Parwarda', 'Noto Kufi Arabic', 'Vazirmatn', sans-serif",
  },
  {
    id: 'calibri',
    labels: {
      ckb: 'Calibri (کالیبری)',
      badini: 'Calibri (کالیبری)',
      ar: 'Calibri (كاليبري)',
      en: 'Calibri',
    },
    stack: "'Calibri', 'Carlito', 'Vazirmatn', 'Noto Sans Arabic', sans-serif",
    headingStack: "'Calibri', 'Carlito', 'Vazirmatn', 'Noto Sans Arabic', sans-serif",
  },
  {
    id: 'vazirmatn',
    labels: {
      ckb: 'Vazirmatn (کوردی مۆدێرن)',
      badini: 'Vazirmatn (کوردی مۆدێرن)',
      ar: 'Vazirmatn (عصري)',
      en: 'Vazirmatn (Modern)',
    },
    stack: "'Vazirmatn', 'Noto Sans Arabic', 'Noto Naskh Arabic', sans-serif",
    headingStack: "'Vazirmatn', 'Noto Sans Arabic', 'Noto Naskh Arabic', sans-serif",
  },
  {
    id: 'kufi',
    labels: {
      ckb: 'Noto Kufi (کووفی کوردی)',
      badini: 'Noto Kufi (کووفی کوردی)',
      ar: 'Noto Kufi (كوفي رسمي)',
      en: 'Noto Kufi Arabic',
    },
    stack: "'Noto Kufi Arabic', 'Cairo', 'Vazirmatn', sans-serif",
    headingStack: "'Noto Kufi Arabic', 'Cairo', 'Vazirmatn', sans-serif",
  },
  {
    id: 'naskh',
    labels: {
      ckb: 'Noto Naskh (نەسخی فەرمی)',
      badini: 'Noto Naskh (نەسخێ فەرمی)',
      ar: 'Noto Naskh (نسخ رسمي)',
      en: 'Noto Naskh Arabic',
    },
    stack: "'Noto Naskh Arabic', 'Amiri', 'Vazirmatn', serif",
    headingStack: "'Noto Naskh Arabic', 'Amiri', 'Vazirmatn', serif",
  },
  {
    id: 'cairo',
    labels: {
      ckb: 'Cairo (کایرۆ)',
      badini: 'Cairo (کایرۆ)',
      ar: 'Cairo (القاهرة)',
      en: 'Cairo',
    },
    stack: "'Cairo', 'Vazirmatn', 'Noto Sans Arabic', sans-serif",
    headingStack: "'Cairo', 'Vazirmatn', 'Noto Sans Arabic', sans-serif",
  },
  {
    id: 'amiri',
    labels: {
      ckb: 'Amiri (ئەمیری کلاسیک)',
      badini: 'Amiri (ئەمیری کلاسیک)',
      ar: 'Amiri (أميري كلاسيكي)',
      en: 'Amiri (Classic)',
    },
    stack: "'Amiri', 'Noto Naskh Arabic', serif",
    headingStack: "'Amiri', 'Noto Naskh Arabic', serif",
  },
  {
    id: 'tajawal',
    labels: {
      ckb: 'Tajawal (تەجەوول)',
      badini: 'Tajawal (تەجەوول)',
      ar: 'Tajawal (تجوال)',
      en: 'Tajawal',
    },
    stack: "'Tajawal', 'Vazirmatn', 'Noto Sans Arabic', sans-serif",
    headingStack: "'Tajawal', 'Vazirmatn', 'Noto Sans Arabic', sans-serif",
  },
  {
    id: 'ibm-plex',
    labels: {
      ckb: 'IBM Plex Arabic (فەرمی)',
      badini: 'IBM Plex Arabic (فەرمی)',
      ar: 'IBM Plex Arabic (رسمي)',
      en: 'IBM Plex Sans Arabic',
    },
    stack: "'IBM Plex Sans Arabic', 'Vazirmatn', sans-serif",
    headingStack: "'IBM Plex Sans Arabic', 'Vazirmatn', sans-serif",
  },
  {
    id: 'readex',
    labels: {
      ckb: 'Readex Pro (ڕیدێکس پرۆ)',
      badini: 'Readex Pro (ریدێکس پرۆ)',
      ar: 'Readex Pro (ريديكس برو)',
      en: 'Readex Pro',
    },
    stack: "'Readex Pro', 'Vazirmatn', sans-serif",
    headingStack: "'Readex Pro', 'Vazirmatn', sans-serif",
  },
  {
    id: 'almarai',
    labels: {
      ckb: 'Almarai (ئەلمەراعی)',
      badini: 'Almarai (ئەلمەراعی)',
      ar: 'Almarai (المراعي)',
      en: 'Almarai',
    },
    stack: "'Almarai', 'Vazirmatn', sans-serif",
    headingStack: "'Almarai', 'Vazirmatn', sans-serif",
  },
  {
    id: 'sans',
    labels: {
      ckb: 'Noto Sans (سادە و ڕوون)',
      badini: 'Noto Sans (سادە و رۆهن)',
      ar: 'Noto Sans (واضح)',
      en: 'Noto Sans Arabic',
    },
    stack: "'Noto Sans Arabic', 'Vazirmatn', sans-serif",
    headingStack: "'Noto Sans Arabic', 'Vazirmatn', sans-serif",
  },
];

export interface UploadedFontEntry {
  id: string;
  name: string;
  fontFamily: string;
  dataUrl: string;
  format: string;
}

const CUSTOM_FONTS_STORAGE_KEY = 'zend_custom_fonts_v1';
const CUSTOM_FONTS_STYLE_ID = 'zend-custom-fonts-style';
export const CUSTOM_FONTS_EVENT = 'zend-custom-fonts-updated';

export function loadUploadedFonts(): UploadedFontEntry[] {
  try {
    const raw = localStorage.getItem(CUSTOM_FONTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as UploadedFontEntry[];
    return Array.isArray(parsed)
      ? parsed.filter((f) => Boolean(f && f.id && f.fontFamily && f.dataUrl))
      : [];
  } catch {
    return [];
  }
}

function saveUploadedFonts(list: UploadedFontEntry[]): void {
  localStorage.setItem(CUSTOM_FONTS_STORAGE_KEY, JSON.stringify(list));
}

function detectFontFormat(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.woff2')) return 'woff2';
  if (lower.endsWith('.woff')) return 'woff';
  if (lower.endsWith('.otf')) return 'opentype';
  return 'truetype';
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function buildFontFaceRulesForEntry(entry: UploadedFontEntry): string {
  const familyNames = new Set<string>([entry.fontFamily]);
  if (/parwarda/i.test(entry.name) || /parwarda/i.test(entry.fontFamily)) {
    familyNames.add('PARWARDA 2026');
    familyNames.add('PARWARDA-2026');
    familyNames.add('Parwarda 2026');
  }
  if (/calibri/i.test(entry.name) || /calibri/i.test(entry.fontFamily)) {
    familyNames.add('Calibri');
  }

  const fmt = entry.format || 'truetype';
  return Array.from(familyNames)
    .map(
      (fam) =>
        `@font-face { font-family: '${fam.replace(/'/g, "\\'")}'; src: url('${entry.dataUrl}') format('${fmt}'); font-display: swap; }`
    )
    .join('\n');
}

export function getUploadedFontsCss(): string {
  const entries = loadUploadedFonts();
  if (entries.length === 0) return '';
  return entries.map(buildFontFaceRulesForEntry).join('\n');
}

export function syncUploadedFontsStyleTag(): void {
  if (typeof document === 'undefined') return;
  const css = getUploadedFontsCss();
  let styleEl = document.getElementById(CUSTOM_FONTS_STYLE_ID) as HTMLStyleElement | null;
  if (!css) {
    if (styleEl) styleEl.remove();
    return;
  }
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = CUSTOM_FONTS_STYLE_ID;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = css;
}

export async function addUploadedFont(file: File): Promise<UploadedFontEntry> {
  const dataUrl = await readFileAsDataUrl(file);
  const cleanName = file.name.replace(/\.(ttf|otf|woff2?|TTF|OTF|WOFF2?)$/, '').trim() || 'Kurdish Font';
  const id = `uf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const entry: UploadedFontEntry = {
    id,
    name: cleanName,
    fontFamily: `Custom_${cleanName.replace(/[^a-zA-Z0-9\u0600-\u06FF_-]+/g, '_')}_${id.slice(-4)}`,
    dataUrl,
    format: detectFontFormat(file.name),
  };

  const existing = loadUploadedFonts();
  const next = [...existing, entry];
  saveUploadedFonts(next);
  syncUploadedFontsStyleTag();

  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.load(`14px "${entry.fontFamily}"`);
    } catch {
      // Ignore individual load hint failure
    }
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(CUSTOM_FONTS_EVENT));
  }
  return entry;
}

export function removeUploadedFont(id: string): UploadedFontEntry[] {
  const next = loadUploadedFonts().filter((f) => f.id !== id);
  saveUploadedFonts(next);
  syncUploadedFontsStyleTag();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(CUSTOM_FONTS_EVENT));
  }
  return next;
}

export function resolveFontStacks(
  fontId?: string,
  lang: AppLanguage = 'ckb'
): { bodyFont: string; headingFont: string } {
  syncUploadedFontsStyleTag();

  if (fontId && fontId.startsWith('custom:')) {
    const customId = fontId.slice('custom:'.length);
    const found = loadUploadedFonts().find((f) => f.id === customId);
    if (found) {
      const stack = `'${found.fontFamily}', 'Vazirmatn', 'Noto Sans Arabic', sans-serif`;
      return { bodyFont: stack, headingFont: stack };
    }
  }

  const preset = BUILT_IN_FONT_PRESETS.find((p) => p.id === fontId);
  if (preset) {
    return {
      bodyFont: preset.stack,
      headingFont: preset.headingStack,
    };
  }

  if (lang === 'en') {
    return {
      bodyFont: "'Calibri', 'Carlito', 'Vazirmatn', system-ui, sans-serif",
      headingFont: "'Calibri', 'Carlito', 'Vazirmatn', system-ui, sans-serif",
    };
  }

  return {
    bodyFont: "'Vazirmatn', 'Noto Sans Arabic', 'Noto Naskh Arabic', sans-serif",
    headingFont: "'Vazirmatn', 'Noto Sans Arabic', 'Noto Naskh Arabic', sans-serif",
  };
}
