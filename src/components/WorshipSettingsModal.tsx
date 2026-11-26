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
  RuqyahWorshipBridge,
  type WorshipPermissionStatus,
} from '../utils/nativeWorshipBridge';
import { toArabicDigits } from '../utils/arabicNumerals';

interface WorshipSettingsModalProps {
  isOpen: boolean;
  initialSection?: 'location' | 'adhan' | 'salawat' | 'permissions';
  onClose: () => void;
  prayerSettings: PrayerSettings;
  onUpdatePrayerSettings: (next: PrayerSettings) => void;
  salawatSettings: SalawatReminderSettings;
  onUpdateSalawatSettings: (next: SalawatReminderSettings) => void;
  upcomingAdhanTimestampsMs: number[];
  onTriggerLiveAdhanScreen: (voiceId: string, prayerId: string) => void;
}

export const WorshipSettingsModal: React.FC<WorshipSettingsModalProps> = ({
  isOpen,
  initialSection = 'location',
  onClose,
  prayerSettings,
  onUpdatePrayerSettings,
  salawatSettings,
  onUpdateSalawatSettings,
  upcomingAdhanTimestampsMs,
  onTriggerLiveAdhanScreen,
}) => {
  const [section, setSection] = useState<'location' | 'adhan' | 'salawat' | 'permissions'>(
    initialSection
  );
  const [downloadedIds, setDownloadedIds] = useState<string[]>(() => getDownloadedAdhanIds());
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [previewPlayingId, setPreviewPlayingId] = useState<string | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  const [manualLat, setManualLat] = useState<string>(() => String(prayerSettings.location.lat));
  const [manualLng, setManualLng] = useState<string>(() => String(prayerSettings.location.lng));
  const [manualName, setManualName] = useState<string>(() => prayerSettings.location.nameAr);
  const [manualTz, setManualTz] = useState<string>(() => prayerSettings.location.timezone);

  const [permStatus, setPermStatus] = useState<WorshipPermissionStatus | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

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
    } else {
      previewAudioRef.current?.pause();
      setPreviewPlayingId(null);
    }
  }, [isOpen, initialSection, prayerSettings.location]);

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
        selectedAdhanVoiceId: 'aaqib_bundled',
      });
    }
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
        aria-label="إعدادات المواقيت والأذان والتذكيرات"
      >
        <header className="worship-modal-header">
          <div>
            <h2 className="worship-modal-title">إِعْدَادَاتُ المَوَاقِيتِ وَالأَذَانِ وَالتَّذْكِيرِ</h2>
            <p className="worship-modal-sub">جميع الحسابات والجدولة تعمل محلياً دون إنترنت</p>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="إغلاق">
            <X size={18} />
          </button>
        </header>

        {/* Tabs */}
        <nav className="worship-modal-tabs" role="tablist">
          <button
            type="button"
            id="tab-settings-location"
            className={`worship-tab-btn ${section === 'location' ? 'is-active' : ''}`}
            onClick={() => setSection('location')}
          >
            <MapPin size={14} /> الموقع والحساب
          </button>
          <button
            type="button"
            id="tab-settings-adhan"
            className={`worship-tab-btn ${section === 'adhan' ? 'is-active' : ''}`}
            onClick={() => setSection('adhan')}
          >
            <Volume2 size={14} /> أصوات الأذان
          </button>
          <button
            type="button"
            id="tab-settings-salawat"
            className={`worship-tab-btn ${section === 'salawat' ? 'is-active' : ''}`}
            onClick={() => setSection('salawat')}
          >
            <Sparkles size={14} /> الصلاة على النبي ﷺ
          </button>
          <button
            type="button"
            id="tab-settings-permissions"
            className={`worship-tab-btn ${section === 'permissions' ? 'is-active' : ''}`}
            onClick={() => setSection('permissions')}
          >
            <ShieldCheck size={14} /> أذونات أندرويد
          </button>
        </nav>

        <div className="worship-modal-body">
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

          {/* 2. ADHAN VOICES & PER-PRAYER TOGGLES */}
          {section === 'adhan' && (
            <div className="worship-section-stack">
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
                <strong>٢. اختيار صوت المؤذن (الأصوات المدمجة تعمل فوراً دون شبكة)</strong>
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
                            <span className="voice-license-chip">{v.licenseLabel}</span>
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
                          {isReady && (
                            <button
                              type="button"
                              id={`btn-preview-voice-${v.id}`}
                              className="topbar-btn"
                              onClick={() => handlePreviewVoice(v)}
                            >
                              {isPlayingThis ? <Square size={13} /> : <Play size={13} />}
                              <span>{isPlayingThis ? 'إيقاف' : 'معاينة'}</span>
                            </button>
                          )}

                          {!v.isBundled && !isReady && (
                            <button
                              type="button"
                              id={`btn-download-voice-${v.id}`}
                              className="topbar-btn gold-accent-btn"
                              disabled={downloadingId === v.id}
                              onClick={() => handleDownloadVoice(v)}
                            >
                              <Download size={13} />
                              <span>
                                {downloadingId === v.id ? 'جارٍ التنزيل...' : 'تنزيل الصوت'}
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
                              <span>{isSelectedMain ? 'مختار للصلوات' : 'اختيار للصلوات'}</span>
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

              {/* Live Test of Synchronized Adhan Screen (Standard + Fajr) */}
              <div className="worship-card-group">
                <strong>٣. تجربة شاشة الأذان المتزامنة لحظياً (في الواجهة أو الخلفية)</strong>
                <div className="test-adhan-btns-row">
                  <button
                    type="button"
                    id="btn-test-adhan-standard"
                    className="topbar-btn gold-accent-btn"
                    onClick={() =>
                      onTriggerLiveAdhanScreen(prayerSettings.selectedAdhanVoiceId, 'dhuhr')
                    }
                  >
                    <Play size={14} /> تجربة شاشة الأذان المختار الآن
                  </button>

                  <button
                    type="button"
                    id="btn-test-adhan-fajr"
                    className="topbar-btn listening-master-toggle is-enabled"
                    onClick={() =>
                      onTriggerLiveAdhanScreen(prayerSettings.selectedFajrVoiceId, 'fajr')
                    }
                  >
                    <Play size={14} /> تجربة أذان الفجر بالتثويب الآن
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
                      جدولة تنبيه أذان بعد ٥ ثوانٍ (اقفل الشاشة للاختبار)
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 3. SALAWAT ON THE PROPHET REMINDER */}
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
                </div>
              </div>

              {/* Computed Schedule & First Upcoming Reminder */}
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

          {/* 4. ANDROID PERMISSIONS & SYSTEM DIAGNOSTICS */}
          {section === 'permissions' && (
            <div className="worship-section-stack">
              <div className="worship-card-group">
                <strong>حالة أذونات أندرويد لتشغيل الأذان والتذكير في الخلفية وقفل الشاشة</strong>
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
                <p className="worship-status-note">
                  ملاحظة: عند إغلاق واجهة التطبيق أو إزالته من التطبيقات الأخيرة تبقى المنبهات المجدولة عبر AlarmManager فعّالة وتعيد جدولتها بعد إعادة تشغيل الجهاز. أما في حال «الإيقاف الإجباري Force Stop» من إعدادات الهاتف فيُوقف نظام أندرويد جميع المنبهات حتى يُفتح التطبيق مرة أخرى.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
