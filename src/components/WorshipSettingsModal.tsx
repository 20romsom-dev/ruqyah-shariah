import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  MapPin,
  Volume2,
  Bell,
  Download,
  Trash2,
  Play,
  Square,
  CheckCircle2,
  AlertTriangle,
  Navigation,
  Sparkles,
  ShieldCheck,
  Sliders,
  BookOpen,
  Sun,
  Moon,
  Image as ImageIcon,
  VolumeX,
} from 'lucide-react';
import {
  CALC_METHODS,
  LOCAL_CITIES,
  PRAYER_LABELS_AR,
  OBLIGATORY_PRAYERS,
  formatTimeInTimezone,
  resolveEffectiveTimezone,
  type PrayerSettings,
  type PrayerId,
  type CalcMethodId,
  type AsrMadhabId,
} from '../utils/prayerEngine';
import {
  ADHAN_VOICES,
  getDownloadedAdhanIds,
  downloadAdhanVoice,
  deleteDownloadedAdhanVoice,
  resolvePlayableAdhanUrl,
  resolveNativeAdhanAssetSpec,
  getAdhanVoiceById,
  type AdhanVoiceDefinition,
} from '../data/adhanVoices';
import {
  ALAFASY_LICENSE_STATUS,
  computeSalawatSchedule,
  type SalawatReminderSettings,
} from '../utils/salawatEngine';
import {
  IQAMAH_PRESET_IMAGES,
  DUHA_BIRD_AUDIO_URL,
  pickRandomDhikrItem,
  type AdvancedWorshipSettings,
} from '../utils/advancedWorshipEngine';
import {
  RuqyahWorshipBridge,
  type WorshipPermissionStatus,
} from '../utils/nativeWorshipBridge';
import type { AdhkarCinemaKind } from '../data/adhkarCinemaData';
import type { NufaisCinemaKind } from '../data/nufaisCinemaData';
import { toArabicDigits } from '../utils/arabicNumerals';

export type WorshipSettingsSectionId =
  | 'auto_overlays'
  | 'location'
  | 'adhan'
  | 'iqamah_advanced'
  | 'salawat'
  | 'permissions';

interface WorshipSettingsModalProps {
  isOpen: boolean;
  initialSection?: WorshipSettingsSectionId;
  onClose: () => void;
  prayerSettings: PrayerSettings;
  onUpdatePrayerSettings: (next: PrayerSettings) => void;
  salawatSettings: SalawatReminderSettings;
  onUpdateSalawatSettings: (next: SalawatReminderSettings) => void;
  advancedSettings: AdvancedWorshipSettings;
  onUpdateAdvancedSettings: (next: AdvancedWorshipSettings) => void;
  upcomingAdhanTimestampsMs: number[];
  onTriggerLiveAdhanScreen: (voiceId: string, prayerId: string, forcedOutsideTime?: boolean) => void;
  onTriggerLiveIqamahScreen: () => void;
  onOpenSurahAlKahf: () => void;
  onOpenAdhkarCinema: (kind: AdhkarCinemaKind) => void;
  onOpenNufaisCinema: (kind: NufaisCinemaKind) => void;
  onOpenSleepAdhkar: () => void;
}

export const WorshipSettingsModal: React.FC<WorshipSettingsModalProps> = ({
  isOpen,
  initialSection = 'auto_overlays',
  onClose,
  prayerSettings,
  onUpdatePrayerSettings,
  salawatSettings,
  onUpdateSalawatSettings,
  advancedSettings,
  onUpdateAdvancedSettings,
  upcomingAdhanTimestampsMs,
  onTriggerLiveAdhanScreen,
  onTriggerLiveIqamahScreen,
  onOpenSurahAlKahf,
  onOpenAdhkarCinema,
  onOpenNufaisCinema,
  onOpenSleepAdhkar,
}) => {
  const [section, setSection] = useState<WorshipSettingsSectionId>(initialSection);
  const [downloadedIds, setDownloadedIds] = useState<string[]>(() => getDownloadedAdhanIds());
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [previewPlayingId, setPreviewPlayingId] = useState<string | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [randomPreviewText, setRandomPreviewText] = useState<string | null>(null);

  const [manualLat, setManualLat] = useState<string>(() => String(prayerSettings.location.lat));
  const [manualLng, setManualLng] = useState<string>(() => String(prayerSettings.location.lng));
  const [manualName, setManualName] = useState<string>(() => prayerSettings.location.nameAr);
  const [manualTz, setManualTz] = useState<string>(() => prayerSettings.location.timezone);

  const [permStatus, setPermStatus] = useState<WorshipPermissionStatus | null>(null);
  const [appVersion, setAppVersion] = useState<{ versionName: string; versionCode: number }>({
    versionName: '11.11.0',
    versionCode: 32,
  });
  const [flipToSilence, setFlipToSilence] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('islamnow_flip_silence_v1');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const [checkingUpdate, setCheckingUpdate] = useState<boolean>(false);
  const [installingUpdate, setInstallingUpdate] = useState<boolean>(false);
  const [updateStatusMsg, setUpdateStatusMsg] = useState<string | null>(null);
  const [remoteUpdateInfo, setRemoteUpdateInfo] = useState<{
    versionName: string;
    versionCode: number;
    apkUrl: string;
    githubApkUrl?: string;
    changelogAr?: string[];
  } | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSection(initialSection);
      setDownloadedIds(getDownloadedAdhanIds());
      setManualLat(String(prayerSettings.location.lat));
      setManualLng(String(prayerSettings.location.lng));
      setManualName(prayerSettings.location.nameAr);
      setManualTz(prayerSettings.location.timezone);
      RuqyahWorshipBridge.getPermissionsAndCapabilities()
        .then(setPermStatus)
        .catch(() => {});
      RuqyahWorshipBridge.getAppVersionInfo()
        .then(setAppVersion)
        .catch(() => {});
    } else {
      previewAudioRef.current?.pause();
      setPreviewPlayingId(null);
    }
  }, [isOpen, initialSection, prayerSettings.location]);

  useEffect(() => {
    if (!isOpen) return;
    const refreshPerms = () => {
      if (document.visibilityState === 'visible') {
        RuqyahWorshipBridge.getPermissionsAndCapabilities()
          .then(setPermStatus)
          .catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', refreshPerms);
    window.addEventListener('focus', refreshPerms);
    return () => {
      document.removeEventListener('visibilitychange', refreshPerms);
      window.removeEventListener('focus', refreshPerms);
    };
  }, [isOpen]);

  // Listen to hardware Volume Up / Volume Down global stop signal
  useEffect(() => {
    const onStopAll = () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
      setPreviewPlayingId(null);
    };
    window.addEventListener('ruqyah-stop-all-audio', onStopAll);
    return () => window.removeEventListener('ruqyah-stop-all-audio', onStopAll);
  }, []);

  if (!isOpen) return null;

  const stopPreview = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    setPreviewPlayingId(null);
  };

  const handlePreviewVoice = async (voice: AdhanVoiceDefinition) => {
    if (previewPlayingId === voice.id) {
      stopPreview();
      return;
    }
    stopPreview();
    const url = await resolvePlayableAdhanUrl(voice);
    const a = new Audio(url);
    previewAudioRef.current = a;
    setPreviewPlayingId(voice.id);
    a.onended = () => setPreviewPlayingId(null);
    a.onerror = () => setPreviewPlayingId(null);
    a.play().catch(() => setPreviewPlayingId(null));
  };

  const handlePreviewSalawat = () => {
    if (previewPlayingId === 'salawat_preview') {
      stopPreview();
      return;
    }
    stopPreview();
    const a = new Audio(ALAFASY_LICENSE_STATUS.bundledFallbackUrl);
    previewAudioRef.current = a;
    setPreviewPlayingId('salawat_preview');
    a.onended = () => setPreviewPlayingId(null);
    a.play().catch(() => setPreviewPlayingId(null));
  };

  const handlePreviewDuhaBird = () => {
    if (previewPlayingId === 'duha_bird_preview') {
      stopPreview();
      return;
    }
    stopPreview();
    const a = new Audio(DUHA_BIRD_AUDIO_URL);
    previewAudioRef.current = a;
    setPreviewPlayingId('duha_bird_preview');
    a.onended = () => setPreviewPlayingId(null);
    a.onerror = () => setPreviewPlayingId(null);
    a.play().catch(() => setPreviewPlayingId(null));
  };

  const handlePreviewIqamahAudioOnly = () => {
    if (previewPlayingId === 'iqamah_preview') {
      stopPreview();
      return;
    }
    stopPreview();
    const a = new Audio('/audio/iqamah_alafasy.mp3');
    previewAudioRef.current = a;
    setPreviewPlayingId('iqamah_preview');
    a.onended = () => setPreviewPlayingId(null);
    a.play().catch(() => setPreviewPlayingId(null));
  };

  const handleDownloadVoice = async (voice: AdhanVoiceDefinition) => {
    setDownloadError(null);
    setDownloadingId(voice.id);
    try {
      await downloadAdhanVoice(voice);
      setDownloadedIds(getDownloadedAdhanIds());
    } catch (err) {
      setDownloadError(
        err instanceof Error
          ? err.message
          : 'تعذّر التنزيل — تأكد من الاتصال بالإنترنت عند طلب صوت إضافي.'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDeleteVoice = async (voice: AdhanVoiceDefinition) => {
    stopPreview();
    await deleteDownloadedAdhanVoice(voice);
    setDownloadedIds(getDownloadedAdhanIds());
    if (prayerSettings.selectedAdhanVoiceId === voice.id) {
      onUpdatePrayerSettings({
        ...prayerSettings,
        selectedAdhanVoiceId: 'alafasy_bundled',
      });
    }
  };

  const handleCustomIqamahImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateAdvancedSettings({
          ...advancedSettings,
          iqamah: {
            ...advancedSettings.iqamah,
            customImageUrl: reader.result,
          },
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUseGpsLocation = async () => {
    setGpsStatus('جارٍ تحديد موقع الجهاز...');
    try {
      if (RuqyahWorshipBridge.isNative()) {
        const pos = await RuqyahWorshipBridge.getDeviceLocation();
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo';
        onUpdatePrayerSettings({
          ...prayerSettings,
          location: {
            mode: 'gps',
            nameAr: 'موقعي الحالي (GPS)',
            countryAr: '',
            lat: Number(pos.lat.toFixed(4)),
            lng: Number(pos.lng.toFixed(4)),
            timezone: tz,
          },
        });
        setGpsStatus('تم تحديث الإحداثيات بنجاح وحفظ الموقع محلياً.');
      } else if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo';
            onUpdatePrayerSettings({
              ...prayerSettings,
              location: {
                mode: 'gps',
                nameAr: 'موقعي الحالي (GPS)',
                countryAr: '',
                lat: Number(pos.coords.latitude.toFixed(4)),
                lng: Number(pos.coords.longitude.toFixed(4)),
                timezone: tz,
              },
            });
            setGpsStatus('تم تحديث الإحداثيات بنجاح وحفظ الموقع محلياً.');
          },
          () => {
            setGpsStatus('تعذّر تحديد الموقع أو رُفض الإذن — اختر مدينتك من القائمة المحلية أدناه.');
          },
          { timeout: 7000 }
        );
      } else {
        setGpsStatus('حساس الموقع غير متاح — اختر مدينتك من القائمة المحلية أدناه.');
      }
    } catch {
      setGpsStatus('تعذّر تحديد الموقع — تم الاحتفاظ بآخر موقع صالح، ويمكنك اختيار المدينة يدويًا.');
    }
  };

  const handleSelectPresetCity = (cityId: string) => {
    const found = LOCAL_CITIES.find((c) => c.id === cityId);
    if (!found) return;
    onUpdatePrayerSettings({
      ...prayerSettings,
      method: found.defaultMethod,
      location: {
        mode: 'city',
        cityId: found.id,
        nameAr: found.nameAr,
        countryAr: found.countryAr,
        lat: found.lat,
        lng: found.lng,
        timezone: found.timezone,
      },
    });
    setManualLat(String(found.lat));
    setManualLng(String(found.lng));
    setManualName(found.nameAr);
    setManualTz(found.timezone);
  };

  const handleApplyManualCoords = () => {
    const latNum = Number(manualLat);
    const lngNum = Number(manualLng);
    if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90) return;
    if (!Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) return;
    onUpdatePrayerSettings({
      ...prayerSettings,
      location: {
        mode: 'manual',
        nameAr: manualName.trim() || 'إحداثيات يدوية',
        countryAr: '',
        lat: Number(latNum.toFixed(4)),
        lng: Number(lngNum.toFixed(4)),
        timezone: manualTz.trim() || 'device',
      },
    });
    setGpsStatus('تم حفظ الإحداثيات اليدوية بنجاح.');
  };

  const salawatSchedulePreview = computeSalawatSchedule(
    salawatSettings,
    upcomingAdhanTimestampsMs,
    new Date(),
    2
  );
  const effectiveTz = resolveEffectiveTimezone(prayerSettings.location.timezone);

  return (
    <div className="modal-backdrop" onClick={onClose} dir="rtl">
      <div
        className="worship-settings-modal"
        id="worship-settings-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="إعدادات المواقيت والأذان والإقامة والتذكيرات"
      >
        <header className="worship-modal-header">
          <div>
            <h2 className="worship-modal-title">إِعْدَادَاتُ المَوَاقِيتِ وَالأَذَانِ وَالإِقَامَةِ وَالتَّذْكِيرِ</h2>
            <p className="worship-modal-sub">جميع الحسابات والجدولة والأصوات المحملة تعمل محلياً أوفلاين</p>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="إغلاق">
            <X size={18} />
          </button>
        </header>

        {/* Tabs */}
        <nav className="worship-modal-tabs" role="tablist">
          <button
            type="button"
            id="tab-settings-auto-overlays"
            className={`worship-tab-btn ${section === 'auto_overlays' ? 'is-active' : ''}`}
            onClick={() => setSection('auto_overlays')}
          >
            <Sparkles size={14} /> التشغيل التلقائي والتحكم
          </button>
          <button
            type="button"
            id="tab-settings-adhan"
            className={`worship-tab-btn ${section === 'adhan' ? 'is-active' : ''}`}
            onClick={() => setSection('adhan')}
          >
            <Volume2 size={14} /> الأذان والشيوخ
          </button>
          <button
            type="button"
            id="tab-settings-iqamah-advanced"
            className={`worship-tab-btn ${section === 'iqamah_advanced' ? 'is-active' : ''}`}
            onClick={() => setSection('iqamah_advanced')}
          >
            <Sliders size={14} /> الإقامة والأذكار والكهف
          </button>
          <button
            type="button"
            id="tab-settings-salawat"
            className={`worship-tab-btn ${section === 'salawat' ? 'is-active' : ''}`}
            onClick={() => setSection('salawat')}
          >
            <Bell size={14} /> الصلاة على النبي ﷺ
          </button>
          <button
            type="button"
            id="tab-settings-location"
            className={`worship-tab-btn ${section === 'location' ? 'is-active' : ''}`}
            onClick={() => setSection('location')}
          >
            <MapPin size={14} /> الموقع
          </button>
          <button
            type="button"
            id="tab-settings-permissions"
            className={`worship-tab-btn ${section === 'permissions' ? 'is-active' : ''}`}
            onClick={() => setSection('permissions')}
          >
            <ShieldCheck size={14} /> الأذونات والتحديث
          </button>
        </nav>

        <div className="worship-modal-body">
          {/* 0. REDESIGNED AUTO-OVERLAYS & SMART CONTROL CENTER */}
          {section === 'auto_overlays' && (
            <div className="worship-section-stack">
              <div className="settings-hero-banner">
                <div className="settings-hero-badge">إصدار ١١.٨ • تحكّم ذكي شامل</div>
                <h3>التشغيل التلقائي المرئي (أوفرلاي) والتحكم الذكي</h3>
                <p>
                  جميع التذكيرات التلقائية الجديدة (أذكار النوم، آيات السكينة والرقية للشيخ أحمد النفيس) <strong>معطّلة افتراضياً</strong> — يمكنك تفعيل ما تشاء وتحديد وقته بدقة ليظهر تلقائياً بالصوت والصور المولّدة والتركيز كلمةً بكلمة.
                </p>
              </div>

              {/* Card 1: Automatic Ayat Al-Sakinah (Sheikh Ahmad Al-Nufais) */}
              <div className="settings-modern-card settings-card-sakinah">
                <div className="settings-modern-card-head">
                  <div className="settings-modern-card-icon">
                    <img src="/art/icon-nufais-cinema.webp" alt="آيات السكينة" />
                  </div>
                  <div className="settings-modern-card-title-wrap">
                    <strong>آيات السكينة التلقائية — الشيخ أحمد النفيس</strong>
                    <p>
                      مناسبة للأطفال والكبار قبل النوم • عرض ملء الشاشة بالصوت والصور المولّدة والتركيز على كل كلمة تُتلى.
                    </p>
                  </div>
                  <button
                    type="button"
                    className={`settings-pill-switch ${
                      advancedSettings.nufaisAutoSchedule?.sakinahEnabled ? 'is-on' : 'is-off'
                    }`}
                    onClick={() =>
                      onUpdateAdvancedSettings({
                        ...advancedSettings,
                        nufaisAutoSchedule: {
                          ...advancedSettings.nufaisAutoSchedule,
                          sakinahEnabled: !advancedSettings.nufaisAutoSchedule?.sakinahEnabled,
                        },
                      })
                    }
                  >
                    <span className="settings-pill-knob" />
                    <span className="settings-pill-label">
                      {advancedSettings.nufaisAutoSchedule?.sakinahEnabled ? 'مُفَعَّل' : 'مُعَطَّل'}
                    </span>
                  </button>
                </div>

                <div className="settings-modern-card-controls">
                  <label className="settings-time-field">
                    <span>وقت التشغيل التلقائي:</span>
                    <input
                      type="time"
                      className="worship-text-input"
                      value={advancedSettings.nufaisAutoSchedule?.sakinahTimeHHMM || '21:30'}
                      onChange={(e) =>
                        onUpdateAdvancedSettings({
                          ...advancedSettings,
                          nufaisAutoSchedule: {
                            ...advancedSettings.nufaisAutoSchedule,
                            sakinahTimeHHMM: e.target.value,
                          },
                        })
                      }
                    />
                  </label>
                  <button
                    type="button"
                    className="topbar-btn gold-accent-btn"
                    onClick={() => {
                      onClose();
                      onOpenNufaisCinema('sakinah');
                    }}
                  >
                    <Play size={14} /> تشغيل ومعاينة الآن
                  </button>
                </div>
              </div>

              {/* Card 2: Automatic Ruqyah Shariah (Sheikh Ahmad Al-Nufais) */}
              <div className="settings-modern-card settings-card-ruqyah">
                <div className="settings-modern-card-head">
                  <div className="settings-modern-card-icon">
                    <img src="/art/icon-ruqyah-shariah.webp" alt="الرقية الشرعية" />
                  </div>
                  <div className="settings-modern-card-title-wrap">
                    <strong>الرقية الشرعية التلقائية — الشيخ أحمد النفيس</strong>
                    <p>
                      تُفتح تلقائياً كشاشة أوفرلاي كاملة بالصوت والترانسكرايب المتزامن والصور الإسلامية الهادئة في الوقت المحدد.
                    </p>
                  </div>
                  <button
                    type="button"
                    className={`settings-pill-switch ${
                      advancedSettings.nufaisAutoSchedule?.ruqyahEnabled ? 'is-on' : 'is-off'
                    }`}
                    onClick={() =>
                      onUpdateAdvancedSettings({
                        ...advancedSettings,
                        nufaisAutoSchedule: {
                          ...advancedSettings.nufaisAutoSchedule,
                          ruqyahEnabled: !advancedSettings.nufaisAutoSchedule?.ruqyahEnabled,
                        },
                      })
                    }
                  >
                    <span className="settings-pill-knob" />
                    <span className="settings-pill-label">
                      {advancedSettings.nufaisAutoSchedule?.ruqyahEnabled ? 'مُفَعَّل' : 'مُعَطَّل'}
                    </span>
                  </button>
                </div>

                <div className="settings-modern-card-controls">
                  <label className="settings-time-field">
                    <span>وقت التشغيل التلقائي:</span>
                    <input
                      type="time"
                      className="worship-text-input"
                      value={advancedSettings.nufaisAutoSchedule?.ruqyahTimeHHMM || '20:00'}
                      onChange={(e) =>
                        onUpdateAdvancedSettings({
                          ...advancedSettings,
                          nufaisAutoSchedule: {
                            ...advancedSettings.nufaisAutoSchedule,
                            ruqyahTimeHHMM: e.target.value,
                          },
                        })
                      }
                    />
                  </label>
                  <button
                    type="button"
                    className="topbar-btn gold-accent-btn"
                    onClick={() => {
                      onClose();
                      onOpenNufaisCinema('ruqyah');
                    }}
                  >
                    <Play size={14} /> تشغيل ومعاينة الآن
                  </button>
                </div>
              </div>

              {/* Card 3: Automatic Sleep Adhkar */}
              <div className="settings-modern-card settings-card-sleep">
                <div className="settings-modern-card-head">
                  <div className="settings-modern-card-icon">
                    <img src="/art/icon-adhkar-sleep.webp" alt="أذكار النوم" />
                  </div>
                  <div className="settings-modern-card-title-wrap">
                    <strong>عرض أذكار النوم بشكل تلقائي</strong>
                    <p>
                      يفتح لك أذكار النوم المباركة تلقائياً في الموعد المحدد يومياً لتقرأها قبل النوم بطمأنينة.
                    </p>
                  </div>
                  <button
                    type="button"
                    className={`settings-pill-switch ${
                      advancedSettings.adhkarSchedule.sleepAutoNotify ? 'is-on' : 'is-off'
                    }`}
                    onClick={() =>
                      onUpdateAdvancedSettings({
                        ...advancedSettings,
                        adhkarSchedule: {
                          ...advancedSettings.adhkarSchedule,
                          sleepAutoNotify: !advancedSettings.adhkarSchedule.sleepAutoNotify,
                        },
                      })
                    }
                  >
                    <span className="settings-pill-knob" />
                    <span className="settings-pill-label">
                      {advancedSettings.adhkarSchedule.sleepAutoNotify ? 'مُفَعَّل' : 'مُعَطَّل'}
                    </span>
                  </button>
                </div>

                <div className="settings-modern-card-controls">
                  <label className="settings-time-field">
                    <span>موعد أذكار النوم اليومي:</span>
                    <input
                      type="time"
                      className="worship-text-input"
                      value={advancedSettings.adhkarSchedule.sleepTimeHHMM || '22:00'}
                      onChange={(e) =>
                        onUpdateAdvancedSettings({
                          ...advancedSettings,
                          adhkarSchedule: {
                            ...advancedSettings.adhkarSchedule,
                            sleepTimeHHMM: e.target.value,
                          },
                        })
                      }
                    />
                  </label>
                  <button
                    type="button"
                    className="topbar-btn listening-master-toggle is-enabled"
                    onClick={() => {
                      onClose();
                      onOpenSleepAdhkar();
                    }}
                  >
                    <Moon size={14} /> فتح أذكار النوم الآن
                  </button>
                </div>
              </div>

              {/* Card 4: Smart Device & App Behavior Controls */}
              <div className="settings-modern-card">
                <div className="settings-section-mini-title">
                  <Sliders size={15} /> خيارات التحكم الذكي في الصوت والأذكار
                </div>

                <div className="settings-toggle-list">
                  {/* Flip phone to silence */}
                  <div className="settings-toggle-row">
                    <div>
                      <strong>قلب الهاتف لإيقاف الصوت فوراً</strong>
                      <small>
                        عند قلب الهاتف على وجهه يتوقف الأذان أو الأذكار أو الصلاة على النبي فوراً، وتعمل المرة القادمة بشكل طبيعي.
                      </small>
                    </div>
                    <button
                      type="button"
                      className={`settings-pill-switch ${flipToSilence ? 'is-on' : 'is-off'}`}
                      onClick={() => {
                        const next = !flipToSilence;
                        setFlipToSilence(next);
                        try {
                          localStorage.setItem('islamnow_flip_silence_v1', next ? '1' : '0');
                        } catch {
                          // ignore
                        }
                        RuqyahWorshipBridge.setFlipToSilenceEnabled(next).catch(() => {});
                      }}
                    >
                      <span className="settings-pill-knob" />
                      <span className="settings-pill-label">{flipToSilence ? 'مُفَعَّل' : 'مُعَطَّل'}</span>
                    </button>
                  </div>

                  {/* Volume key stops Adhan ONLY */}
                  <div className="settings-toggle-row">
                    <div>
                      <strong>أزرار الصوت توقف الأذان والإقامة فقط</strong>
                      <small>
                        في الوضع الطبيعي تعلّي وتوطّي الصوت عادي، وعند صدور الأذان فقط تضغط عليها فتوقفه فوراً.
                      </small>
                    </div>
                    <button
                      type="button"
                      className={`settings-pill-switch ${
                        advancedSettings.stopAudioOnVolumeKey ? 'is-on' : 'is-off'
                      }`}
                      onClick={() =>
                        onUpdateAdvancedSettings({
                          ...advancedSettings,
                          stopAudioOnVolumeKey: !advancedSettings.stopAudioOnVolumeKey,
                        })
                      }
                    >
                      <span className="settings-pill-knob" />
                      <span className="settings-pill-label">
                        {advancedSettings.stopAudioOnVolumeKey ? 'مُفَعَّل' : 'مُعَطَّل'}
                      </span>
                    </button>
                  </div>

                  {/* Auto reset Adhkar counters on exit */}
                  <div className="settings-toggle-row">
                    <div>
                      <strong>تصفير عدّادات الأذكار تلقائياً عند الخروج</strong>
                      <small>
                        عند الخروج من قسم الأذكار تتصفّر العدّادات تلقائياً لتبدأ من جديد في المرة القادمة.
                      </small>
                    </div>
                    <button
                      type="button"
                      className={`settings-pill-switch ${
                        advancedSettings.autoResetAdhkarOnExit !== false ? 'is-on' : 'is-off'
                      }`}
                      onClick={() =>
                        onUpdateAdvancedSettings({
                          ...advancedSettings,
                          autoResetAdhkarOnExit: !(advancedSettings.autoResetAdhkarOnExit !== false),
                        })
                      }
                    >
                      <span className="settings-pill-knob" />
                      <span className="settings-pill-label">
                        {advancedSettings.autoResetAdhkarOnExit !== false ? 'مُفَعَّل' : 'مُعَطَّل'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 1. LOCATION & CALCULATION METHOD */}
          {section === 'location' && (
            <div className="worship-section-stack">
              <div className="worship-card-group">
                <div className="worship-group-head">
                  <strong>١. تحديد الموقع الجغرافي (يعمل دون شبكة)</strong>
                  <button
                    type="button"
                    id="btn-use-gps"
                    className="topbar-btn gold-accent-btn"
                    onClick={handleUseGpsLocation}
                  >
                    <Navigation size={13} /> تحديد عبر GPS
                  </button>
                </div>

                {gpsStatus && <p className="worship-status-note">{gpsStatus}</p>}

                <label className="worship-field-label" htmlFor="select-preset-city">
                  أو اختر المدينة من القائمة المحلية المدمجة:
                </label>
                <select
                  id="select-preset-city"
                  className="worship-select-input"
                  value={prayerSettings.location.cityId || ''}
                  onChange={(e) => handleSelectPresetCity(e.target.value)}
                >
                  <option value="" disabled>
                    — اختر مدينة —
                  </option>
                  {LOCAL_CITIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameAr} ({c.countryAr}) — {c.lat.toFixed(2)}°, {c.lng.toFixed(2)}°
                    </option>
                  ))}
                </select>

                <div className="manual-coords-grid">
                  <div>
                    <label className="worship-field-label">اسم الموقع</label>
                    <input
                      type="text"
                      className="worship-text-input"
                      value={manualName}
                      onChange={(e) => setManualName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="worship-field-label">المنطقة الزمنية (IANA)</label>
                    <input
                      type="text"
                      className="worship-text-input"
                      value={manualTz}
                      onChange={(e) => setManualTz(e.target.value)}
                      placeholder="Africa/Cairo أو device"
                    />
                  </div>
                  <div>
                    <label className="worship-field-label">خط العرض (Latitude)</label>
                    <input
                      type="number"
                      step="0.0001"
                      className="worship-text-input"
                      value={manualLat}
                      onChange={(e) => setManualLat(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="worship-field-label">خط الطول (Longitude)</label>
                    <input
                      type="number"
                      step="0.0001"
                      className="worship-text-input"
                      value={manualLng}
                      onChange={(e) => setManualLng(e.target.value)}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  id="btn-save-manual-coords"
                  className="topbar-btn listening-master-toggle is-enabled"
                  onClick={handleApplyManualCoords}
                >
                  حفظ الإحداثيات اليدوية
                </button>
              </div>

              <div className="worship-card-group">
                <strong>٢. طريقة الحساب والمذهب الفقهي للعصر</strong>
                <label className="worship-field-label" htmlFor="select-calc-method">
                  هيئة حساب الفجر والعشاء:
                </label>
                <select
                  id="select-calc-method"
                  className="worship-select-input"
                  value={prayerSettings.method}
                  onChange={(e) =>
                    onUpdatePrayerSettings({
                      ...prayerSettings,
                      method: e.target.value as CalcMethodId,
                    })
                  }
                >
                  {CALC_METHODS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nameAr} — {m.subtitleAr}
                    </option>
                  ))}
                </select>

                <label className="worship-field-label">مذهب حساب وقت صلاة العصر:</label>
                <div className="worship-radio-pills">
                  {(
                    [
                      { id: 'shafi', label: 'الجمهور (الشافعي والمالكي والحنبلي — مثل الظل)' },
                      { id: 'hanafi', label: 'المذهب الحنفي (مثلا الظل)' },
                    ] as { id: AsrMadhabId; label: string }[]
                  ).map((md) => (
                    <button
                      key={md.id}
                      type="button"
                      className={`worship-pill-choice ${prayerSettings.madhab === md.id ? 'is-selected' : ''}`}
                      onClick={() =>
                        onUpdatePrayerSettings({ ...prayerSettings, madhab: md.id })
                      }
                    >
                      {md.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="worship-card-group">
                <strong>٣. تعديل وإزاحة الدقائق لكل وقت (-٣٠ إلى +٣٠ دقيقة)</strong>
                <div className="offsets-grid">
                  {(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as PrayerId[]).map(
                    (pid) => (
                      <div key={pid} className="offset-item-box">
                        <span>{PRAYER_LABELS_AR[pid]}</span>
                        <input
                          type="number"
                          min={-30}
                          max={30}
                          value={prayerSettings.offsets[pid]}
                          onChange={(e) =>
                            onUpdatePrayerSettings({
                              ...prayerSettings,
                              offsets: {
                                ...prayerSettings.offsets,
                                [pid]: Math.max(-30, Math.min(30, Number(e.target.value) || 0)),
                              },
                            })
                          }
                        />
                        <small>دقيقة</small>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. ADHAN VOICES, FORCED OUTSIDE-TIME PLAYBACK & MULTIPLE SHEIKH DOWNLOADS */}
          {section === 'adhan' && (
            <div className="worship-section-stack">
              {/* Prominent Forced Adhan Outside Prayer Time Card */}
              <div className="worship-card-group forced-adhan-highlight-card">
                <strong>⚡ تَشْغِيلُ الأَذَانِ بِالصُّوَرِ وَالكِتَابَاتِ المُتَزَامِنَةِ الآنَ (فُورْسِيد خَارِجَ وَقْتِ الصَّلَاةِ)</strong>
                <p className="worship-status-note">
                  يمكنك تشغيل العرض المرئي الكامل للأذان بالصور الإسلامية والكتابة الحية في أي لحظة خارج وقت الصلاة بصوت الشيخ المختار:
                </p>
                <div className="test-adhan-btns-row">
                  <button
                    type="button"
                    id="btn-force-adhan-now"
                    className="topbar-btn gold-accent-btn"
                    onClick={() =>
                      onTriggerLiveAdhanScreen(prayerSettings.selectedAdhanVoiceId, 'dhuhr', true)
                    }
                  >
                    <Play size={14} /> تشغيل الأذان المرئي الكامل الآن (خارج الوقت)
                  </button>

                  <button
                    type="button"
                    id="btn-test-adhan-fajr"
                    className="topbar-btn listening-master-toggle is-enabled"
                    onClick={() =>
                      onTriggerLiveAdhanScreen(prayerSettings.selectedFajrVoiceId, 'fajr', true)
                    }
                  >
                    <Play size={14} /> تشغيل أذان الفجر بالتثويب بالصورة والكتابة
                  </button>

                  {RuqyahWorshipBridge.isNative() && (
                    <button
                      type="button"
                      id="btn-test-adhan-bg-5s"
                      className="topbar-btn"
                      onClick={async () => {
                        await RuqyahWorshipBridge.requestNotificationPermission();
                        const voice = getAdhanVoiceById(prayerSettings.selectedAdhanVoiceId);
                        const spec = resolveNativeAdhanAssetSpec(voice);
                        await RuqyahWorshipBridge.triggerTestAdhanNow({
                          prayerId: 'asr',
                          prayerNameAr: 'العَصْر',
                          cityNameAr: prayerSettings.location.nameAr,
                          timeFormatted: 'تجربة بعد ٥ ثوانٍ',
                          voiceId: voice.id,
                          audioSourceType: spec.sourceType,
                          audioPath: spec.path,
                          delaySeconds: 5,
                        });
                        onClose();
                      }}
                    >
                      اختبار الأذان في الخلفية بعد ٥ ثوانٍ
                    </button>
                  )}
                </div>
              </div>

              <div className="worship-card-group">
                <strong>١. تفعيل أو تعطيل الأذان لكل صلاة مفروضة (الشروق للعرض فقط)</strong>
                <div className="prayer-toggles-row">
                  {OBLIGATORY_PRAYERS.map((pid) => {
                    const on = prayerSettings.adhanEnabled[pid];
                    return (
                      <button
                        key={pid}
                        type="button"
                        id={`btn-toggle-adhan-${pid}`}
                        className={`prayer-bell-toggle ${on ? 'is-on' : 'is-off'}`}
                        onClick={async () => {
                          if (!on) {
                            await RuqyahWorshipBridge.requestNotificationPermission();
                          }
                          onUpdatePrayerSettings({
                            ...prayerSettings,
                            adhanEnabled: {
                              ...prayerSettings.adhanEnabled,
                              [pid]: !on,
                            },
                          });
                        }}
                      >
                        <Bell size={14} />
                        <span>{PRAYER_LABELS_AR[pid]}</span>
                        <small>{on ? 'مُفَعَّل' : 'مُعَطَّل'}</small>
                      </button>
                    );
                  })}
                </div>
              </div>

              {downloadError && (
                <div className="worship-warning-box">
                  <AlertTriangle size={15} />
                  <span>{downloadError}</span>
                </div>
              )}

              <div className="worship-card-group">
                <strong>٢. اختيار صوت المؤذن وتحميل أصوات الشيوخ للعمل أوفلاين بدون إنترنت</strong>
                <div className="adhan-voices-list">
                  {ADHAN_VOICES.map((v) => {
                    const isReady = v.isBundled || downloadedIds.includes(v.id);
                    const isSelectedMain = prayerSettings.selectedAdhanVoiceId === v.id;
                    const isSelectedFajr = prayerSettings.selectedFajrVoiceId === v.id;
                    const isPlayingThis = previewPlayingId === v.id;

                    return (
                      <div
                        key={v.id}
                        className={`adhan-voice-card ${
                          isSelectedMain || isSelectedFajr ? 'is-selected-voice' : ''
                        }`}
                      >
                        <div className="adhan-voice-info">
                          <div className="adhan-voice-badges">
                            <span className="voice-license-chip">
                              {isReady ? '✓ محفوظ أوفلاين بالجهاز' : v.licenseLabel}
                            </span>
                            <span className="voice-size-chip">{v.fileSizeLabel}</span>
                            {v.isFajrWithTatsweeb && (
                              <span className="voice-fajr-chip">يتضمن التثويب للفجر</span>
                            )}
                          </div>
                          <h4 className="adhan-voice-title">{v.nameAr}</h4>
                          <p className="adhan-voice-muezzin">
                            {v.muezzinAr} • {v.styleAr}
                          </p>
                        </div>

                        <div className="adhan-voice-actions">
                          <button
                            type="button"
                            id={`btn-preview-voice-${v.id}`}
                            className="topbar-btn"
                            onClick={() => handlePreviewVoice(v)}
                          >
                            {isPlayingThis ? <Square size={13} /> : <Play size={13} />}
                            <span>{isPlayingThis ? 'إيقاف' : 'سماع'}</span>
                          </button>

                          <button
                            type="button"
                            id={`btn-force-screen-voice-${v.id}`}
                            className="topbar-btn gold-accent-btn"
                            onClick={() =>
                              onTriggerLiveAdhanScreen(
                                v.id,
                                v.isFajrWithTatsweeb ? 'fajr' : 'asr',
                                true
                              )
                            }
                            title="تشغيل هذا الأذان بالصور والكتابة ملء الشاشة الآن"
                          >
                            <Play size={13} />
                            <span>عرض بالصورة والكتابة</span>
                          </button>

                          {!v.isBundled && !isReady && (
                            <button
                              type="button"
                              id={`btn-download-voice-${v.id}`}
                              className="topbar-btn listening-master-toggle is-enabled"
                              disabled={downloadingId === v.id}
                              onClick={() => handleDownloadVoice(v)}
                            >
                              <Download size={13} />
                              <span>
                                {downloadingId === v.id ? 'جارٍ التحميل...' : 'تحميل أوفلاين'}
                              </span>
                            </button>
                          )}

                          {isReady && !v.isFajrWithTatsweeb && (
                            <button
                              type="button"
                              id={`btn-select-voice-${v.id}`}
                              className={`topbar-btn ${
                                isSelectedMain ? 'listening-master-toggle is-enabled' : ''
                              }`}
                              onClick={() =>
                                onUpdatePrayerSettings({
                                  ...prayerSettings,
                                  selectedAdhanVoiceId: v.id,
                                })
                              }
                            >
                              <CheckCircle2 size={13} />
                              <span>{isSelectedMain ? 'مختار للصلوات ✓' : 'تعيين للصلوات'}</span>
                            </button>
                          )}

                          {isReady && (
                            <button
                              type="button"
                              id={`btn-select-fajr-${v.id}`}
                              className={`topbar-btn ${
                                isSelectedFajr ? 'gold-accent-btn' : ''
                              }`}
                              onClick={() =>
                                onUpdatePrayerSettings({
                                  ...prayerSettings,
                                  selectedFajrVoiceId: v.id,
                                })
                              }
                            >
                              <span>{isSelectedFajr ? 'مختار للفجر ✓' : 'تعيين للفجر'}</span>
                            </button>
                          )}

                          {!v.isBundled && isReady && (
                            <button
                              type="button"
                              className="topbar-btn danger-outline-btn"
                              onClick={() => handleDeleteVoice(v)}
                              title="حذف التنزيل المحفوظ"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 3. ADVANCED SETTINGS: IQAMAH, VOLUME KEY STOP, ADHKAR SCHEDULE, FRIDAY AL-KAHF & RANDOM DHIKR */}
          {section === 'iqamah_advanced' && (
            <div className="worship-section-stack">
              {/* A. Hardware Volume Up/Down Stop Any Audio */}
              <div className="worship-card-group">
                <div className="worship-group-head">
                  <div>
                    <strong>١. إيقاف أي صوت صادر من التطبيق بزر رفع أو خفض الصوت</strong>
                    <p className="worship-status-note">
                      عند التفعيل، الضغط على زر الصوت الأعلى أو الأسفل بالهاتف يوقف فوراً الأذان أو الإقامة أو المصحف أو الأذكار أو المنبّه.
                    </p>
                  </div>
                  <button
                    type="button"
                    id="btn-toggle-volume-key-stop"
                    className={`topbar-btn listening-master-toggle ${
                      advancedSettings.stopAudioOnVolumeKey ? 'is-enabled' : 'is-disabled'
                    }`}
                    onClick={() =>
                      onUpdateAdvancedSettings({
                        ...advancedSettings,
                        stopAudioOnVolumeKey: !advancedSettings.stopAudioOnVolumeKey,
                      })
                    }
                  >
                    <VolumeX size={14} />
                    <span>
                      {advancedSettings.stopAudioOnVolumeKey ? 'زر الصوت يوقف: مُفَعَّل' : 'مُعَطَّل'}
                    </span>
                  </button>
                </div>
              </div>

              {/* B. Advanced Between Adhan & Iqamah + Offline Alafasy «قد قامت الصلاة» + Custom Image & Text */}
              <div className="worship-card-group">
                <div className="worship-group-head">
                  <div>
                    <strong>٢. إعدادات متقدمة: الضبط بين الأذان والإقامة (بصوت العفاسي أوفلاين)</strong>
                    <p className="worship-status-note">
                      صوت «قَدْ قَامَتِ الصَّلَاةُ» فقط بصوت الشيخ مشاري العفاسي محمّل أوفلاين، يعمل تلقائياً بعد الأذان بالوقت والصورة والكتابة المخصّصة:
                    </p>
                  </div>
                  <button
                    type="button"
                    id="btn-toggle-iqamah-auto"
                    className={`topbar-btn listening-master-toggle ${
                      advancedSettings.iqamah.enabled ? 'is-enabled' : 'is-disabled'
                    }`}
                    onClick={() =>
                      onUpdateAdvancedSettings({
                        ...advancedSettings,
                        iqamah: {
                          ...advancedSettings.iqamah,
                          enabled: !advancedSettings.iqamah.enabled,
                        },
                      })
                    }
                  >
                    <Bell size={14} />
                    <span>{advancedSettings.iqamah.enabled ? 'الإقامة التلقائية: مُفَعَّلَة' : 'مُعَطَّلَة'}</span>
                  </button>
                </div>

                <label className="worship-field-label">
                  الوقت بالدقائق بين الأذان والإقامة لكل صلاة (تعمل الإقامة تلقائياً بعد انتهاء هذه المدة):
                </label>
                <div className="offsets-grid">
                  {OBLIGATORY_PRAYERS.map((pid) => (
                    <div key={`iq_${pid}`} className="offset-item-box">
                      <span>{PRAYER_LABELS_AR[pid]}</span>
                      <input
                        type="number"
                        min={1}
                        max={60}
                        id={`input-iqamah-delay-${pid}`}
                        value={advancedSettings.iqamah.delayMinutesByPrayer[pid]}
                        onChange={(e) =>
                          onUpdateAdvancedSettings({
                            ...advancedSettings,
                            iqamah: {
                              ...advancedSettings.iqamah,
                              delayMinutesByPrayer: {
                                ...advancedSettings.iqamah.delayMinutesByPrayer,
                                [pid]: Math.max(1, Math.min(60, Number(e.target.value) || 15)),
                              },
                            },
                          })
                        }
                      />
                      <small>دقيقة بعد الأذان</small>
                    </div>
                  ))}
                </div>

                <label className="worship-checkbox-row">
                  <input
                    type="checkbox"
                    checked={advancedSettings.iqamah.betweenDuaReminderEnabled}
                    onChange={(e) =>
                      onUpdateAdvancedSettings({
                        ...advancedSettings,
                        iqamah: {
                          ...advancedSettings.iqamah,
                          betweenDuaReminderEnabled: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>إظهار تذكير «الدعاء لا يُرد بين الأذان والإقامة» في منتصف الوقت بينهما</span>
                </label>

                <div className="manual-coords-grid">
                  <div>
                    <label className="worship-field-label">تخصيص الكتابة الرئيسية لشاشة الإقامة:</label>
                    <input
                      type="text"
                      id="input-iqamah-custom-text"
                      className="worship-text-input"
                      value={advancedSettings.iqamah.customText}
                      onChange={(e) =>
                        onUpdateAdvancedSettings({
                          ...advancedSettings,
                          iqamah: { ...advancedSettings.iqamah, customText: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="worship-field-label">تخصيص العبارة الإرشادية أسفل الإقامة:</label>
                    <input
                      type="text"
                      className="worship-text-input"
                      value={advancedSettings.iqamah.customSubtitle}
                      onChange={(e) =>
                        onUpdateAdvancedSettings({
                          ...advancedSettings,
                          iqamah: { ...advancedSettings.iqamah, customSubtitle: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>

                <label className="worship-field-label">تخصيص شكل صورة شاشة الإقامة (أو ارفع صورة من هاتفك):</label>
                <div className="iqamah-image-picker-grid">
                  {IQAMAH_PRESET_IMAGES.map((img) => (
                    <button
                      key={img.id}
                      type="button"
                      className={`iqamah-img-thumb ${
                        advancedSettings.iqamah.customImageUrl === img.url ? 'is-selected' : ''
                      }`}
                      onClick={() =>
                        onUpdateAdvancedSettings({
                          ...advancedSettings,
                          iqamah: { ...advancedSettings.iqamah, customImageUrl: img.url },
                        })
                      }
                    >
                      <img src={img.url} alt={img.labelAr} />
                      <span>{img.labelAr}</span>
                    </button>
                  ))}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleCustomIqamahImageUpload}
                />

                <div className="test-adhan-btns-row">
                  <button
                    type="button"
                    className="topbar-btn"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <ImageIcon size={14} /> اختيار صورة مخصصة من الهاتف
                  </button>

                  <button
                    type="button"
                    id="btn-preview-iqamah-audio"
                    className="topbar-btn"
                    onClick={handlePreviewIqamahAudioOnly}
                  >
                    {previewPlayingId === 'iqamah_preview' ? <Square size={14} /> : <Play size={14} />}
                    <span>سماع «قد قامت الصلاة» (العفاسي أوفلاين)</span>
                  </button>

                  <button
                    type="button"
                    id="btn-preview-iqamah-screen"
                    className="topbar-btn gold-accent-btn"
                    onClick={onTriggerLiveIqamahScreen}
                  >
                    <Play size={14} /> معاينة شاشة الإقامة المخصصة الآن
                  </button>
                </div>
              </div>

              {/* C. Morning & Evening Adhkar Video Schedule Settings */}
              <div className="worship-card-group">
                <strong>٣. مواعيد ظهور وتنبيه عرض أذكار الصباح والمساء (فيديو العفاسي المتزامن)</strong>
                <div className="manual-coords-grid">
                  <div className="adhkar-sched-box">
                    <div className="worship-group-head">
                      <span>
                        <Sun size={14} /> أذكار الصباح (أوفلاين)
                      </span>
                      <input
                        type="checkbox"
                        checked={advancedSettings.adhkarSchedule.morningAutoNotify}
                        onChange={(e) =>
                          onUpdateAdvancedSettings({
                            ...advancedSettings,
                            adhkarSchedule: {
                              ...advancedSettings.adhkarSchedule,
                              morningAutoNotify: e.target.checked,
                            },
                          })
                        }
                      />
                    </div>
                    <input
                      type="time"
                      className="worship-text-input"
                      value={advancedSettings.adhkarSchedule.morningTimeHHMM}
                      onChange={(e) =>
                        onUpdateAdvancedSettings({
                          ...advancedSettings,
                          adhkarSchedule: {
                            ...advancedSettings.adhkarSchedule,
                            morningTimeHHMM: e.target.value,
                          },
                        })
                      }
                    />
                    <button
                      type="button"
                      className="topbar-btn gold-accent-btn"
                      onClick={() => {
                        onClose();
                        onOpenAdhkarCinema('morning');
                      }}
                    >
                      <Play size={13} /> فتح فيديو أذكار الصباح
                    </button>
                  </div>

                  <div className="adhkar-sched-box">
                    <div className="worship-group-head">
                      <span>
                        <Moon size={14} /> أذكار المساء (تُحمّل أوفلاين)
                      </span>
                      <input
                        type="checkbox"
                        checked={advancedSettings.adhkarSchedule.eveningAutoNotify}
                        onChange={(e) =>
                          onUpdateAdvancedSettings({
                            ...advancedSettings,
                            adhkarSchedule: {
                              ...advancedSettings.adhkarSchedule,
                              eveningAutoNotify: e.target.checked,
                            },
                          })
                        }
                      />
                    </div>
                    <input
                      type="time"
                      className="worship-text-input"
                      value={advancedSettings.adhkarSchedule.eveningTimeHHMM}
                      onChange={(e) =>
                        onUpdateAdvancedSettings({
                          ...advancedSettings,
                          adhkarSchedule: {
                            ...advancedSettings.adhkarSchedule,
                            eveningTimeHHMM: e.target.value,
                          },
                        })
                      }
                    />
                    <button
                      type="button"
                      className="topbar-btn listening-master-toggle is-enabled"
                      onClick={() => {
                        onClose();
                        onOpenAdhkarCinema('evening');
                      }}
                    >
                      <Play size={13} /> فتح وتحميل فيديو المساء
                    </button>
                  </div>
                </div>
              </div>

              {/* D. Friday Surah Al-Kahf Reminder & Alarm */}
              <div className="worship-card-group">
                <div className="worship-group-head">
                  <div>
                    <strong>٤. تذكير ومنبّه قراءة سورة الكهف يوم الجمعة (يفتح المصحف مباشرةً)</strong>
                    <p className="worship-status-note">
                      تنبيه أسبوعي يوم الجمعة مع خيار المنبّه الصوتي وفتح المصحف الشريف مباشرةً على صفحة ٢٩٣ (أول سورة الكهف):
                    </p>
                  </div>
                  <button
                    type="button"
                    id="btn-toggle-kahf-reminder"
                    className={`topbar-btn listening-master-toggle ${
                      advancedSettings.fridayKahf.enabled ? 'is-enabled' : 'is-disabled'
                    }`}
                    onClick={() =>
                      onUpdateAdvancedSettings({
                        ...advancedSettings,
                        fridayKahf: {
                          ...advancedSettings.fridayKahf,
                          enabled: !advancedSettings.fridayKahf.enabled,
                        },
                      })
                    }
                  >
                    <Bell size={14} />
                    <span>{advancedSettings.fridayKahf.enabled ? 'مُفَعَّل' : 'مُعَطَّل'}</span>
                  </button>
                </div>

                <div className="manual-coords-grid">
                  <div>
                    <label className="worship-field-label">موعد منبّه سورة الكهف يوم الجمعة:</label>
                    <input
                      type="time"
                      id="input-kahf-friday-time"
                      className="worship-text-input"
                      value={advancedSettings.fridayKahf.timeHHMM}
                      onChange={(e) =>
                        onUpdateAdvancedSettings({
                          ...advancedSettings,
                          fridayKahf: {
                            ...advancedSettings.fridayKahf,
                            timeHHMM: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                  <div className="kahf-options-col">
                    <label className="worship-checkbox-row">
                      <input
                        type="checkbox"
                        checked={advancedSettings.fridayKahf.alarmSoundEnabled}
                        onChange={(e) =>
                          onUpdateAdvancedSettings({
                            ...advancedSettings,
                            fridayKahf: {
                              ...advancedSettings.fridayKahf,
                              alarmSoundEnabled: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>تشغيل منبّه صوتي (Alarm) للتذكير بقراءة الكهف</span>
                    </label>
                    <button
                      type="button"
                      id="btn-open-kahf-from-settings"
                      className="topbar-btn gold-accent-btn"
                      onClick={() => {
                        onClose();
                        onOpenSurahAlKahf();
                      }}
                    >
                      <BookOpen size={14} /> افتح سورة الكهف في المصحف الآن (ص ٢٩٣)
                    </button>
                  </div>
                </div>
              </div>

              {/* E. Duha Prayer Reminder with Real Natural Bird Song */}
              <div className="worship-card-group">
                <div className="worship-group-head">
                  <div>
                    <strong>٥. تذكير وقت صلاة الضحى (بصوت عصفور طبيعي حقيقي أوفلاين)</strong>
                    <p className="worship-status-note">
                      إشعار وتنبيه يومي لدخول وقت صلاة الضحى بصوت تغريد عصفور طبيعي حقيقي (تسجيل طبيعي غير مولّد) يعمل في الخلفية حتى عند إغلاق التطبيق:
                    </p>
                  </div>
                  <button
                    type="button"
                    id="btn-toggle-duha-reminder"
                    className={`topbar-btn listening-master-toggle ${
                      advancedSettings.duha.enabled ? 'is-enabled' : 'is-disabled'
                    }`}
                    onClick={() =>
                      onUpdateAdvancedSettings({
                        ...advancedSettings,
                        duha: {
                          ...advancedSettings.duha,
                          enabled: !advancedSettings.duha.enabled,
                        },
                      })
                    }
                  >
                    <Sun size={14} />
                    <span>{advancedSettings.duha.enabled ? 'مُفَعَّل' : 'مُعَطَّل'}</span>
                  </button>
                </div>

                <div className="worship-radio-pills">
                  <button
                    type="button"
                    className={`worship-pill-choice ${
                      advancedSettings.duha.mode === 'after_sunrise' ? 'is-selected' : ''
                    }`}
                    onClick={() =>
                      onUpdateAdvancedSettings({
                        ...advancedSettings,
                        duha: { ...advancedSettings.duha, mode: 'after_sunrise' },
                      })
                    }
                  >
                    تلقائي بعد الشروق بدقائق
                  </button>
                  <button
                    type="button"
                    className={`worship-pill-choice ${
                      advancedSettings.duha.mode === 'fixed_time' ? 'is-selected' : ''
                    }`}
                    onClick={() =>
                      onUpdateAdvancedSettings({
                        ...advancedSettings,
                        duha: { ...advancedSettings.duha, mode: 'fixed_time' },
                      })
                    }
                  >
                    وقت ثابت يومياً
                  </button>
                </div>

                <div className="manual-coords-grid">
                  {advancedSettings.duha.mode === 'after_sunrise' ? (
                    <div>
                      <label className="worship-field-label">
                        المدة بعد شروق الشمس (بالدقائق — الافتراضي ٢٠ دقيقة):
                      </label>
                      <input
                        type="number"
                        min={15}
                        max={180}
                        id="input-duha-after-sunrise"
                        className="worship-text-input"
                        value={advancedSettings.duha.minutesAfterSunrise}
                        onChange={(e) =>
                          onUpdateAdvancedSettings({
                            ...advancedSettings,
                            duha: {
                              ...advancedSettings.duha,
                              minutesAfterSunrise: Math.max(
                                15,
                                Math.min(180, Number(e.target.value) || 20)
                              ),
                            },
                          })
                        }
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="worship-field-label">الوقت الثابت لتذكير الضحى:</label>
                      <input
                        type="time"
                        id="input-duha-fixed-time"
                        className="worship-text-input"
                        value={advancedSettings.duha.fixedTimeHHMM}
                        onChange={(e) =>
                          onUpdateAdvancedSettings({
                            ...advancedSettings,
                            duha: { ...advancedSettings.duha, fixedTimeHHMM: e.target.value },
                          })
                        }
                      />
                    </div>
                  )}

                  <div className="kahf-options-col">
                    <label className="worship-checkbox-row">
                      <input
                        type="checkbox"
                        checked={advancedSettings.duha.showOverlay}
                        onChange={(e) =>
                          onUpdateAdvancedSettings({
                            ...advancedSettings,
                            duha: { ...advancedSettings.duha, showOverlay: e.target.checked },
                          })
                        }
                      />
                      <span>إظهار مربع تذكير الضحى أوفرلاي على الشاشة مع زر إغلاق</span>
                    </label>
                  </div>
                </div>

                <div className="test-adhan-btns-row">
                  <button
                    type="button"
                    id="btn-preview-duha-bird"
                    className="topbar-btn gold-accent-btn"
                    onClick={handlePreviewDuhaBird}
                  >
                    {previewPlayingId === 'duha_bird_preview' ? (
                      <Square size={14} />
                    ) : (
                      <Play size={14} />
                    )}
                    <span>
                      {previewPlayingId === 'duha_bird_preview'
                        ? 'إيقاف صوت العصفور'
                        : 'سماع نغمة العصفور الحقيقية (للضحى)'}
                    </span>
                  </button>

                  {RuqyahWorshipBridge.isNative() && (
                    <button
                      type="button"
                      id="btn-test-duha-bg-5s"
                      className="topbar-btn"
                      onClick={async () => {
                        await RuqyahWorshipBridge.requestNotificationPermission();
                        await RuqyahWorshipBridge.triggerTestDuhaNow(5);
                        onClose();
                      }}
                    >
                      اختبار تذكير الضحى بالخلفية بعد ٥ ثوانٍ
                    </button>
                  )}
                </div>
              </div>

              {/* F. Randomized Periodic Duas, Tasbih & Istighfar Screen Overlay Reminders */}
              <div className="worship-card-group">
                <div className="worship-group-head">
                  <div>
                    <strong>٦. تذكيرات التسبيحات والاستغفار والأدعية المختارة (أوفرلاي على الشاشة مع زر قفل)</strong>
                    <p className="worship-status-note">
                      يُظهر التطبيق مربعاً/مستطيلاً نصياً مصمماً خصيصاً فوق الشاشة مع زر قفل (✕) بالتسبيح والاستغفار والأدعية المختارة كل مدة تحددها، حتى والتطبيق مغلق:
                    </p>
                  </div>
                  <button
                    type="button"
                    id="btn-toggle-random-dhikr"
                    className={`topbar-btn listening-master-toggle ${
                      advancedSettings.randomDhikr.enabled ? 'is-enabled' : 'is-disabled'
                    }`}
                    onClick={() =>
                      onUpdateAdvancedSettings({
                        ...advancedSettings,
                        randomDhikr: {
                          ...advancedSettings.randomDhikr,
                          enabled: !advancedSettings.randomDhikr.enabled,
                        },
                      })
                    }
                  >
                    <Sparkles size={14} />
                    <span>{advancedSettings.randomDhikr.enabled ? 'مُفَعَّل' : 'مُعَطَّل'}</span>
                  </button>
                </div>

                <div className="manual-coords-grid">
                  <div>
                    <label className="worship-field-label">المدة بين كل تذكير أوفرلاي (بالدقائق):</label>
                    <select
                      className="worship-select-input"
                      value={
                        [5, 10, 15, 30, 45, 60, 120].includes(
                          advancedSettings.randomDhikr.intervalMinutes
                        )
                          ? advancedSettings.randomDhikr.intervalMinutes
                          : 30
                      }
                      onChange={(e) =>
                        onUpdateAdvancedSettings({
                          ...advancedSettings,
                          randomDhikr: {
                            ...advancedSettings.randomDhikr,
                            intervalMinutes: Number(e.target.value),
                          },
                        })
                      }
                    >
                      <option value={5}>كل ٥ دقائق</option>
                      <option value={10}>كل ١٠ دقائق</option>
                      <option value={15}>كل ١٥ دقيقة</option>
                      <option value={30}>كل ٣٠ دقيقة</option>
                      <option value={45}>كل ٤٥ دقيقة</option>
                      <option value={60}>كل ساعة (٦٠ دقيقة)</option>
                      <option value={120}>كل ساعتين (١٢٠ دقيقة)</option>
                    </select>

                    <label className="worship-field-label" style={{ marginTop: 8 }}>
                      أو أدخل مدة مخصصة بالدقائق (٥ إلى ٢٤٠ دقيقة):
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={240}
                      className="worship-text-input"
                      value={advancedSettings.randomDhikr.intervalMinutes}
                      onChange={(e) =>
                        onUpdateAdvancedSettings({
                          ...advancedSettings,
                          randomDhikr: {
                            ...advancedSettings.randomDhikr,
                            intervalMinutes: Math.max(
                              5,
                              Math.min(240, Number(e.target.value) || 30)
                            ),
                          },
                        })
                      }
                    />
                  </div>
                  <div className="kahf-options-col">
                    <label className="worship-checkbox-row">
                      <input
                        type="checkbox"
                        checked={advancedSettings.randomDhikr.showScreenOverlay}
                        onChange={(e) =>
                          onUpdateAdvancedSettings({
                            ...advancedSettings,
                            randomDhikr: {
                              ...advancedSettings.randomDhikr,
                              showScreenOverlay: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>إظهار كمربع/مستطيل أوفرلاي فوق الشاشة مع زر إغلاق (✕)</span>
                    </label>
                    <label className="worship-checkbox-row">
                      <input
                        type="checkbox"
                        checked={advancedSettings.randomDhikr.playSoftChime}
                        onChange={(e) =>
                          onUpdateAdvancedSettings({
                            ...advancedSettings,
                            randomDhikr: {
                              ...advancedSettings.randomDhikr,
                              playSoftChime: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>تشغيل نغمة تنبيه خفيفة عند ظهور التذكير</span>
                    </label>
                    <label className="worship-checkbox-row">
                      <input
                        type="checkbox"
                        checked={advancedSettings.randomDhikr.includeDuas}
                        onChange={(e) =>
                          onUpdateAdvancedSettings({
                            ...advancedSettings,
                            randomDhikr: {
                              ...advancedSettings.randomDhikr,
                              includeDuas: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>تضمين الأدعية النبوية المختارة</span>
                    </label>
                    <label className="worship-checkbox-row">
                      <input
                        type="checkbox"
                        checked={advancedSettings.randomDhikr.includeTasbih}
                        onChange={(e) =>
                          onUpdateAdvancedSettings({
                            ...advancedSettings,
                            randomDhikr: {
                              ...advancedSettings.randomDhikr,
                              includeTasbih: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>تضمين التسبيح والتحميد والحوقلة</span>
                    </label>
                    <label className="worship-checkbox-row">
                      <input
                        type="checkbox"
                        checked={advancedSettings.randomDhikr.includeIstighfar}
                        onChange={(e) =>
                          onUpdateAdvancedSettings({
                            ...advancedSettings,
                            randomDhikr: {
                              ...advancedSettings.randomDhikr,
                              includeIstighfar: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>تضمين الاستغفار والتوبة</span>
                    </label>
                  </div>
                </div>

                <div className="test-adhan-btns-row">
                  <button
                    type="button"
                    id="btn-test-random-dhikr"
                    className="topbar-btn"
                    onClick={() => {
                      const sample = pickRandomDhikrItem(advancedSettings.randomDhikr, Date.now());
                      setRandomPreviewText(`${sample.badgeAr}: «${sample.textAr}»`);
                    }}
                  >
                    <Sparkles size={14} /> معاينة نص ذكر عشوائي
                  </button>

                  {RuqyahWorshipBridge.isNative() && (
                    <button
                      type="button"
                      id="btn-test-dhikr-overlay-3s"
                      className="topbar-btn gold-accent-btn"
                      onClick={async () => {
                        const sample = pickRandomDhikrItem(
                          advancedSettings.randomDhikr,
                          Date.now()
                        );
                        await RuqyahWorshipBridge.triggerTestDhikrOverlayNow({
                          titleAr: `۞ ${sample.badgeAr}`,
                          bodyAr: sample.textAr,
                          playSound: advancedSettings.randomDhikr.playSoftChime,
                          delaySeconds: 3,
                        });
                        onClose();
                      }}
                    >
                      <Sparkles size={14} /> اختبار ظهور الأوفرلاي على الشاشة بعد ٣ ثوانٍ
                    </button>
                  )}
                </div>
                {randomPreviewText && <p className="worship-status-note">{randomPreviewText}</p>}
              </div>
            </div>
          )}

          {/* 4. SALAWAT ON THE PROPHET REMINDER */}
          {section === 'salawat' && (
            <div className="worship-section-stack">
              <div className="worship-warning-box">
                <AlertTriangle size={16} />
                <div>
                  <strong>حالة تسجيل الشيخ مشاري راشد العفاسي:</strong>
                  <p>{ALAFASY_LICENSE_STATUS.noticeAr}</p>
                </div>
              </div>

              <div className="worship-card-group">
                <div className="worship-group-head">
                  <strong>تفعيل تذكير «الصلاة على النبي ﷺ»</strong>
                  <button
                    type="button"
                    id="btn-toggle-salawat-enabled"
                    className={`topbar-btn listening-master-toggle ${
                      salawatSettings.enabled ? 'is-enabled' : 'is-disabled'
                    }`}
                    onClick={async () => {
                      if (!salawatSettings.enabled) {
                        await RuqyahWorshipBridge.requestNotificationPermission();
                      }
                      onUpdateSalawatSettings({
                        ...salawatSettings,
                        enabled: !salawatSettings.enabled,
                      });
                    }}
                  >
                    <Bell size={14} />
                    <span>{salawatSettings.enabled ? 'التذكير: مُفَعَّل' : 'التذكير: مُعَطَّل'}</span>
                  </button>
                </div>

                <div className="worship-radio-pills">
                  <button
                    type="button"
                    className={`worship-pill-choice ${
                      salawatSettings.mode === 'interval_minutes' ? 'is-selected' : ''
                    }`}
                    onClick={() =>
                      onUpdateSalawatSettings({ ...salawatSettings, mode: 'interval_minutes' })
                    }
                  >
                    حسب فاصل زمني بالدقائق
                  </button>
                  <button
                    type="button"
                    className={`worship-pill-choice ${
                      salawatSettings.mode === 'daily_count' ? 'is-selected' : ''
                    }`}
                    onClick={() =>
                      onUpdateSalawatSettings({ ...salawatSettings, mode: 'daily_count' })
                    }
                  >
                    حسب عدد مرات يومياً
                  </button>
                </div>

                {salawatSettings.mode === 'interval_minutes' ? (
                  <div>
                    <label className="worship-field-label">الفاصل الزمني بين كل تذكير:</label>
                    <select
                      className="worship-select-input"
                      value={salawatSettings.intervalMinutes}
                      onChange={(e) =>
                        onUpdateSalawatSettings({
                          ...salawatSettings,
                          intervalMinutes: Number(e.target.value),
                        })
                      }
                    >
                      <option value={15}>كل ١٥ دقيقة</option>
                      <option value={30}>كل ٣٠ دقيقة</option>
                      <option value={60}>كل ساعة (٦٠ دقيقة)</option>
                      <option value={120}>كل ساعتين (١٢٠ دقيقة)</option>
                      <option value={180}>كل ٣ ساعات</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="worship-field-label">عدد مرات التذكير يومياً:</label>
                    <input
                      type="number"
                      min={1}
                      max={36}
                      className="worship-text-input"
                      value={salawatSettings.dailyCount}
                      onChange={(e) =>
                        onUpdateSalawatSettings({
                          ...salawatSettings,
                          dailyCount: Math.max(1, Math.min(36, Number(e.target.value) || 5)),
                        })
                      }
                    />
                  </div>
                )}

                <div className="manual-coords-grid">
                  <div>
                    <label className="worship-field-label">ساعة بدء التذكيرات يومياً</label>
                    <input
                      type="time"
                      className="worship-text-input"
                      value={salawatSettings.windowStartHHMM}
                      onChange={(e) =>
                        onUpdateSalawatSettings({
                          ...salawatSettings,
                          windowStartHHMM: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="worship-field-label">ساعة انتهاء التذكيرات يومياً</label>
                    <input
                      type="time"
                      className="worship-text-input"
                      value={salawatSettings.windowEndHHMM}
                      onChange={(e) =>
                        onUpdateSalawatSettings({
                          ...salawatSettings,
                          windowEndHHMM: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="salawat-preview-row">
                  <button
                    type="button"
                    id="btn-preview-salawat-audio"
                    className="topbar-btn gold-accent-btn"
                    onClick={handlePreviewSalawat}
                  >
                    {previewPlayingId === 'salawat_preview' ? (
                      <Square size={14} />
                    ) : (
                      <Play size={14} />
                    )}
                    <span>
                      {previewPlayingId === 'salawat_preview'
                        ? 'إيقاف المعاينة'
                        : 'معاينة صوت التذكير المدمج'}
                    </span>
                  </button>

                  {RuqyahWorshipBridge.isNative() && (
                    <button
                      type="button"
                      id="btn-test-salawat-bg-5s"
                      className="topbar-btn"
                      onClick={async () => {
                        await RuqyahWorshipBridge.requestNotificationPermission();
                        await RuqyahWorshipBridge.triggerTestSalawatNow(5);
                        onClose();
                      }}
                    >
                      اختبار الصلاة على النبي ﷺ في الخلفية بعد ٥ ثوانٍ
                    </button>
                  )}
                </div>
              </div>

              <div className="worship-card-group">
                <strong>المواعيد الناتجة عن اختيارك (الأذان له الأولوية عند التزامن):</strong>
                <p className="salawat-next-highlight" id="salawat-next-time-readout">
                  أول موعد قادم:{' '}
                  <strong>
                    {salawatSchedulePreview.nextOccurrence
                      ? formatTimeInTimezone(salawatSchedulePreview.nextOccurrence, effectiveTz)
                      : 'غداً في بداية الفترة المحددة'}
                  </strong>
                </p>
                <div className="salawat-slots-chips">
                  {salawatSchedulePreview.todaySlots.slice(0, 18).map((slot, idx) => (
                    <span key={idx} className="salawat-slot-chip">
                      {formatTimeInTimezone(slot, effectiveTz)}
                    </span>
                  ))}
                </div>
                {salawatSchedulePreview.skippedForAdhanConflict.length > 0 && (
                  <small className="worship-status-note">
                    تم استثناء {toArabicDigits(salawatSchedulePreview.skippedForAdhanConflict.length)} موعد لتزامنه مع وقت الأذان إعطاءً للأولوية للأذان.
                  </small>
                )}
              </div>
            </div>
          )}

          {/* 5. ANDROID PERMISSIONS & SYSTEM DIAGNOSTICS */}
          {section === 'permissions' && (
            <div className="worship-section-stack">
              <div className="worship-card-group">
                <strong>حالة أذونات أندرويد لتشغيل الأذان والإقامة والتذكير في الخلفية وقفل الشاشة</strong>
                <div className="perm-status-list">
                  <div className="perm-row">
                    <span>إذن الإشعارات (POST_NOTIFICATIONS):</span>
                    <strong>
                      {permStatus?.notificationsGranted ? 'ممنوح ✓' : 'غير ممنوح'}
                    </strong>
                    {!permStatus?.notificationsGranted && (
                      <button
                        type="button"
                        className="topbar-btn gold-accent-btn"
                        onClick={async () => {
                          await RuqyahWorshipBridge.requestNotificationPermission();
                          const next = await RuqyahWorshipBridge.getPermissionsAndCapabilities();
                          setPermStatus(next);
                        }}
                      >
                        طلب الإذن
                      </button>
                    )}
                  </div>

                  <div className="perm-row">
                    <span>المنبّهات الدقيقة للأذان (SCHEDULE_EXACT_ALARM):</span>
                    <strong>
                      {permStatus?.exactAlarmGranted ? 'مسموح ✓' : 'يحتاج تفعيل'}
                    </strong>
                    {RuqyahWorshipBridge.isNative() && !permStatus?.exactAlarmGranted && (
                      <button
                        type="button"
                        className="topbar-btn"
                        onClick={() => RuqyahWorshipBridge.openExactAlarmSettings()}
                      >
                        فتح الإعداد
                      </button>
                    )}
                  </div>

                  <div className="perm-row">
                    <span>تنبيه ملء الشاشة عند القفل (USE_FULL_SCREEN_INTENT):</span>
                    <strong>
                      {permStatus?.fullScreenIntentGranted ? 'مسموح ✓' : 'يحتاج سماح في أندرويد ١٤+'}
                    </strong>
                    {RuqyahWorshipBridge.isNative() && !permStatus?.fullScreenIntentGranted && (
                      <button
                        type="button"
                        className="topbar-btn"
                        onClick={() => RuqyahWorshipBridge.openFullScreenIntentSettings()}
                      >
                        فتح الإعداد
                      </button>
                    )}
                  </div>

                  <div className="perm-row">
                    <span>الظهور فوق التطبيقات الأخرى (للأوفرلاي وشاشة الأذان الإجبارية):</span>
                    <strong>
                      {permStatus?.overlayPermissionGranted ? 'مسموح ✓' : 'يحتاج تفعيل مهم'}
                    </strong>
                    {RuqyahWorshipBridge.isNative() && !permStatus?.overlayPermissionGranted && (
                      <button
                        type="button"
                        id="btn-open-overlay-permission"
                        className="topbar-btn gold-accent-btn"
                        onClick={() => RuqyahWorshipBridge.openOverlaySettings()}
                      >
                        تفعيل الأوفرلاي
                      </button>
                    )}
                  </div>

                  <div className="perm-row">
                    <span>استثناء قيود البطارية للخلفية:</span>
                    <strong>
                      {permStatus?.batteryOptimizationIgnored ? 'مستثنى ✓' : 'خاضع لتوفير البطارية'}
                    </strong>
                    {RuqyahWorshipBridge.isNative() && !permStatus?.batteryOptimizationIgnored && (
                      <button
                        type="button"
                        className="topbar-btn"
                        onClick={() => RuqyahWorshipBridge.openBatteryOptimizationSettings()}
                      >
                        استثناء التطبيق
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* FLIP PHONE TO SILENCE AUDIO TOGGLE */}
              <div className="worship-card-group">
                <div className="worship-group-head">
                  <div>
                    <strong>📱 قلب الهاتف لإيقاف الصوت فوراً (الأذان، الصلاة على النبي، الأذكار، الراديو)</strong>
                    <p className="worship-status-note">
                      عند قلب الهاتف على شاشته للناحية الأخرى يتوقف الصوت الحالي فوراً، بينما تبقى جميع المواعيد القادمة (الأذان والتذكيرات التالية) تعمل تلقائياً كالمعتاد. لا يستهلك بطارية إطلاقاً في وضع السكون.
                    </p>
                  </div>
                  <button
                    type="button"
                    id="btn-toggle-flip-silence"
                    className={`topbar-btn ${flipToSilence ? 'gold-accent-btn' : ''}`}
                    onClick={() => {
                      const next = !flipToSilence;
                      setFlipToSilence(next);
                      try {
                        localStorage.setItem('islamnow_flip_silence_v1', next ? '1' : '0');
                      } catch {
                        // ignore
                      }
                      RuqyahWorshipBridge.setFlipToSilenceEnabled(next).catch(() => {});
                    }}
                  >
                    {flipToSilence ? 'مُفَعَّل ✓' : 'مُعَطَّل'}
                  </button>
                </div>
              </div>

              {/* IN-APP UPDATES SECTION */}
              <div className="worship-card-group">
                <div className="worship-group-head">
                  <div>
                    <strong>🔄 تحديثات التطبيق (بدون تعارض أو حذف النسخة القديمة)</strong>
                    <p className="worship-status-note">
                      الإصدار المثبّت حالياً: <strong>v{appVersion.versionName}</strong> (بناء{' '}
                      {toArabicDigits(appVersion.versionCode)}) — مفتاح التوقيع الرقمي موحّد وثابت لمنع أي تعارض عند التحديث فوق النسخة الحالية.
                    </p>
                  </div>
                </div>

                <div className="test-adhan-btns-row">
                  <button
                    type="button"
                    id="btn-check-app-updates"
                    className="topbar-btn gold-accent-btn"
                    disabled={checkingUpdate}
                    onClick={async () => {
                      setCheckingUpdate(true);
                      setUpdateStatusMsg('جارٍ فحص توفر تحديث جديد...');
                      try {
                        const urls = [
                          `https://ruqyah-shariah.vercel.app/version.json?t=${Date.now()}`,
                          `https://raw.githubusercontent.com/20romsom-dev/ruqyah-shariah/main/public/version.json?t=${Date.now()}`,
                        ];
                        let data: {
                          versionName: string;
                          versionCode: number;
                          apkUrl: string;
                          githubApkUrl?: string;
                          changelogAr?: string[];
                        } | null = null;
                        for (const u of urls) {
                          try {
                            const r = await fetch(u, { cache: 'no-store' });
                            if (r.ok) {
                              data = await r.json();
                              break;
                            }
                          } catch {
                            // try next mirror
                          }
                        }
                        if (!data) {
                          setUpdateStatusMsg('تعذّر الاتصال بخادم التحديثات — تأكد من الاتصال بالإنترنت.');
                          return;
                        }
                        setRemoteUpdateInfo(data);
                        if (data.versionCode > appVersion.versionCode) {
                          setUpdateStatusMsg(
                            `يوجد تحديث جديد متاح: v${data.versionName} (بناء ${toArabicDigits(data.versionCode)})! اضغط «تحميل وتثبيت التحديث» للترقية مباشرةً فوق نسختك.`
                          );
                        } else {
                          setUpdateStatusMsg(
                            `أنت على أحدث إصدار متاح بالفعل (v${appVersion.versionName}).`
                          );
                        }
                      } finally {
                        setCheckingUpdate(false);
                      }
                    }}
                  >
                    <Download size={14} />
                    <span>{checkingUpdate ? 'جارٍ الفحص...' : 'فحص وجود تحديثات الآن'}</span>
                  </button>

                  {remoteUpdateInfo && remoteUpdateInfo.versionCode > appVersion.versionCode && (
                    <button
                      type="button"
                      id="btn-install-app-update"
                      className="topbar-btn listening-master-toggle is-enabled"
                      disabled={installingUpdate}
                      onClick={async () => {
                        setInstallingUpdate(true);
                        setUpdateStatusMsg('جارٍ تحميل ملف التحديث وفتح شاشة التثبيت...');
                        try {
                          const res = await RuqyahWorshipBridge.downloadAndInstallApk(
                            remoteUpdateInfo.apkUrl
                          );
                          if (res.needsInstallPermission) {
                            setUpdateStatusMsg(
                              'فعّل إذن «السماح بتثبيت التطبيقات من هذا المصدر» ثم اضغط زر التحديث مجدداً.'
                            );
                          } else {
                            setUpdateStatusMsg(
                              'تم فتح مثبّت أندرويد — اضغط «تحديث / Update» لإتمام الترقية فوق نسختك الحالية.'
                            );
                          }
                        } catch (err) {
                          setUpdateStatusMsg(
                            err instanceof Error ? err.message : 'تعذّر تحميل التحديث.'
                          );
                        } finally {
                          setInstallingUpdate(false);
                        }
                      }}
                    >
                      <Download size={14} />
                      <span>
                        {installingUpdate
                          ? 'جارٍ التحميل...'
                          : `تحميل وتثبيت v${remoteUpdateInfo.versionName} الآن`}
                      </span>
                    </button>
                  )}
                </div>

                {updateStatusMsg && <p className="worship-status-note">{updateStatusMsg}</p>}

                {remoteUpdateInfo?.changelogAr && remoteUpdateInfo.changelogAr.length > 0 && (
                  <div className="worship-status-note" style={{ marginTop: 6 }}>
                    <strong>ما الجديد في الإصدار v{remoteUpdateInfo.versionName}:</strong>
                    <ul style={{ margin: '6px 18px 0 0', padding: 0 }}>
                      {remoteUpdateInfo.changelogAr.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
