import { RuqyahWorshipBridge } from './nativeWorshipBridge';

export type AdvancedTtsMode = 'neural_hd' | 'device_tts';

export interface TtsSpeechSession {
  cancel: () => void;
}

const UTHMANI_DAGGER_WORD_MAP: Array<[RegExp, string]> = [
  [/إِلَ\u0670ه/g, 'إِلَه'],
  [/الإِلَ\u0670ه/g, 'الإِلَه'],
  [/الرَّحْمَ\u0670ن/g, 'الرَّحْمَن'],
  [/رَحْمَ\u0670ن/g, 'رَحْمَن'],
  [/هَ\u0670ذَا/g, 'هَذَا'],
  [/هَ\u0670ذِهِ/g, 'هَذِهِ'],
  [/هَ\u0670ذَانِ/g, 'هَذَانِ'],
  [/هَ\u0670ؤُلَاءِ/g, 'هَؤُلَاءِ'],
  [/ذَ\u0670لِكَ/g, 'ذَلِكَ'],
  [/ذَ\u0670لِكُم/g, 'ذَلِكُم'],
  [/كَذَ\u0670لِكَ/g, 'كَذَلِكَ'],
  [/لَ\u0670كِن/g, 'لَكِن'],
  [/أُولَ\u0670ئِكَ/g, 'أُولَئِكَ'],
  [/السَّمَ\u0670وَ\u0670ت/g, 'السَّمَاوَات'],
  [/سَمَ\u0670وَ\u0670ت/g, 'سَمَاوَات'],
  [/الصَّلَو\u0670ة/g, 'الصَّلَاة'],
  [/الزَّكَو\u0670ة/g, 'الزَّكَاة'],
  [/الحَيَو\u0670ة/g, 'الحَيَاة'],
  [/مَلَ\u0670ئِكَ/g, 'مَلَائِكَ'],
  [/إِبْرَ\u0670هِيم/g, 'إِبْرَاهِيم'],
  [/إِسْمَ\u0670عِيل/g, 'إِسْمَاعِيل'],
  [/إِسْحَ\u0670ق/g, 'إِسْحَاق'],
];

/**
 * Normalizes Quranic/Uthmani diacritics, dagger alif (\u0670), alif wasla (\u0671),
 * and Lafz Al-Jalalah («الله») so both Neural HD TTS and Device Arabic TTS
 * pronounce every Dhikr, Dua, and Ruqyah phrase cleanly with zero garbled syllables.
 */
export function normalizeArabicForTts(raw: string): string {
  let t = raw
    .replace(/[«»﴿﴾۞✦•]/g, ' ')
    .replace(/ﷺ/g, ' صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ ')
    .replace(/ﷻ/g, ' جَلَّ جَلَالُهُ ')
    .replace(/\u0640/g, '')
    .replace(/[\u06D6-\u06ED]/g, ' ')
    .replace(/\u0671/g, 'ا')
    .replace(/ى\u0670/g, 'ى')
    .replace(/ا\u0670/g, 'ا');

  for (const [pat, rep] of UTHMANI_DAGGER_WORD_MAP) {
    t = t.replace(pat, rep);
  }

  // Remaining internal fatha + dagger alif -> fatha + alif (e.g. خَٰلِدِينَ -> خَالِدِينَ)
  t = t.replace(/\u064E\u0670/g, '\u064Eا').replace(/\u0670/g, '');

  // Normalize Lafz Al-Jalalah («الله» / «لله» / «بالله» / «والله») so TTS engines pronounce it naturally
  t = t
    .replace(/اللَّهُمَّ|اللّٰهُمَّ/g, 'اللَّهُمَّ')
    .replace(/لِلَّهِ|لِلّٰهِ/g, 'لِلهِ')
    .replace(/اللَّهُ|اللّٰهُ/g, 'اللهُ')
    .replace(/اللَّهِ|اللّٰهِ/g, 'اللهِ')
    .replace(/اللَّهَ|اللّٰهَ/g, 'اللهَ')
    .replace(/اللَّه(?![\u064B-\u065F\u0645])/g, 'الله');

  // Fix sukun/tanween edge cases in Arabic TTS engines
  t = t
    .replace(/شَيْءٌ(?=\s*[،.؛!؟]|$)/g, 'شَيْءْ')
    .replace(/مَعَ اسْمِهِ/g, 'مَعَ اسمهِ')
    .replace(/(\d+|[٠-٩]+)\s*×/g, '$1 مَرَّات ');

  return t.replace(/\s+/g, ' ').trim();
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
  const cleaned = normalizeArabicForTts(text);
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
