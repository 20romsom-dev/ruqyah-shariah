import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Palette,
  Headphones,
  Download,
  Sparkles,
  MapPin,
  Settings,
  Compass,
  Bell,
  BellOff,
  Sun,
  Moon,
  Play,
  Sliders,
} from 'lucide-react';
import { LIBRARY_BOOKS, type LibraryBookId } from '../data/libraryCatalog';
import {
  getNextObligatoryPrayer,
  formatTimeInTimezone,
  formatHijriAndGregorianDate,
  formatCountdownAr,
  PRAYER_LABELS_AR,
  type PrayerSettings,
  type PrayerId,
} from '../utils/prayerEngine';
import type { SalawatReminderSettings } from '../utils/salawatEngine';
import type { AdvancedWorshipSettings } from '../utils/advancedWorshipEngine';
import type { WorshipSettingsSectionId } from './WorshipSettingsModal';
import type { AdhkarCinemaKind } from '../data/adhkarCinemaData';
import type { NufaisCinemaKind } from '../data/nufaisCinemaData';
import { KIDS_TAFSIR_CHAPTERS } from '../data/kidsTafsirData';
import { RadioMiniPlayerBar } from './RadioMiniPlayerBar';
import { soundEngine } from '../utils/soundEngine';

interface MainDashboardViewProps {
  prayerSettings: PrayerSettings;
  salawatSettings: SalawatReminderSettings;
  advancedSettings: AdvancedWorshipSettings;
  onOpenWorshipSettings: (tab?: WorshipSettingsSectionId) => void;
  onForceTriggerAdhanNow: () => void;
  onOpenAdhkarCinema: (kind: AdhkarCinemaKind) => void;
  onOpenNufaisCinema: (kind: NufaisCinemaKind) => void;
  onOpenSurahAlKahf: () => void;
  onOpenQiblaTab: () => void;
  onOpenGhareebTab: () => void;
  onOpenHolyQuran: () => void;
  onOpenTasbih: () => void;
  onOpenPrayerCalendar: () => void;
  onOpenNearbyMosques: () => void;
  onOpenQuranRadio: () => void;
  onOpenKidsFolder: () => void;
  onOpenMushafTeacher: () => void;
  onOpenSheikhsLibrary: () => void;
  onSelectBook: (bookId: LibraryBookId) => void;
  onOpenAppearance: () => void;
  listeningEnabled: boolean;
  onToggleListening: () => void;
}

export const MainDashboardView: React.FC<MainDashboardViewProps> = ({
  prayerSettings,
  salawatSettings,
  advancedSettings,
  onOpenWorshipSettings,
  onForceTriggerAdhanNow,
  onOpenAdhkarCinema,
  onOpenNufaisCinema,
  onOpenSurahAlKahf,
  onOpenQiblaTab,
  onOpenGhareebTab,
  onOpenHolyQuran,
  onOpenTasbih,
  onOpenPrayerCalendar,
  onOpenNearbyMosques,
  onOpenQuranRadio,
  onOpenKidsFolder,
  onOpenMushafTeacher,
  onOpenSheikhsLibrary,
  onSelectBook,
  onOpenAppearance,
  listeningEnabled,
  onToggleListening,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const tick = () => {
      if (!document.hidden) {
        setNow(new Date());
      }
    };
    const id = window.setInterval(tick, 1000);
    const onVis = () => {
      if (!document.hidden) setNow(new Date());
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const nextInfo = getNextObligatoryPrayer(prayerSettings, now);
  const { today } = nextInfo;
  const dates = formatHijriAndGregorianDate(now, today.timeZone);
  const isFriday = now.getDay() === 5;

  const prayerItems: { id: PrayerId; isDisplayOnlySunrise?: boolean }[] = [
    { id: 'fajr' },
    { id: 'sunrise', isDisplayOnlySunrise: true },
    { id: 'dhuhr' },
    { id: 'asr' },
    { id: 'maghrib' },
    { id: 'isha' },
  ];

  return (
    <div className="sanctuary-home-menu dashboard-mode" dir="rtl">
      <header className="home-menu-topbar">
        <div className="home-brand-pill">
          <img
            src="/art/islam-now-logo.webp"
            alt="إسلام ناو"
            className="home-brand-logo-mini"
          />
          <span>إِسْلَامُ نَاو • ISLAM NOW</span>
        </div>

        <div className="home-menu-actions">
          <button
            type="button"
            id="btn-home-listening"
            className={`topbar-btn listening-master-toggle ${
              listeningEnabled ? 'is-enabled' : 'is-disabled'
            }`}
            onClick={() => {
              soundEngine.playCounterTap();
              onToggleListening();
            }}
            title="تشغيل أو إيقاف النطق الصوتي المتقدم (TTS) والتلاوة لجميع الأقسام"
          >
            <Headphones size={14} />
            <span>{listeningEnabled ? 'نُطْق TTS: مُفَعَّل' : 'نُطْق TTS: مُعَطَّل'}</span>
          </button>

          <button
            type="button"
            id="btn-home-appearance"
            className="topbar-btn appearance-trigger-btn"
            onClick={() => {
              soundEngine.playCounterTap();
              onOpenAppearance();
            }}
          >
            <Palette size={14} />
            <span>المَظْهَر</span>
          </button>

          <a
            href="/downloads/Ruqyah-Shariah-v10.apk"
            download="Ruqyah-Shariah-v10.apk"
            className="topbar-btn install-pill-btn desktop-only-control"
          >
            <Download size={14} />
            <span>APK</span>
          </a>
        </div>
      </header>

      <div className="home-menu-scroll-stage">
        {/* 1. TOP PRAYER TIMES DASHBOARD CARD */}
        <section
          className="prayer-dashboard-hero-card"
          id="prayer-times-dashboard-card"
          aria-label="بطاقة مواقيت الصلاة اليومية"
        >
          <div className="prayer-card-top-row">
            <button
              type="button"
              id="btn-dashboard-city-picker"
              className="prayer-city-pill"
              onClick={() => onOpenWorshipSettings('location')}
              title="تغيير المدينة أو طريقة الحساب"
            >
              <MapPin size={15} className="gold-icon" />
              <span id="dashboard-city-name">
                {prayerSettings.location.nameAr}
                {prayerSettings.location.countryAr
                  ? `، ${prayerSettings.location.countryAr}`
                  : ''}
              </span>
            </button>

            <div className="prayer-dates-stack">
              {dates.hijri && <span className="prayer-date-hijri">{dates.hijri}</span>}
              <span className="prayer-date-greg">{dates.gregorian}</span>
            </div>
          </div>

          <div className="prayer-next-banner">
            <div className="next-prayer-main">
              <span className="next-prayer-kicker">الصَّلَاةُ القَادِمَةُ</span>
              <h2 className="next-prayer-name" id="dashboard-next-prayer-name">
                صَلَاةُ {nextInfo.nameAr}
              </h2>
              <span className="next-prayer-clock">
                {formatTimeInTimezone(nextInfo.time, today.timeZone)}
              </span>
            </div>

            <div className="next-prayer-countdown-box">
              <span className="countdown-caption">الوَقْتُ المُتَبَقِّي</span>
              <strong className="countdown-digits" id="dashboard-next-countdown">
                {formatCountdownAr(nextInfo.remainingMs)}
              </strong>
            </div>
          </div>

          {/* 6 Daily Times Grid */}
          <div className="prayer-six-grid">
            {prayerItems.map(({ id, isDisplayOnlySunrise }) => {
              const isNext = !isDisplayOnlySunrise && nextInfo.prayerId === id;
              const adhanOn =
                !isDisplayOnlySunrise &&
                prayerSettings.adhanEnabled[id as Exclude<PrayerId, 'sunrise'>];

              return (
                <div
                  key={id}
                  id={`prayer-cell-${id}`}
                  className={`prayer-time-cell ${isNext ? 'is-next-active' : ''} ${
                    isDisplayOnlySunrise ? 'is-sunrise-display-only' : ''
                  }`}
                >
                  <div className="prayer-cell-head">
                    <span className="prayer-cell-label">{PRAYER_LABELS_AR[id]}</span>
                    {isDisplayOnlySunrise ? (
                      <span className="sunrise-only-tag" title="وقت الشروق للعرض فقط ولا أذان له">
                        <Sun size={11} /> عَرْض
                      </span>
                    ) : adhanOn ? (
                      <Bell size={11} className="bell-mini-on" />
                    ) : (
                      <BellOff size={11} className="bell-mini-off" />
                    )}
                  </div>
                  <strong className="prayer-cell-time">
                    {formatTimeInTimezone(today[id], today.timeZone)}
                  </strong>
                </div>
              );
            })}
          </div>

          {/* Clear Quick-Access Actions Row */}
          <div className="prayer-card-actions-bar">
            <button
              type="button"
              id="btn-dashboard-force-adhan"
              className="prayer-action-btn primary-gold"
              onClick={onForceTriggerAdhanNow}
              title="تشغيل الأذان بالصور والكتابة المتزامنة الآن حتى خارج وقت الصلاة"
            >
              <Play size={14} />
              <span>تَشْغِيلُ الأَذَانِ الآنَ بِالصُّورَةِ وَالكِتَابَة</span>
            </button>

            <button
              type="button"
              id="btn-open-adhan-settings"
              className="prayer-action-btn"
              onClick={() => onOpenWorshipSettings('adhan')}
            >
              <Settings size={14} />
              <span>الشُّيُوخُ وَالأَذَان</span>
            </button>

            <button
              type="button"
              id="btn-open-iqamah-advanced"
              className="prayer-action-btn"
              onClick={() => onOpenWorshipSettings('auto_overlays')}
            >
              <Sliders size={14} />
              <span>الإِعْدَادَاتُ وَالتَّشْغِيلُ التِّلْقَائِي</span>
            </button>

            <button
              type="button"
              id="btn-open-salawat-settings"
              className="prayer-action-btn"
              onClick={() => onOpenWorshipSettings('salawat')}
            >
              <Sparkles size={14} />
              <span>
                الصَّلَاةُ عَلَى النَّبِيِّ ﷺ ({salawatSettings.enabled ? 'مُفَعَّل' : 'إِعْدَاد'})
              </span>
            </button>

            <button
              type="button"
              id="btn-quick-qibla"
              className="prayer-action-btn"
              onClick={onOpenQiblaTab}
            >
              <Compass size={14} />
              <span>القِبْلَة</span>
            </button>
          </div>
        </section>

        {/* 1B. SYNCHRONIZED VIDEO CINEMA STRIP: MORNING ADHKAR (OFFLINE) + EVENING ADHKAR + NUFAIS SAKINAH & RUQYAH + SURAH AL-KAHF */}
        <section className="cinema-quick-cards-row" aria-label="عروض الفيديو المتزامنة وسورة الكهف">
          <button
            type="button"
            id="btn-hero-nufais-sakinah"
            className="cinema-promo-card is-morning"
            style={{ backgroundImage: `url('/art/nufais_bg_01.webp')` }}
            onClick={() => onOpenNufaisCinema('sakinah')}
          >
            <div className="cinema-promo-scrim" />
            <div className="cinema-promo-body">
              <span className="cinema-promo-tag">
                <Sparkles size={12} /> تَرْكِيزٌ كَلِمَةً بِكَلِمَةٍ • الشَّيْخُ أَحْمَد النُّفَيْس
              </span>
              <h3>آيَاتُ السَّكِينَةِ (أَحْمَد النُّفَيْس)</h3>
              <p>تلاوة خاشعة بالصور المولّدة والتركيز الحي على كل كلمة — للأطفال والكبار</p>
            </div>
          </button>

          <button
            type="button"
            id="btn-hero-nufais-ruqyah"
            className="cinema-promo-card is-evening"
            style={{ backgroundImage: `url('/art/nufais_bg_02.webp')` }}
            onClick={() => onOpenNufaisCinema('ruqyah')}
          >
            <div className="cinema-promo-scrim" />
            <div className="cinema-promo-body">
              <span className="cinema-promo-tag">
                <Sparkles size={12} /> تَرْكِيزٌ كَلِمَةً بِكَلِمَةٍ • الشَّيْخُ أَحْمَد النُّفَيْس
              </span>
              <h3>الرُّقْيَةُ الشَّرْعِيَّةُ (أَحْمَد النُّفَيْس)</h3>
              <p>آيات الرقية الكاملة بالصوت والترانسكرايب المتزامن مع الصور الإسلامية</p>
            </div>
          </button>

          <button
            type="button"
            id="btn-hero-cinema-morning"
            className="cinema-promo-card is-morning"
            style={{ backgroundImage: `url('/art/cinema-morning-mosque.webp')` }}
            onClick={() => onOpenAdhkarCinema('morning')}
          >
            <div className="cinema-promo-scrim" />
            <div className="cinema-promo-body">
              <span className="cinema-promo-tag">
                <Sun size={12} /> فِيدْيُو مُتَزَامِنٌ أُوفْلَايْن • العَفَاسِي
              </span>
              <h3>أَذْكَارُ الصَّبَاحِ بِالصَّوْتِ وَالصُّورَةِ وَالكِتَابَة</h3>
              <p>مُفرّغة حرفيًا ومتزامنة مع كل جملة ينطقها الشيخ مشاري العفاسي</p>
            </div>
          </button>

          <button
            type="button"
            id="btn-hero-cinema-evening"
            className="cinema-promo-card is-evening"
            style={{ backgroundImage: `url('/art/cinema-evening-sanctuary.webp')` }}
            onClick={() => onOpenAdhkarCinema('evening')}
          >
            <div className="cinema-promo-scrim" />
            <div className="cinema-promo-body">
              <span className="cinema-promo-tag">
                <Moon size={12} /> فِيدْيُو مُتَزَامِنٌ • يُحَمَّلُ أُوفْلَايْن
              </span>
              <h3>أَذْكَارُ المَسَاءِ بِالصَّوْتِ وَالصُّورَةِ وَالكِتَابَة</h3>
              <p>صور مولّدة وكتابة متطابقة مع صوت العفاسي — حمّلها مرة وتعمل أوفلاين</p>
            </div>
          </button>

          {advancedSettings.fridayKahf.showFridayBanner && (
            <button
              type="button"
              id="btn-hero-kahf-friday"
              className={`cinema-promo-card is-kahf ${isFriday ? 'is-friday-glow' : ''}`}
              style={{ backgroundImage: `url('/art/cinema-kahf-friday.webp')` }}
              onClick={onOpenSurahAlKahf}
            >
              <div className="cinema-promo-scrim" />
              <div className="cinema-promo-body">
                <span className="cinema-promo-tag">
                  <BookOpen size={12} />{' '}
                  {isFriday ? 'نُورُ يَوْمِ الجُمُعَةِ الآنَ' : `تَذْكِيرُ الجُمُعَةِ (${advancedSettings.fridayKahf.timeHHMM})`}
                </span>
                <h3>قِرَاءَةُ سُورَةِ الكَهْفِ (ص ٢٩٣)</h3>
                <p>اضغط لفتح سورة الكهف في المصحف الشريف أو ضبط منبّه الجمعة</p>
              </div>
            </button>
          )}
        </section>

        {/* 2. CLEAR LIBRARY SECTION WITH VISIBLE SECTION ICONS DIRECTLY OPENABALE FROM HOME */}
        <section className="dashboard-library-section" aria-label="قسم المكتبة الإسلامية">
          <div className="section-heading-bar">
            <div>
              <h2 className="dashboard-section-title">۞ قِسْمُ المَكْتَبَةِ وَالرُّقْيَةِ الشَّرْعِيَّةِ ۞</h2>
              <p className="dashboard-section-sub">
                افتح المصحف الشريف أو أي قسم من أقسام الرقية والأذكار مباشرةً من الشاشة الرئيسية
              </p>
            </div>
          </div>

          <div className="library-quick-icons-row">
            <button
              type="button"
              id="btn-quick-icon-nufais-cinema"
              className="quick-lib-icon-tile"
              onClick={() => {
                soundEngine.playPageFlip('next', true);
                onOpenNufaisCinema('sakinah');
              }}
            >
              <img src="/art/icon-nufais-cinema.webp" alt="الرقية وآيات السكينة أحمد النفيس" />
              <span>الرُّقْيَةُ وَالسَّكِينَةُ (النُّفَيْس)</span>
            </button>

            <button
              type="button"
              id="btn-quick-icon-sheikhs-library"
              className="quick-lib-icon-tile"
              onClick={() => {
                soundEngine.playPageFlip('next', true);
                onOpenSheikhsLibrary();
              }}
            >
              <img src="/art/icon-sheikhs-folders.webp" alt="تسجيلات فولدرات الشيوخ" />
              <span>تَسْجِيلَاتُ الشُّيُوخ</span>
            </button>

            <button
              type="button"
              id="btn-quick-icon-mushaf-teacher"
              className="quick-lib-icon-tile"
              onClick={() => {
                soundEngine.playPageFlip('next', true);
                onOpenMushafTeacher();
              }}
            >
              <img src="/art/icon-mushaf-teacher.webp" alt="المصحف المعلم الحصري" />
              <span>المُصْحَفُ المُعَلِّم</span>
            </button>

            <button
              type="button"
              id="btn-quick-icon-kids-folder"
              className="quick-lib-icon-tile"
              onClick={() => {
                soundEngine.playPageFlip('next', true);
                onOpenKidsFolder();
              }}
            >
              <img src="/art/icon-kids-folder.webp" alt="عالم الطفل المسلم" />
              <span>عَالَمُ الطِّفْلِ المُسْلِم</span>
            </button>

            <button
              type="button"
              id="btn-quick-icon-quran-radio"
              className="quick-lib-icon-tile"
              onClick={() => {
                soundEngine.playCounterTap();
                onOpenQuranRadio();
              }}
            >
              <img src="/art/icon-quran-radio.webp" alt="إذاعة القرآن الكريم" />
              <span>إِذَاعَةُ القُرْآن</span>
            </button>

            <button
              type="button"
              id="btn-quick-icon-mushaf"
              className="quick-lib-icon-tile"
              onClick={() => {
                soundEngine.playPageFlip('next', true);
                onOpenHolyQuran();
              }}
            >
              <img src="/art/icon-holy-quran.webp" alt="القرآن الكريم" />
              <span>المُصْحَفُ الشَّرِيف</span>
            </button>

            <button
              type="button"
              id="btn-quick-icon-tasbih"
              className="quick-lib-icon-tile"
              onClick={() => {
                soundEngine.playCounterTap();
                onOpenTasbih();
              }}
            >
              <img src="/art/icon-tasbih.webp" alt="السبحة الإلكترونية" />
              <span>السُّبْحَةُ الإِلِكْتُرُونِيَّة</span>
            </button>

            <button
              type="button"
              id="btn-quick-icon-calendar"
              className="quick-lib-icon-tile"
              onClick={() => {
                soundEngine.playCounterTap();
                onOpenPrayerCalendar();
              }}
            >
              <img src="/art/icon-prayer-calendar.webp" alt="تقويم مواقيت الصلاة" />
              <span>تَقْوِيمُ المَوَاقِيت</span>
            </button>

            <button
              type="button"
              id="btn-quick-icon-mosques"
              className="quick-lib-icon-tile"
              onClick={() => {
                soundEngine.playCounterTap();
                onOpenNearbyMosques();
              }}
            >
              <img src="/art/icon-nearby-mosques.webp" alt="المساجد القريبة" />
              <span>المَسَاجِدُ القَرِيبَة</span>
            </button>

            {LIBRARY_BOOKS.map((book) => (
              <button
                key={`quick_${book.id}`}
                type="button"
                id={`btn-quick-icon-${book.id}`}
                className="quick-lib-icon-tile"
                onClick={() => {
                  soundEngine.playPageFlip('next', true);
                  if (book.id === 'ghareeb-mosuli') {
                    onOpenGhareebTab();
                  } else {
                    onSelectBook(book.id);
                  }
                }}
              >
                <img src={book.iconImage} alt={book.cardTitle} />
                <span>{book.cardTitle}</span>
              </button>
            ))}
          </div>

          {/* Live Spotify/Deezer-style Persistent Radio Bar right on the Dashboard */}
          <RadioMiniPlayerBar variant="dashboard" onOpenFullRadio={onOpenQuranRadio} />

          {/* Featured Interactive Spotlight: Kids Tafsir Video Book & Live Quran Radio */}
          <div className="islam-now-featured-grid">
            <button
              type="button"
              id="btn-dashboard-kids-folder"
              className="islam-now-feature-card is-kids-card"
              onClick={() => {
                soundEngine.playPageFlip('next', true);
                onOpenKidsFolder();
              }}
            >
              <div className="feature-card-art">
                <img src="/art/icon-kids-folder.webp" alt="مجلد عالم الطفل المسلم" />
              </div>
              <div className="feature-card-copy">
                <span className="feature-card-pill">
                  <Sparkles size={12} /> مجلّد عالم الطفل • ٣ أقسام ({KIDS_TAFSIR_CHAPTERS.length} تفسير + ٣٠ درس + ١٦ قصة)
                </span>
                <h3>عالم الطفل المسلم (القرآن والصلاة والأنبياء)</h3>
                <p>مجلّد واحد يجمع تفسير جزء عمّ المدمج، تعليم الصلاة والوضوء والآداب، وقصص الأنبياء للأطفال.</p>
                <span className="feature-card-cta">
                  <BookOpen size={14} /> افتح مجلّد الأطفال
                </span>
              </div>
            </button>

            <button
              type="button"
              id="btn-dashboard-quran-radio"
              className="islam-now-feature-card is-radio-card"
              onClick={() => {
                soundEngine.playCounterTap();
                onOpenQuranRadio();
              }}
            >
              <div className="feature-card-art is-round-art">
                <img src="/art/icon-quran-radio.webp" alt="إذاعة القرآن الكريم المباشرة" />
              </div>
              <div className="feature-card-copy">
                <span className="feature-card-pill is-live-pill">
                  ● بث مباشر الآن • القاهرة ومكة
                </span>
                <h3>إذاعة القرآن الكريم المباشرة</h3>
                <p>استمع لإذاعة القرآن الكريم من القاهرة ومكة والشيخ العفاسي وعبد الباسط بتحديث فوري للايف.</p>
                <span className="feature-card-cta">
                  <Play size={14} fill="currentColor" /> شغّل الراديو الآن
                </span>
              </div>
            </button>
          </div>

          {/* Sacred Holy Quran Full Card */}
          <div className="holy-quran-hero-wrapper">
            <button
              type="button"
              id="btn-open-holy-quran-tab"
              className="holy-quran-supreme-card"
              onClick={() => {
                soundEngine.playPageFlip('next', true);
                onOpenHolyQuran();
              }}
            >
              <div className="holy-quran-icon-frame">
                <img
                  src="/art/icon-holy-quran.webp"
                  alt="القرآن الكريم الكامل"
                  className="library-ai-icon"
                  draggable={false}
                />
                <span className="library-icon-ring" aria-hidden="true" />
              </div>

              <div className="holy-quran-card-body">
                <div className="holy-quran-badges-row">
                  <span className="supreme-gold-badge">
                    <Sparkles size={12} /> المُصْحَفُ الشَّرِيفُ الكَامِلُ • ٦٠٤ صَفَحَاتٍ
                  </span>
                  <span className="supreme-sub-badge">٣٠ جُزْءاً • ٦٠ حِزْباً • ١١٤ سُورَةً</span>
                </div>

                <h3 className="holy-quran-card-title">القُرْآنُ الكَرِيمُ المُرَتَّلُ وَالمُجَوَّدُ</h3>

                <p className="holy-quran-card-desc">
                  كتابُ اللهِ كاملاً بالرسم العثماني بالتصميم النهاري الفاتح والليلي الداكن والوضع العرضي لصفحة أو صفحتين، متزامناً مع ١٤ قارئاً والبحث الفوري.
                </p>

                <span className="holy-quran-open-cta">
                  <BookOpen size={15} />
                  <span>افْتَحِ المُصْحَفَ الشَّرِيفَ الكَامِلَ</span>
                </span>
              </div>
            </button>
          </div>

          {/* Ruqyah & Adhkar Books Detailed Cards Grid */}
          <div className="library-cards-grid">
            {LIBRARY_BOOKS.map((book) => (
              <button
                key={book.id}
                type="button"
                id={`btn-book-card-${book.id}`}
                className="library-book-card"
                onClick={() => {
                  soundEngine.playPageFlip('next', true);
                  onSelectBook(book.id);
                }}
              >
                <div className="library-icon-frame">
                  <img
                    src={book.iconImage}
                    alt={book.cardTitle}
                    className="library-ai-icon"
                    draggable={false}
                  />
                  <span className="library-icon-ring" aria-hidden="true" />
                </div>

                <div className="library-card-content">
                  <span className="library-card-badge">{book.cardBadge}</span>
                  <h3 className="library-card-title">{book.cardTitle}</h3>
                  <p className="library-card-desc">{book.cardSubtitle}</p>
                  <span className="library-open-cta">
                    <BookOpen size={14} />
                    <span>افْتَحِ السِّفْرَ الآنَ</span>
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
