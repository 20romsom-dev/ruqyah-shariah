import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Home,
  Search,
  Play,
  Pause,
  Square,
  SkipBack,
  SkipForward,
  Repeat,
  Sliders,
  Sparkles,
  BookOpen,
  RotateCcw,
} from 'lucide-react';
import {
  ALL_114_SURAHS,
  loadFullSurahAyahs,
  type FullSurahAyah,
  type FullSurahMeta,
} from '../utils/fullQuranLoader';
import { toArabicDigits } from '../utils/arabicNumerals';

function normalizeArabicSearch(s: string): string {
  return s
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\uFEFF]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/سوره\s*/g, '')
    .trim();
}

function pad3(n: number): string {
  return String(n).padStart(3, '0');
}

function buildHusaryUrl(surahNum: number, ayahNum: number, fallback = false): string {
  const folder = fallback ? 'Husary_128kbps' : 'Husary_Muallim_128kbps';
  return `https://everyayah.com/data/${folder}/${pad3(surahNum)}${pad3(ayahNum)}.mp3`;
}

type RepeatScopeMode = 'ayah_only' | 'range_cycle';

interface MushafTeacherViewProps {
  onBack: () => void;
}

export const MushafTeacherView: React.FC<MushafTeacherViewProps> = ({ onBack }) => {
  const [step, setStep] = useState<'setup' | 'practice'>('setup');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSurahNum, setSelectedSurahNum] = useState<number>(1);
  const [surahAyahs, setSurahAyahs] = useState<FullSurahAyah[]>([]);
  const [fromAyah, setFromAyah] = useState<number>(1);
  const [toAyah, setToAyah] = useState<number>(7);
  const [ayahRepeats, setAyahRepeats] = useState<number>(3);
  const [repeatScope, setRepeatScope] = useState<RepeatScopeMode>('ayah_only');
  const [rangeCycles, setRangeCycles] = useState<number>(2);
  const [pauseSeconds, setPauseSeconds] = useState<number>(2);

  // Active playback state
  const [currentAyahNum, setCurrentAyahNum] = useState<number>(1);
  const [currentAyahPass, setCurrentAyahPass] = useState<number>(1);
  const [currentRangeCycle, setCurrentRangeCycle] = useState<number>(1);
  const [playState, setPlayState] = useState<'idle' | 'loading' | 'playing' | 'pausing' | 'paused'>('idle');
  const [statusMsg, setStatusMsg] = useState<string>('');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pauseTimerRef = useRef<number | null>(null);
  const isStoppedRef = useRef<boolean>(true);
  const playAyahStepRef = useRef<(ayahNum: number, pass: number, cycle: number, useFallback?: boolean) => void>(() => {});

  const selectedSurah: FullSurahMeta = useMemo(
    () => ALL_114_SURAHS.find((s) => s.number === selectedSurahNum) || ALL_114_SURAHS[0],
    [selectedSurahNum]
  );

  useEffect(() => {
    let active = true;
    loadFullSurahAyahs(selectedSurahNum).then((list) => {
      if (active) setSurahAyahs(list);
    });
    return () => {
      active = false;
    };
  }, [selectedSurahNum]);

  const filteredSurahs = useMemo(() => {
    const q = normalizeArabicSearch(searchQuery);
    if (!q) return ALL_114_SURAHS;
    return ALL_114_SURAHS.filter(
      (s) =>
        normalizeArabicSearch(s.name).includes(q) ||
        String(s.number) === q ||
        toArabicDigits(s.number).includes(q)
    );
  }, [searchQuery]);

  const safeFrom = Math.max(1, Math.min(fromAyah, selectedSurah.numberOfAyahs));
  const safeTo = Math.max(safeFrom, Math.min(toAyah, selectedSurah.numberOfAyahs));

  const currentAyahObj = useMemo(() => {
    return (
      surahAyahs.find((a) => a.n === currentAyahNum) ||
      surahAyahs[0] || { n: currentAyahNum, t: 'جارٍ تحميل نص الآية...' }
    );
  }, [surahAyahs, currentAyahNum]);

  const clearTimersAndAudio = useCallback(() => {
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    if (audioRef.current) {
      try {
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.onplaying = null;
        audioRef.current.pause();
        audioRef.current.src = '';
      } catch {
        // ignore
      }
      audioRef.current = null;
    }
  }, []);

  const stopPractice = useCallback(() => {
    isStoppedRef.current = true;
    clearTimersAndAudio();
    setPlayState('idle');
    setStatusMsg('');
  }, [clearTimersAndAudio]);

  const playAyahStep = useCallback(
    (ayahNum: number, pass: number, cycle: number, useFallback = false) => {
      clearTimersAndAudio();
      isStoppedRef.current = false;

      window.dispatchEvent(new CustomEvent('ruqyah-stop-all-audio', { detail: { source: 'mushaf-teacher' } }));

      setCurrentAyahNum(ayahNum);
      setCurrentAyahPass(pass);
      setCurrentRangeCycle(cycle);
      setPlayState('loading');
      setStatusMsg('');

      const a = new Audio(buildHusaryUrl(selectedSurah.number, ayahNum, useFallback));
      a.preload = 'auto';
      audioRef.current = a;

      a.onplaying = () => {
        if (isStoppedRef.current) return;
        setPlayState('playing');
      };

      a.onerror = () => {
        if (isStoppedRef.current) return;
        if (!useFallback) {
          playAyahStepRef.current(ayahNum, pass, cycle, true);
          return;
        }
        setPlayState('idle');
        setStatusMsg('تعذّر تحميل صوت الآية — تأكد من اتصال الإنترنت ثم اضغط تشغيل.');
      };

      a.onended = () => {
        if (isStoppedRef.current) return;

        const scheduleNext = () => {
          if (isStoppedRef.current) return;
          // 1. Repeat current Ayah if remaining passes
          if (pass < ayahRepeats) {
            playAyahStepRef.current(ayahNum, pass + 1, cycle, false);
            return;
          }
          // 2. Move to next Ayah in selected range
          if (ayahNum < safeTo) {
            playAyahStepRef.current(ayahNum + 1, 1, cycle, false);
            return;
          }
          // 3. End of range: if range_cycle mode, repeat whole range
          if (repeatScope === 'range_cycle' && (rangeCycles === 0 || cycle < rangeCycles)) {
            playAyahStepRef.current(safeFrom, 1, cycle + 1, false);
            return;
          }
          // Done!
          isStoppedRef.current = true;
          setPlayState('idle');
          setStatusMsg('أحسنت! أتممت حفظ وتكرار النطاق المحدّد بحمد الله.');
        };

        if (pauseSeconds > 0) {
          setPlayState('pausing');
          pauseTimerRef.current = window.setTimeout(scheduleNext, pauseSeconds * 1000);
        } else {
          scheduleNext();
        }
      };

      a.play().catch(() => {
        if (!isStoppedRef.current && !useFallback) {
          playAyahStepRef.current(ayahNum, pass, cycle, true);
        }
      });
    },
    [
      clearTimersAndAudio,
      selectedSurah.number,
      ayahRepeats,
      safeTo,
      safeFrom,
      repeatScope,
      rangeCycles,
      pauseSeconds,
    ]
  );

  useEffect(() => {
    playAyahStepRef.current = playAyahStep;
  }, [playAyahStep]);

  useEffect(() => {
    const onStopAll = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (detail?.source === 'mushaf-teacher') return;
      stopPractice();
    };
    window.addEventListener('ruqyah-stop-all-audio', onStopAll);
    return () => {
      window.removeEventListener('ruqyah-stop-all-audio', onStopAll);
      stopPractice();
    };
  }, [stopPractice]);

  useEffect(() => {
    const onNativeBack = (e: Event) => {
      if (step === 'practice') {
        e.preventDefault();
        stopPractice();
        setStep('setup');
      }
    };
    window.addEventListener('islamnow-android-back', onNativeBack);
    return () => window.removeEventListener('islamnow-android-back', onNativeBack);
  }, [step, stopPractice]);

  const handleSelectSurah = (s: FullSurahMeta) => {
    setSelectedSurahNum(s.number);
    setFromAyah(1);
    setToAyah(Math.min(7, s.numberOfAyahs));
  };

  const handleStartPractice = () => {
    setCurrentAyahNum(safeFrom);
    setCurrentAyahPass(1);
    setCurrentRangeCycle(1);
    setStep('practice');
    playAyahStep(safeFrom, 1, 1, false);
  };

  const handleTogglePlayPause = () => {
    if (playState === 'playing') {
      if (audioRef.current) audioRef.current.pause();
      setPlayState('paused');
    } else if (playState === 'paused') {
      if (audioRef.current) {
        audioRef.current.play().catch(() => {});
        setPlayState('playing');
      } else {
        playAyahStep(currentAyahNum, currentAyahPass, currentRangeCycle, false);
      }
    } else if (playState === 'pausing' || playState === 'loading') {
      stopPractice();
    } else {
      playAyahStep(currentAyahNum, 1, currentRangeCycle, false);
    }
  };

  const totalRangeCount = safeTo - safeFrom + 1;
  const currentPosInRange = Math.max(1, currentAyahNum - safeFrom + 1);
  const progressPct = Math.round((currentPosInRange / totalRangeCount) * 100);

  return (
    <div className="teacher-screen" dir="rtl">
      <div className="teacher-bg-glow" aria-hidden="true" />

      {/* Topbar */}
      <header className="kids-book-topbar">
        <button
          type="button"
          className="kids-top-btn"
          onClick={() => {
            stopPractice();
            if (step === 'practice') {
              setStep('setup');
            } else {
              onBack();
            }
          }}
        >
          {step === 'practice' ? <Sliders size={17} /> : <Home size={18} />}
          <span>{step === 'practice' ? 'تعديل النطاق' : 'الرئيسية'}</span>
        </button>

        <div className="kids-top-brand">
          <Sparkles size={16} />
          <span>المصحف المعلّم • الشيخ الحصري</span>
        </div>

        <span className="kids-count-badge">١١٤ سورة</span>
      </header>

      {step === 'setup' ? (
        /* STEP 1: MODERN INTERACTIVE MEMORIZATION SETUP WIDGET */
        <main className="teacher-setup-body">
          <section className="teacher-hero-card">
            <img
              src="/art/icon-mushaf-teacher.webp"
              alt="المصحف المعلم الشيخ الحصري"
              className="teacher-hero-icon"
            />
            <div className="teacher-hero-text">
              <span className="kids-cover-pill">
                <BookOpen size={13} /> فضيلة الشيخ محمود خليل الحصري (المعلّم)
              </span>
              <h1>اختر السورة والآيات التي تريد حفظها</h1>
              <p>
                حدّد السورة ونطاق الآيات وعدد التكرارات، وستظهر لك الآية منفردة بخط واضح مع صوت الشيخ
                الحصري المعلّم وسكتة للترديد.
              </p>
            </div>
          </section>

          {/* Search & Select Surah */}
          <section className="teacher-widget-card">
            <label className="teacher-label" htmlFor="teacher-surah-search">
              ١. ابحث أو اختر السورة:
            </label>
            <div className="teacher-search-box">
              <Search size={17} />
              <input
                id="teacher-surah-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="اكتب اسم السورة أو رقمها (مثلاً: الملك، الكهف، الفاتحة)..."
              />
            </div>

            <div className="teacher-surah-chips">
              {filteredSurahs.map((s) => (
                <button
                  key={s.number}
                  type="button"
                  className={`teacher-surah-chip ${s.number === selectedSurah.number ? 'is-selected' : ''}`}
                  onClick={() => handleSelectSurah(s)}
                >
                  <span className="teacher-surah-num">{toArabicDigits(s.number)}</span>
                  <span>{s.name}</span>
                  <small>{toArabicDigits(s.numberOfAyahs)} آية</small>
                </button>
              ))}
            </div>
          </section>

          {/* Ayah Range Selector */}
          <section className="teacher-widget-card">
            <div className="teacher-range-header">
              <span className="teacher-label">٢. حدّد نطاق الآيات للحفظ ({selectedSurah.name}):</span>
              <span className="kids-count-badge">
                {toArabicDigits(totalRangeCount)} آية مختارة
              </span>
            </div>

            <div className="teacher-range-grid">
              <div className="teacher-num-box">
                <label htmlFor="teacher-from-ayah">من الآية رقم:</label>
                <input
                  id="teacher-from-ayah"
                  type="number"
                  min={1}
                  max={selectedSurah.numberOfAyahs}
                  value={fromAyah}
                  onChange={(e) => {
                    const v = Math.max(1, Math.min(selectedSurah.numberOfAyahs, Number(e.target.value) || 1));
                    setFromAyah(v);
                    if (v > toAyah) setToAyah(v);
                  }}
                />
              </div>

              <div className="teacher-num-box">
                <label htmlFor="teacher-to-ayah">إلى الآية رقم:</label>
                <input
                  id="teacher-to-ayah"
                  type="number"
                  min={safeFrom}
                  max={selectedSurah.numberOfAyahs}
                  value={toAyah}
                  onChange={(e) => {
                    const v = Math.max(safeFrom, Math.min(selectedSurah.numberOfAyahs, Number(e.target.value) || safeFrom));
                    setToAyah(v);
                  }}
                />
              </div>
            </div>
          </section>

          {/* Repeat Count, Mode & Pause Settings */}
          <section className="teacher-widget-card">
            <span className="teacher-label">٣. نظام التكرار والترديد:</span>

            <div className="teacher-option-block">
              <small>عدد تكرار كل آية:</small>
              <div className="teacher-pills-row">
                {[1, 2, 3, 5, 7, 10].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`teacher-opt-pill ${ayahRepeats === n ? 'is-active' : ''}`}
                    onClick={() => setAyahRepeats(n)}
                  >
                    {toArabicDigits(n)}×
                  </button>
                ))}
              </div>
            </div>

            <div className="teacher-option-block">
              <small>أسلوب التكرار:</small>
              <div className="teacher-mode-grid">
                <button
                  type="button"
                  className={`teacher-mode-btn ${repeatScope === 'ayah_only' ? 'is-active' : ''}`}
                  onClick={() => setRepeatScope('ayah_only')}
                >
                  <Repeat size={16} />
                  <div>
                    <strong>تكرار كل آية ثم التالية</strong>
                    <span>يكرّر الآية {toArabicDigits(ayahRepeats)} مرات ثم ينتقل للتالية حتى نهاية النطاق</span>
                  </div>
                </button>

                <button
                  type="button"
                  className={`teacher-mode-btn ${repeatScope === 'range_cycle' ? 'is-active' : ''}`}
                  onClick={() => setRepeatScope('range_cycle')}
                >
                  <RotateCcw size={16} />
                  <div>
                    <strong>تكرار النطاق كاملاً</strong>
                    <span>بعد إنهاء آخر آية يعيد النطاق كله من البداية</span>
                  </div>
                </button>
              </div>
            </div>

            {repeatScope === 'range_cycle' && (
              <div className="teacher-option-block">
                <small>عدد مرات إعادة النطاق كاملاً:</small>
                <div className="teacher-pills-row">
                  {[
                    { v: 2, label: '٢×' },
                    { v: 3, label: '٣×' },
                    { v: 5, label: '٥×' },
                    { v: 0, label: 'مستمر ∞' },
                  ].map((opt) => (
                    <button
                      key={opt.v}
                      type="button"
                      className={`teacher-opt-pill ${rangeCycles === opt.v ? 'is-active' : ''}`}
                      onClick={() => setRangeCycles(opt.v)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="teacher-option-block">
              <small>سكتة الترديد خلف الشيخ الحصري بعد كل آية:</small>
              <div className="teacher-pills-row">
                {[
                  { v: 0, label: 'بدون سكتة' },
                  { v: 2, label: '٢ ثانية' },
                  { v: 4, label: '٤ ثوانٍ' },
                  { v: 6, label: '٦ ثوانٍ' },
                ].map((opt) => (
                  <button
                    key={opt.v}
                    type="button"
                    className={`teacher-opt-pill ${pauseSeconds === opt.v ? 'is-active' : ''}`}
                    onClick={() => setPauseSeconds(opt.v)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              id="btn-start-mushaf-teacher"
              className="kids-open-book-btn"
              onClick={handleStartPractice}
            >
              <Play size={20} fill="currentColor" />
              <span>ابدأ الحفظ مع الشيخ الحصري ({selectedSurah.name})</span>
            </button>
          </section>
        </main>
      ) : (
        /* STEP 2: CLEAN FOCUSED SINGLE-AYAH MEMORIZATION STAGE */
        <main className="teacher-practice-stage">
          <div className="teacher-practice-meta">
            <span className="kids-page-num-badge">{selectedSurah.name}</span>
            <span className="kids-page-meta-badge">
              الآية {toArabicDigits(currentAyahNum)} (النطاق {toArabicDigits(safeFrom)} – {toArabicDigits(safeTo)})
            </span>
            <span className="kids-page-meta-badge">
              تكرار الآية: {toArabicDigits(currentAyahPass)} / {toArabicDigits(ayahRepeats)}
            </span>
            {repeatScope === 'range_cycle' && (
              <span className="kids-page-meta-badge">
                الدورة: {toArabicDigits(currentRangeCycle)} / {rangeCycles === 0 ? '∞' : toArabicDigits(rangeCycles)}
              </span>
            )}
          </div>

          <div className="teacher-progress-track">
            <div className="teacher-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>

          {/* Focused Single-Ayah Parchment Card */}
          <section className="teacher-ayah-spotlight">
            <div className="teacher-ayah-ornament">۞ {selectedSurah.name} • آية {toArabicDigits(currentAyahNum)} ۞</div>
            <p className="teacher-ayah-text">
              {currentAyahObj.t.replace(/^\uFEFF/, '')}{' '}
              <span className="teacher-ayah-end-mark">﴿{toArabicDigits(currentAyahNum)}﴾</span>
            </p>
            <div className="teacher-state-pill">
              {playState === 'playing'
                ? '🔊 يتلو الآن: الشيخ محمود خليل الحصري (المعلّم)'
                : playState === 'pausing'
                ? '🗣️ دورك الآن للترديد خلف الشيخ...'
                : playState === 'loading'
                ? '⏳ جاري تحميل تلاوة الآية...'
                : playState === 'paused'
                ? '⏸️ متوقف مؤقتاً'
                : 'جاهز للتشغيل'}
            </div>
            {statusMsg && <div className="teacher-status-note">{statusMsg}</div>}
          </section>

          {/* Clean Transport Controls */}
          <div className="teacher-controls-bar">
            <button
              type="button"
              className="qradio-skip-btn"
              disabled={currentAyahNum <= safeFrom}
              onClick={() => playAyahStep(Math.max(safeFrom, currentAyahNum - 1), 1, currentRangeCycle, false)}
              aria-label="الآية السابقة"
              title="الآية السابقة"
            >
              <SkipForward size={20} />
            </button>

            <button
              type="button"
              className={`qradio-main-btn ${playState === 'playing' ? 'is-stop' : 'is-play'}`}
              onClick={handleTogglePlayPause}
            >
              {playState === 'playing' ? (
                <>
                  <Pause size={20} fill="currentColor" />
                  <span>إيقاف مؤقت</span>
                </>
              ) : (
                <>
                  <Play size={20} fill="currentColor" />
                  <span>تشغيل</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="qradio-skip-btn"
              onClick={stopPractice}
              aria-label="إيقاف كامل"
              title="إيقاف كامل"
            >
              <Square size={18} fill="currentColor" />
            </button>

            <button
              type="button"
              className="qradio-skip-btn"
              disabled={currentAyahNum >= safeTo}
              onClick={() => playAyahStep(Math.min(safeTo, currentAyahNum + 1), 1, currentRangeCycle, false)}
              aria-label="الآية التالية"
              title="الآية التالية"
            >
              <SkipBack size={20} />
            </button>
          </div>
        </main>
      )}
    </div>
  );
};
