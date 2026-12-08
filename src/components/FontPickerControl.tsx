import React, { useEffect, useRef, useState } from 'react';
import { Type, Upload, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { AppLanguage } from '../i18n/types';
import {
  addUploadedFont,
  BUILT_IN_FONT_PRESETS,
  CUSTOM_FONTS_EVENT,
  loadUploadedFonts,
  removeUploadedFont,
  SheetFontFamily,
  syncUploadedFontsStyleTag,
  UploadedFontEntry,
} from '../utils/fontRegistry';

interface FontPickerControlProps {
  value?: SheetFontFamily;
  onChange: (fontId: SheetFontFamily) => void;
  variant?: 'compact' | 'grid';
  label?: string;
}

const FONT_PICKER_COPY: Record<
  AppLanguage,
  {
    defaultLabel: string;
    sampleWord: string;
    uploadBtn: string;
    uploadHint: string;
    uploadedGroupLabel: string;
    removeCustom: string;
    uploadError: string;
  }
> = {
  ckb: {
    defaultLabel: 'فۆنتی چاپ و هەڵگرتن:',
    sampleWord: 'تاقیکردنەوە و چاودێری',
    uploadBtn: 'بارکردنی فۆنتی تر (.ttf)',
    uploadHint: 'دەتوانیت فۆنتی PARWARDA-2026.ttf یان هەر فۆنتێکی کوردی باربکەیت',
    uploadedGroupLabel: 'فۆنتە بارکراوەکان',
    removeCustom: 'سڕینەوەی فۆنت',
    uploadError: 'نەتوانرا فایلی فۆنتەکە باربکرێت (دڵنیابە قەبارەی زۆر گەورە نییە).',
  },
  badini: {
    defaultLabel: 'فۆنتێ چاپ و پاراستنێ:',
    sampleWord: 'ئەزموون و چاڤدێری',
    uploadBtn: 'بارکرنا فۆنتێ دی (.ttf)',
    uploadHint: 'دشێی فۆنتێ PARWARDA-2026.ttf یان هەر فۆنتەکێ کوردی باربکەی',
    uploadedGroupLabel: 'فۆنتێن بارکری',
    removeCustom: 'ژێبرنا فۆنتی',
    uploadError: 'نەشیا فایلێ فۆنتی بهێتە بارکرن (پشتڕاستبە قەبارە گەلەک مەزن نینە).',
  },
  ar: {
    defaultLabel: 'خط الطباعة والحفظ:',
    sampleWord: 'الامتحانات والمراقبة',
    uploadBtn: 'رفع خط آخر (.ttf)',
    uploadHint: 'يمكنك رفع ملف PARWARDA-2026.ttf أو أي خط عربي/كردي آخر',
    uploadedGroupLabel: 'الخطوط المرفوعة',
    removeCustom: 'حذف الخط',
    uploadError: 'تعذر تحميل ملف الخط (تأكد من أن حجم الملف مناسب).',
  },
  en: {
    defaultLabel: 'Print & Export Font:',
    sampleWord: 'Exams & Proctoring',
    uploadBtn: 'Upload Font (.ttf)',
    uploadHint: 'Optionally upload PARWARDA-2026.ttf or any custom Kurdish font file',
    uploadedGroupLabel: 'Uploaded Fonts',
    removeCustom: 'Remove font',
    uploadError: 'Failed to load font file (check size or file format).',
  },
};

export const FontPickerControl: React.FC<FontPickerControlProps> = ({
  value = 'vazirmatn',
  onChange,
  variant = 'grid',
  label,
}) => {
  const { lang } = useLanguage();
  const copy = FONT_PICKER_COPY[lang];
  const [uploadedFonts, setUploadedFonts] = useState<UploadedFontEntry[]>(() => {
    syncUploadedFontsStyleTag();
    return loadUploadedFonts();
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const refresh = () => {
      syncUploadedFontsStyleTag();
      setUploadedFonts(loadUploadedFonts());
    };
    window.addEventListener(CUSTOM_FONTS_EVENT, refresh);
    return () => window.removeEventListener(CUSTOM_FONTS_EVENT, refresh);
  }, []);

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    try {
      const entry = await addUploadedFont(file);
      onChange(`custom:${entry.id}`);
    } catch {
      setErrorMsg(copy.uploadError);
    }
  };

  const handleRemoveUploaded = (id: string) => {
    removeUploadedFont(id);
    if (value === `custom:${id}`) {
      onChange('vazirmatn');
    }
  };

  const activeCustom =
    value.startsWith('custom:')
      ? uploadedFonts.find((f) => f.id === value.slice('custom:'.length))
      : undefined;

  if (variant === 'compact') {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
          <Type className="h-3.5 w-3.5 text-indigo-600" />
          <span>{label ?? copy.defaultLabel}</span>
        </span>

        <select
          value={value}
          onChange={(e) => onChange(e.target.value as SheetFontFamily)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none cursor-pointer max-w-[230px]"
        >
          {BUILT_IN_FONT_PRESETS.map((preset) => (
            <option
              key={preset.id}
              value={preset.id}
              style={{ fontFamily: preset.stack }}
            >
              {preset.labels[lang]}
            </option>
          ))}
          {uploadedFonts.length > 0 && (
            <optgroup label={copy.uploadedGroupLabel}>
              {uploadedFonts.map((uf) => (
                <option
                  key={uf.id}
                  value={`custom:${uf.id}`}
                  style={{ fontFamily: `'${uf.fontFamily}', sans-serif` }}
                >
                  {uf.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>

        {activeCustom && (
          <button
            type="button"
            onClick={() => handleRemoveUploaded(activeCustom.id)}
            title={copy.removeCustom}
            className="rounded-md border border-rose-200 bg-rose-50 p-1 text-rose-600 hover:bg-rose-100 cursor-pointer"
          >
            <X className="h-3 w-3" />
          </button>
        )}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title={copy.uploadHint}
          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-800 hover:bg-indigo-100 cursor-pointer whitespace-nowrap"
        >
          <Upload className="h-3 w-3" />
          <span>{copy.uploadBtn}</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".ttf,.otf,.woff,.woff2"
          onChange={handleFileSelected}
          className="hidden"
        />

        {errorMsg && <span className="text-[11px] font-medium text-rose-600">{errorMsg}</span>}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <Type className="h-3.5 w-3.5 text-indigo-600" />
          <span>{label ?? copy.defaultLabel}</span>
        </label>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title={copy.uploadHint}
          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-800 hover:bg-indigo-100 cursor-pointer"
        >
          <Upload className="h-3 w-3" />
          <span>{copy.uploadBtn}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".ttf,.otf,.woff,.woff2"
          onChange={handleFileSelected}
          className="hidden"
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {BUILT_IN_FONT_PRESETS.map((preset) => {
          const active = value === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChange(preset.id)}
              className={`flex flex-col items-start rounded-lg border px-2.5 py-2 text-start transition-colors cursor-pointer ${
                active
                  ? 'border-indigo-600 bg-gradient-to-l from-indigo-600 to-purple-600 text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/70'
              }`}
            >
              <span className="text-[11px] font-bold leading-tight truncate w-full">
                {preset.labels[lang]}
              </span>
              <span
                className={`mt-1 text-xs leading-tight truncate w-full ${
                  active ? 'text-amber-200' : 'text-slate-500'
                }`}
                style={{ fontFamily: preset.stack }}
              >
                {copy.sampleWord}
              </span>
            </button>
          );
        })}
      </div>

      {uploadedFonts.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <div className="text-[11px] font-semibold text-slate-600">{copy.uploadedGroupLabel}</div>
          <div className="flex flex-wrap gap-1.5">
            {uploadedFonts.map((uf) => {
              const fontId = `custom:${uf.id}` as SheetFontFamily;
              const active = value === fontId;
              return (
                <div
                  key={uf.id}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                    active
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onChange(fontId)}
                    style={{ fontFamily: `'${uf.fontFamily}', sans-serif` }}
                    className="cursor-pointer"
                  >
                    {uf.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveUploaded(uf.id)}
                    title={copy.removeCustom}
                    className={`cursor-pointer ${
                      active ? 'text-indigo-200 hover:text-white' : 'text-slate-400 hover:text-rose-600'
                    }`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {errorMsg && <p className="text-[11px] font-medium text-rose-600">{errorMsg}</p>}
      <p className="text-[11px] text-slate-500">{copy.uploadHint}</p>
    </div>
  );
};
