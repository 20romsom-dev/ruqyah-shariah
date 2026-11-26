import React, { useEffect, useState, useCallback } from 'react';
import { Compass, MapPin, RefreshCw, Info, Navigation, CheckCircle2, AlertTriangle } from 'lucide-react';
import { computeQiblaInfo, type PrayerSettings } from '../utils/prayerEngine';
import { RuqyahWorshipBridge } from '../utils/nativeWorshipBridge';
import { toArabicDigits } from '../utils/arabicNumerals';

interface QiblaTabViewProps {
  prayerSettings: PrayerSettings;
  onOpenLocationSettings: () => void;
}

export const QiblaTabView: React.FC<QiblaTabViewProps> = ({
  prayerSettings,
  onOpenLocationSettings,
}) => {
  const { lat, lng, nameAr, countryAr } = prayerSettings.location;
  const qibla = computeQiblaInfo(lat, lng);

  const [sensorAvailable, setSensorAvailable] = useState<boolean | null>(null);
  const [magneticHeadingDeg, setMagneticHeadingDeg] = useState<number | null>(null);
  const [accuracyLevel, setAccuracyLevel] = useState<number>(0); // 0=unreliable, 1=low, 2=med, 3=high
  const [showCalibHelp, setShowCalibHelp] = useState<boolean>(false);
  const [permissionPromptNeeded, setPermissionPromptNeeded] = useState<boolean>(false);

  const attachWebOrientation = useCallback(() => {
    let receivedAnyReading = false;
    const timeoutId = window.setTimeout(() => {
      if (!receivedAnyReading) {
        setSensorAvailable(false);
      }
    }, 1400);

    const handleOrientation = (ev: DeviceOrientationEvent) => {
      const webkitCompass = (ev as unknown as { webkitCompassHeading?: number }).webkitCompassHeading;
      const isAbsolute = (ev as unknown as { absolute?: boolean }).absolute;

      if (typeof webkitCompass === 'number' && Number.isFinite(webkitCompass)) {
        receivedAnyReading = true;
        setSensorAvailable(true);
        // iOS webkitCompassHeading is already magnetic north clockwise
        setMagneticHeadingDeg(webkitCompass);
        setAccuracyLevel(2);
      } else if (typeof ev.alpha === 'number' && Number.isFinite(ev.alpha)) {
        receivedAnyReading = true;
        setSensorAvailable(true);
        // Android Chrome deviceorientationabsolute: alpha is counter-clockwise from North (360 - alpha = clockwise heading)
        const cw = (360 - ev.alpha) % 360;
        setMagneticHeadingDeg(cw);
        setAccuracyLevel(isAbsolute ? 3 : 2);
      }
    };

    window.addEventListener('deviceorientationabsolute' as keyof WindowEventMap, handleOrientation as EventListener, true);
    window.addEventListener('deviceorientation', handleOrientation, true);

    return () => {
      window.clearTimeout(timeoutId);
      window.removeEventListener('deviceorientationabsolute' as keyof WindowEventMap, handleOrientation as EventListener, true);
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, []);

  useEffect(() => {
    let pollTimer: number | null = null;
    let cleanupWeb: (() => void) | null = null;
    let cancelled = false;

    const init = async () => {
      if (RuqyahWorshipBridge.isNative()) {
        try {
          const res = await RuqyahWorshipBridge.startCompass();
          if (cancelled) return;
          if (res.available) {
            setSensorAvailable(true);
            pollTimer = window.setInterval(async () => {
              try {
                const r = await RuqyahWorshipBridge.getCompassReading();
                if (r.available) {
                  setMagneticHeadingDeg(r.magneticHeadingDeg);
                  setAccuracyLevel(r.accuracyLevel);
                }
              } catch {
                // ignore
              }
            }, 75);
            return;
          } else {
            setSensorAvailable(false);
            return;
          }
        } catch {
          setSensorAvailable(false);
        }
      }

      // Web / PWA fallback
      const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } })
        .DeviceOrientationEvent;
      if (DOE && typeof DOE.requestPermission === 'function') {
        setPermissionPromptNeeded(true);
        setSensorAvailable(false);
      } else if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
        cleanupWeb = attachWebOrientation();
      } else {
        setSensorAvailable(false);
      }
    };

    init();

    return () => {
      cancelled = true;
      if (pollTimer !== null) window.clearInterval(pollTimer);
      if (cleanupWeb) cleanupWeb();
      RuqyahWorshipBridge.stopCompass().catch(() => {});
    };
  }, [attachWebOrientation]);

  const handleRequestIosPermission = async () => {
    const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } })
      .DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission === 'function') {
      try {
        const state = await DOE.requestPermission();
        if (state === 'granted') {
          setPermissionPromptNeeded(false);
          attachWebOrientation();
        }
      } catch {
        // ignore
      }
    }
  };

  // Correct Magnetic North heading -> True Geographic North heading using local WMM Magnetic Declination!
  const trueDeviceHeadingDeg =
    magneticHeadingDeg !== null
      ? (magneticHeadingDeg + qibla.magneticDeclinationDeg + 360) % 360
      : null;

  // Arrow angle relative to top of phone screen (0° = straight ahead toward Kaaba!)
  const arrowRotationDeg =
    trueDeviceHeadingDeg !== null
      ? (qibla.qiblaTrueBearingDeg - trueDeviceHeadingDeg + 360) % 360
      : qibla.qiblaTrueBearingDeg;

  const dialRotationDeg =
    trueDeviceHeadingDeg !== null ? (360 - trueDeviceHeadingDeg) % 360 : 0;

  const isAligned =
    trueDeviceHeadingDeg !== null &&
    (arrowRotationDeg <= 6 || arrowRotationDeg >= 354);

  const accuracyLabel =
    sensorAvailable === false
      ? 'لا يتوفر حساس بوصلة مغناطيسي في هذا الجهاز (عرض الزاوية الجغرافية الثابتة)'
      : accuracyLevel >= 3
      ? 'دقة البوصلة: عالية وممتازة'
      : accuracyLevel === 2
      ? 'دقة البوصلة: متوسطة (جيدة)'
      : 'دقة البوصلة: منخفضة — يُنصح بمعايرة الحساس بحركة رقم 8';

  return (
    <div className="qibla-tab-shell" dir="rtl">
      <div className="qibla-top-card">
        <div className="qibla-loc-row">
          <div className="qibla-loc-info">
            <MapPin size={16} className="gold-icon" />
            <div>
              <h2 className="qibla-city-title">
                {nameAr} {countryAr ? `• ${countryAr}` : ''}
              </h2>
              <span className="qibla-coords-sub">
                خط العرض {lat.toFixed(4)}° • خط الطول {lng.toFixed(4)}° • يعمل دون إنترنت
              </span>
            </div>
          </div>

          <button
            type="button"
            id="btn-qibla-change-city"
            className="topbar-btn gold-accent-btn"
            onClick={onOpenLocationSettings}
          >
            <RefreshCw size={13} />
            <span>تَغْيِيرُ المَوْقِع</span>
          </button>
        </div>

        <div className="qibla-metrics-grid">
          <div className="qibla-metric-box">
            <span className="qibla-metric-label">زاوية القبلة من الشمال الجغرافي</span>
            <strong className="qibla-metric-val" id="qibla-bearing-value">
              {toArabicDigits(qibla.qiblaTrueBearingDeg.toFixed(1))}°
            </strong>
            <span className="qibla-metric-sub">باتجاه {qibla.cardinalDirectionAr}</span>
          </div>

          <div className="qibla-metric-box">
            <span className="qibla-metric-label">المسافة إلى الكعبة المشرفة</span>
            <strong className="qibla-metric-val">
              {toArabicDigits(qibla.distanceToKaabaKm)} كم
            </strong>
            <span className="qibla-metric-sub">
              تصحيح الانحراف المغناطيسي: {qibla.magneticDeclinationDeg >= 0 ? '+' : ''}
              {toArabicDigits(qibla.magneticDeclinationDeg)}° شرقاً
            </span>
          </div>
        </div>
      </div>

      {/* Main Compass Dial */}
      <div className="qibla-compass-stage">
        <div className={`qibla-compass-housing ${isAligned ? 'is-aligned-kaaba' : ''}`}>
          {/* Rotating Cardinal Dial (rotates with True North when sensor active; fixed North-up when no sensor) */}
          <div
            className="qibla-compass-dial"
            style={{ transform: `rotate(${dialRotationDeg.toFixed(1)}deg)` }}
          >
            <span className="cardinal-mark mark-n">ش (N)</span>
            <span className="cardinal-mark mark-e">شر (E)</span>
            <span className="cardinal-mark mark-s">ج (S)</span>
            <span className="cardinal-mark mark-w">غ (W)</span>
          </div>

          {/* Qibla Golden Pointer Arrow */}
          <div
            className="qibla-arrow-wrapper"
            id="qibla-arrow-pointer"
            style={{ transform: `rotate(${arrowRotationDeg.toFixed(1)}deg)` }}
          >
            <div className="qibla-kaaba-badge">🕋</div>
            <svg viewBox="0 0 100 220" className="qibla-arrow-svg" aria-hidden="true">
              <defs>
                <linearGradient id="qiblaGold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff3c4" />
                  <stop offset="55%" stopColor="#e5b84b" />
                  <stop offset="100%" stopColor="#a67216" />
                </linearGradient>
              </defs>
              <polygon points="50,18 68,78 55,70 55,175 45,175 45,70 32,78" fill="url(#qiblaGold)" />
              <circle cx="50" cy="110" r="9" fill="#07281e" stroke="#f5d27a" strokeWidth="3" />
            </svg>
          </div>
        </div>

        {isAligned && (
          <div className="qibla-aligned-pill">
            <CheckCircle2 size={15} />
            <span>الجهاز متجه الآن نحو الكعبة المشرفة مباشرةً</span>
          </div>
        )}

        {sensorAvailable === false && (
          <div className="qibla-no-sensor-banner" id="qibla-static-fallback-box">
            <Navigation size={16} />
            <div>
              <strong>وضع العرض الجغرافي الدقيق بدون حساس مغناطيسي:</strong>
              <p>
                اتجه نحو الزاوية <strong>{toArabicDigits(qibla.qiblaTrueBearingDeg.toFixed(1))}°</strong> مع عقارب الساعة من الشمال الجغرافي الحقيقي ({qibla.cardinalDirectionAr}). السهم أعلاه يوضح الزاوية الدقيقة من الشمال (أعلى الدائرة).
              </p>
            </div>
          </div>
        )}

        {permissionPromptNeeded && (
          <button
            type="button"
            className="topbar-btn gold-accent-btn"
            onClick={handleRequestIosPermission}
          >
            <Compass size={15} />
            <span>تفعيل حساس البوصلة</span>
          </button>
        )}
      </div>

      {/* Compass Accuracy & Calibration Guide */}
      <div className="qibla-status-footer">
        <div className="qibla-accuracy-row">
          {accuracyLevel >= 2 ? (
            <CheckCircle2 size={15} className="emerald-icon" />
          ) : (
            <AlertTriangle size={15} className="gold-icon" />
          )}
          <span>{accuracyLabel}</span>
          {trueDeviceHeadingDeg !== null && (
            <span className="heading-live-chip">
              اتجاه الهاتف الحقيقي: {toArabicDigits(Math.round(trueDeviceHeadingDeg))}°
            </span>
          )}
        </div>

        <button
          type="button"
          id="btn-qibla-calib-help"
          className="qibla-calib-toggle"
          onClick={() => setShowCalibHelp((v) => !v)}
        >
          <Info size={14} />
          <span>{showCalibHelp ? 'إخفاء طريقة معايرة البوصلة' : 'طريقة معايرة البوصلة وضمان الدقة'}</span>
        </button>

        {showCalibHelp && (
          <div className="qibla-calib-card">
            <ul>
              <li>أمسك الهاتف بعيداً عن الأغطية المغناطيسية والمعادن والأجهزة الإلكترونية.</li>
              <li>حرّك الهاتف في الهواء على شكل رقم ثمانية بالإنجليزية (∞) ثلاث مرات على المحاور الثلاثة حتى ترتفع الدقة إلى «عالية».</li>
              <li>ضع الهاتف أفقياً مستوياً لثبات قراءة مجال الأرض المغناطيسي، وقد تم تصحيح الفرق بين الشمال المغناطيسي والشمال الجغرافي تلقائياً لموقعك ({qibla.magneticDeclinationDeg >= 0 ? '+' : ''}{toArabicDigits(qibla.magneticDeclinationDeg)}°).</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
