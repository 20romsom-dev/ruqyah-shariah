import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  BookOpen,
  Columns2,
  FileText,
  Volume2,
  VolumeX,
  List,
  Plus,
  Minus,
  Download,
  Headphones,
  Palette,
  LayoutGrid,
} from 'lucide-react';
import {
  getLibraryBookById,
  type LibraryBookId,
} from './data/libraryCatalog';
import type { BookThemeId, FlipStyleId } from './data/themes';
import { buildBalancedPages } from './utils/bookPaginator';
import type { BookPageData, MeasuredBlockMetrics } from './utils/bookPaginator';
import { BookMeasurer } from './components/BookMeasurer';
import { InteractiveBook } from './components/InteractiveBook';
import type { InteractiveBookHandle } from './components/InteractiveBook';
import { AudioReciterDock } from './components/AudioReciterDock';
import { TocModal } from './components/TocModal';
import { AppearanceModal } from './components/AppearanceModal';
import { PreloadSplash } from './components/PreloadSplash';
import { LibraryHomeMenu } from './components/LibraryHomeMenu';
import { HolyQuranMushafView } from './components/HolyQuranMushafView';
import { useRecitationPlayer } from './hooks/useRecitationPlayer';
import { soundEngine } from './utils/soundEngine';
import { toArabicDigits } from './utils/arabicNumerals';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const COUNTERS_STORAGE_KEY = 'ruqyah_book_counters_v1';
const LISTENING_MODE_KEY = 'ruqyah_listening_enabled_v1';
const THEME_STORAGE_KEY = 'ruqyah_book_theme_v1';
const FLIP_STYLE_STORAGE_KEY = 'ruqyah_book_flip_style_v1';

export function App() {
  const [appPhase, setAppPhase] = useState<'preload' | 'menu' | 'reader' | 'mushaf'>('preload');
  const [selectedBookId, setSelectedBookId] = useState<LibraryBookId>('mas-ashiq');

  const activeBook = useMemo(
    () => getLibraryBookById(selectedBookId),
    [selectedBookId]
  );

  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 412,
    h: typeof window !== 'undefined' ? window.innerHeight : 880,
  }));

  const [modeOverride, setModeOverride] = useState<'auto' | 'single' | 'spread'>('auto');
  const [fontScale, setFontScale] = useState<number>(1);
  const [soundOn, setSoundOn] = useState<boolean>(() => soundEngine.enabled);
  const [listeningEnabled, setListeningEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem(LISTENING_MODE_KEY);
    return saved !== null ? saved !== 'false' : true;
  });
  const [themeId, setThemeId] = useState<BookThemeId>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as BookThemeId | null;
    return saved || 'emerald-cream';
  });
  const [flipStyle, setFlipStyle] = useState<FlipStyleId>(() => {
    const saved = localStorage.getItem(FLIP_STYLE_STORAGE_KEY) as FlipStyleId | null;
    return saved || 'flip3d';
  });
  const [tocOpen, setTocOpen] = useState<boolean>(false);
  const [appearanceOpen, setAppearanceOpen] = useState<boolean>(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const metricsCacheRef = useRef<Map<string, MeasuredBlockMetrics>>(new Map());
  const [measuredKey, setMeasuredKey] = useState<string>('');

  const [anchorBlockId, setAnchorBlockId] = useState<string | null>(null);
  const [position, setPosition] = useState<number>(0);

  const bookRef = useRef<InteractiveBookHandle | null>(null);

  const [counters, setCounters] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(COUNTERS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const countersRef = useRef<Record<string, number>>(counters);
  countersRef.current = counters;

  useEffect(() => {
    try {
      localStorage.setItem(COUNTERS_STORAGE_KEY, JSON.stringify(counters));
    } catch {
      // ignore
    }
  }, [counters]);

  const toggleListeningEnabled = useCallback((nextVal?: boolean) => {
    setListeningEnabled((prev) => {
      const next = nextVal !== undefined ? nextVal : !prev;
      localStorage.setItem(LISTENING_MODE_KEY, String(next));
      return next;
    });
  }, []);

  const handleSelectTheme = useCallback((nextTheme: BookThemeId) => {
    setThemeId(nextTheme);
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    soundEngine.playCounterTap();
  }, []);

  const handleSelectFlipStyle = useCallback((nextStyle: FlipStyleId) => {
    setFlipStyle(nextStyle);
    localStorage.setItem(FLIP_STYLE_STORAGE_KEY, nextStyle);
    soundEngine.playCounterTap();
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = themeId;
  }, [themeId]);

  useEffect(() => {
    let timer: number | null = null;
    const onResize = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setViewport({ w: window.innerWidth, h: window.innerHeight });
      }, 120);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const autoIsTwoPage = viewport.w >= viewport.h * 1.12 && viewport.w >= 560;
  const isTwoPage = modeOverride === 'auto' ? autoIsTwoPage : modeOverride === 'spread';

  const layout = useMemo(() => {
    const compactLandscape = viewport.h < 480;
    const topBarH = compactLandscape ? 38 : 46;
    const showDock = appPhase === 'mushaf' || listeningEnabled;
    const audioDockH = showDock ? (compactLandscape ? 44 : 54) : 6;
    const stageMarginY = compactLandscape ? 8 : 16;
    const availH = Math.max(230, viewport.h - topBarH - audioDockH - stageMarginY);

    let leafW: number;
    let leafH: number;

    if (isTwoPage) {
      const maxSpreadW = Math.min(viewport.w - 30, 1240);
      const leafAspect = compactLandscape ? 1.14 : 0.75;
      const idealLeafW = Math.floor(availH * leafAspect);
      leafW = Math.max(250, Math.min(Math.floor(maxSpreadW / 2), idealLeafW));
      leafH = compactLandscape ? availH : Math.min(availH, Math.floor(leafW * 1.46));
    } else {
      const maxSingleW = Math.min(viewport.w - 18, 560);
      leafH = Math.min(availH, 860);
      leafW = Math.max(260, Math.min(maxSingleW, Math.floor(leafH * 0.76)));
    }

    const padX = compactLandscape ? 14 : leafW < 340 ? 15 : 22;
    const padY = compactLandscape ? 5 : 9;
    const runningHeaderH = compactLandscape ? 25 : 31;
    const runningFooterH = compactLandscape ? 23 : 28;

    const baseAutoScale = compactLandscape ? 0.82 : leafW < 340 ? 0.9 : 1.0;
    const effectiveFontScale = Number((baseAutoScale * fontScale).toFixed(3));

    const innerW = Math.max(180, leafW - padX * 2 - 4);
    const innerH = Math.max(150, leafH - runningHeaderH - runningFooterH - padY * 2);

    return {
      compactLandscape,
      leafW,
      leafH,
      padX,
      padY,
      runningHeaderH,
      runningFooterH,
      innerW,
      innerH,
      effectiveFontScale,
    };
  }, [viewport.w, viewport.h, isTwoPage, fontScale, listeningEnabled, appPhase]);

  const currentMeasureKey = `${activeBook.id}_${layout.innerW}_${layout.effectiveFontScale}`;
  const cachedMetrics = metricsCacheRef.current.get(currentMeasureKey) || null;

  const handleMeasured = useCallback(
    (m: MeasuredBlockMetrics) => {
      metricsCacheRef.current.set(currentMeasureKey, m);
      setMeasuredKey(currentMeasureKey);
    },
    [currentMeasureKey]
  );

  const pages: BookPageData[] = useMemo(() => {
    const activeMetrics: MeasuredBlockMetrics = cachedMetrics || {
      surahs: {},
      duaChromeHeight: {},
      proseChromeHeight: {},
      atomicHeights: {},
    };
    return buildBalancedPages(activeBook.blocks, activeMetrics, layout.innerH);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBook, cachedMetrics, measuredKey, layout.innerH]);

  const maxPosition = isTwoPage ? Math.ceil(pages.length / 2) + 1 : pages.length + 1;

  useEffect(() => {
    if (position === 0) return;
    if (position > maxPosition) {
      setPosition(maxPosition);
      return;
    }
    if (anchorBlockId) {
      const foundPage = pages.find((p) =>
        p.slices.some((s) => s.sourceBlockId === anchorBlockId)
      );
      if (foundPage) {
        const targetPos = isTwoPage
          ? Math.ceil(foundPage.pageNumber / 2)
          : foundPage.pageNumber;
        if (targetPos !== position) {
          setPosition(targetPos);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTwoPage, pages]);

  const handlePositionChange = useCallback(
    (newPos: number) => {
      const clamped = Math.max(0, Math.min(maxPosition, newPos));
      setPosition(clamped);

      if (clamped === 0 || clamped === maxPosition) {
        setAnchorBlockId(null);
      } else {
        const pageIdx = isTwoPage ? (clamped - 1) * 2 : clamped - 1;
        const firstSlice = pages[pageIdx]?.slices[0];
        if (firstSlice) {
          setAnchorBlockId(firstSlice.sourceBlockId);
        }
      }
    },
    [maxPosition, isTwoPage, pages]
  );

  const visiblePageNumbers = useMemo(() => {
    if (position <= 0 || position >= maxPosition) return [];
    if (isTwoPage) {
      const rPage = (position - 1) * 2 + 1;
      return [rPage, rPage + 1];
    }
    return [position];
  }, [position, maxPosition, isTwoPage]);

  const handleDecrementCounter = useCallback((id: string, target: number) => {
    setCounters((prev) => {
      const cur = prev[id] !== undefined ? prev[id] : target;
      return { ...prev, [id]: Math.max(0, cur - 1) };
    });
  }, []);

  const handleResetCounter = useCallback((id: string, target: number) => {
    setCounters((prev) => ({ ...prev, [id]: target }));
  }, []);

  const handleResetAllCounters = useCallback(() => {
    soundEngine.playCounterTap();
    setCounters((prev) => {
      const next = { ...prev };
      for (const b of activeBook.blocks) {
        if ('counter' in b && b.counter) {
          delete next[b.counter.id];
        }
      }
      return next;
    });
  }, [activeBook]);

  const positionLatestRef = useRef(position);
  positionLatestRef.current = position;

  const ensurePageVisibleForAudio = useCallback(
    (pageNumber1Based: number) => {
      const targetPos = isTwoPage
        ? Math.ceil(pageNumber1Based / 2)
        : pageNumber1Based;
      if (targetPos !== positionLatestRef.current) {
        if (bookRef.current) {
          bookRef.current.animateToPosition(targetPos);
        } else {
          handlePositionChange(targetPos);
        }
      }
    },
    [isTwoPage, handlePositionChange]
  );

  const player = useRecitationPlayer({
    listeningEnabled: listeningEnabled && appPhase === 'reader',
    pages,
    visiblePageNumbers,
    countersRef,
    onDecrementCounter: handleDecrementCounter,
    onEnsurePageVisible: ensurePageVisibleForAudio,
  });

  const handleSelectBookFromMenu = useCallback(
    (bookId: LibraryBookId) => {
      player.stopPlayback();
      setSelectedBookId(bookId);
      setAnchorBlockId(null);
      setPosition(0);
      setAppPhase('reader');
    },
    [player]
  );

  const handleReturnToLibraryMenu = useCallback(() => {
    player.stopPlayback();
    soundEngine.playCounterTap();
    setTocOpen(false);
    setAppPhase('menu');
  }, [player]);

  const handleJumpToPage = useCallback(
    (pageNumber1Based: number) => {
      const targetPos = isTwoPage
        ? Math.ceil(pageNumber1Based / 2)
        : pageNumber1Based;
      if (bookRef.current) {
        bookRef.current.animateToPosition(targetPos);
      } else {
        handlePositionChange(targetPos);
      }
    },
    [isTwoPage, handlePositionChange]
  );

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundEngine.setEnabled(next);
    if (next) soundEngine.playCounterTap();
  };

  const statusLabel = useMemo(() => {
    if (position === 0) return activeBook.cardTitle;
    if (position >= maxPosition) return 'الغِلَافُ الخَلْفِيُّ';
    if (isTwoPage) {
      const rPage = (position - 1) * 2 + 1;
      const lPage = rPage + 1;
      return `ص ${toArabicDigits(rPage)} – ${toArabicDigits(lPage)} مِنْ ${toArabicDigits(pages.length)}`;
    }
    return `صَفْحَة ${toArabicDigits(position)} مِنْ ${toArabicDigits(pages.length)}`;
  }, [position, maxPosition, isTwoPage, pages.length, activeBook.cardTitle]);

  const progressPct = maxPosition > 0 ? Math.round((position / maxPosition) * 100) : 0;

  return (
    <div
      className={`app-sanctuary-shell ${layout.compactLandscape ? 'is-compact-landscape' : ''}`}
      data-theme={themeId}
      style={
        {
          '--leaf-w': `${layout.leafW}px`,
          '--leaf-h': `${layout.leafH}px`,
          '--page-pad-x': `${layout.padX}px`,
          '--page-pad-y': `${layout.padY}px`,
          '--running-header-h': `${layout.runningHeaderH}px`,
          '--running-footer-h': `${layout.runningFooterH}px`,
          '--book-font-scale': layout.effectiveFontScale,
        } as React.CSSProperties
      }
    >
      {/* 1. Animated Islamic Preload Splash (2s morph + sound + sparkle burst) */}
      {appPhase === 'preload' && (
        <PreloadSplash onComplete={() => setAppPhase('menu')} />
      )}

      {/* 2. Sanctuary Home Library Menu (Holy Quran Tab + 4 AI-Illustrated Books) */}
      {appPhase === 'menu' && (
        <LibraryHomeMenu
          onOpenHolyQuran={() => {
            player.stopPlayback();
            setAppPhase('mushaf');
          }}
          onSelectBook={handleSelectBookFromMenu}
          onOpenAppearance={() => setAppearanceOpen(true)}
          listeningEnabled={listeningEnabled}
          onToggleListening={() => toggleListeningEnabled()}
        />
      )}

      {/* 2B. Complete 604-Page Sacred Holy Quran Mushaf Reader */}
      {appPhase === 'mushaf' && (
        <HolyQuranMushafView
          isTwoPage={isTwoPage}
          flipStyle={flipStyle}
          onBackToLibrary={handleReturnToLibraryMenu}
          onOpenAppearance={() => setAppearanceOpen(true)}
        />
      )}

      {/* 3. Interactive Book Reader Stage */}
      {appPhase === 'reader' && (
        <>
          {!cachedMetrics && (
            <BookMeasurer
              key={currentMeasureKey}
              blocks={activeBook.blocks}
              innerWidth={layout.innerW}
              fontScale={layout.effectiveFontScale}
              onMeasured={handleMeasured}
            />
          )}

          {/* Top Editorial Sanctuary Bar — Clean & Responsive on Mobile + Desktop */}
          <header className="sanctuary-topbar">
            <div className="topbar-right">
              {/* Return to Library Menu Button */}
              <button
                type="button"
                id="btn-back-library"
                className="topbar-btn library-home-btn"
                onClick={handleReturnToLibraryMenu}
                title="العودة إلى قائمة المكتبة الرئيسية"
              >
                <LayoutGrid size={15} />
                <span className="btn-label-hide-xs">المَكْتَبَة</span>
              </button>

              <button
                type="button"
                id="btn-open-toc"
                className="topbar-btn gold-accent-btn"
                onClick={() => setTocOpen(true)}
                title="فهرس الأبواب والسور والأدعية"
              >
                <List size={16} />
                <span className="btn-label-hide-xs">الفِهْرِس</span>
              </button>

              {/* Master Enable / Disable Listening Mode Button */}
              <button
                type="button"
                id="btn-toggle-listening-mode"
                className={`topbar-btn listening-master-toggle ${listeningEnabled ? 'is-enabled' : 'is-disabled'}`}
                onClick={() => toggleListeningEnabled()}
                title={
                  listeningEnabled
                    ? 'وضع الاستماع المتزامن مُفعّل (اضغط للتعطيل)'
                    : 'وضع الاستماع مُعطّل (اضغط لتفعيل الاستماع المتزامن)'
                }
              >
                <Headphones size={15} />
                <span className="listening-label-full">
                  {listeningEnabled ? 'الاسْتِمَاع: مُفَعَّل' : 'الاسْتِمَاع: مُعَطَّل'}
                </span>
                <span className="listening-label-short">
                  {listeningEnabled ? 'مُفَعَّل' : 'مُعَطَّل'}
                </span>
              </button>

              {position > 0 && (
                <button
                  type="button"
                  id="btn-go-cover"
                  className="topbar-btn desktop-only-control"
                  onClick={() => {
                    soundEngine.playPageFlip('prev', true);
                    handlePositionChange(0);
                  }}
                  title="العودة للغلاف"
                >
                  <BookOpen size={15} />
                  <span>الغِلَاف</span>
                </button>
              )}
            </div>

            <div className="topbar-center">
              <span className="page-status-pill">{statusLabel}</span>
              <div className="mini-progress-track" aria-hidden="true">
                <div className="mini-progress-fill" style={{ width: `${progressPct}%` }} />
              </div>
            </div>

            <div className="topbar-left">
              <button
                type="button"
                id="btn-open-appearance"
                className="topbar-btn appearance-trigger-btn"
                onClick={() => setAppearanceOpen(true)}
                title="تغيير الثيم وطريقة حركة التقليب والإعدادات"
                aria-label="المظهر والحركة"
              >
                <Palette size={15} />
                <span className="btn-label-hide-xs">المَظْهَر</span>
              </button>

              <div className="font-scale-group desktop-only-control">
                <button
                  type="button"
                  id="btn-font-dec"
                  className="topbar-icon-btn"
                  onClick={() => setFontScale((s) => Math.max(0.84, Number((s - 0.08).toFixed(2))))}
                  title="تصغير الخط"
                  aria-label="تصغير الخط"
                >
                  <Minus size={14} />
                </button>
                <button
                  type="button"
                  id="btn-font-inc"
                  className="topbar-icon-btn"
                  onClick={() => setFontScale((s) => Math.min(1.22, Number((s + 0.08).toFixed(2))))}
                  title="تكبير الخط"
                  aria-label="تكبير الخط"
                >
                  <Plus size={14} />
                </button>
              </div>

              <button
                type="button"
                id="btn-toggle-spread"
                className="topbar-icon-btn desktop-only-control"
                onClick={() =>
                  setModeOverride((prev) => {
                    if (prev === 'auto') return isTwoPage ? 'single' : 'spread';
                    return 'auto';
                  })
                }
                title={isTwoPage ? 'عرض صفحة واحدة' : 'عرض صفحتين متقابلتين'}
                aria-label="تبديل وضع الصفحة الواحدة والصفحتين"
              >
                {isTwoPage ? <FileText size={15} /> : <Columns2 size={15} />}
              </button>

              <button
                type="button"
                id="btn-toggle-sound"
                className="topbar-icon-btn desktop-only-control"
                onClick={toggleSound}
                title={soundOn ? 'كتم صوت تقليب الورق' : 'تشغيل صوت تقليب الورق'}
                aria-label="تبديل صوت التقليب"
              >
                {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
              </button>

              {installPrompt ? (
                <button
                  type="button"
                  id="btn-pwa-install"
                  className="topbar-btn install-pill-btn desktop-only-control"
                  onClick={async () => {
                    await installPrompt.prompt();
                    setInstallPrompt(null);
                  }}
                >
                  <Download size={14} />
                  <span>تَثْبِيت</span>
                </button>
              ) : (
                <a
                  href="/downloads/Ruqyah-Shariah-Book.apk"
                  download="Ruqyah-Shariah-Book.apk"
                  id="btn-apk-topbar"
                  className="topbar-btn install-pill-btn desktop-only-control"
                  title="تحميل تطبيق الأندرويد APK"
                >
                  <Download size={14} />
                  <span>APK</span>
                </a>
              )}
            </div>
          </header>

          {/* Main 120FPS GPU Interactive Book Stage */}
          <main className="sanctuary-book-main">
            <InteractiveBook
              ref={bookRef}
              bookMeta={activeBook}
              isTwoPage={isTwoPage}
              flipStyle={flipStyle}
              pages={pages}
              position={position}
              maxPosition={maxPosition}
              onChangePosition={handlePositionChange}
              counters={counters}
              listeningEnabled={listeningEnabled}
              activeUnitDomId={player.activeUnitDomId}
              onClickPlayUnit={player.playFromUnitDomId}
              onDecrementCounter={handleDecrementCounter}
              onResetCounter={handleResetCounter}
              onOpenToc={() => setTocOpen(true)}
              apkAvailable={true}
            />
          </main>

          {/* Bottom Synchronized Reciter & Ruqyah Audio Dock */}
          {listeningEnabled && (
            <footer className="sanctuary-audio-footer">
              <AudioReciterDock
                reciter={player.reciter}
                onChangeReciter={player.changeReciter}
                isPlaying={player.isPlaying}
                isLoadingAudio={player.isLoadingAudio}
                currentItem={player.currentItem}
                repeatByCounter={player.repeatByCounter}
                onToggleRepeatByCounter={() => player.setRepeatByCounter((v) => !v)}
                includeDuas={player.includeDuas}
                onToggleIncludeDuas={() => player.setIncludeDuas((v) => !v)}
                onDisableListening={() => toggleListeningEnabled(false)}
                progressFillRef={player.progressFillRef}
                onTogglePlay={player.togglePlayPause}
                onSkipNext={player.skipNextItem}
                onSkipPrev={player.skipPrevItem}
              />
            </footer>
          )}

          <TocModal
            open={tocOpen}
            onClose={() => setTocOpen(false)}
            bookMeta={activeBook}
            pages={pages}
            onJumpToPage={handleJumpToPage}
            onResetAllCounters={handleResetAllCounters}
          />
        </>
      )}

      <AppearanceModal
        isOpen={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
        themeId={themeId}
        onSelectTheme={handleSelectTheme}
        flipStyle={flipStyle}
        onSelectFlipStyle={handleSelectFlipStyle}
        fontScale={fontScale}
        onChangeFontScale={setFontScale}
        isTwoPage={isTwoPage}
        onToggleSpread={() =>
          setModeOverride((prev) => {
            if (prev === 'auto') return isTwoPage ? 'single' : 'spread';
            return 'auto';
          })
        }
        soundOn={soundOn}
        onToggleSound={toggleSound}
        canGoCover={appPhase === 'reader' && position > 0}
        onGoCover={() => {
          soundEngine.playPageFlip('prev', true);
          handlePositionChange(0);
        }}
        hasInstallPrompt={Boolean(installPrompt)}
        onInstallPwa={async () => {
          if (!installPrompt) return;
          await installPrompt.prompt();
          setInstallPrompt(null);
        }}
      />
    </div>
  );
}

export default App;
