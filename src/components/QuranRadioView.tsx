import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Play,
  Square,
  Radio,
  Volume2,
  VolumeX,
  RefreshCw,
  Sparkles,
  Wifi,
} from 'lucide-react';

interface QuranRadioStation {
  id: string;
  name: string;
  location: string;
  badge: string;
  url: string;
  fallbackUrl?: string;
}

const RADIO_STATIONS: QuranRadioStation[] = [
  {
    id: 'cairo',
    name: 'إذاعة القرآن الكريم من القاهرة',
    location: 'جمهورية مصر العربية • البث المباشر الرسمي',
    badge: 'الأشهر • مباشر',
    url: 'https://stream.radiojar.com/8s5u5tpdtwzuv',
    fallbackUrl: 'https://qurango.net/radio/tarateel',
  },
  {
    id: 'makkah',
    name: 'إذاعة القرآن الكريم من مكة المكرمة',
    location: 'المملكة العربية السعودية • بث مباشر',
    badge: 'الحرم المكي',
    url: 'https://stream.radiojar.com/0tpy1h0kxtzuv',
    fallbackUrl: 'https://qurango.net/radio/tarateel',
  },
  {
    id: 'alafasy',
    name: 'إذاعة الشيخ مشاري راشد العفاسي',
    location: 'تلاوات خاشعة على مدار الساعة',
    badge: 'العفاسي',
    url: 'https://qurango.net/radio/mishary_alafasi',
  },
  {
    id: 'abdulbasit',
    name: 'إذاعة الشيخ عبد الباسط عبد الصمد',
    location: 'المصحف المجوّد • مدرسة التلاوة المصرية',
    badge: 'مجوّد',
    url: 'https://qurango.net/radio/abdulbasit_abdulsamad_mojawwad',
  },
  {
    id: 'albanna',
    name: 'إذاعة الشيخ محمود علي البنا',
    location: 'تلاوات مجوّدة نادرة وخشوع',
    badge: 'مجوّد',
    url: 'https://qurango.net/radio/mahmoud_ali__albanna_mojawwad',
  },
  {
    id: 'tarateel',
    name: 'إذاعة التراتيل الخاشعة المختارة',
    location: 'نخبة قراء العالم الإسلامي',
    badge: 'تراتيل',
    url: 'https://qurango.net/radio/tarateel',
  },
  {
    id: 'sakeenah',
    name: 'إذاعة آيات السكينة والطمأنينة',
    location: 'للهدوء والانشراح وتدبر الآيات',
    badge: 'سكينة',
    url: 'https://qurango.net/radio/sakeenah',
  },
  {
    id: 'tafseer',
    name: 'إذاعة تفسير القرآن الكريم',
    location: 'شرح وتفسير الآيات الكريمة على مدار اليوم',
    badge: 'تفسير',
    url: 'https://qurango.net/radio/tafseer',
  },
];

interface QuranRadioViewProps {
  onBack: () => void;
}

const EQ_BARS = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  delay: `${((i * 73) % 700)}ms`,
  duration: `${520 + ((i * 91) % 520)}ms`,
  minH: 18 + (i % 4) * 8,
}));

export const QuranRadioView: React.FC<QuranRadioViewProps> = ({ onBack }) => {
  const [selectedStation, setSelectedStation] = useState<QuranRadioStation>(RADIO_STATIONS[0]);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'playing' | 'error'>('idle');
  const [muted, setMuted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [liveSessionCount, setLiveSessionCount] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const usedFallbackRef = useRef(false);

  const stopLiveStream = useCallback(() => {
    const a = audioRef.current;
    if (a) {
      try {
        a.pause();
        // Fully clear src and call load() so next Play always reconnects fresh to LIVE edge
        a.removeAttribute('src');
        a.src = '';
        a.load();
      } catch {
        // ignore
      }
    }
    setStatus('idle');
    setErrorMsg('');
  }, []);

  const buildLiveUrl = (rawUrl: string) => {
    const sep = rawUrl.includes('?') ? '&' : '?';
    return `${rawUrl}${sep}live=${Date.now()}`;
  };

  const startLiveStream = useCallback(
    (station: QuranRadioStation, useFallback = false) => {
      // Stop any other active audio in the app first
      window.dispatchEvent(new CustomEvent('ruqyah-stop-all-audio', { detail: { source: 'quran-radio' } }));

      let a = audioRef.current;
      if (!a) {
        a = new Audio();
        a.preload = 'none';
        audioRef.current = a;
      }

      try {
        a.pause();
        a.removeAttribute('src');
        a.src = '';
        a.load();
      } catch {
        // ignore
      }

      usedFallbackRef.current = useFallback;
      const targetUrl = useFallback && station.fallbackUrl ? station.fallbackUrl : station.url;
      setStatus('connecting');
      setErrorMsg('');
      setLiveSessionCount((c) => c + 1);

      a.muted = muted;
      a.src = buildLiveUrl(targetUrl);
      a.load();

      a.onplaying = () => {
        setStatus('playing');
        setErrorMsg('');
      };
      a.onwaiting = () => {
        setStatus((prev) => (prev === 'idle' ? 'idle' : 'connecting'));
      };
      a.onerror = () => {
        if (!usedFallbackRef.current && station.fallbackUrl) {
          startLiveStream(station, true);
          return;
        }
        setStatus('error');
        setErrorMsg('تعذر الاتصال بالبث المباشر الآن — تأكد من اتصال الإنترنت ثم اضغط تشغيل لإعادة التحميل.');
      };

      a.play().catch(() => {
        if (!usedFallbackRef.current && station.fallbackUrl) {
          startLiveStream(station, true);
          return;
        }
        setStatus('error');
        setErrorMsg('اضغط زر «تشغيل البث المباشر» مرة أخرى لبدء الاتصال بالراديو.');
      });
    },
    [muted]
  );

  const handleTogglePlay = () => {
    if (status === 'playing' || status === 'connecting') {
      stopLiveStream();
    } else {
      startLiveStream(selectedStation, false);
    }
  };

  const handleSelectStation = (station: QuranRadioStation) => {
    setSelectedStation(station);
    startLiveStream(station, false);
  };

  const handleToggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      if (audioRef.current) {
        audioRef.current.muted = next;
      }
      return next;
    });
  };

  useEffect(() => {
    const onStopAll = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (detail?.source === 'quran-radio') return;
      stopLiveStream();
    };
    window.addEventListener('ruqyah-stop-all-audio', onStopAll);
    return () => {
      window.removeEventListener('ruqyah-stop-all-audio', onStopAll);
      stopLiveStream();
    };
  }, [stopLiveStream]);

  const isPlaying = status === 'playing';
  const isConnecting = status === 'connecting';

  return (
    <div className="qradio-screen" dir="rtl">
      <div className="qradio-ambient-glow" aria-hidden="true" />

      {/* Header */}
      <header className="qradio-topbar">
        <button type="button" className="qradio-back-btn" onClick={onBack}>
          <ChevronRight size={20} />
          <span>الرئيسية</span>
        </button>
        <div className="qradio-topbar-title">
          <Radio size={18} />
          <span>إذاعة القرآن الكريم</span>
        </div>
        <button
          type="button"
          className={`qradio-mute-btn ${muted ? 'is-muted' : ''}`}
          onClick={handleToggleMute}
          aria-label={muted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
          title={muted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </header>

      <div className="qradio-scroll-body">
        {/* Hero Animated Live Stage */}
        <section className={`qradio-hero-stage ${isPlaying ? 'is-live-playing' : ''} ${isConnecting ? 'is-connecting' : ''}`}>
          <div className="qradio-live-pill">
            <span className={`qradio-live-dot ${isPlaying ? 'is-pulsing' : ''}`} />
            <span>
              {isPlaying
                ? 'بث مباشر الآن • LIVE'
                : isConnecting
                ? 'جاري الاتصال بالبث المباشر...'
                : 'جاهز للبث المباشر'}
            </span>
            <Wifi size={14} />
          </div>

          {/* Orbiting AI Radio Medallion */}
          <div className="qradio-medallion-wrap">
            <span className="qradio-wave-ring r1" aria-hidden="true" />
            <span className="qradio-wave-ring r2" aria-hidden="true" />
            <span className="qradio-wave-ring r3" aria-hidden="true" />
            <div className="qradio-medallion-disc">
              <img
                src="/art/icon-quran-radio.webp"
                alt="إذاعة القرآن الكريم"
                className="qradio-medallion-img"
              />
            </div>
          </div>

          <div className="qradio-station-meta">
            <span className="qradio-station-chip">
              <Sparkles size={13} />
              {selectedStation.badge}
            </span>
            <h1 className="qradio-station-name">{selectedStation.name}</h1>
            <p className="qradio-station-loc">{selectedStation.location}</p>
          </div>

          {/* Animated Golden Equalizer */}
          <div className={`qradio-eq-visualizer ${isPlaying ? 'is-active' : ''}`} aria-hidden="true">
            {EQ_BARS.map((bar) => (
              <span
                key={bar.id}
                className="qradio-eq-bar"
                style={{
                  animationDelay: bar.delay,
                  animationDuration: bar.duration,
                  height: `${bar.minH}%`,
                }}
              />
            ))}
          </div>

          {/* Main Live Play / Stop Controls */}
          <div className="qradio-controls-row">
            <button
              type="button"
              id="qradio-main-toggle-btn"
              className={`qradio-main-btn ${isPlaying || isConnecting ? 'is-stop' : 'is-play'}`}
              onClick={handleTogglePlay}
            >
              {isPlaying || isConnecting ? (
                <>
                  <Square size={20} fill="currentColor" />
                  <span>إيقاف البث</span>
                </>
              ) : (
                <>
                  <Play size={22} fill="currentColor" />
                  <span>تشغيل البث المباشر</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="qradio-reload-btn"
              onClick={() => startLiveStream(selectedStation, false)}
              title="إعادة تحميل البث المباشر الآن"
            >
              <RefreshCw size={18} className={isConnecting ? 'qradio-spin' : ''} />
              <span>تحديث اللايف</span>
            </button>
          </div>

          <p className="qradio-live-hint">
            عند إيقاف الراديو ثم تشغيله مرة أخرى يتم إعادة تحميل البث مباشرةً على اللحظة الحالية (لايف){liveSessionCount > 0 ? ` • اتصال #${liveSessionCount}` : ''}.
          </p>

          {errorMsg && <div className="qradio-error-banner">{errorMsg}</div>}
        </section>

        {/* Station Selector List */}
        <section className="qradio-stations-section">
          <div className="qradio-section-head">
            <h2>قنوات إذاعة القرآن الكريم المباشرة</h2>
            <span>{RADIO_STATIONS.length} إذاعات</span>
          </div>

          <div className="qradio-stations-grid">
            {RADIO_STATIONS.map((st) => {
              const active = st.id === selectedStation.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  className={`qradio-station-card ${active ? 'is-selected' : ''}`}
                  onClick={() => handleSelectStation(st)}
                >
                  <div className="qradio-st-icon">
                    <Radio size={18} />
                  </div>
                  <div className="qradio-st-info">
                    <strong>{st.name}</strong>
                    <span>{st.location}</span>
                  </div>
                  <span className="qradio-st-badge">{active && isPlaying ? '● يبث' : st.badge}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
