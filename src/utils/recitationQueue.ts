import duaManifestRaw from '../data/duaAudioManifest.json';
import type { BookPageData } from './bookPaginator';
import { toArabicDigits } from './arabicNumerals';
import { fnv1aHash } from './textHash';
import { GHAREEB_CLIPS, GHAREEB_AUDIO_URL } from '../data/ghareebMosuliBook';

export interface DuaAudioEntry {
  url: string;
  dur: number;
  endFracs: number[];
}

const duaManifest = duaManifestRaw as Record<string, DuaAudioEntry>;

export function getDuaAudioEntry(text: string): DuaAudioEntry | undefined {
  return duaManifest[fnv1aHash(text)];
}

export interface RecitationSegmentSpan {
  unitDomId: string;
  pageNumber: number;
  startFrac: number;
  endFrac: number;
}

export interface RecitationQueueItem {
  id: string;
  sourceBlockId: string;
  kind: 'quran_ayah' | 'bismillah' | 'dua_audio';
  titleLabel: string;
  surahNumber?: number;
  ayahNumber?: number;
  duaAudioUrl?: string;
  clipStartSec?: number;
  clipEndSec?: number;
  arabicText: string;
  spans: RecitationSegmentSpan[];
  blockFirstIdx: number;
  counter?: {
    id: string;
    target: number;
  };
}

/**
 * Returns exact Neural WordBoundary cumulative end fractions if pre-synthesized in `duaAudioManifest.json`,
 * or falls back to Tajweed letter/madd/waqf weights for Quranic verses.
 */
export function computeWordCumulativeFractions(text: string): { words: string[]; endFracs: number[] } {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return { words: [], endFracs: [] };

  const neuralEntry = getDuaAudioEntry(text);
  if (neuralEntry && neuralEntry.endFracs.length === words.length) {
    return { words, endFracs: neuralEntry.endFracs };
  }

  const weights = words.map((w) => {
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

export const COLOPHON_PRAYER_TEXT =
  '«اللَّهُمَّ اجْعَلْهُ نُوراً وَشِفَاءً لَا يُغَادِرُ سَقَماً، وَحِرْزاً حَصِيناً لِكَاتِبِهِ وَقَارِئِهِ وَأَهْلِهِ وَزَوْجِهِ وَذُرِّيَّتِهِ وَسَائِرِ المُسْلِمِينَ، وَآخِرُ دَعْوَانَا أَنِ الحَمْدُ لِلَّهِ رَبِّ العَالَمِينَ.»';

export function buildRecitationQueue(
  pages: BookPageData[],
  includeDuas: boolean
): RecitationQueueItem[] {
  const queue: RecitationQueueItem[] = [];
  const blockFirstIdxMap = new Map<string, number>();
  const clipUse = new Map<string, number>();

  const registerBlockStart = (sourceBlockId: string, idx: number) => {
    if (!blockFirstIdxMap.has(sourceBlockId)) {
      blockFirstIdxMap.set(sourceBlockId, idx);
    }
    return blockFirstIdxMap.get(sourceBlockId)!;
  };

  const pushDuaTextItem = (
    unitDomId: string,
    sourceBlockId: string,
    titleLabel: string,
    text: string,
    pageNumber: number,
    counter?: { id: string; target: number }
  ) => {
    const clipList = GHAREEB_CLIPS[sourceBlockId];
    let clip: [number, number] | undefined;
    if (clipList) {
      const used = clipUse.get(sourceBlockId) ?? 0;
      clip = clipList[used];
      clipUse.set(sourceBlockId, used + 1);
    }
    const entry = clip ? undefined : getDuaAudioEntry(text);
    const idx = queue.length;
    const bFirst = registerBlockStart(sourceBlockId, idx);
    queue.push({
      id: unitDomId,
      sourceBlockId,
      kind: 'dua_audio',
      titleLabel,
      duaAudioUrl: clip ? GHAREEB_AUDIO_URL : entry?.url,
      clipStartSec: clip?.[0],
      clipEndSec: clip?.[1],
      arabicText: text,
      spans: [
        {
          unitDomId,
          pageNumber,
          startFrac: 0,
          endFrac: 1,
        },
      ],
      blockFirstIdx: bFirst,
      counter,
    });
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
            titleLabel: slice.surahRef,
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
      } else if (includeDuas && slice.kind === 'prose_slice') {
        slice.items.forEach((it, iIdx) => {
          pushDuaTextItem(
            `sync_${slice.key}_item_${iIdx}`,
            slice.sourceBlockId,
            slice.title || 'مقدمة وإرشادات الرقية',
            it.text,
            pg.pageNumber
          );
        });
      } else if (includeDuas && slice.kind === 'anointing_guide') {
        slice.zones.forEach((z, zIdx) => {
          pushDuaTextItem(
            `sync_${slice.key}_zone_${zIdx}`,
            slice.sourceBlockId,
            `${slice.title} • ${z.label}`,
            z.detail,
            pg.pageNumber
          );
        });
      } else if (includeDuas && slice.kind === 'dua_slice') {
        const hasNote = Boolean(slice.note);
        slice.paragraphs.forEach((para, pIdx) => {
          const isLastUnitOfSlice = !hasNote && pIdx === slice.paragraphs.length - 1;
          const attachedCounter =
            isLastUnitOfSlice && slice.counter && slice.counter.unit !== 'يوماً'
              ? { id: slice.counter.id, target: slice.counter.target }
              : undefined;
          pushDuaTextItem(
            `sync_${slice.key}_para_${pIdx}`,
            slice.sourceBlockId,
            slice.title,
            para,
            pg.pageNumber,
            attachedCounter
          );
        });
        if (slice.note && !GHAREEB_CLIPS[slice.sourceBlockId]) {
          const attachedCounter =
            slice.counter && slice.counter.unit !== 'يوماً'
              ? { id: slice.counter.id, target: slice.counter.target }
              : undefined;
          pushDuaTextItem(
            `sync_${slice.key}_note`,
            slice.sourceBlockId,
            `${slice.title} • فائدة تطبيقية`,
            slice.note,
            pg.pageNumber,
            attachedCounter
          );
        }
      } else if (includeDuas && slice.kind === 'colophon_seal' && slice.sourceBlockId !== 'gm_colophon') {
        pushDuaTextItem(
          `sync_${slice.key}_prayer`,
          slice.sourceBlockId,
          'دعاء ختام الكتاب',
          COLOPHON_PRAYER_TEXT,
          pg.pageNumber
        );
      }
    }
  }

  return queue;
}
