// Compact tuple from fullMushaf.json: [ayahNumberInSurah, uthmaniText, mushafPage1to604, juz1to30, hizbQuarter1to240, hasSajda0or1]
export type RawMushafAyahTuple = [number, string, number, number, number, number];

export interface MushafSurah {
  n: number;
  ar: string;
  en: string;
  rev: string;
  cnt: number;
  pg: number;
  jz: number;
  hz: number;
  a: RawMushafAyahTuple[];
}

export interface FullMushafPayload {
  surahs: MushafSurah[];
}

export interface MushafAyahEntry {
  surahNumber: number;
  surahName: string;
  surahRev: string;
  surahAyahCount: number;
  ayahNumber: number;
  text: string;
  normText: string;
  page: number;
  juz: number;
  hizb: number;
  hizbQuarter: number;
  sajda: boolean;
  isSurahStart: boolean;
}

export interface MushafPageModel {
  pageNumber: number; // 1..604
  juz: number;
  hizb: number;
  primarySurahName: string;
  primarySurahNumber: number;
  ayahs: MushafAyahEntry[];
}

export interface JuzIndexEntry {
  juz: number;
  startPage: number;
  firstSurahName: string;
  firstAyahNum: number;
  firstSnippet: string;
  surahNumbers: number[];
}

export interface HizbIndexEntry {
  hizb: number;
  juz: number;
  startPage: number;
  firstSurahName: string;
  firstAyahNum: number;
  firstSnippet: string;
}

export interface BuiltMushafIndex {
  surahs: MushafSurah[];
  pages: MushafPageModel[]; // length 604 (index 0 -> page 1)
  juzList: JuzIndexEntry[]; // length 30
  hizbList: HizbIndexEntry[]; // length 60
  flatAyahs: MushafAyahEntry[];
  surahNormMap: Map<number, string>;
}

/**
 * Normalizes Uthmani & modern Arabic text so partial words, missing hamzas,
 * dagger alifs, or diacritics match seamlessly during autocomplete & full-text search!
 */
export function normalizeArabicSearch(input: string): string {
  return input
    // Replace Uthmani dagger alif (ٰ) with regular alif when users type modern spelling (الرحمن / هذا / إله)
    .replace(/\u0670/g, '')
    // Strip all harakat, sukun, shadda, maddah, waqf marks, tatweel
    .replace(/[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED\u0640\u06E5\u06E6]/g, '')
    // Normalize alif variants (ٱ أ إ آ) -> ا
    .replace(/[ٱأإآ]/g, 'ا')
    // Normalize alif maqsura -> ي and ta marbuta -> ه
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[﴿﴾«».,،؛:!؟]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Also builds an alternative spelling where Uthmani dagger alif (ٰ) becomes 'ا'
 * so both "الرحمن" and "الرحمان" / "العالمين" / "الصلاة" / "الصلوة" match!
 */
export function normalizeArabicSearchExpandedAlif(input: string): string {
  return normalizeArabicSearch(
    input
      .replace(/صلوٰة/g, 'صلاة')
      .replace(/زكوٰة/g, 'زكاة')
      .replace(/حيوٰة/g, 'حياة')
      .replace(/\u0670/g, 'ا')
  );
}

let cachedMushafPromise: Promise<BuiltMushafIndex> | null = null;

export function loadFullMushafIndex(): Promise<BuiltMushafIndex> {
  if (cachedMushafPromise) return cachedMushafPromise;

  cachedMushafPromise = fetch('/data/fullMushaf.json')
    .then((r) => {
      if (!r.ok) throw new Error(`Failed to load fullMushaf.json (${r.status})`);
      return r.json() as Promise<FullMushafPayload>;
    })
    .then((payload) => {
      const pageBuckets: MushafAyahEntry[][] = Array.from({ length: 604 }, () => []);
      const flatAyahs: MushafAyahEntry[] = [];
      const surahNormMap = new Map<number, string>();
      const juzMap = new Map<number, JuzIndexEntry>();
      const hizbMap = new Map<number, HizbIndexEntry>();

      for (const s of payload.surahs) {
        const cleanSurahName = `${normalizeArabicSearch(s.ar)} ${normalizeArabicSearch(
          s.ar.replace(/^سُورَةُ\s+/, '')
        )} ${s.en.toLowerCase()}`;
        surahNormMap.set(s.n, cleanSurahName);

        for (const tuple of s.a) {
          const [ayahNum, text, page, juz, hizbQuarter, sajdaNum] = tuple;
          const hizb = Math.floor((hizbQuarter - 1) / 4) + 1;
          const normA = normalizeArabicSearch(text);
          const normB = normalizeArabicSearchExpandedAlif(text);

          const entry: MushafAyahEntry = {
            surahNumber: s.n,
            surahName: s.ar,
            surahRev: s.rev,
            surahAyahCount: s.cnt,
            ayahNumber: ayahNum,
            text,
            normText: normA === normB ? normA : `${normA} | ${normB}`,
            page,
            juz,
            hizb,
            hizbQuarter,
            sajda: sajdaNum === 1,
            isSurahStart: ayahNum === 1,
          };

          flatAyahs.push(entry);
          if (page >= 1 && page <= 604) {
            pageBuckets[page - 1].push(entry);
          }

          if (!juzMap.has(juz)) {
            juzMap.set(juz, {
              juz,
              startPage: page,
              firstSurahName: s.ar,
              firstAyahNum: ayahNum,
              firstSnippet: text.split(/\s+/).slice(0, 7).join(' '),
              surahNumbers: [s.n],
            });
          } else {
            const jEntry = juzMap.get(juz)!;
            if (!jEntry.surahNumbers.includes(s.n)) {
              jEntry.surahNumbers.push(s.n);
            }
          }

          if (!hizbMap.has(hizb)) {
            hizbMap.set(hizb, {
              hizb,
              juz,
              startPage: page,
              firstSurahName: s.ar,
              firstAyahNum: ayahNum,
              firstSnippet: text.split(/\s+/).slice(0, 7).join(' '),
            });
          }
        }
      }

      const pages: MushafPageModel[] = pageBuckets.map((ayahs, i) => {
        const first = ayahs[0];
        return {
          pageNumber: i + 1,
          juz: first ? first.juz : 1,
          hizb: first ? first.hizb : 1,
          primarySurahName: first ? first.surahName : 'سُورَةُ ٱلْفَاتِحَةِ',
          primarySurahNumber: first ? first.surahNumber : 1,
          ayahs,
        };
      });

      const juzList = Array.from(juzMap.values()).sort((a, b) => a.juz - b.juz);
      const hizbList = Array.from(hizbMap.values()).sort((a, b) => a.hizb - b.hizb);

      return {
        surahs: payload.surahs,
        pages,
        juzList,
        hizbList,
        flatAyahs,
        surahNormMap,
      };
    });

  return cachedMushafPromise;
}

export interface QuranSearchResult {
  Surahs: MushafSurah[];
  Ayahs: MushafAyahEntry[];
  wordCompletions: string[];
}

/**
 * Instant autocomplete & search across all 114 Surahs and 6,236 Ayahs:
 * - Matches Surah names ("البقرة", "يس", "الكهف", "36")
 * - Matches Surah:Ayah ("2:255" or "البقرة 255")
 * - Matches any partial word or phrase inside any Ayah ("الله لا اله الا هو", "رب الفلق", "يشفين")
 * - Generates smart word completions from matched verses!
 */
export function searchFullMushaf(
  index: BuiltMushafIndex,
  rawQuery: string,
  maxAyahs = 45
): QuranSearchResult {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return { Surahs: [], Ayahs: [], wordCompletions: [] };
  }

  // Check numeric Surah:Ayah pattern (e.g., "2:255" or "٢:٢٥٥")
  const westernized = trimmed.replace(/[٠-٩]/g, (d) =>
    String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  );
  const refMatch = westernized.match(/^(\d{1,3})\s*[:：/-\s]\s*(\d{1,3})$/);
  if (refMatch) {
    const sNum = Number(refMatch[1]);
    const aNum = Number(refMatch[2]);
    const foundSurah = index.surahs.find((s) => s.n === sNum);
    const foundAyah = index.flatAyahs.find(
      (a) => a.surahNumber === sNum && a.ayahNumber === aNum
    );
    return {
      Surahs: foundSurah ? [foundSurah] : [],
      Ayahs: foundAyah ? [foundAyah] : [],
      wordCompletions: [],
    };
  }

  const qNorm = normalizeArabicSearch(trimmed);
  if (!qNorm) {
    return { Surahs: [], Ayahs: [], wordCompletions: [] };
  }

  // 1. Match Surahs by name or number
  const matchedSurahs: MushafSurah[] = [];
  const pureNum = /^\d{1,3}$/.test(westernized) ? Number(westernized) : -1;
  for (const s of index.surahs) {
    const sNorm = index.surahNormMap.get(s.n) || '';
    if (s.n === pureNum || sNorm.includes(qNorm)) {
      matchedSurahs.push(s);
    }
  }

  // 2. Match Ayahs (phrase match first, then multi-token match)
  const qTokens = qNorm.split(' ').filter(Boolean);
  const lastToken = qTokens[qTokens.length - 1] || '';
  const exactPhraseAyahs: MushafAyahEntry[] = [];
  const tokenMatchAyahs: MushafAyahEntry[] = [];
  const completionCounts = new Map<string, number>();

  for (const a of index.flatAyahs) {
    if (a.normText.includes(qNorm)) {
      if (exactPhraseAyahs.length < maxAyahs) {
        exactPhraseAyahs.push(a);
      }
      // Collect autocomplete next-word / word-completion suggestions
      if (lastToken.length >= 2 && completionCounts.size < 14) {
        const origWords = a.text.split(/\s+/);
        for (let i = 0; i < origWords.length; i++) {
          const wNorm = normalizeArabicSearch(origWords[i]);
          if (wNorm.startsWith(lastToken) && wNorm.length > lastToken.length) {
            const cleanOrig = origWords[i].replace(/[ۖۗۚۛۜ]/g, '');
            completionCounts.set(cleanOrig, (completionCounts.get(cleanOrig) || 0) + 1);
          } else if (wNorm === lastToken && origWords[i + 1]) {
            const phrase2 = `${origWords[i]} ${origWords[i + 1]}`.replace(/[ۖۗۚۛۜ]/g, '');
            completionCounts.set(phrase2, (completionCounts.get(phrase2) || 0) + 1);
          }
        }
      }
    } else if (
      qTokens.length > 1 &&
      exactPhraseAyahs.length + tokenMatchAyahs.length < maxAyahs &&
      qTokens.every((tk) => a.normText.includes(tk))
    ) {
      tokenMatchAyahs.push(a);
    }
  }

  const combinedAyahs = [...exactPhraseAyahs, ...tokenMatchAyahs].slice(0, maxAyahs);
  const wordCompletions = Array.from(completionCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([w]) => w);

  return {
    Surahs: matchedSurahs.slice(0, 12),
    Ayahs: combinedAyahs,
    wordCompletions,
  };
}
