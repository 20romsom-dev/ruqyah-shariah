import type { BookPageData } from './bookPaginator';
import { toArabicDigits } from './arabicNumerals';

export interface RecitationSegmentSpan {
  unitDomId: string;
  pageNumber: number;
  startFrac: number;
  endFrac: number;
}

export interface RecitationQueueItem {
  id: string;
  sourceBlockId: string;
  kind: 'quran_ayah' | 'bismillah' | 'dua_para';
  titleLabel: string;
  surahNumber?: number;
  ayahNumber?: number;
  arabicText: string;
  spans: RecitationSegmentSpan[];
  blockFirstIdx: number;
  counter?: {
    id: string;
    target: number;
  };
}

/**
 * Computes relative Tajweed spoken duration weights for each space-separated Arabic word.
 */
export function computeWordCumulativeFractions(text: string): { words: string[]; endFracs: number[] } {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return { words: [], endFracs: [] };

  const weights = words.map((w) => {
    // Strip harakat for base letter count
    const baseLetters = w.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').length;
    const maddCount = (w.match(/[آاويٰٓ]/g) || []).length;
    const waqfBonus = /[ۖۗۚۛۜ]/.test(w) ? 1.8 : 0;
    return Math.max(1.2, baseLetters * 0.9 + maddCount * 1.45 + waqfBonus);
  });

  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  const endFracs = weights.map((w) => {
    acc += w;
    return acc / total;
  });
  endFracs[endFracs.length - 1] = 1;
  return { words, endFracs };
}

/**
 * Builds the complete ordered recitation queue across all paginated book pages,
 * merging split multi-page segments of the same ayah into multi-span items so
 * page turns happen at the exact mid-ayah or end-of-page boundary.
 */
export function buildRecitationQueue(
  pages: BookPageData[],
  includeDuas: boolean
): RecitationQueueItem[] {
  const queue: RecitationQueueItem[] = [];
  const blockFirstIdxMap = new Map<string, number>();

  const registerBlockStart = (sourceBlockId: string, idx: number) => {
    if (!blockFirstIdxMap.has(sourceBlockId)) {
      blockFirstIdxMap.set(sourceBlockId, idx);
    }
    return blockFirstIdxMap.get(sourceBlockId)!;
  };

  for (const pg of pages) {
    for (const slice of pg.slices) {
      if (slice.kind === 'surah_slice') {
        if (slice.showBismillah) {
          const bUnitId = `sync_${slice.key}_bismillah`;
          const idx = queue.length;
          const bFirst = registerBlockStart(slice.sourceBlockId, idx);
          queue.push({
            id: bUnitId,
            sourceBlockId: slice.sourceBlockId,
            kind: 'bismillah',
            titleLabel: `${slice.surahName} • البسملة`,
            surahNumber: 1,
            ayahNumber: 1,
            arabicText: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
            spans: [
              {
                unitDomId: bUnitId,
                pageNumber: pg.pageNumber,
                startFrac: 0,
                endFrac: 1,
              },
            ],
            blockFirstIdx: bFirst,
          });
        }

        slice.segments.forEach((seg, sLocalIdx) => {
          const unitDomId = `sync_${slice.key}_seg_${seg.segIndex}`;
          const prevItem = queue[queue.length - 1];
          const isLastSegOfSlice = sLocalIdx === slice.segments.length - 1;
          const attachedCounter =
            isLastSegOfSlice && slice.counter && slice.counter.unit !== 'يوماً'
              ? { id: slice.counter.id, target: slice.counter.target }
              : undefined;

          // If this segment is a continuation of the exact same ayah from the previous page/segment
          if (
            prevItem &&
            prevItem.kind === 'quran_ayah' &&
            prevItem.sourceBlockId === slice.sourceBlockId &&
            prevItem.surahNumber === slice.surahNumber &&
            prevItem.ayahNumber === seg.ayahNum
          ) {
            prevItem.arabicText += ` ${seg.text}`;
            prevItem.spans.push({
              unitDomId,
              pageNumber: pg.pageNumber,
              startFrac: seg.partStartFrac,
              endFrac: seg.partEndFrac,
            });
            if (attachedCounter) {
              prevItem.counter = attachedCounter;
            }
          } else {
            const idx = queue.length;
            const bFirst = registerBlockStart(slice.sourceBlockId, idx);
            queue.push({
              id: `${slice.sourceBlockId}_ayah_${seg.ayahNum}`,
              sourceBlockId: slice.sourceBlockId,
              kind: 'quran_ayah',
              titleLabel: `${slice.surahName} • الآية ${toArabicDigits(seg.ayahNum)}`,
              surahNumber: slice.surahNumber,
              ayahNumber: seg.ayahNum,
              arabicText: seg.text,
              spans: [
                {
                  unitDomId,
                  pageNumber: pg.pageNumber,
                  startFrac: seg.partStartFrac,
                  endFrac: seg.partEndFrac,
                },
              ],
              blockFirstIdx: bFirst,
              counter: attachedCounter,
            });
          }
        });
      } else if (slice.kind === 'ayah_card') {
        slice.ayahRefs.forEach((ar, rIdx) => {
          const unitDomId = `sync_${slice.key}_ref_${rIdx}`;
          const idx = queue.length;
          const bFirst = registerBlockStart(slice.sourceBlockId, idx);
          const isLastRef = rIdx === slice.ayahRefs.length - 1;
          const attachedCounter =
            isLastRef && slice.counter && slice.counter.unit !== 'يوماً'
              ? { id: slice.counter.id, target: slice.counter.target }
              : undefined;

          queue.push({
            id: unitDomId,
            sourceBlockId: slice.sourceBlockId,
            kind: 'quran_ayah',
            titleLabel: `${slice.surahRef}`,
            surahNumber: ar.surah,
            ayahNumber: ar.ayah,
            arabicText: ar.text,
            spans: [
              {
                unitDomId,
                pageNumber: pg.pageNumber,
                startFrac: 0,
                endFrac: 1,
              },
            ],
            blockFirstIdx: bFirst,
            counter: attachedCounter,
          });
        });
      } else if (includeDuas && slice.kind === 'dua_slice') {
        slice.paragraphs.forEach((para, pIdx) => {
          const unitDomId = `sync_${slice.key}_para_${pIdx}`;
          const idx = queue.length;
          const bFirst = registerBlockStart(slice.sourceBlockId, idx);
          const isLastPara = pIdx === slice.paragraphs.length - 1;
          const attachedCounter =
            isLastPara && slice.counter && slice.counter.unit !== 'يوماً'
              ? { id: slice.counter.id, target: slice.counter.target }
              : undefined;

          queue.push({
            id: unitDomId,
            sourceBlockId: slice.sourceBlockId,
            kind: 'dua_para',
            titleLabel: slice.title,
            arabicText: para,
            spans: [
              {
                unitDomId,
                pageNumber: pg.pageNumber,
                startFrac: 0,
                endFrac: 1,
              },
            ],
            blockFirstIdx: bFirst,
            counter: attachedCounter,
          });
        });
      }
    }
  }

  return queue;
}
