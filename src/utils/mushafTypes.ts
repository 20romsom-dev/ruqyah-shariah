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
  headerSurahLabel: string;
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
    // Replace Uthmani dagger alif (ٰ) with empty when users type modern spelling (الرحمن / هذا / إله)
    .replace(/\u0670/g, '')
    // Strip all harakat, sukun, shadda, maddah, waqf marks, tatweel, Uthmani high/low symbols
    .replace(/[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED\u0640\u06E1\u06E5\u06E6\ufeff]/g, '')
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

const BISMILLAH_PREFIX = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

function stripEmbeddedBismillah(surahNum: number, ayahNum: number, rawText: string): string {
  const clean = rawText.replace(/^\ufeff/, '').trim();
  if (surahNum !== 1 && surahNum !== 9 && ayahNum === 1 && clean.startsWith(BISMILLAH_PREFIX)) {
    return clean.slice(BISMILLAH_PREFIX.length).trim();
  }
  return clean;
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
          const [ayahNum, rawText, page, juz, hizbQuarter, sajdaNum] = tuple;
          const text = stripEmbeddedBismillah(s.n, ayahNum, rawText);
          const hizb = Math.floor((hizbQuarter - 1) / 4) + 1;
          const normA = normalizeArabicSearch(text);
          const normB = normalizeArabicSearchExpandedAlif(text);

          const entry: MushafAyahEntry = {
            surahNumber: s.n,
            surahName: s.ar,
            surahRev: s.rev === 'M' || s.rev === 'Meccan' || s.rev === 'مكية' ? 'مَكِّيَّة' : 'مَدَنِيَّة',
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
        const last = ayahs[ayahs.length - 1];
        // Collect unique surahs appearing on this page in exact reading order
        const uniqueSurahs: { num: number; name: string; startsOnPage: boolean }[] = [];
        for (const a of ayahs) {
          const existing = uniqueSurahs.find((u) => u.num === a.surahNumber);
          if (!existing) {
            uniqueSurahs.push({
              num: a.surahNumber,
              name: a.surahName,
              startsOnPage: a.isSurahStart,
            });
          } else if (a.isSurahStart) {
            existing.startsOnPage = true;
          }
        }

        // Authentic Medina Mushaf convention:
        // If a new Surah starts on this page (e.g., Surah Al-Kahf starting on page 293 after the closing verses of Al-Isra),
        // the newly started Surah is the primary surah of the page, and the header clearly reflects all surahs on the page!
        const startedHere = uniqueSurahs.find((u) => u.startsOnPage);
        const primary = startedHere || uniqueSurahs[uniqueSurahs.length - 1] || {
          num: 1,
          name: 'سُورَةُ ٱلْفَاتِحَةِ',
        };

        let headerSurahLabel = primary.name;
        if (uniqueSurahs.length === 2) {
          const shortNames = uniqueSurahs.map((u) => u.name.replace(/^سُورَةُ\s+/, ''));
          headerSurahLabel = `سُورَةُ ${shortNames[0]} • ${shortNames[1]}`;
        } else if (uniqueSurahs.length >= 3) {
          const shortNames = uniqueSurahs.map((u) => u.name.replace(/^سُورَةُ\s+/, ''));
          headerSurahLabel = shortNames.join(' • ');
        }

        return {
          pageNumber: i + 1,
          juz: last ? last.juz : first ? first.juz : 1,
          hizb: last ? last.hizb : first ? first.hizb : 1,
          primarySurahName: primary.name,
          headerSurahLabel,
          primarySurahNumber: primary.num,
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

export function searchFullMushaf(
  index: BuiltMushafIndex,
  rawQuery: string,
  maxAyahs = 45
): QuranSearchResult {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return { Surahs: [], Ayahs: [], wordCompletions: [] };
  }

  const westernized = trimmed.replace(/[٠-٩]/g, (d) =>
    String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  );

  // 1. Numeric Surah:Ayah pattern (e.g., "2:255" or "18:10")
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

  // 2. Named Surah + Ayah Number pattern (e.g., "الكهف 10", "سورة البقرة 255", "يس 9")
  const namedRefMatch = westernized.match(/^([^\d:：/-]+?)\s*[:：/-\s]\s*(\d{1,3})$/);
  if (namedRefMatch) {
    const namePart = normalizeArabicSearch(namedRefMatch[1]).replace(/^سوره\s+/, '').trim();
    const aNum = Number(namedRefMatch[2]);
    if (namePart.length >= 2) {
      const foundSurah = index.surahs.find((s) => {
        const bare = normalizeArabicSearch(s.ar.replace(/^سُورَةُ\s+/, ''));
        return bare === namePart || bare.includes(namePart);
      });
      if (foundSurah) {
        const foundAyah = index.flatAyahs.find(
          (a) => a.surahNumber === foundSurah.n && a.ayahNumber === aNum
        );
        return {
          Surahs: [foundSurah],
          Ayahs: foundAyah ? [foundAyah] : [],
          wordCompletions: [],
        };
      }
    }
  }

  const qNorm = normalizeArabicSearch(trimmed);
  if (!qNorm) {
    return { Surahs: [], Ayahs: [], wordCompletions: [] };
  }

  // Strip optional leading "سورة" when matching surahs so "سورة الكهف" and "الكهف" rank exact surah #1!
  const qSurahProbe = qNorm.replace(/^سوره\s+/, '').trim();

  const matchedSurahs: MushafSurah[] = [];
  const pureNum = /^\d{1,3}$/.test(westernized) ? Number(westernized) : -1;
  for (const s of index.surahs) {
    const bareNorm = normalizeArabicSearch(s.ar.replace(/^سُورَةُ\s+/, ''));
    const sNorm = index.surahNormMap.get(s.n) || '';
    if (s.n === pureNum || bareNorm === qSurahProbe || sNorm.includes(qNorm) || bareNorm.includes(qSurahProbe)) {
      matchedSurahs.push(s);
    }
  }
  // Sort exact bare surah match first
  matchedSurahs.sort((a, b) => {
    const aBare = normalizeArabicSearch(a.ar.replace(/^سُورَةُ\s+/, ''));
    const bBare = normalizeArabicSearch(b.ar.replace(/^سُورَةُ\s+/, ''));
    const aExact = aBare === qSurahProbe || a.n === pureNum ? 0 : 1;
    const bExact = bBare === qSurahProbe || b.n === pureNum ? 0 : 1;
    return aExact - bExact || a.n - b.n;
  });

  // 3. Match Ayahs (phrase match first, then multi-token match)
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
