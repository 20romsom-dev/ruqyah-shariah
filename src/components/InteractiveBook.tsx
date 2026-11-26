import React, {
  useRef,
  useState,
  useEffect,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { BookPageData } from '../utils/bookPaginator';
import type { FlipStyleId } from '../data/themes';
import type { LibraryBookDefinition } from '../data/libraryCatalog';
import { BookPageSurface } from './BookPageSurface';
import { soundEngine } from '../utils/soundEngine';

export interface InteractiveBookHandle {
  animateToPosition: (targetPos: number) => void;
}

interface InteractiveBookProps {
  bookMeta: LibraryBookDefinition;
  isTwoPage: boolean;
  flipStyle: FlipStyleId;
  pages: BookPageData[];
  position: number;
  maxPosition: number;
  onChangePosition: (newPos: number) => void;
  counters: Record<string, number>;
  listeningEnabled: boolean;
  activeUnitDomId: string | null;
  onClickPlayUnit: (unitDomId: string) => void;
  onDecrementCounter: (id: string, target: number) => void;
  onResetCounter: (id: string, target: number) => void;
  onOpenToc: () => void;
  apkAvailable: boolean;
}

export const InteractiveBook = forwardRef<InteractiveBookHandle, InteractiveBookProps>(
  (
    {
      bookMeta,
      isTwoPage,
      flipStyle,
      pages,
      position,
      maxPosition,
      onChangePosition,
      counters,
      listeningEnabled,
      activeUnitDomId,
      onClickPlayUnit,
      onDecrementCounter,
      onResetCounter,
      onOpenToc,
      apkAvailable,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    // React state ONLY toggles when flip starts or finishes (0 re-renders during 60fps animation!)
    const [flipDir, setFlipDir] = useState<'next' | 'prev' | null>(null);

    // Direct GPU DOM refs updated at 60-120fps without touching React VDOM
    const flippingLeafRef = useRef<HTMLDivElement | null>(null);
    const underShadowARef = useRef<HTMLDivElement | null>(null);
    const underShadowBRef = useRef<HTMLDivElement | null>(null);
    const sheenFrontRef = useRef<HTMLDivElement | null>(null);
    const sheenBackRef = useRef<HTMLDivElement | null>(null);

    const progressRef = useRef<number>(0);
    const flipDirRef = useRef<'next' | 'prev' | null>(null);
    const isSettlingRef = useRef<boolean>(false);
    const rafRef = useRef<number | null>(null);
    const positionRef = useRef<number>(position);
    positionRef.current = position;

    const dragRef = useRef<{
      active: boolean;
      pointerId: number;
      startX: number;
      startY: number;
      startTime: number;
      lockedDir: 'next' | 'prev' | null;
      width: number;
    }>({
      active: false,
      pointerId: -1,
      startX: 0,
      startY: 0,
      startTime: 0,
      lockedDir: null,
      width: 340,
    });

    const canGoNext = position < maxPosition;
    const canGoPrev = position > 0;

    const stopRaf = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    useEffect(() => () => stopRaf(), []);

    /**
     * Direct GPU style mutation — ZERO React re-renders per frame!
     */
    const applyGpuProgress = useCallback(
      (dir: 'next' | 'prev', p: number) => {
        progressRef.current = p;
        const leaf = flippingLeafRef.current;
        if (!leaf) return;

        const sinS = Math.sin(p * Math.PI);

        if (!isTwoPage) {
          // 1-Page Portrait Mode
          if (flipStyle === 'slide') {
            const tx = dir === 'next' ? p * 102 : (1 - p) * 102;
            leaf.style.transform = `translate3d(${tx.toFixed(2)}%, 0, 0)`;
            leaf.style.opacity = '1';
            if (underShadowARef.current) {
              underShadowARef.current.style.opacity = ((dir === 'next' ? 1 - p : p) * 0.28).toFixed(3);
            }
            if (sheenFrontRef.current) sheenFrontRef.current.style.opacity = '0';
          } else if (flipStyle === 'stack') {
            const k = dir === 'next' ? p : 1 - p;
            const tx = k * 106;
            const ty = -k * 14;
            const sc = 1 - k * 0.08;
            const rz = k * 3.5;
            const op = k > 0.8 ? Math.max(0, (1 - k) / 0.2) : 1;
            leaf.style.transform = `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(3)}) rotateZ(${rz.toFixed(2)}deg)`;
            leaf.style.opacity = op.toFixed(3);
            if (underShadowARef.current) {
              underShadowARef.current.style.opacity = ((1 - k) * 0.34).toFixed(3);
            }
            if (sheenFrontRef.current) {
              sheenFrontRef.current.style.opacity = (sinS * 0.16).toFixed(3);
            }
          } else if (flipStyle === 'fade') {
            const k = dir === 'next' ? 1 - p : p;
            const sc = 0.982 + k * 0.018;
            leaf.style.transform = `translate3d(0, 0, 0) scale(${sc.toFixed(3)})`;
            leaf.style.opacity = k.toFixed(3);
            if (underShadowARef.current) underShadowARef.current.style.opacity = '0';
            if (sheenFrontRef.current) sheenFrontRef.current.style.opacity = '0';
          } else {
            // Default: flip3d
            if (dir === 'next') {
              const deg = p * 172;
              const op = p > 0.84 ? Math.max(0, (1 - p) / 0.16) : 1;
              leaf.style.transform = `perspective(1900px) translate3d(0,0,0) rotateY(${deg.toFixed(2)}deg)`;
              leaf.style.opacity = op.toFixed(3);
              if (underShadowARef.current) {
                underShadowARef.current.style.opacity = ((1 - p) * 0.4).toFixed(3);
              }
            } else {
              const deg = (1 - p) * 172;
              const op = p < 0.14 ? p / 0.14 : 1;
              leaf.style.transform = `perspective(1900px) translate3d(0,0,0) rotateY(${deg.toFixed(2)}deg)`;
              leaf.style.opacity = op.toFixed(3);
              if (underShadowARef.current) {
                underShadowARef.current.style.opacity = (p * 0.4).toFixed(3);
              }
            }
            if (sheenFrontRef.current) {
              sheenFrontRef.current.style.opacity = (sinS * 0.36).toFixed(3);
            }
          }
        } else {
          // 2-Page Spread Landscape Mode
          if (flipStyle === 'slide') {
            const tx = dir === 'next' ? p * 100 : -p * 100;
            const op = Math.max(0, 1 - p * 0.85);
            leaf.style.transform = `translate3d(${tx.toFixed(2)}%, 0, 0)`;
            leaf.style.opacity = op.toFixed(3);
            if (underShadowARef.current) underShadowARef.current.style.opacity = ((1 - p) * 0.2).toFixed(3);
            if (underShadowBRef.current) underShadowBRef.current.style.opacity = (p * 0.2).toFixed(3);
            if (sheenFrontRef.current) sheenFrontRef.current.style.opacity = '0';
            if (sheenBackRef.current) sheenBackRef.current.style.opacity = '0';
          } else if (flipStyle === 'stack') {
            const tx = dir === 'next' ? p * 75 : -p * 75;
            const sc = 1 - sinS * 0.06;
            const op = Math.max(0, 1 - p * 0.92);
            leaf.style.transform = `translate3d(${tx.toFixed(2)}%, ${(-sinS * 10).toFixed(1)}px, 0) scale(${sc.toFixed(3)})`;
            leaf.style.opacity = op.toFixed(3);
            if (underShadowARef.current) underShadowARef.current.style.opacity = ((1 - p) * 0.26).toFixed(3);
            if (underShadowBRef.current) underShadowBRef.current.style.opacity = (p * 0.26).toFixed(3);
            if (sheenFrontRef.current) sheenFrontRef.current.style.opacity = (sinS * 0.14).toFixed(3);
            if (sheenBackRef.current) sheenBackRef.current.style.opacity = '0';
          } else if (flipStyle === 'fade') {
            const op = Math.max(0, 1 - p);
            leaf.style.transform = `translate3d(0, 0, 0) scale(${(1 - p * 0.015).toFixed(3)})`;
            leaf.style.opacity = op.toFixed(3);
            if (underShadowARef.current) underShadowARef.current.style.opacity = '0';
            if (underShadowBRef.current) underShadowBRef.current.style.opacity = '0';
            if (sheenFrontRef.current) sheenFrontRef.current.style.opacity = '0';
            if (sheenBackRef.current) sheenBackRef.current.style.opacity = '0';
          } else {
            // Default: flip3d
            const deg = dir === 'next' ? p * 180 : -p * 180;
            leaf.style.transform = `perspective(2400px) translate3d(0,0,0) rotateY(${deg.toFixed(2)}deg)`;
            leaf.style.opacity = '1';

            if (underShadowARef.current) {
              underShadowARef.current.style.opacity = ((1 - p) * 0.38).toFixed(3);
            }
            if (underShadowBRef.current) {
              underShadowBRef.current.style.opacity = (p * 0.38).toFixed(3);
            }
            if (sheenFrontRef.current) {
              sheenFrontRef.current.style.opacity = (sinS * 0.34).toFixed(3);
            }
            if (sheenBackRef.current) {
              sheenBackRef.current.style.opacity = (sinS * 0.34).toFixed(3);
            }
          }
        }
      },
      [isTwoPage, flipStyle]
    );

    // Ensure initial transform is painted the instant `flipDir` mounts the flipping leaf
    useEffect(() => {
      if (flipDir) {
        applyGpuProgress(flipDir, progressRef.current);
      }
    }, [flipDir, applyGpuProgress]);

    const settleFlip = useCallback(
      (direction: 'next' | 'prev', fromP: number, target: 0 | 1) => {
        stopRaf();
        isSettlingRef.current = true;
        flipDirRef.current = direction;
        progressRef.current = fromP;
        setFlipDir(direction);

        const dist = Math.abs(target - fromP);
        const duration = Math.max(180, Math.min(390, dist * 380));
        const start = performance.now();

        if (target === 1) {
          const curPos = positionRef.current;
          const isCover =
            (direction === 'next' && (curPos === 0 || curPos + 1 === maxPosition)) ||
            (direction === 'prev' && (curPos === maxPosition || curPos - 1 === 0));
          soundEngine.playPageFlip(direction, isCover);
        }

        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          const cur = fromP + (target - fromP) * eased;
          applyGpuProgress(direction, cur);

          if (t < 1) {
            rafRef.current = requestAnimationFrame(tick);
          } else {
            rafRef.current = null;
            isSettlingRef.current = false;
            flipDirRef.current = null;
            progressRef.current = 0;
            setFlipDir(null);
            if (target === 1) {
              const base = positionRef.current;
              onChangePosition(direction === 'next' ? base + 1 : base - 1);
            }
          }
        };

        rafRef.current = requestAnimationFrame(tick);
      },
      [applyGpuProgress, maxPosition, onChangePosition]
    );

    const triggerNext = useCallback(() => {
      if (positionRef.current >= maxPosition || isSettlingRef.current) return;
      settleFlip('next', 0.01, 1);
    }, [maxPosition, settleFlip]);

    const triggerPrev = useCallback(() => {
      if (positionRef.current <= 0 || isSettlingRef.current) return;
      settleFlip('prev', 0.01, 1);
    }, [settleFlip]);

    // Imperative handle for Synchronized Audio Auto-Page-Flipping!
    useImperativeHandle(
      ref,
      () => ({
        animateToPosition: (targetPos: number) => {
          const clamped = Math.max(0, Math.min(maxPosition, targetPos));
          const cur = positionRef.current;
          if (clamped === cur) return;
          if (isSettlingRef.current) {
            stopRaf();
            isSettlingRef.current = false;
            flipDirRef.current = null;
            setFlipDir(null);
            onChangePosition(clamped);
            return;
          }
          if (clamped === cur + 1) {
            settleFlip('next', 0.01, 1);
          } else if (clamped === cur - 1) {
            settleFlip('prev', 0.01, 1);
          } else {
            soundEngine.playPageFlip(clamped > cur ? 'next' : 'prev', cur === 0);
            onChangePosition(clamped);
          }
        },
      }),
      [maxPosition, onChangePosition, settleFlip]
    );

    useEffect(() => {
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'ArrowLeft' || e.key === 'PageDown') {
          e.preventDefault();
          triggerNext();
        } else if (e.key === 'ArrowRight' || e.key === 'PageUp') {
          e.preventDefault();
          triggerPrev();
        }
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }, [triggerNext, triggerPrev]);

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (isSettlingRef.current) return;
      const targetEl = e.target as HTMLElement;
      if (targetEl.closest('button, a, input')) return;

      const rect = containerRef.current?.getBoundingClientRect();
      const width = rect ? (isTwoPage ? rect.width * 0.52 : rect.width * 0.82) : 340;

      dragRef.current = {
        active: true,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startTime: performance.now(),
        lockedDir: null,
        width: Math.max(160, width),
      };
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const d = dragRef.current;
      if (!d.active || e.pointerId !== d.pointerId || isSettlingRef.current) return;

      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;

      if (!d.lockedDir) {
        if (Math.abs(dx) < 10) return;
        if (Math.abs(dy) > Math.abs(dx) * 1.25) {
          d.active = false;
          return;
        }
        const curPos = positionRef.current;
        if (curPos === 0 && canGoNext) {
          d.lockedDir = 'next';
        } else if (curPos === maxPosition && canGoPrev) {
          d.lockedDir = 'prev';
        } else if (dx > 0 && canGoNext) {
          d.lockedDir = 'next';
        } else if (dx < 0 && canGoPrev) {
          d.lockedDir = 'prev';
        } else {
          d.active = false;
          return;
        }

        e.currentTarget.setPointerCapture?.(e.pointerId);
        flipDirRef.current = d.lockedDir;
        progressRef.current = 0.02;
        setFlipDir(d.lockedDir);
      }

      const curPos = positionRef.current;
      const effectiveDx =
        curPos === 0 && d.lockedDir === 'next'
          ? Math.abs(dx)
          : curPos === maxPosition && d.lockedDir === 'prev'
            ? Math.abs(dx)
            : d.lockedDir === 'next'
              ? Math.max(0, dx)
              : Math.max(0, -dx);

      const prog = Math.min(0.96, Math.max(0.01, effectiveDx / d.width));
      applyGpuProgress(d.lockedDir, prog);
    };

    const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
      const d = dragRef.current;
      if (!d.active || e.pointerId !== d.pointerId) return;
      d.active = false;

      if (!d.lockedDir || !flipDirRef.current) {
        // Clean edge-margin tap navigation (outer 11% margins)
        const rect = containerRef.current?.getBoundingClientRect();
        const dt = performance.now() - d.startTime;
        const moved = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
        if (rect && dt < 260 && moved < 8 && position > 0 && position < maxPosition) {
          const relX = (e.clientX - rect.left) / rect.width;
          if (relX < 0.11 && canGoNext) {
            triggerNext();
          } else if (relX > 0.89 && canGoPrev) {
            triggerPrev();
          }
        }
        return;
      }

      const dt = Math.max(16, performance.now() - d.startTime);
      const velocity = Math.abs(e.clientX - d.startX) / dt;
      const shouldComplete = progressRef.current > 0.16 || velocity > 0.36;
      settleFlip(d.lockedDir, progressRef.current, shouldComplete ? 1 : 0);
    };

    const renderSingleSlot = (pos: number, side: 'single' | 'right' | 'left' = 'single') => {
      if (pos <= 0) {
        return (
          <BookPageSurface
            bookMeta={bookMeta}
            kind="front_cover"
            side={side}
            totalPages={pages.length}
            counters={counters}
            listeningEnabled={listeningEnabled}
            activeUnitDomId={activeUnitDomId}
            onClickPlayUnit={onClickPlayUnit}
            onDecrementCounter={onDecrementCounter}
            onResetCounter={onResetCounter}
            onOpenBook={triggerNext}
            apkAvailable={apkAvailable}
          />
        );
      }
      if (pos >= maxPosition) {
        return (
          <BookPageSurface
            bookMeta={bookMeta}
            kind="back_cover"
            side={side}
            totalPages={pages.length}
            counters={counters}
            listeningEnabled={listeningEnabled}
            activeUnitDomId={activeUnitDomId}
            onClickPlayUnit={onClickPlayUnit}
            onDecrementCounter={onDecrementCounter}
            onResetCounter={onResetCounter}
            onRestartBook={() => {
              soundEngine.playPageFlip('prev', true);
              onChangePosition(0);
            }}
          />
        );
      }
      return (
        <BookPageSurface
          bookMeta={bookMeta}
          kind="inner"
          side={side}
          pageData={pages[pos - 1]}
          totalPages={pages.length}
          counters={counters}
          listeningEnabled={listeningEnabled}
          activeUnitDomId={activeUnitDomId}
          onClickPlayUnit={onClickPlayUnit}
          onDecrementCounter={onDecrementCounter}
          onResetCounter={onResetCounter}
          onOpenToc={onOpenToc}
        />
      );
    };

    const renderSpreadHalf = (spreadIdx: number, half: 'right' | 'left') => {
      if (spreadIdx <= 0) {
        if (half === 'left') {
          return (
            <BookPageSurface
              bookMeta={bookMeta}
              kind="front_cover"
              side="single"
              totalPages={pages.length}
              counters={counters}
              listeningEnabled={listeningEnabled}
              activeUnitDomId={activeUnitDomId}
              onClickPlayUnit={onClickPlayUnit}
              onDecrementCounter={onDecrementCounter}
              onResetCounter={onResetCounter}
              onOpenBook={triggerNext}
              apkAvailable={apkAvailable}
            />
          );
        }
        return <div className="empty-desk-half" />;
      }
      if (spreadIdx >= maxPosition) {
        if (half === 'right') {
          return (
            <BookPageSurface
              bookMeta={bookMeta}
              kind="back_cover"
              side="single"
              totalPages={pages.length}
              counters={counters}
              listeningEnabled={listeningEnabled}
              activeUnitDomId={activeUnitDomId}
              onClickPlayUnit={onClickPlayUnit}
              onDecrementCounter={onDecrementCounter}
              onResetCounter={onResetCounter}
              onRestartBook={() => {
                soundEngine.playPageFlip('prev', true);
                onChangePosition(0);
              }}
            />
          );
        }
        return <div className="empty-desk-half" />;
      }

      const pIdx = half === 'right' ? (spreadIdx - 1) * 2 : (spreadIdx - 1) * 2 + 1;
      return (
        <BookPageSurface
          bookMeta={bookMeta}
          kind="inner"
          side={half}
          pageData={pages[pIdx]}
          totalPages={pages.length}
          counters={counters}
          listeningEnabled={listeningEnabled}
          activeUnitDomId={activeUnitDomId}
          onClickPlayUnit={onClickPlayUnit}
          onDecrementCounter={onDecrementCounter}
          onResetCounter={onResetCounter}
          onOpenToc={onOpenToc}
        />
      );
    };

    // =========================================================================
    // 1-PAGE PORTRAIT RENDER
    // =========================================================================
    if (!isTwoPage) {
      return (
        <div
          ref={containerRef}
          className={`book-stage-3d mode-single ${position === 0 || position === maxPosition ? 'is-cover-state' : ''}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
        >
          <div className="single-book-chassis">
            {position > 0 && position < maxPosition && (
              <>
                <div className="paper-stack-edge left-stack" aria-hidden="true" />
                <div className="leather-spine-strip right-spine" aria-hidden="true" />
              </>
            )}

            <div className="single-leaf-viewport">
              {!flipDir && <div className="leaf-layer base-layer">{renderSingleSlot(position)}</div>}

              {flipDir === 'next' && (
                <>
                  <div className="leaf-layer under-layer">
                    {renderSingleSlot(position + 1)}
                    <div ref={underShadowARef} className="under-cast-shadow" />
                  </div>
                  <div
                    ref={flippingLeafRef}
                    className="leaf-layer flipping-single-leaf"
                    style={{ transformOrigin: '100% 50%' }}
                  >
                    {renderSingleSlot(position)}
                    <div ref={sheenFrontRef} className="curl-specular-sheen" />
                  </div>
                </>
              )}

              {flipDir === 'prev' && (
                <>
                  <div className="leaf-layer under-layer">
                    {renderSingleSlot(position)}
                    <div ref={underShadowARef} className="under-cast-shadow" />
                  </div>
                  <div
                    ref={flippingLeafRef}
                    className="leaf-layer flipping-single-leaf"
                    style={{ transformOrigin: '100% 50%' }}
                  >
                    {renderSingleSlot(position - 1)}
                    <div ref={sheenFrontRef} className="curl-specular-sheen" />
                  </div>
                </>
              )}
            </div>

            {/* Subtle Edge Quick-Turn Pills */}
            {position > 0 && (
              <>
                <button
                  type="button"
                  id="btn-prev-page"
                  className="edge-nav-tab edge-right-prev"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={triggerPrev}
                  disabled={!canGoPrev || Boolean(flipDir)}
                  aria-label="الصفحة السابقة"
                >
                  <ChevronRight size={15} />
                </button>
                <button
                  type="button"
                  id="btn-next-page"
                  className="edge-nav-tab edge-left-next"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={triggerNext}
                  disabled={!canGoNext || Boolean(flipDir)}
                  aria-label="الصفحة التالية"
                >
                  <ChevronLeft size={15} />
                </button>
              </>
            )}
          </div>
        </div>
      );
    }

    // =========================================================================
    // 2-PAGE LANDSCAPE SPREAD RENDER
    // =========================================================================
    const isClosedCover = !flipDir && (position === 0 || position === maxPosition);

    return (
      <div
        ref={containerRef}
        className={`book-stage-3d mode-spread ${isClosedCover ? 'is-closed-cover' : 'is-open-spread'}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        <div className="spread-book-chassis" dir="ltr">
          {position > 0 && position < maxPosition && (
            <>
              <div className="paper-stack-edge spread-left-stack" aria-hidden="true" />
              <div className="paper-stack-edge spread-right-stack" aria-hidden="true" />
            </>
          )}

          <div className="spread-leaves-stage">
            {!flipDir && (
              <>
                <div className="spread-half left-half" dir="rtl">
                  {renderSpreadHalf(position, 'left')}
                </div>
                <div className="spread-half right-half" dir="rtl">
                  {renderSpreadHalf(position, 'right')}
                </div>
              </>
            )}

            {flipDir === 'next' && (
              <>
                <div className="spread-half left-half" dir="rtl">
                  {renderSpreadHalf(position + 1, 'left')}
                  <div ref={underShadowARef} className="under-cast-shadow" />
                </div>
                <div className="spread-half right-half" dir="rtl">
                  {renderSpreadHalf(position, 'right')}
                  <div ref={underShadowBRef} className="under-cast-shadow" />
                </div>
                <div ref={flippingLeafRef} className="spread-flipping-leaf hinge-center-from-left">
                  <div className="leaf-face leaf-front" dir="rtl">
                    {renderSpreadHalf(position, 'left')}
                    <div ref={sheenFrontRef} className="curl-specular-sheen" />
                  </div>
                  <div className="leaf-face leaf-back-pos" dir="rtl">
                    {renderSpreadHalf(position + 1, 'right')}
                    <div ref={sheenBackRef} className="curl-specular-sheen" />
                  </div>
                </div>
              </>
            )}

            {flipDir === 'prev' && (
              <>
                <div className="spread-half left-half" dir="rtl">
                  {renderSpreadHalf(position, 'left')}
                  <div ref={underShadowBRef} className="under-cast-shadow" />
                </div>
                <div className="spread-half right-half" dir="rtl">
                  {renderSpreadHalf(position - 1, 'right')}
                  <div ref={underShadowARef} className="under-cast-shadow" />
                </div>
                <div ref={flippingLeafRef} className="spread-flipping-leaf hinge-center-from-right">
                  <div className="leaf-face leaf-front" dir="rtl">
                    {renderSpreadHalf(position, 'right')}
                    <div ref={sheenFrontRef} className="curl-specular-sheen" />
                  </div>
                  <div className="leaf-face leaf-back-neg" dir="rtl">
                    {renderSpreadHalf(position - 1, 'left')}
                    <div ref={sheenBackRef} className="curl-specular-sheen" />
                  </div>
                </div>
              </>
            )}

            {(flipDir || (position > 0 && position < maxPosition)) && (
              <div className="center-book-gutter" aria-hidden="true">
                <span className="gutter-headband top" />
                <span className="gutter-headband bottom" />
              </div>
            )}
          </div>

          {position > 0 && (
            <div dir="rtl">
              <button
                type="button"
                id="btn-prev-spread"
                className="edge-nav-tab edge-right-prev"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={triggerPrev}
                disabled={!canGoPrev || Boolean(flipDir)}
                aria-label="الصفحتان السابقتان"
              >
                <ChevronRight size={15} />
              </button>
              <button
                type="button"
                id="btn-next-spread"
                className="edge-nav-tab edge-left-next"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={triggerNext}
                disabled={!canGoNext || Boolean(flipDir)}
                aria-label="الصفحتان التاليتان"
              >
                <ChevronLeft size={15} />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }
);
