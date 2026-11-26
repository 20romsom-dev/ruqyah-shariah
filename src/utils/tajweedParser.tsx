import React from 'react';

export type TajweedRule =
  | 'madd'
  | 'ghunnah'
  | 'qalqalah'
  | 'ikhfa'
  | 'tafkhim'
  | 'waqf'
  | 'plain';

export interface TajweedSegment {
  text: string;
  rule: TajweedRule;
}

const DIACRITICS_RANGE = '\u064B-\u065F\u0670\u06D6-\u06ED\u06E5\u06E6';
const CLUSTER_REGEX = new RegExp(`[^${DIACRITICS_RANGE}][${DIACRITICS_RANGE}]*`, 'g');

const QALQALAH_LETTERS = new Set(['ق', 'ط', 'ب', 'ج', 'د']);
const TAFKHIM_LETTERS = new Set(['خ', 'ص', 'ض', 'غ', 'ط', 'ق', 'ظ']);
const WAQF_MARKS = /[ۖۗۚۛۜ۞۩]/;
const TANWEEN_OR_SUKUN_NUN_MEEM = /[\u064B\u064C\u064D\u06E2\u06ED]/;

/**
 * Splits a single Uthmani Quranic word into character+diacritic grapheme clusters
 * and tags authentic Tajweed color rules without breaking Arabic ligatures!
 */
export function parseWordTajweed(word: string): TajweedSegment[] {
  if (WAQF_MARKS.test(word) && word.length <= 2) {
    return [{ text: word, rule: 'waqf' }];
  }

  const clusters = word.match(CLUSTER_REGEX);
  if (!clusters || clusters.length === 0) {
    return [{ text: word, rule: 'plain' }];
  }

  const raw: TajweedSegment[] = [];

  for (let i = 0; i < clusters.length; i++) {
    const cl = clusters[i];
    const base = cl[0];
    let rule: TajweedRule = 'plain';

    // 1. Waqf / Sajda marks
    if (WAQF_MARKS.test(cl)) {
      rule = 'waqf';
    }
    // 2. Madd Lazim / Wajib / Munfasil (Maddah sign ٓ U+0653 or dagger alif ٰ U+0670 or آ)
    else if (cl.includes('\u0653') || base === 'آ' || cl.includes('\u0670')) {
      rule = 'madd';
    }
    // 3. Ghunnah (شدة على النون أو الميم: نّ / مّ)
    else if ((base === 'ن' || base === 'م') && cl.includes('\u0651')) {
      rule = 'ghunnah';
    }
    // 4. Iqlab / Ikhfa / Tanween nasalization (نْ أو تنوين أو علامة إقلاب ۢ / ۭ)
    else if (
      cl.includes('\u06E2') ||
      cl.includes('\u06ED') ||
      ((base === 'ن' || base === 'م') && (cl.includes('\u0652') || !/[\u064E\u064F\u0650]/.test(cl) && i < clusters.length - 1)) ||
      TANWEEN_OR_SUKUN_NUN_MEEM.test(cl)
    ) {
      rule = 'ikhfa';
    }
    // 5. Qalqalah (قطب جد ساكنة ْ أوْ ۡ)
    else if (
      QALQALAH_LETTERS.has(base) &&
      (cl.includes('\u0652') || cl.includes('\u06E1'))
    ) {
      rule = 'qalqalah';
    }
    // 6. Tafkhim / Isti'la letters (خص ضغط قظ)
    else if (TAFKHIM_LETTERS.has(base)) {
      rule = 'tafkhim';
    }

    const prev = raw[raw.length - 1];
    if (prev && prev.rule === rule) {
      prev.text += cl;
    } else {
      raw.push({ text: cl, rule });
    }
  }

  return raw;
}

export const TajweedWordContent: React.FC<{ word: string; enabled: boolean }> = React.memo(
  ({ word, enabled }) => {
    if (!enabled) return <>{word}</>;
    const segs = parseWordTajweed(word);
    if (segs.length === 1 && segs[0].rule === 'plain') {
      return <>{word}</>;
    }
    return (
      <>
        {segs.map((s, idx) =>
          s.rule === 'plain' ? (
            <React.Fragment key={idx}>{s.text}</React.Fragment>
          ) : (
            <span key={idx} className={`tj-${s.rule}`}>
              {s.text}
            </span>
          )
        )}
      </>
    );
  }
);
