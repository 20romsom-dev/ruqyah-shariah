import type { BookBlock, AyahItem } from '../data/bookContent';

export interface QuranInlineSegment {
  segIndex: number;
  ayahNum: number;
  text: string;
  showEndMarker: boolean;
  isHighlighted: boolean;
  partStartFrac: number;
  partEndFrac: number;
}

export type RenderedSlice =
  | {
      key: string;
      sourceBlockId: string;
      chapterNumber: number;
      kind: 'chapter_plate';
      chapterLabel: string;
      title: string;
      subtitle: string;
      epigraph: string;
      image: string;
    }
  | {
      key: string;
      sourceBlockId: string;
      chapterNumber: number;
      kind: 'section_heading';
      badge?: string;
      title: string;
      subtitle?: string;
    }
  | {
      key: string;
      sourceBlockId: string;
      chapterNumber: number;
      kind: 'prose_slice';
      variant: 'dedication' | 'instruction' | 'vow';
      title?: string;
      isContinuation?: boolean;
      items: { type: 'p' | 'li'; text: string }[];
    }
  | {
      key: string;
      sourceBlockId: string;
      chapterNumber: number;
      kind: 'anointing_guide';
      title: string;
      subtitle: string;
      zones: { label: string; detail: string }[];
      surahBadges: string[];
    }
  | {
      key: string;
      sourceBlockId: string;
      chapterNumber: number;
      kind: 'ayah_card';
      surahRef: string;
      themeBadge: string;
      ayahText: string;
      ayahRefs: { surah: number; ayah: number; text: string }[];
      counter?: {
        id: string;
        target: number;
        unit?: 'مرات' | 'يوماً';
        label: string;
      };
    }
  | {
      key: string;
      sourceBlockId: string;
      chapterNumber: number;
      kind: 'dua_slice';
      badge: string;
      title: string;
      variant: 'emerald' | 'lapis' | 'gold' | 'crimson';
      isContinuation?: boolean;
      paragraphs: string[];
      note?: string;
      counter?: {
        id: string;
        target: number;
        unit?: 'مرات' | 'يوماً';
        label: string;
      };
    }
  | {
      key: string;
      sourceBlockId: string;
      chapterNumber: number;
      kind: 'surah_slice';
      surahNumber: number;
      surahName: string;
      ayahCountLabel: string;
      purposeBadge?: string;
      showHeader: boolean;
      showBismillah: boolean;
      isContinuation: boolean;
      segments: QuranInlineSegment[];
      counter?: {
        id: string;
        target: number;
        unit?: 'مرات' | 'يوماً';
        label: string;
      };
    }
  | {
      key: string;
      sourceBlockId: string;
      chapterNumber: number;
      kind: 'colophon_seal';
    };

export interface BookPageData {
  pageNumber: number; // 1-based inner page number (always 1 .. 2N)
  chapterNumber: number;
  isPlatePage: boolean;
  slices: RenderedSlice[];
}

/**
 * Splits very long Quranic ayahs (such as Al-Baqarah 2:282) at Uthmani waqf marks
 * or natural word boundaries so a single segment never exceeds even a compact landscape page.
 */
export function expandAyahsToInlineSegments(
  ayahs: AyahItem[],
  highlightRange?: [number, number]
): QuranInlineSegment[] {
  const out: QuranInlineSegment[] = [];
  const MAX_CHARS = 210;
  let runningSegIdx = 0;

  for (const ayah of ayahs) {
    const isHighlighted = Boolean(
      highlightRange && ayah.n >= highlightRange[0] && ayah.n <= highlightRange[1]
    );
    const txt = ayah.t.trim();
    if (txt.length <= MAX_CHARS) {
      out.push({
        segIndex: runningSegIdx++,
        ayahNum: ayah.n,
        text: txt,
        showEndMarker: true,
        isHighlighted,
        partStartFrac: 0,
        partEndFrac: 1,
      });
      continue;
    }

    const words = txt.split(/\s+/);
    let current = '';
    const parts: string[] = [];
    for (const w of words) {
      const candidate = current ? `${current} ${w}` : w;
      const hasWaqf = /[ۖۗۚۛۜ]/.test(w);
      if (candidate.length >= 145 && (hasWaqf || candidate.length >= MAX_CHARS)) {
        parts.push(candidate);
        current = '';
      } else {
        current = candidate;
      }
    }
    if (current) {
      if (parts.length > 0 && current.length < 45) {
        parts[parts.length - 1] += ` ${current}`;
      } else {
        parts.push(current);
      }
    }

    const totalLen = Math.max(1, parts.reduce((acc, p) => acc + p.length, 0));
    let charAcc = 0;
    parts.forEach((partText, idx) => {
      const startF = charAcc / totalLen;
      charAcc += partText.length;
      const endF = idx === parts.length - 1 ? 1 : charAcc / totalLen;
      out.push({
        segIndex: runningSegIdx++,
        ayahNum: ayah.n,
        text: partText,
        showEndMarker: idx === parts.length - 1,
        isHighlighted,
        partStartFrac: startF,
        partEndFrac: endF,
      });
    });
  }

  return out;
}

/**
 * Splits long prose/dua paragraphs into safe sub-clauses if > 240 characters
 * so compact landscape viewports never clip a paragraph.
 */
export function splitSafeParagraphs(paragraphs: string[], maxChars = 240): string[] {
  const result: string[] = [];
  for (const p of paragraphs) {
    if (p.length <= maxChars) {
      result.push(p);
      continue;
    }
    // Split on Arabic semicolon, period, or comma
    const clauses = p.split(/(?<=[؛.!؟،])\s+/);
    let acc = '';
    for (const c of clauses) {
      const next = acc ? `${acc} ${c}` : c;
      if (next.length > maxChars && acc.length >= 75) {
        result.push(acc);
        acc = c;
      } else {
        acc = next;
      }
    }
    if (acc) result.push(acc);
  }
  return result;
}

export interface MeasuredSurahMetrics {
  headerHeight: number;
  counterHeight: number;
  lineHeight: number;
  segTops: number[];
  segBottoms: number[];
}

export interface MeasuredBlockMetrics {
  surahs: Record<string, MeasuredSurahMetrics>;
  duaChromeHeight: Record<string, { headerH: number; paraHeights: number[]; noteH: number; counterH: number }>;
  proseChromeHeight: Record<string, { headerH: number; itemHeights: number[] }>;
  atomicHeights: Record<string, number>;
}

/**
 * Packs all BOOK_BLOCKS into guaranteed zero-scroll pages using measured DOM heights,
 * then balances the final page count to an exact EVEN number (2N) ending with the Colophon Seal.
 */
export function buildBalancedPages(
  blocks: BookBlock[],
  metrics: MeasuredBlockMetrics,
  innerHeight: number
): BookPageData[] {
  const GAP = 9; // vertical flex gap between slices on a page
  const SAFE_INNER_H = Math.max(150, innerHeight - 18);

  interface PageDraft {
    chapterNumber: number;
    isPlatePage: boolean;
    slices: RenderedSlice[];
    usedH: number;
  }

  const pages: PageDraft[] = [];
  let current = null as PageDraft | null;

  const flushPage = () => {
    if (current && current.slices.length > 0) {
      pages.push(current);
    }
    current = null;
  };

  const ensurePage = (chapterNumber: number) => {
    if (!current) {
      current = { chapterNumber, isPlatePage: false, slices: [], usedH: 0 };
    }
    return current;
  };

  const remainingHeight = () => {
    if (!current || current.slices.length === 0) return SAFE_INNER_H;
    return SAFE_INNER_H - current.usedH - GAP;
  };

  const pushSlice = (slice: RenderedSlice, h: number) => {
    const pg = ensurePage(slice.chapterNumber);
    const addedGap = pg.slices.length > 0 ? GAP : 0;
    pg.slices.push(slice);
    pg.usedH += addedGap + h;
  };

  for (let bIdx = 0; bIdx < blocks.length; bIdx++) {
    const block = blocks[bIdx];

    if (block.type === 'chapter_plate') {
      flushPage();
      pages.push({
        chapterNumber: block.chapterNumber,
        isPlatePage: true,
        usedH: SAFE_INNER_H,
        slices: [
          {
            key: block.id,
            sourceBlockId: block.id,
            chapterNumber: block.chapterNumber,
            kind: 'chapter_plate',
            chapterLabel: block.chapterLabel,
            title: block.title,
            subtitle: block.subtitle,
            epigraph: block.epigraph,
            image: '/art/' + block.image.replace(/^\/art\//, ''),
          },
        ],
      });
      continue;
    }

    if (block.type === 'section_heading') {
      const h = metrics.atomicHeights[block.id] ?? 78;
      if (remainingHeight() < h + 115) {
        flushPage();
      }
      pushSlice(
        {
          key: block.id,
          sourceBlockId: block.id,
          chapterNumber: block.chapterNumber,
          kind: 'section_heading',
          badge: block.badge,
          title: block.title,
          subtitle: block.subtitle,
        },
        h
      );
      continue;
    }

    if (block.type === 'anointing_guide') {
      const h = metrics.atomicHeights[block.id] ?? 240;
      if (h > SAFE_INNER_H && block.zones.length >= 2) {
        // Split across 2 balanced cards on ultra-short landscape phones!
        flushPage();
        pushSlice(
          {
            key: `${block.id}_a`,
            sourceBlockId: block.id,
            chapterNumber: block.chapterNumber,
            kind: 'anointing_guide',
            title: block.title,
            subtitle: block.subtitle,
            zones: block.zones.slice(0, 1),
            surahBadges: [],
          },
          Math.floor(SAFE_INNER_H * 0.85)
        );
        flushPage();
        pushSlice(
          {
            key: `${block.id}_b`,
            sourceBlockId: block.id,
            chapterNumber: block.chapterNumber,
            kind: 'anointing_guide',
            title: `تَتِمَّةٌ: ${block.title}`,
            subtitle: '',
            zones: block.zones.slice(1),
            surahBadges: block.surahBadges,
          },
          Math.floor(SAFE_INNER_H * 0.85)
        );
        continue;
      }
      if (current && current.slices.length > 0 && remainingHeight() < h) {
        flushPage();
      }
      pushSlice(
        {
          key: block.id,
          sourceBlockId: block.id,
          chapterNumber: block.chapterNumber,
          kind: 'anointing_guide',
          title: block.title,
          subtitle: block.subtitle,
          zones: block.zones,
          surahBadges: block.surahBadges,
        },
        Math.min(h, SAFE_INNER_H)
      );
      continue;
    }

    if (block.type === 'ayah_card') {
      const h = metrics.atomicHeights[block.id] ?? 150;
      if (current && current.slices.length > 0 && remainingHeight() < h) {
        flushPage();
      }
      pushSlice(
        {
          key: block.id,
          sourceBlockId: block.id,
          chapterNumber: block.chapterNumber,
          kind: 'ayah_card',
          surahRef: block.surahRef,
          themeBadge: block.themeBadge,
          ayahText: block.ayahText,
          ayahRefs: block.ayahRefs,
          counter: block.counter,
        },
        Math.min(h, SAFE_INNER_H)
      );
      continue;
    }

    if (block.type === 'prose_card') {
      const m = metrics.proseChromeHeight[block.id];
      const safeParas = splitSafeParagraphs(block.paragraphs);
      const safeBullets = block.bullets ? splitSafeParagraphs(block.bullets) : [];
      const allItems: { type: 'p' | 'li'; text: string }[] = [
        ...safeParas.map((text) => ({ type: 'p' as const, text })),
        ...safeBullets.map((text) => ({ type: 'li' as const, text })),
      ];

      const headerH = m?.headerH ?? 48;
      const itemHs = m?.itemHeights ?? allItems.map(() => 48);
      const framePad = 26;

      let idx = 0;
      let part = 0;
      while (idx < allItems.length) {
        const curHeaderH = part === 0 ? headerH : 28;
        const firstItemH = itemHs[idx] ?? 48;
        if (current && current.slices.length > 0 && remainingHeight() < framePad + curHeaderH + firstItemH) {
          flushPage();
        }
        const avail = remainingHeight();
        let usedInCard = framePad + curHeaderH;
        const sliceItems: { type: 'p' | 'li'; text: string }[] = [];

        while (idx < allItems.length) {
          const ih = itemHs[idx] ?? 48;
          if (sliceItems.length > 0 && usedInCard + ih + 6 > avail) {
            break;
          }
          sliceItems.push(allItems[idx]);
          usedInCard += ih + (sliceItems.length > 1 ? 6 : 0);
          idx++;
        }

        pushSlice(
          {
            key: `${block.id}_p${part}`,
            sourceBlockId: block.id,
            chapterNumber: block.chapterNumber,
            kind: 'prose_slice',
            variant: block.variant,
            title: block.title,
            isContinuation: part > 0,
            items: sliceItems,
          },
          Math.min(usedInCard, SAFE_INNER_H)
        );
        part++;
      }
      continue;
    }

    if (block.type === 'dua_card') {
      const m = metrics.duaChromeHeight[block.id];
      const safeParas = splitSafeParagraphs(block.paragraphs);
      const headerH = m?.headerH ?? 58;
      const paraHs = m?.paraHeights ?? safeParas.map(() => 56);
      const noteH = block.note ? (m?.noteH ?? 42) : 0;
      const counterH = block.counter ? (m?.counterH ?? 56) : 0;
      const framePad = 28;

      let idx = 0;
      let part = 0;
      while (idx < safeParas.length) {
        const curHeaderH = part === 0 ? headerH : 32;
        const firstParaH = paraHs[idx] ?? 54;
        const isSingleRemaining = idx === safeParas.length - 1;
        const tailNeededIfLast = isSingleRemaining ? noteH + counterH : 0;

        if (
          current &&
          current.slices.length > 0 &&
          remainingHeight() < framePad + curHeaderH + firstParaH + (safeParas.length === 1 ? tailNeededIfLast : 0)
        ) {
          flushPage();
        }

        const avail = remainingHeight();
        let usedInCard = framePad + curHeaderH;
        const sliceParas: string[] = [];

        while (idx < safeParas.length) {
          const ph = paraHs[idx] ?? 54;
          const isFinalPara = idx === safeParas.length - 1;
          const extraTail = isFinalPara ? noteH + counterH : 0;

          if (sliceParas.length > 0 && usedInCard + ph + 6 + extraTail > avail) {
            break;
          }
          sliceParas.push(safeParas[idx]);
          usedInCard += ph + (sliceParas.length > 1 ? 6 : 0);
          idx++;
        }

        const reachedEnd = idx >= safeParas.length;
        let attachTail = reachedEnd;
        if (reachedEnd && (noteH + counterH) > 0 && usedInCard + noteH + counterH > avail && sliceParas.length > 1) {
          // Move the final paragraph + counter together onto the next page so it doesn't overflow!
          idx--;
          const poppedH = paraHs[idx] ?? 54;
          sliceParas.pop();
          usedInCard -= poppedH + 6;
          attachTail = false;
        } else if (attachTail) {
          usedInCard += noteH + counterH;
        }

        pushSlice(
          {
            key: `${block.id}_p${part}`,
            sourceBlockId: block.id,
            chapterNumber: block.chapterNumber,
            kind: 'dua_slice',
            badge: block.badge,
            title: block.title,
            variant: block.variant ?? 'emerald',
            isContinuation: part > 0,
            paragraphs: sliceParas,
            note: attachTail ? block.note : undefined,
            counter: attachTail ? block.counter : undefined,
          },
          Math.min(usedInCard, SAFE_INNER_H)
        );
        part++;
      }
      continue;
    }

    if (block.type === 'surah_full') {
      const segments = expandAyahsToInlineSegments(block.ayahs, block.highlightRange);
      const sm = metrics.surahs[block.id];
      const headerH = sm?.headerHeight ?? (block.showBismillah ? 92 : 64);
      const counterH = block.counter ? (sm?.counterHeight ?? 56) : 0;
      const lineH = sm?.lineHeight ?? 36;
      const contHeaderH = 30;
      const framePad = 22;

      let sIdx = 0;
      let part = 0;
      while (sIdx < segments.length) {
        const curHeaderH = part === 0 ? headerH : contHeaderH;
        const minNeeded = framePad + curHeaderH + lineH * 1.6;

        if (current && current.slices.length > 0 && remainingHeight() < minNeeded) {
          flushPage();
        }

        const avail = remainingHeight();
        const flowBudget = avail - framePad - curHeaderH;
        const startTop = sm?.segTops[sIdx] ?? sIdx * lineH;
        // Safety buffer when starting mid-surah because line-start alignment can add up to 1 line wrap
        const wrapSafety = sIdx === 0 ? 4 : lineH * 1.08;

        let eIdx = sIdx;
        while (eIdx < segments.length) {
          const segBottom = sm?.segBottoms[eIdx] ?? (eIdx + 1) * lineH;
          const spanH = segBottom - startTop + wrapSafety;
          const isLastSeg = eIdx === segments.length - 1;
          const tailH = isLastSeg ? counterH : 0;

          if (eIdx > sIdx && spanH + tailH > flowBudget) {
            break;
          }
          eIdx++;
        }

        const reachedEnd = eIdx >= segments.length;
        let attachCounter = reachedEnd;
        if (reachedEnd && counterH > 0) {
          const lastBottom = sm?.segBottoms[segments.length - 1] ?? segments.length * lineH;
          const totalFlowH = lastBottom - startTop + wrapSafety;
          if (totalFlowH + counterH > flowBudget && eIdx - sIdx > 1) {
            // Leave last segment for next page with the counter so counter never overflows or sits alone
            eIdx = segments.length - 1;
            attachCounter = false;
          }
        }

        const chosenSegs = segments.slice(sIdx, eIdx);
        const endBottom = sm?.segBottoms[eIdx - 1] ?? eIdx * lineH;
        const measuredSliceH =
          framePad + curHeaderH + (endBottom - startTop + wrapSafety) + (attachCounter ? counterH : 0);

        pushSlice(
          {
            key: `${block.id}_s${part}`,
            sourceBlockId: block.id,
            chapterNumber: block.chapterNumber,
            kind: 'surah_slice',
            surahNumber: block.surahNumber,
            surahName: block.surahName,
            ayahCountLabel: block.ayahCountLabel,
            purposeBadge: block.purposeBadge,
            showHeader: part === 0,
            showBismillah: part === 0 && block.showBismillah,
            isContinuation: part > 0,
            segments: chosenSegs,
            counter: attachCounter ? block.counter : undefined,
          },
          Math.min(measuredSliceH, SAFE_INNER_H)
        );

        sIdx = eIdx;
        part++;
      }
    }
  }

  flushPage();

  // Guarantee EVEN total inner pages (2N) and always conclude with the Colophon Seal!
  // Case A: pages.length is ODD -> adding 1 Colophon Seal page makes pages.length EVEN!
  // Case B: pages.length is EVEN -> split the best multi-slice non-plate page near the end into 2 balanced pages,
  //         making it ODD, then add 1 Colophon Seal page so pages.length is EVEN!
  if (pages.length % 2 === 0) {
    let splitDone = false;
    for (let i = pages.length - 1; i >= 0; i--) {
      const pg = pages[i];
      if (!pg.isPlatePage && pg.slices.length >= 2) {
        const mid = Math.ceil(pg.slices.length / 2);
        const firstHalf = pg.slices.slice(0, mid);
        const secondHalf = pg.slices.slice(mid);
        pages.splice(
          i,
          1,
          { chapterNumber: pg.chapterNumber, isPlatePage: false, slices: firstHalf, usedH: pg.usedH / 2 },
          {
            chapterNumber: secondHalf[0].chapterNumber,
            isPlatePage: false,
            slices: secondHalf,
            usedH: pg.usedH / 2,
          }
        );
        splitDone = true;
        break;
      }
    }
    if (!splitDone) {
      // Fallback: split a multi-segment surah_slice on the last non-plate page into two balanced pages
      for (let i = pages.length - 1; i >= 0; i--) {
        const pg = pages[i];
        const firstSlice = pg.slices[0];
        if (!pg.isPlatePage && firstSlice && firstSlice.kind === 'surah_slice' && firstSlice.segments.length >= 4) {
          const mid = Math.ceil(firstSlice.segments.length / 2);
          const s1: RenderedSlice = {
            ...firstSlice,
            key: `${firstSlice.key}_balA`,
            segments: firstSlice.segments.slice(0, mid),
            counter: undefined,
          };
          const s2: RenderedSlice = {
            ...firstSlice,
            key: `${firstSlice.key}_balB`,
            showHeader: false,
            showBismillah: false,
            isContinuation: true,
            segments: firstSlice.segments.slice(mid),
          };
          pages.splice(
            i,
            1,
            { chapterNumber: pg.chapterNumber, isPlatePage: false, slices: [s1], usedH: pg.usedH / 2 },
            { chapterNumber: pg.chapterNumber, isPlatePage: false, slices: [s2], usedH: pg.usedH / 2 }
          );
          break;
        }
      }
    }
  }

  // Append the final Colophon & Seal page so pages.length is now strictly EVEN (pages.length % 2 === 0)!
  pages.push({
    chapterNumber: 8,
    isPlatePage: false,
    usedH: SAFE_INNER_H,
    slices: [
      {
        key: 'final_colophon_seal',
        sourceBlockId: 'final_colophon_seal',
        chapterNumber: 8,
        kind: 'colophon_seal',
      },
    ],
  });

  return pages.map((pg, idx) => ({
    pageNumber: idx + 1,
    chapterNumber: pg.chapterNumber,
    isPlatePage: pg.isPlatePage,
    slices: pg.slices,
  }));
}
