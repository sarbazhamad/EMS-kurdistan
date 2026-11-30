const KURDISH_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toKurdishDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => KURDISH_DIGITS[Number(digit)] ?? digit);
}

export function fromKurdishDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, (ch) => {
    const code = ch.charCodeAt(0);
    if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660);
    if (code >= 0x06f0 && code <= 0x06f9) return String(code - 0x06f0);
    return ch;
  });
}

export const KURDISH_WEEKDAYS = [
  'یەکشەممە',
  'دووشەممە',
  'سێشەممە',
  'چوارشەممە',
  'پێنجشەممە',
  'شەممە',
];

export function getLoadTypeLabel(loadType: 'normal' | 'reduced' | 'custom' | 'exempt'): string {
  switch (loadType) {
    case 'normal':
      return 'ئاسایی';
    case 'reduced':
      return 'کەمکراوە (نیوە)';
    case 'custom':
      return 'سنووردار';
    case 'exempt':
      return 'بەخشراو';
  }
}
