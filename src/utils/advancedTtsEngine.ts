import { RuqyahWorshipBridge } from './nativeWorshipBridge';

export type AdvancedTtsMode = 'neural_hd' | 'device_tts';

export interface TtsSpeechSession {
  cancel: () => void;
}

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/[«»﴿﴾۞✦•]/g, ' ')
    .replace(/ﷺ/g, ' صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Speaks Arabic text using either Native Android `android.speech.tts.TextToSpeech`
 * (with `onRangeStart` word-boundary progress) or Web `window.speechSynthesis`
 * (with `onboundary` + smooth time interpolation), falling back to a timed pacer
 * if no OS synthesizer voice is installed.
 */
export function speakWithDeviceTts(options: {
  text: string;
  rate: number;
  pitch?: number;
  onProgress: (frac: number) => void;
  onEnd: () => void;
}): TtsSpeechSession {
  const { text, rate, pitch = 1.0, onProgress, onEnd } = options;
  const cleaned = cleanTextForSpeech(text);
  const wordCount = Math.max(3, cleaned.split(/\s+/).filter(Boolean).length);
  const estDurationMs = Math.max(1800, (wordCount * 360) / Math.max(0.5, rate));

  let cancelled = false;
  let pollId: number | null = null;

  const stopTimers = () => {
    if (pollId !== null) {
      window.clearInterval(pollId);
      pollId = null;
    }
  };

  const startTimedFallback = () => {
    const t0 = performance.now();
    pollId = window.setInterval(() => {
      if (cancelled) {
        stopTimers();
        return;
      }
      const f = (performance.now() - t0) / estDurationMs;
      if (f >= 1) {
        stopTimers();
        onProgress(1);
        onEnd();
      } else {
        onProgress(f);
      }
    }, 36);
  };

  if (RuqyahWorshipBridge.isNative()) {
    RuqyahWorshipBridge.speakNativeTts(cleaned, rate, pitch).then((started) => {
      if (cancelled) return;
      if (!started) {
        startTimedFallback();
        return;
      }
      const t0 = performance.now();
      pollId = window.setInterval(async () => {
        if (cancelled) {
          stopTimers();
          return;
        }
        const st = await RuqyahWorshipBridge.getNativeTtsStatus();
        if (cancelled) return;
        const estFrac = Math.min(0.96, (performance.now() - t0) / estDurationMs);
        const bestFrac = st.progressFrac > 0 ? st.progressFrac : estFrac;
        onProgress(bestFrac);
        if (!st.speaking && performance.now() - t0 > 350) {
          stopTimers();
          onProgress(1);
          onEnd();
        }
      }, 65);
    });

    return {
      cancel: () => {
        cancelled = true;
        stopTimers();
        RuqyahWorshipBridge.stopNativeTts();
      },
    };
  }

  // Web SpeechSynthesis API
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(cleaned);
      utt.lang = 'ar-SA';
      utt.rate = Math.max(0.6, Math.min(1.8, rate));
      utt.pitch = pitch;

      const voices = window.speechSynthesis.getVoices();
      const arVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('ar') && v.localService) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('ar'));
      if (arVoice) {
        utt.voice = arVoice;
      } else if (voices.length > 0) {
        // Headless browser or OS without an Arabic WebSpeech voice installed -> clean timed pacer
        startTimedFallback();
        return {
          cancel: () => {
            cancelled = true;
            stopTimers();
          },
        };
      }

      let boundaryFrac = 0;
      const t0 = performance.now();

      utt.onboundary = (ev) => {
        if (typeof ev.charIndex === 'number' && cleaned.length > 0) {
          boundaryFrac = Math.min(0.99, (ev.charIndex + (ev.charLength || 3)) / cleaned.length);
        }
      };

      utt.onend = () => {
        if (cancelled) return;
        stopTimers();
        onProgress(1);
        onEnd();
      };

      utt.onerror = () => {
        if (cancelled) return;
        stopTimers();
        startTimedFallback();
      };

      window.speechSynthesis.speak(utt);

      pollId = window.setInterval(() => {
        if (cancelled) {
          stopTimers();
          return;
        }
        const elapsed = performance.now() - t0;
        const est = Math.min(0.97, elapsed / estDurationMs);
        onProgress(boundaryFrac > 0 ? boundaryFrac : est);
        // Safety guard if browser has empty speech queue without firing onerror
        if (elapsed > 600 && !window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
          stopTimers();
          onProgress(1);
          onEnd();
        }
      }, 40);

      return {
        cancel: () => {
          cancelled = true;
          stopTimers();
          try {
            window.speechSynthesis.cancel();
          } catch {
            // ignore
          }
        },
      };
    } catch {
      startTimedFallback();
    }
  } else {
    startTimedFallback();
  }

  return {
    cancel: () => {
      cancelled = true;
      stopTimers();
    },
  };
}
