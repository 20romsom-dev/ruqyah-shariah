import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Home,
  FolderOpen,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Download,
  CheckCircle2,
  Trash2,
  Search,
  Sparkles,
  Headphones,
  X,
  ChevronLeft,
} from 'lucide-react';
import {
  SHEIKHS_AUDIO_FOLDERS,
  type SheikhFolderProfile,
} from '../data/sheikhsLibraryData';
import {
  ALL_114_SURAHS,
  sheikhsAudioPlayer,
  useSheikhsAudioPlayer,
  getDownloadedSurahsForSheikh,
  downloadSurahOffline,
  deleteSurahOffline,
} from '../utils/sheikhsAudioPlayer';
import { toArabicDigits } from '../utils/arabicNumerals';

interface SheikhsAudioLibraryViewProps {
  onBackHome: () => void;
}

function formatSec(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function normAr(s: string): string {
  return s
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\uFEFF]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

export const SheikhsAudioLibraryView: React.FC<SheikhsAudioLibraryViewProps> = ({
  onBackHome,
}) => {
  const [selectedSheikh, setSelectedSheikh] = useState<SheikhFolderProfile | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [downloadedSet, setDownloadedSet] = useState<Set<number>>(new Set());
  const [downloadingSurah, setDownloadingSurah] = useState<number | null>(null);
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number } | null>(null);
  const batchCancelRef = useRef(false);

  const player = useSheikhsAudioPlayer();

  useEffect(() => {
    const onNativeBack = (e: Event) => {
      if (selectedSheikh) {
        e.preventDefault();
        setSelectedSheikh(null);
        setSearchQuery('');
      }
    };
    window.addEventListener('islamnow-android-back', onNativeBack);
    return () => window.removeEventListener('islamnow-android-back', onNativeBack);
  }, [selectedSheikh]);

  useEffect(() => {
    if (!selectedSheikh) return;
    let active = true;
    getDownloadedSurahsForSheikh(selectedSheikh).then((set) => {
      if (active) setDownloadedSet(set);
    });
    return () => {
      active = false;
    };
  }, [selectedSheikh]);

  const filteredSurahs = useMemo(() => {
    const q = normAr(searchQuery);
    if (!q) return ALL_114_SURAHS;
    return ALL_114_SURAHS.filter(
      (s) =>
        normAr(s.name).includes(q) ||
        String(s.number) === q ||
        toArabicDigits(s.number).includes(q)
    );
  }, [searchQuery]);

  const handleDownloadOne = async (sheikh: SheikhFolderProfile, surahNumber: number) => {
    setDownloadingSurah(surahNumber);
    const ok = await downloadSurahOffline(sheikh, surahNumber);
    if (ok) {
      setDownloadedSet((prev) => new Set(prev).add(surahNumber));
    }
    setDownloadingSurah(null);
  };

  const handleDeleteOne = async (sheikh: SheikhFolderProfile, surahNumber: number) => {
    await deleteSurahOffline(sheikh, surahNumber);
    setDownloadedSet((prev) => {
      const next = new Set(prev);
      next.delete(surahNumber);
      return next;
    });
  };

  const handleDownloadAll114 = async (sheikh: SheikhFolderProfile) => {
    batchCancelRef.current = false;
    const current = new Set(downloadedSet);
    setBatchProgress({ done: current.size, total: 114 });

    for (let num = 1; num <= 114; num++) {
      if (batchCancelRef.current) break;
      if (current.has(num)) continue;
      setDownloadingSurah(num);
      const ok = await downloadSurahOffline(sheikh, num);
      if (ok) {
        current.add(num);
        setDownloadedSet(new Set(current));
      }
      setBatchProgress({ done: current.size, total: 114 });
    }
    setDownloadingSurah(null);
    setBatchProgress(null);
  };

  const cancelBatchDownload = () => {
    batchCancelRef.current = true;
    setBatchProgress(null);
    setDownloadingSurah(null);
  };

  return (
    <div className="teacher-screen sheikhs-lib-screen" dir="rtl">
      <div className="teacher-bg-glow" aria-hidden="true" />

      {/* Topbar */}
      <header className="kids-book-topbar">
        <button
          type="button"
          className="kids-top-btn"
          onClick={() => {
            if (selectedSheikh) {
              setSelectedSheikh(null);
              setSearchQuery('');
            } else {
              onBackHome();
            }
          }}
        >
          {selectedSheikh ? <FolderOpen size={18} /> : <Home size={18} />}
          <span>{selectedSheikh ? 'فولدرات الشيوخ' : 'الرئيسية'}</span>
        </button>

        <div className="kids-top-brand">
          <Headphones size={16} />
          <span>{selectedSheikh ? selectedSheikh.name : 'مكتبة تسجيلات الشيوخ'}</span>
        </div>

        <span className="kids-count-badge">
          {selectedSheikh ? `${toArabicDigits(downloadedSet.size)} / ١١٤ أوفلاين` : '١٤ شيخاً'}
        </span>
      </header>

      {/* VIEW 1: 14 SHEIKH FOLDERS GRID */}
      {!selectedSheikh ? (
        <main className="academy-list-stage">
          <section className="academy-hero-banner">
            <img
              src="/art/icon-sheikhs-folders.webp"
              alt="مكتبة تسجيلات الشيوخ"
              className="academy-hero-icon"
            />
            <div className="academy-hero-copy">
              <span className="kids-cover-pill">
                <Sparkles size={13} /> ١٤ قارئاً • ١١٤ سورة لكل شيخ • أونلاين وأوفلاين
              </span>
              <h1>فولدرات تسجيلات الشيوخ (المصحف الكامل)</h1>
              <p>
                اختر مجلّد الشيخ للاستماع لجميع سور القرآن في الخلفية، أو تحميل أي سورة أوفلاين، أو
                تحميل المصحف الكامل بصوت الشيخ بضغطة زر واحدة.
              </p>
            </div>
          </section>

          <div className="sheikhs-folders-grid">
            {SHEIKHS_AUDIO_FOLDERS.map((sh) => {
              const isPlayingThis = player.sheikh?.id === sh.id && player.status === 'playing';
              return (
                <button
                  key={sh.id}
                  type="button"
                  className={`sheikh-folder-card ${isPlayingThis ? 'is-active' : ''}`}
                  onClick={() => setSelectedSheikh(sh)}
                >
                  <div className="sheikh-folder-icon-box">
                    <FolderOpen size={24} />
                  </div>
                  <div className="sheikh-folder-meta">
                    <span className="academy-cat-tag">{sh.styleBadge}</span>
                    <h3>{sh.name}</h3>
                    <p>{sh.description}</p>
                  </div>
                  <ChevronLeft size={18} className="academy-card-arrow" />
                </button>
              );
            })}
          </div>
        </main>
      ) : (
        /* VIEW 2: SHEIKH'S 114-SURAH ONLINE & OFFLINE PLAYER */
        <main className="academy-list-stage" style={{ paddingBottom: 145 }}>
          {/* One-Button Full Quran Offline Download Banner */}
          <section className="teacher-widget-card">
            <div className="teacher-range-header">
              <div>
                <strong className="teacher-label">{selectedSheikh.name}</strong>
                <div style={{ fontSize: '0.78rem', color: 'rgba(238,230,210,0.78)', marginTop: 2 }}>
                  {selectedSheikh.styleBadge} • محمّل أوفلاين: {toArabicDigits(downloadedSet.size)} من ١١٤ سورة
                </div>
              </div>

              {batchProgress ? (
                <button
                  type="button"
                  className="kids-top-btn"
                  onClick={cancelBatchDownload}
                  style={{ background: 'rgba(176, 42, 42, 0.55)' }}
                >
                  <X size={15} />
                  <span>
                    إيقاف ({toArabicDigits(batchProgress.done)}/{toArabicDigits(batchProgress.total)})
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  id="btn-download-all-surahs"
                  className="sheikh-download-all-btn"
                  onClick={() => handleDownloadAll114(selectedSheikh)}
                  disabled={downloadedSet.size >= 114}
                >
                  <Download size={16} />
                  <span>
                    {downloadedSet.size >= 114
                      ? 'المصحف كاملاً محمّل أوفلاين ✓'
                      : 'تحميل المصحف كاملاً (١١٤ سورة)'}
                  </span>
                </button>
              )}
            </div>

            {batchProgress && (
              <div className="teacher-progress-track">
                <div
                  className="teacher-progress-fill"
                  style={{ width: `${Math.round((batchProgress.done / batchProgress.total) * 100)}%` }}
                />
              </div>
            )}

            {/* Search Surah inside Sheikh Folder */}
            <div className="teacher-search-box">
              <Search size={17} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن سورة (مثلاً: البقرة، الكهف، يس، الملك)..."
              />
            </div>
          </section>

          {/* 114 Surahs List */}
          <div className="sheikh-surahs-list">
            {filteredSurahs.map((s) => {
              const isCurrent =
                player.sheikh?.id === selectedSheikh.id && player.surahNumber === s.number;
              const isPlayingRow = isCurrent && player.status === 'playing';
              const isDownloaded = downloadedSet.has(s.number);
              const isDownloadingThis = downloadingSurah === s.number;

              return (
                <div
                  key={s.number}
                  className={`sheikh-surah-row ${isCurrent ? 'is-current' : ''}`}
                >
                  <button
                    type="button"
                    className="sheikh-surah-play-area"
                    onClick={() => {
                      if (isCurrent) {
                        sheikhsAudioPlayer.togglePlay();
                      } else {
                        sheikhsAudioPlayer.playSurah(selectedSheikh, s.number, false);
                      }
                    }}
                  >
                    <span className="sheikh-surah-num-pill">
                      {isPlayingRow ? (
                        <Pause size={14} fill="currentColor" />
                      ) : (
                        <Play size={14} fill="currentColor" />
                      )}
                    </span>
                    <div className="sheikh-surah-text">
                      <strong>
                        {toArabicDigits(s.number)}. {s.name}
                      </strong>
                      <span>
                        {toArabicDigits(s.numberOfAyahs)} آية
                        {isDownloaded ? ' • متاح أوفلاين ✓' : ' • بث أونلاين'}
                      </span>
                    </div>
                  </button>

                  {isDownloaded ? (
                    <button
                      type="button"
                      className="sheikh-dl-btn is-done"
                      onClick={() => handleDeleteOne(selectedSheikh, s.number)}
                      title="محمّل أوفلاين — اضغط للحذف من الذاكرة"
                    >
                      <CheckCircle2 size={15} />
                      <Trash2 size={13} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="sheikh-dl-btn"
                      disabled={isDownloadingThis}
                      onClick={() => handleDownloadOne(selectedSheikh, s.number)}
                      title="تحميل السورة أوفلاين"
                    >
                      <Download size={15} />
                      <span>{isDownloadingThis ? '...' : 'تحميل'}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </main>
      )}

      {/* Persistent Background Audio Player Dock at Bottom */}
      {player.sheikh && player.status !== 'idle' && (
        <div className="sheikh-player-dock" dir="rtl">
          <div className="sheikh-dock-top">
            <div className="sheikh-dock-info">
              <strong>{player.surahName}</strong>
              <span>
                {player.sheikh.shortName} •{' '}
                {player.isOfflineTrack ? 'أوفلاين ✓' : 'بث مباشر'}
              </span>
            </div>
            <div className="sheikh-dock-controls">
              <button
                type="button"
                className="radio-mini-icon-btn"
                onClick={() => sheikhsAudioPlayer.prev()}
                aria-label="السورة السابقة"
              >
                <SkipForward size={15} />
              </button>
              <button
                type="button"
                className="radio-mini-play-btn is-play"
                onClick={() => sheikhsAudioPlayer.togglePlay()}
                aria-label={player.status === 'playing' ? 'إيقاف مؤقت' : 'تشغيل'}
              >
                {player.status === 'playing' ? (
                  <Pause size={16} fill="currentColor" />
                ) : (
                  <Play size={16} fill="currentColor" />
                )}
              </button>
              <button
                type="button"
                className="radio-mini-icon-btn"
                onClick={() => sheikhsAudioPlayer.next()}
                aria-label="السورة التالية"
              >
                <SkipBack size={15} />
              </button>
              <button
                type="button"
                className="radio-mini-icon-btn is-close"
                onClick={() => sheikhsAudioPlayer.stop()}
                aria-label="إغلاق المشغل"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <div className="sheikh-dock-seek">
            <span>{formatSec(player.currentTime)}</span>
            <input
              type="range"
              min={0}
              max={player.duration || 100}
              value={player.currentTime}
              onChange={(e) => sheikhsAudioPlayer.seekTo(Number(e.target.value))}
            />
            <span>{formatSec(player.duration)}</span>
          </div>
          {player.errorMsg && (
            <div style={{ fontSize: '0.74rem', color: '#ffd0d0', textAlign: 'center' }}>
              {player.errorMsg}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
