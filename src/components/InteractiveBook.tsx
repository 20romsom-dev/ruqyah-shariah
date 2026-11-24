import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { BookPageData } from '../utils/bookPaginator';
import { BookPageSurface } from './BookPageSurface';
import { soundEngine } from '../utils/soundEngine';

export type SlotDescriptor =
  | { kind: 'front_cover' }
  | { kind: 'back_cover' }
  | { kind: 'inner'; pageIndex: number }; // 0-based index into pages[]

interface InteractiveBookProps {
  isTwoPage: boolean;
  pages: BookPageData[];
  /**
   * Current logical position:
   * - In 1-page mode: 0 = front_cover, 1..2N = inner page (1-based), 2N+1 = back_cover
   * - In 2-page mode: spreadIndex:
   *     0 = front_cover
   *     1..N = spread showing right = page (2*s - 1), left = page (2*s)
   *     N+1 = back_cover
   */
  position: number;
  maxPosition: number;
  onChangePosition: (newPos: number) => void;
  counters: Record<string, number>;
  onDecrementCounter: (id: string, target: number) => void;
  onResetCounter: (id: string, target: number) => void;
  onOpenToc: () => void;
  apkAvailable: boolean;
}

interface FlipAnimState {
  direction: 'next' | 'prev';
  progress: number; // 0 .. 1
  isDragging: boolean;
  settlingTo?: 0 | 1;
}

export const InteractiveBook: React.FC<InteractiveBookProps> = ({
  isTwoPage,
  pages,
  position,
  maxPosition,
  onChangePosition,
  counters,
  onDecrementCounter,
  onResetCounter,
  onOpenToc,
  apkAvailable,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [flip, setFlip] = useState<FlipAnimState | null>(null);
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
    width: 360,
  });
  const rafRef = useRef<number | null>(null);

  const canGoNext = position < maxPosition;
  const canGoPrev = position > 0;

  const stopRaf = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  useEffect(() => () => stopRaf(), []);

  const animateFlipTo = useCallback(
    (direction: 'next' | 'prev', fromProgress: number, target: 0 | 1) => {
      stopRaf();
      const start = performance.now();
      const dist = Math.abs(target - fromProgress);
      const duration = Math.max(190, Math.min(430, dist * 410));

      if (target === 1) {
        const isCover =
          (direction === 'next' && (position === 0 || position + 1 === maxPosition)) ||
          (direction === 'prev' && (position === maxPosition || position - 1 === 0));
        soundEngine.playPageFlip(direction, isCover);
      }

      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        // Smooth easeOutCubic
        const eased = 1 - Math.pow(1 - t, 3);
        const cur = fromProgress + (target - fromProgress) * eased;

        if (t < 1) {
          setFlip({ direction, progress: cur, isDragging: false, settlingTo: target });
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
          setFlip(null);
          if (target === 1) {
            onChangePosition(direction === 'next' ? position + 1 : position - 1);
          }
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [position, maxPosition, onChangePosition]
  );

  const triggerNext = useCallback(() => {
    if (!canGoNext || flip) return;
    animateFlipTo('next', 0.02, 1);
  }, [canGoNext, flip, animateFlipTo]);

  const triggerPrev = useCallback(() => {
    if (!canGoPrev || flip) return;
    animateFlipTo('prev', 0.02, 1);
  }, [canGoPrev, flip, animateFlipTo]);

  // Keyboard support (RTL: ArrowLeft = Next page, ArrowRight = Prev page)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'PageDown' || e.key === ' ') {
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
    if (flip && !flip.isDragging) return;
    // Ignore interactive buttons/links
    const targetEl = e.target as HTMLElement;
    if (targetEl.closest('button, a, input')) return;

    const rect = containerRef.current?.getBoundingClientRect();
    const width = rect ? (isTwoPage ? rect.width * 0.55 : rect.width * 0.85) : 340;

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      lockedDir: null,
      width: Math.max(180, width),
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || e.pointerId !== d.pointerId) return;

    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;

    if (!d.lockedDir) {
      if (Math.abs(dx) < 9) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.3) {
        d.active = false;
        return;
      }
      // Physical Arabic RTL book:
      // Dragging left-to-right (dx > 0) turns the left page over to the right -> NEXT!
      // Dragging right-to-left (dx < 0) pulls the right page back to the left -> PREV!
      // Special convenience: on Front Cover (position === 0), any swipe opens the book!
      if (position === 0 && canGoNext) {
        d.lockedDir = 'next';
      } else if (position === maxPosition && canGoPrev) {
        d.lockedDir = 'prev';
      } else if (dx > 0 && canGoNext) {
        d.lockedDir = 'next';
      } else if (dx < 0 && canGoPrev) {
        d.lockedDir = 'prev';
      } else {
        d.active = false;
        return;
      }
    }

    const effectiveDx =
      position === 0 && d.lockedDir === 'next'
        ? Math.abs(dx)
        : position === maxPosition && d.lockedDir === 'prev'
          ? Math.abs(dx)
          : d.lockedDir === 'next'
            ? Math.max(0, dx)
            : Math.max(0, -dx);

    const progress = Math.min(0.96, Math.max(0.01, effectiveDx / d.width));
    setFlip({ direction: d.lockedDir, progress, isDragging: true });
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || e.pointerId !== d.pointerId) return;
    d.active = false;

    if (!d.lockedDir || !flip) {
      // Gentle edge tap navigation: left 14% = next, right 14% = prev
      const rect = containerRef.current?.getBoundingClientRect();
      const dt = performance.now() - d.startTime;
      const moved = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
      if (rect && dt < 280 && moved < 8 && position > 0 && position < maxPosition) {
        const relX = (e.clientX - rect.left) / rect.width;
        if (relX < 0.12 && canGoNext) {
          triggerNext();
        } else if (relX > 0.88 && canGoPrev) {
          triggerPrev();
        }
      }
      return;
    }

    const dt = Math.max(16, performance.now() - d.startTime);
    const velocity = Math.abs(e.clientX - d.startX) / dt; // px/ms
    const shouldComplete = flip.progress > 0.18 || velocity > 0.38;

    animateFlipTo(d.lockedDir, flip.progress, shouldComplete ? 1 : 0);
  };

  // Helper to render a single page slot
  const renderSingleSlot = (pos: number, side: 'single' | 'right' | 'left' = 'single') => {
    if (pos <= 0) {
      return (
        <BookPageSurface
          kind="front_cover"
          side={side}
          totalPages={pages.length}
          counters={counters}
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
          kind="back_cover"
          side={side}
          totalPages={pages.length}
          counters={counters}
          onDecrementCounter={onDecrementCounter}
          onResetCounter={onResetCounter}
          onRestartBook={() => {
            soundEngine.playPageFlip('prev', true);
            onChangePosition(0);
          }}
        />
      );
    }
    const pageData = pages[pos - 1];
    return (
      <BookPageSurface
        kind="inner"
        side={side}
        pageData={pageData}
        totalPages={pages.length}
        counters={counters}
        onDecrementCounter={onDecrementCounter}
        onResetCounter={onResetCounter}
        onOpenToc={onOpenToc}
      />
    );
  };

  // Helper for 2-page spread: spread s (1..N) => right = pages[2s - 2], left = pages[2s - 1]
  const renderSpreadHalf = (spreadIdx: number, half: 'right' | 'left') => {
    if (spreadIdx <= 0) {
      if (half === 'left') {
        return (
          <BookPageSurface
            kind="front_cover"
            side="single"
            totalPages={pages.length}
            counters={counters}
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
            kind="back_cover"
            side="single"
            totalPages={pages.length}
            counters={counters}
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
        kind="inner"
        side={half}
        pageData={pages[pIdx]}
        totalPages={pages.length}
        counters={counters}
        onDecrementCounter={onDecrementCounter}
        onResetCounter={onResetCounter}
        onOpenToc={onOpenToc}
      />
    );
  };

  // =========================================================================
  // RENDER 1-PAGE PORTRAIT MODE
  // =========================================================================
  if (!isTwoPage) {
    const prog = flip?.progress ?? 0;
    const sinShadow = Math.sin(prog * Math.PI);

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
          {/* Physical stacked paper edges on left + leather spine on right */}
          {position > 0 && position < maxPosition && (
            <>
              <div className="paper-stack-edge left-stack" aria-hidden="true" />
              <div className="leather-spine-strip right-spine" aria-hidden="true" />
            </>
          )}

          <div className="single-leaf-viewport">
            {/* Base static layer */}
            {!flip && <div className="leaf-layer base-layer">{renderSingleSlot(position)}</div>}

            {/* Flipping NEXT: Underneath = position + 1, Top curling right = position */}
            {flip && flip.direction === 'next' && (
              <>
                <div className="leaf-layer under-layer">
                  {renderSingleSlot(position + 1)}
                  <div
                    className="under-cast-shadow"
                    style={{ opacity: (1 - prog) * 0.45 }}
                  />
                </div>
                <div
                  className="leaf-layer flipping-single-leaf"
                  style={{
                    transformOrigin: '100% 50%',
                    transform: `perspective(1900px) rotateY(${prog * 172}deg)`,
                    opacity: prog > 0.84 ? Math.max(0, (1 - prog) / 0.16) : 1,
                  }}
                >
                  {renderSingleSlot(position)}
                  <div
                    className="curl-specular-sheen"
                    style={{ opacity: sinShadow * 0.42 }}
                  />
                </div>
              </>
            )}

            {/* Flipping PREV: Underneath = position, Top uncurling from right = position - 1 */}
            {flip && flip.direction === 'prev' && (
              <>
                <div className="leaf-layer under-layer">
                  {renderSingleSlot(position)}
                  <div
                    className="under-cast-shadow"
                    style={{ opacity: prog * 0.42 }}
                  />
                </div>
                <div
                  className="leaf-layer flipping-single-leaf"
                  style={{
                    transformOrigin: '100% 50%',
                    transform: `perspective(1900px) rotateY(${(1 - prog) * 172}deg)`,
                    opacity: prog < 0.14 ? prog / 0.14 : 1,
                  }}
                >
                  {renderSingleSlot(position - 1)}
                  <div
                    className="curl-specular-sheen"
                    style={{ opacity: sinShadow * 0.42 }}
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Subtle Floating Page Turn Controls outside content */}
        {position > 0 && (
          <div className="book-quick-nav" onPointerDown={(e) => e.stopPropagation()}>
            <button
              type="button"
              id="btn-prev-page"
              className="quick-turn-btn prev-turn"
              onClick={triggerPrev}
              disabled={!canGoPrev || Boolean(flip)}
              title="الصفحة السابقة"
            >
              <ChevronRight size={17} />
              <span>السَّابِقَة</span>
            </button>
            <button
              type="button"
              id="btn-next-page"
              className="quick-turn-btn next-turn"
              onClick={triggerNext}
              disabled={!canGoNext || Boolean(flip)}
              title="الصفحة التالية"
            >
              <span>التَّالِيَة</span>
              <ChevronLeft size={17} />
            </button>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // RENDER 2-PAGE LANDSCAPE SPREAD MODE (الكتاب المفتوح صفحتين متقابلتين!)
  // =========================================================================
  const prog = flip?.progress ?? 0;
  const sinShadow = Math.sin(prog * Math.PI);
  const isClosedCover = !flip && (position === 0 || position === maxPosition);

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
        {/* Note: dir="ltr" on physical geometry box ONLY so left half is geometrically [0..50%]
            and right half is [50%..100%], while each page inside has dir="rtl"! */}
        {position > 0 && position < maxPosition && (
          <>
            <div className="paper-stack-edge spread-left-stack" aria-hidden="true" />
            <div className="paper-stack-edge spread-right-stack" aria-hidden="true" />
          </>
        )}

        <div className="spread-leaves-stage">
          {/* STATIC STATE */}
          {!flip && (
            <>
              <div className="spread-half left-half" dir="rtl">
                {renderSpreadHalf(position, 'left')}
              </div>
              <div className="spread-half right-half" dir="rtl">
                {renderSpreadHalf(position, 'right')}
              </div>
            </>
          )}

          {/* FLIPPING NEXT (Left leaf turns over central spine onto Right half: 0deg -> +180deg) */}
          {flip && flip.direction === 'next' && (
            <>
              {/* Underneath Left = upcoming spread's left page */}
              <div className="spread-half left-half" dir="rtl">
                {renderSpreadHalf(position + 1, 'left')}
                <div
                  className="under-cast-shadow"
                  style={{ opacity: (1 - prog) * 0.42 }}
                />
              </div>
              {/* Underneath Right = current spread's right page */}
              <div className="spread-half right-half" dir="rtl">
                {renderSpreadHalf(position, 'right')}
                <div
                  className="under-cast-shadow"
                  style={{ opacity: prog * 0.42 }}
                />
              </div>

              {/* Double-sided 3D leaf hinged at central spine (right edge of left half = 100% 50%) */}
              <div
                className="spread-flipping-leaf hinge-center-from-left"
                style={{
                  transform: `perspective(2400px) rotateY(${prog * 180}deg)`,
                }}
              >
                <div className="leaf-face leaf-front" dir="rtl">
                  {renderSpreadHalf(position, 'left')}
                  <div className="curl-specular-sheen" style={{ opacity: sinShadow * 0.38 }} />
                </div>
                <div className="leaf-face leaf-back-pos" dir="rtl">
                  {renderSpreadHalf(position + 1, 'right')}
                  <div className="curl-specular-sheen" style={{ opacity: sinShadow * 0.38 }} />
                </div>
              </div>
            </>
          )}

          {/* FLIPPING PREV (Right leaf turns over central spine onto Left half: 0deg -> -180deg) */}
          {flip && flip.direction === 'prev' && (
            <>
              {/* Underneath Left = current spread's left page */}
              <div className="spread-half left-half" dir="rtl">
                {renderSpreadHalf(position, 'left')}
                <div
                  className="under-cast-shadow"
                  style={{ opacity: prog * 0.42 }}
                />
              </div>
              {/* Underneath Right = previous spread's right page */}
              <div className="spread-half right-half" dir="rtl">
                {renderSpreadHalf(position - 1, 'right')}
                <div
                  className="under-cast-shadow"
                  style={{ opacity: (1 - prog) * 0.42 }}
                />
              </div>

              {/* Double-sided 3D leaf hinged at central spine (left edge of right half = 0% 50%) */}
              <div
                className="spread-flipping-leaf hinge-center-from-right"
                style={{
                  transform: `perspective(2400px) rotateY(${-prog * 180}deg)`,
                }}
              >
                <div className="leaf-face leaf-front" dir="rtl">
                  {renderSpreadHalf(position, 'right')}
                  <div className="curl-specular-sheen" style={{ opacity: sinShadow * 0.38 }} />
                </div>
                <div className="leaf-face leaf-back-neg" dir="rtl">
                  {renderSpreadHalf(position - 1, 'left')}
                  <div className="curl-specular-sheen" style={{ opacity: sinShadow * 0.38 }} />
                </div>
              </div>
            </>
          )}

          {/* Central Book Gutter Crease & Stitched Headbands when open */}
          {(flip || (position > 0 && position < maxPosition)) && (
            <div className="center-book-gutter" aria-hidden="true">
              <span className="gutter-headband top" />
              <span className="gutter-headband bottom" />
            </div>
          )}
        </div>
      </div>

      {/* Floating Navigation Controls in Landscape */}
      {position > 0 && (
        <div className="book-quick-nav spread-nav" onPointerDown={(e) => e.stopPropagation()}>
          <button
            type="button"
            id="btn-prev-spread"
            className="quick-turn-btn prev-turn"
            onClick={triggerPrev}
            disabled={!canGoPrev || Boolean(flip)}
          >
            <ChevronRight size={17} />
            <span>السَّابِقَة</span>
          </button>
          <button
            type="button"
            id="btn-next-spread"
            className="quick-turn-btn next-turn"
            onClick={triggerNext}
            disabled={!canGoNext || Boolean(flip)}
          >
            <span>التَّالِيَة</span>
            <ChevronLeft size={17} />
          </button>
        </div>
      )}
    </div>
  );
};
