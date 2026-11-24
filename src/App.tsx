import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
} from 'lucide-react';
import { BOOK_BLOCKS } from './data/bookContent';
import { buildBalancedPages } from './utils/bookPaginator';
import type { BookPageData, MeasuredBlockMetrics } from './utils/bookPaginator';
import { BookMeasurer } from './components/BookMeasurer';
import { InteractiveBook } from './components/InteractiveBook';
import { TocModal } from './components/TocModal';
import { soundEngine } from './utils/soundEngine';
import { toArabicDigits } from './utils/arabicNumerals';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const COUNTERS_STORAGE_KEY = 'ruqyah_book_counters_v1';

export function App() {
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 412,
    h: typeof window !== 'undefined' ? window.innerHeight : 880,
  }));

  const [modeOverride, setModeOverride] = useState<'auto' | 'single' | 'spread'>('auto');
  const [fontScale, setFontScale] = useState<number>(1);
  const [soundOn, setSoundOn] = useState<boolean>(() => soundEngine.enabled);
  const [tocOpen, setTocOpen] = useState<boolean>(false);
  const [metrics, setMetrics] = useState<MeasuredBlockMetrics | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  // Saved reading anchor block ID so rotating phone preserves reading spot
  const [anchorBlockId, setAnchorBlockId] = useState<string | null>(null);
  const [position, setPosition] = useState<number>(0);

  // Persistent repetition countdown states
  const [counters, setCounters] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(COUNTERS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(COUNTERS_STORAGE_KEY, JSON.stringify(counters));
    } catch {
      // ignore
    }
  }, [counters]);

  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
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
  const isTwoPage =
    modeOverride === 'auto' ? autoIsTwoPage : modeOverride === 'spread';

  // Compute responsive physical book leaf dimensions with zero-scroll precision
  const layout = useMemo(() => {
    const compactLandscape = viewport.h < 480;
    const topBarH = compactLandscape ? 38 : 48;
    const bottomNavH = compactLandscape ? 34 : 46;
    const stageMarginY = compactLandscape ? 10 : 18;
    const availH = Math.max(250, viewport.h - topBarH - bottomNavH - stageMarginY);

    let leafW: number;
    let leafH: number;

    if (isTwoPage) {
      const maxSpreadW = Math.min(viewport.w - 24, 1220);
      const leafAspect = compactLandscape ? 1.12 : 0.75;
      const idealLeafW = Math.floor(availH * leafAspect);
      leafW = Math.max(250, Math.min(Math.floor(maxSpreadW / 2), idealLeafW));
      leafH = compactLandscape ? availH : Math.min(availH, Math.floor(leafW * 1.46));
    } else {
      const maxSingleW = Math.min(viewport.w - 16, 560);
      leafH = Math.min(availH, 860);
      leafW = Math.max(260, Math.min(maxSingleW, Math.floor(leafH * 0.76)));
    }

    const padX = compactLandscape ? 14 : leafW < 340 ? 15 : 22;
    const padY = compactLandscape ? 6 : 10;
    const runningHeaderH = compactLandscape ? 26 : 32;
    const runningFooterH = compactLandscape ? 24 : 30;

    // Responsive base scale so compact landscape phones comfortably fit rich content
    const baseAutoScale = compactLandscape ? 0.82 : leafW < 340 ? 0.9 : 1.0;
    const effectiveFontScale = Number((baseAutoScale * fontScale).toFixed(3));

    const innerW = Math.max(180, leafW - padX * 2 - 4);
    const innerH = Math.max(160, leafH - runningHeaderH - runningFooterH - padY * 2);

    return {
      compactLandscape,
      topBarH,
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
  }, [viewport.w, viewport.h, isTwoPage, fontScale]);

  const handleMeasured = useCallback((m: MeasuredBlockMetrics) => {
    setMetrics(m);
  }, []);

  const pages: BookPageData[] = useMemo(() => {
    const activeMetrics: MeasuredBlockMetrics = metrics || {
      surahs: {},
      duaChromeHeight: {},
      proseChromeHeight: {},
      atomicHeights: {},
    };
    return buildBalancedPages(BOOK_BLOCKS, activeMetrics, layout.innerH);
  }, [metrics, layout.innerH]);

  const maxPosition = isTwoPage ? Math.ceil(pages.length / 2) + 1 : pages.length + 1;

  // Keep reading position synced to anchorBlockId when switching between 1-page and 2-page or resizing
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

  const handleJumpToPage = useCallback(
    (pageNumber1Based: number) => {
      soundEngine.playPageFlip('next', false);
      const targetPos = isTwoPage
        ? Math.ceil(pageNumber1Based / 2)
        : pageNumber1Based;
      handlePositionChange(targetPos);
    },
    [isTwoPage, handlePositionChange]
  );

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
    setCounters({});
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundEngine.setEnabled(next);
    if (next) soundEngine.playCounterTap();
  };

  // Current visible page indicator text
  const statusLabel = useMemo(() => {
    if (position === 0) return 'الغِلَافُ الأَمَامِيُّ';
    if (position >= maxPosition) return 'الغِلَافُ الخَلْفِيُّ';
    if (isTwoPage) {
      const rPage = (position - 1) * 2 + 1;
      const lPage = rPage + 1;
      return `ص ${toArabicDigits(rPage)} – ${toArabicDigits(lPage)} مِنْ ${toArabicDigits(pages.length)}`;
    }
    return `صَفْحَة ${toArabicDigits(position)} مِنْ ${toArabicDigits(pages.length)}`;
  }, [position, maxPosition, isTwoPage, pages.length]);

  const progressPct = maxPosition > 0 ? Math.round((position / maxPosition) * 100) : 0;

  return (
    <div
      className={`app-sanctuary-shell ${layout.compactLandscape ? 'is-compact-landscape' : ''}`}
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
      {/* Hidden Real-DOM HarfBuzz Measurement Stage */}
      <BookMeasurer
        blocks={BOOK_BLOCKS}
        innerWidth={layout.innerW}
        fontScale={layout.effectiveFontScale}
        onMeasured={handleMeasured}
      />

      {/* Minimal Top Sanctuary Bar */}
      <header className="sanctuary-topbar">
        <div className="topbar-right">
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

          {position > 0 && (
            <button
              type="button"
              id="btn-go-cover"
              className="topbar-btn"
              onClick={() => {
                soundEngine.playPageFlip('prev', true);
                handlePositionChange(0);
              }}
              title="العودة للغلاف"
            >
              <BookOpen size={15} />
              <span className="btn-label-hide-sm">الغِلَاف</span>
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
          <div className="font-scale-group">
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
            className="topbar-icon-btn"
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
            className="topbar-icon-btn"
            onClick={toggleSound}
            title={soundOn ? 'كتم صوت تقليب الصفحات' : 'تشغيل صوت تقليب الصفحات'}
            aria-label="تبديل الصوت"
          >
            {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>

          {installPrompt ? (
            <button
              type="button"
              id="btn-pwa-install"
              className="topbar-btn install-pill-btn"
              onClick={async () => {
                await installPrompt.prompt();
                setInstallPrompt(null);
              }}
            >
              <Download size={14} />
              <span className="btn-label-hide-sm">تَثْبِيت</span>
            </button>
          ) : (
            <a
              href="/downloads/Ruqyah-Shariah-Book.apk"
              download="Ruqyah-Shariah-Book.apk"
              id="btn-apk-topbar"
              className="topbar-btn install-pill-btn"
              title="تحميل تطبيق الأندرويد APK"
            >
              <Download size={14} />
              <span className="btn-label-hide-sm">APK</span>
            </a>
          )}
        </div>
      </header>

      {/* Main Zero-Scroll Interactive Book Stage */}
      <main className="sanctuary-book-main">
        <InteractiveBook
          isTwoPage={isTwoPage}
          pages={pages}
          position={position}
          maxPosition={maxPosition}
          onChangePosition={handlePositionChange}
          counters={counters}
          onDecrementCounter={handleDecrementCounter}
          onResetCounter={handleResetCounter}
          onOpenToc={() => setTocOpen(true)}
          apkAvailable={true}
        />
      </main>

      {/* Table of Contents & Counters Drawer */}
      <TocModal
        open={tocOpen}
        onClose={() => setTocOpen(false)}
        pages={pages}
        onJumpToPage={handleJumpToPage}
        onResetAllCounters={handleResetAllCounters}
      />
    </div>
  );
}

export default App;
