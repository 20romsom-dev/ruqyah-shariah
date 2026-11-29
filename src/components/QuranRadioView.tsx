import React from 'react';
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
  SkipBack,
  SkipForward,
} from 'lucide-react';
import {
  QURAN_RADIO_STATIONS,
  quranRadioController,
  useQuranRadio,
} from '../utils/quranRadioController';

interface QuranRadioViewProps {
  onBack: () => void;
}

const EQ_BARS = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  delay: `${(i * 73) % 700}ms`,
  duration: `${520 + ((i * 91) % 520)}ms`,
  minH: 18 + (i % 4) * 8,
}));

export const QuranRadioView: React.FC<QuranRadioViewProps> = ({ onBack }) => {
  const { station: selectedStation, status, muted, errorMsg, liveSessionCount } = useQuranRadio();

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
          onClick={() => quranRadioController.toggleMute()}
          aria-label={muted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
          title={muted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </header>

      <div className="qradio-scroll-body">
        {/* Hero Animated Live Stage */}
        <section
          className={`qradio-hero-stage ${isPlaying ? 'is-live-playing' : ''} ${
            isConnecting ? 'is-connecting' : ''
          }`}
        >
          <div className="qradio-live-pill">
            <span className={`qradio-live-dot ${isPlaying ? 'is-pulsing' : ''}`} />
            <span>
              {isPlaying
                ? 'بث مباشر الآن • LIVE (يعمل في الخلفية وشاشة القفل)'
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

          {/* Spotify-style Transport Controls: Prev | Play/Stop | Next + Reload */}
          <div className="qradio-controls-row">
            <button
              type="button"
              className="qradio-skip-btn"
              onClick={() => quranRadioController.prev()}
              aria-label="الإذاعة السابقة"
              title="الإذاعة السابقة"
            >
              <SkipForward size={20} />
            </button>

            <button
              type="button"
              id="qradio-main-toggle-btn"
              className={`qradio-main-btn ${isPlaying || isConnecting ? 'is-stop' : 'is-play'}`}
              onClick={() => quranRadioController.togglePlay()}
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
              className="qradio-skip-btn"
              onClick={() => quranRadioController.next()}
              aria-label="الإذاعة التالية"
              title="الإذاعة التالية"
            >
              <SkipBack size={20} />
            </button>
          </div>

          <div style={{ marginTop: 10 }}>
            <button
              type="button"
              className="qradio-reload-btn"
              onClick={() => quranRadioController.play(selectedStation.id, false)}
              title="إعادة تحميل البث المباشر الآن"
            >
              <RefreshCw size={16} className={isConnecting ? 'qradio-spin' : ''} />
              <span>تحديث اللايف الآن</span>
            </button>
          </div>

          <p className="qradio-live-hint">
            يستمر البث أثناء تصفحك للتطبيق وخارج التطبيق وعلى شاشة القفل (مثل Spotify و Deezer) مع أزرار تقليب القنوات والتشغيل والإيقاف
            {liveSessionCount > 0 ? ` • اتصال #${liveSessionCount}` : ''}.
          </p>

          {errorMsg && <div className="qradio-error-banner">{errorMsg}</div>}
        </section>

        {/* Station Selector List */}
        <section className="qradio-stations-section">
          <div className="qradio-section-head">
            <h2>قنوات إذاعة القرآن الكريم المباشرة</h2>
            <span>{QURAN_RADIO_STATIONS.length} إذاعات</span>
          </div>

          <div className="qradio-stations-grid">
            {QURAN_RADIO_STATIONS.map((st) => {
              const active = st.id === selectedStation.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  className={`qradio-station-card ${active ? 'is-selected' : ''}`}
                  onClick={() => quranRadioController.play(st.id, false)}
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
