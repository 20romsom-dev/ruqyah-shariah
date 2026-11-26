import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  DownloadCloud,
  CheckCircle2,
  Trash2,
  Square,
  WifiOff,
} from 'lucide-react';
import type { ReciterInfo } from '../data/reciters';
import type { BuiltMushafIndex, MushafSurah } from '../utils/mushafTypes';
import {
  downloadReciterSurahsOffline,
  getReciterOfflineMeta,
  clearReciterOfflineCache,
  type DownloadProgressInfo,
} from '../utils/offlineQuranAudio';
import { toArabicDigits } from '../utils/arabicNumerals';

interface MushafOfflineModalProps {
  open: boolean;
  onClose: () => void;
  reciter: ReciterInfo;
  mushafIndex: BuiltMushafIndex;
  currentSurahNumber: number;
  currentJuzNumber: number;
  onCacheUpdated: () => void;
}

export const MushafOfflineModal: React.FC<MushafOfflineModalProps> = ({
  open,
  onClose,
  reciter,
  mushafIndex,
  currentSurahNumber,
  currentJuzNumber,
  onCacheUpdated,
}) => {
  const [selectedJuz, setSelectedJuz] = useState<number>(currentJuzNumber || 30);
  const [selectedSurah, setSelectedSurah] = useState<number>(currentSurahNumber || 1);
  const [downloading, setDownloading] = useState<boolean>(false);
  const [progress, setProgress] = useState<DownloadProgressInfo | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedJuz(currentJuzNumber || 30);
      setSelectedSurah(currentSurahNumber || 1);
      setStatusMsg('');
    }
  }, [open, currentJuzNumber, currentSurahNumber]);

  if (!open) return null;

  const meta = getReciterOfflineMeta(reciter.folder);
  const cachedSurahsCount = meta.cachedSurahs.length;

  const startDownload = async (surahsList: MushafSurah[], label: string) => {
    if (downloading) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setDownloading(true);
    setStatusMsg('');
    setProgress({
      done: 0,
      total: surahsList.reduce((acc, s) => acc + s.cnt, 1),
      currentSurahName: surahsList[0]?.ar || '',
      failed: 0,
    });

    try {
      await downloadReciterSurahsOffline(
        reciter.folder,
        surahsList,
        ctrl.signal,
        (info) => setProgress({ ...info })
      );
      onCacheUpdated();
      if (!ctrl.signal.aborted) {
        setStatusMsg(`✓ تم تحميل «${label}» بصوت ${reciter.name} بنجاح للاستماع المتزامن بدون إنترنت!`);
      } else {
        setStatusMsg('تم إيقاف التحميل مؤقتاً (ما تم تحميله محفوظ ويعمل بدون إنترنت).');
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'تعذر إكمال التحميل، تأكد من الاتصال بالإنترنت.');
    } finally {
      setDownloading(false);
      abortRef.current = null;
    }
  };

  const stopDownload = () => {
    abortRef.current?.abort();
  };

  const handleClearCache = async () => {
    if (downloading) stopDownload();
    await clearReciterOfflineCache(reciter.folder);
    onCacheUpdated();
    setProgress(null);
    setStatusMsg(`تم مسح الملفات المحمّلة للقارئ ${reciter.name}.`);
  };

  const currentSurahObj =
    mushafIndex.surahs.find((s) => s.n === selectedSurah) || mushafIndex.surahs[0];

  const juzEntry =
    mushafIndex.juzList.find((j) => j.juz === selectedJuz) || mushafIndex.juzList[29];
  const juzSurahs = mushafIndex.surahs.filter((s) =>
    juzEntry.surahNumbers.includes(s.n)
  );

  const pct =
    progress && progress.total > 0
      ? Math.min(100, Math.round((progress.done / progress.total) * 100))
      : 0;

  return (
    <div
      className="toc-backdrop"
      onClick={() => {
        if (!downloading) onClose();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      role="dialog"
      aria-modal="true"
      aria-label="تحميل المصحف للاستماع بدون إنترنت"
    >
      <div className="toc-sheet offline-sheet" onClick={(e) => e.stopPropagation()} dir="rtl">
        <header className="toc-header">
          <div className="toc-title-row">
            <div className="toc-heading-group">
              <WifiOff size={19} className="gold-icon" />
              <h2>التَّحْمِيلُ لِلاسْتِمَاعِ بِدُونِ إِنْتَرْنِت</h2>
            </div>
            <button
              type="button"
              id="btn-close-offline-modal"
              className="toc-close-btn"
              onClick={onClose}
              aria-label="إغلاق"
            >
              <X size={19} />
            </button>
          </div>
        </header>

        <div className="toc-list-body offline-modal-body">
          {/* Active Sheikh Status Banner */}
          <div className="offline-reciter-card">
            <div className="offline-reciter-info">
              <span className="offline-kicker">القارئ المختار حالياً للتحميل والأوفلاين:</span>
              <strong>{reciter.name}</strong>
              <small>{reciter.styleLabel}</small>
            </div>
            <div className="offline-stats-badge">
              <CheckCircle2 size={15} />
              <span>
                محفوظ أوفلاين: {toArabicDigits(cachedSurahsCount)} من ١١٤ سورة (
                {toArabicDigits(meta.cachedAyahsCount)} آية)
              </span>
            </div>
          </div>

          {/* Live Download Progress Bar */}
          {(downloading || progress) && (
            <div className="offline-progress-card">
              <div className="offline-progress-top">
                <span>
                  {downloading
                    ? `جاري التحميل: ${progress?.currentSurahName || ''}...`
                    : 'حالة التحميل'}
                </span>
                <strong>{toArabicDigits(pct)}٪</strong>
              </div>
              <div className="offline-bar-track">
                <div className="offline-bar-fill" style={{ width: `${pct}%` }} />
              </div>
              <div className="offline-progress-sub">
                <span>
                  {toArabicDigits(progress?.done || 0)} من {toArabicDigits(progress?.total || 0)} آية
                </span>
                {downloading && (
                  <button type="button" className="stop-dl-btn" onClick={stopDownload}>
                    <Square size={12} /> إيقاف مؤقت
                  </button>
                )}
              </div>
            </div>
          )}

          {statusMsg && <div className="offline-status-banner">{statusMsg}</div>}

          {/* Option 1: Download Specific Surah */}
          <div className="offline-option-box">
            <div className="offline-opt-header">
              <strong>١. تحميل سورة محددة بدون إنترنت</strong>
              <small>مثالي لتحميل السور الطويلة كالبقرة أو الكهف أو يس ومراجعتها بالتكرار</small>
            </div>
            <div className="offline-opt-controls">
              <select
                className="offline-select"
                value={selectedSurah}
                onChange={(e) => setSelectedSurah(Number(e.target.value))}
                disabled={downloading}
              >
                {mushafIndex.surahs.map((s) => (
                  <option key={s.n} value={s.n}>
                    {toArabicDigits(s.n)}. {s.ar} ({toArabicDigits(s.cnt)} آية)
                    {meta.cachedSurahs.includes(s.n) ? ' ✓' : ''}
                  </option>
                ))}
              </select>
              <button
                type="button"
                id="btn-dl-surah"
                className="offline-dl-action-btn"
                disabled={downloading}
                onClick={() => startDownload([currentSurahObj], currentSurahObj.ar)}
              >
                <DownloadCloud size={15} />
                <span>تحميل السورة</span>
              </button>
            </div>
          </div>

          {/* Option 2: Download Specific Juz */}
          <div className="offline-option-box">
            <div className="offline-opt-header">
              <strong>٢. تحميل جزء كامل (من الأجزاء الثلاثين)</strong>
              <small>يحمّل جميع سور وآيات الجزء المختار دفعة واحدة</small>
            </div>
            <div className="offline-opt-controls">
              <select
                className="offline-select"
                value={selectedJuz}
                onChange={(e) => setSelectedJuz(Number(e.target.value))}
                disabled={downloading}
              >
                {mushafIndex.juzList.map((j) => (
                  <option key={j.juz} value={j.juz}>
                    الجزء {toArabicDigits(j.juz)} (يبدأ من {j.firstSurahName})
                  </option>
                ))}
              </select>
              <button
                type="button"
                id="btn-dl-juz"
                className="offline-dl-action-btn"
                disabled={downloading}
                onClick={() =>
                  startDownload(juzSurahs, `الجزء ${toArabicDigits(selectedJuz)}`)
                }
              >
                <DownloadCloud size={15} />
                <span>تحميل الجزء</span>
              </button>
            </div>
          </div>

          {/* Option 3: Download Complete Holy Quran (All 114 Surahs / 6,236 Ayahs) */}
          <div className="offline-option-box is-full-quran-box">
            <div className="offline-opt-header">
              <strong>٣. تحميل القرآن الكريم كاملاً بصوت {reciter.name}</strong>
              <small>
                يحمّل الـ ١١٤ سورة كاملة (٦٬٢٣٦ آية) في ذاكرة الجهاز ليعمل المصحف المتزامن والتكرار وتقليب الصفحات بالكامل حتى عند انقطاع الإنترنت تماماً (يدعم الإيقاف والاستكمال في أي وقت).
              </small>
            </div>
            <button
              type="button"
              id="btn-dl-full-quran"
              className="offline-dl-action-btn full-quran-btn"
              disabled={downloading}
              onClick={() =>
                startDownload(mushafIndex.surahs, 'المصحف الشريف كاملاً (١١٤ سورة)')
              }
            >
              <DownloadCloud size={17} />
              <span>تَحْمِيلُ القُرْآنِ الكَرِيمِ كَامِلاً لِلْعَمَلِ بِدُونِ إِنْتَرْنِت</span>
            </button>
          </div>

          {/* Tajweed Color Legend */}
          <div className="tajweed-legend-card">
            <strong>دليل ألوان أحكام التجويد في المصحف:</strong>
            <div className="tajweed-legend-grid">
              <span><i className="tj-dot madd" /> مدّ لازم / واجب</span>
              <span><i className="tj-dot ghunnah" /> غنّة النون والميم المشددتين</span>
              <span><i className="tj-dot ikhfa" /> إخفاء / إقلاب / تنوين</span>
              <span><i className="tj-dot qalqalah" /> قلقلة (قطب جد)</span>
              <span><i className="tj-dot tafkhim" /> تفخيم واستعلاء</span>
            </div>
          </div>

          {cachedSurahsCount > 0 && (
            <button
              type="button"
              className="reset-all-btn"
              onClick={handleClearCache}
            >
              <Trash2 size={14} />
              <span>مسح التلاوات المحمّلة لهذا القارئ لتفريغ المساحة</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
