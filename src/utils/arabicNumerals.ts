const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(num: number | string): string {
  return String(num).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)]);
}

export function formatRepetitionLabel(count: number, unit: 'مرات' | 'يوماً' = 'مرات'): string {
  const ar = toArabicDigits(count);
  if (unit === 'يوماً') {
    if (count === 1) return 'يوم واحد';
    if (count === 2) return 'يومان';
    if (count >= 3 && count <= 10) return `${ar} أيام`;
    return `${ar} يوماً`;
  }
  if (count === 1) return 'مرة واحدة';
  if (count === 2) return 'مرتان';
  if (count >= 3 && count <= 10) return `${ar} مرات`;
  return `${ar} مرة`;
}
