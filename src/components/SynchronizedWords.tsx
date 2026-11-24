import React, { useMemo } from 'react';
import { computeWordCumulativeFractions } from '../utils/recitationQueue';

interface SynchronizedWordsProps {
  unitDomId: string;
  text: string;
  isActive: boolean;
  trailingMarker?: string;
  className?: string;
  onClickStart?: (unitDomId: string) => void;
}

/**
 * Ultra-fast synchronized reading span:
 * - When NOT active (`isActive === false`), renders a SINGLE flat text node (0 extra child spans!).
 * - When ACTIVE (`isActive === true`), splits ONLY this single active verse into word spans
 *   with precomputed `data-end-frac`, updated directly by DOM ref without React re-renders!
 */
export const SynchronizedWords: React.FC<SynchronizedWordsProps> = React.memo(
  ({ unitDomId, text, isActive, trailingMarker, className = '', onClickStart }) => {
    const wordData = useMemo(() => {
      if (!isActive) return null;
      return computeWordCumulativeFractions(text);
    }, [isActive, text]);

    const handleClick = (e: React.MouseEvent) => {
      if (!onClickStart) return;
      // Only trigger click-to-play if user tapped cleanly (not dragging)
      e.stopPropagation();
      onClickStart(unitDomId);
    };

    if (!isActive || !wordData) {
      return (
        <span
          data-sync-unit={unitDomId}
          className={`sync-unit-idle ${className}`}
          onClick={handleClick}
        >
          {text}
          {trailingMarker && (
            <>
              {' '}
              <span className="ayah-end-rosette">{trailingMarker}</span>{' '}
            </>
          )}
        </span>
      );
    }

    return (
      <span
        data-sync-unit={unitDomId}
        className={`sync-unit-active ${className}`}
        onClick={handleClick}
      >
        {wordData.words.map((word, idx) => (
          <React.Fragment key={idx}>
            <span
              className={`sync-word ${idx === 0 ? 'is-word-active' : ''}`}
              data-widx={idx}
              data-wend={wordData.endFracs[idx].toFixed(4)}
            >
              {word}
            </span>{' '}
          </React.Fragment>
        ))}
        {trailingMarker && <span className="ayah-end-rosette is-active-rosette">{trailingMarker} </span>}
      </span>
    );
  }
);

/**
 * Direct zero-React-rerender DOM updater called from audio rAF/timeupdate (~30fps).
 * Updates the golden reading underline word-by-word inside the active `unitDomId`.
 */
export function updateSynchronizedWordsDOM(unitDomId: string, localFraction: number) {
  const container = document.querySelector<HTMLElement>(
    `.sanctuary-book-main [data-sync-unit="${unitDomId}"]`
  );
  if (!container) return;

  const clamped = Math.max(0, Math.min(1, localFraction));
  const wordEls = container.querySelectorAll<HTMLElement>('.sync-word');
  if (wordEls.length === 0) return;

  let foundActive = false;
  for (let i = 0; i < wordEls.length; i++) {
    const el = wordEls[i];
    const endFrac = parseFloat(el.dataset.wend || '1');
    if (!foundActive && clamped <= endFrac + 0.002) {
      foundActive = true;
      if (!el.classList.contains('is-word-active')) {
        el.classList.add('is-word-active');
      }
      el.classList.remove('is-word-done');
    } else if (!foundActive) {
      el.classList.remove('is-word-active');
      if (!el.classList.contains('is-word-done')) {
        el.classList.add('is-word-done');
      }
    } else {
      el.classList.remove('is-word-active', 'is-word-done');
    }
  }
}
