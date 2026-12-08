import { registerPlugin, Capacitor } from '@capacitor/core';
import type { ExtraNativeAlarmPayload } from './advancedWorshipEngine';

export interface ScheduledAdhanAlarmPayload {
  id: number;
  triggerAtMs: number;
  prayerId: string;
  prayerNameAr: string;
  cityNameAr: string;
  timeFormatted: string;
  voiceId: string;
  audioSourceType: 'asset' | 'data_file';
  audioPath: string;
}

export interface ScheduledSalawatAlarmPayload {
  id: number;
  triggerAtMs: number;
  audioSourceType: 'asset' | 'none';
  audioPath: string;
}

export interface WorshipPermissionStatus {
  notificationsGranted: boolean;
  exactAlarmGranted: boolean;
  fullScreenIntentGranted: boolean;
  batteryOptimizationIgnored: boolean;
  overlayPermissionGranted: boolean;
  dndPolicyAccessGranted: boolean;
  compassAvailable: boolean;
  sdkInt: number;
}

export interface LaunchTriggerInfo {
  launchedFromNotification: boolean;
  triggerType:
    | 'adhan'
    | 'salawat'
    | 'iqamah'
    | 'duha'
    | 'kahf'
    | 'adhkar_morning'
    | 'adhkar_evening'
    | 'adhkar_sleep'
    | 'nufais_sakinah'
    | 'nufais_ruqyah'
    | 'random_dhikr'
    | 'none';
  prayerId?: string;
  prayerNameAr?: string;
  cityNameAr?: string;
  timeFormatted?: string;
  voiceId?: string;
  startedAtMs?: number;
}

export interface CompassSensorReading {
  available: boolean;
  magneticHeadingDeg: number;
  accuracyLevel: number; // 0=unreliable, 1=low, 2=medium, 3=high
}

export interface RuqyahWorshipNativePlugin {
  getPermissionsAndCapabilities(): Promise<WorshipPermissionStatus>;
  requestNotificationPermission(): Promise<{ granted: boolean }>;
  openExactAlarmSettings(): Promise<void>;
  openFullScreenIntentSettings(): Promise<void>;
  openBatteryOptimizationSettings(): Promise<void>;
  openOverlaySettings(): Promise<void>;
  syncSchedules(options: {
    adhans: ScheduledAdhanAlarmPayload[];
    salawat: ScheduledSalawatAlarmPayload[];
    extras?: ExtraNativeAlarmPayload[];
  }): Promise<{ scheduledAdhans: number; scheduledSalawat: number; scheduledExtras?: number }>;
  setVolumeKeyStopEnabled(options: { enabled: boolean }): Promise<void>;
  releaseScreen(options: { sendToBack: boolean }): Promise<void>;
  stopActiveAudioService(): Promise<void>;
  triggerTestAdhanNow(options: {
    prayerId: string;
    prayerNameAr: string;
    cityNameAr: string;
    timeFormatted: string;
    voiceId: string;
    audioSourceType: 'asset' | 'data_file';
    audioPath: string;
    delaySeconds?: number;
  }): Promise<void>;
  triggerTestSalawatNow(options?: { delaySeconds?: number }): Promise<void>;
  triggerTestDuhaNow(options?: { delaySeconds?: number }): Promise<void>;
  triggerTestDhikrOverlayNow(options?: {
    titleAr?: string;
    bodyAr?: string;
    playSound?: boolean;
    delaySeconds?: number;
  }): Promise<void>;
  getLaunchTrigger(): Promise<LaunchTriggerInfo>;
  clearLaunchTrigger(): Promise<void>;
  startCompass(): Promise<{ available: boolean }>;
  stopCompass(): Promise<void>;
  getCompassReading(): Promise<CompassSensorReading>;
  getDeviceLocation(): Promise<{ lat: number; lng: number }>;
  saveAdhanFile(options: { relPath: string; base64Data: string }): Promise<{ fileUri: string }>;
  getAdhanFileUri(options: { relPath: string }): Promise<{ exists: boolean; fileUri?: string }>;
  deleteAdhanFile(options: { relPath: string }): Promise<void>;
  speakNativeTts(options: { text: string; rate?: number; pitch?: number }): Promise<{ started: boolean }>;
  stopNativeTts(): Promise<void>;
  getNativeTtsStatus(): Promise<{ ready: boolean; speaking: boolean; progressFrac: number }>;
  getAppVersionInfo(): Promise<{ versionName: string; versionCode: number; packageName?: string }>;
  downloadAndInstallApk(options: { apkUrl: string }): Promise<{ started?: boolean; needsInstallPermission?: boolean }>;
  radioPlay(options: { stationId: string }): Promise<{ ok: boolean }>;
  radioPause(): Promise<{ ok: boolean }>;
  radioStop(): Promise<{ ok: boolean }>;
  radioNext(): Promise<{ ok: boolean }>;
  radioPrev(): Promise<{ ok: boolean }>;
  radioGetState(): Promise<{ stationId: string; status: string; isRunning: boolean }>;
  setFlipToSilenceEnabled(options: { enabled: boolean }): Promise<{ enabled: boolean }>;
  exitApp(): Promise<void>;
}

const NativePlugin = registerPlugin<RuqyahWorshipNativePlugin>('RuqyahWorship');

export const RuqyahWorshipBridge = {
  isNative(): boolean {
    return Capacitor.isNativePlatform();
  },

  async releaseScreen(sendToBack = true): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await NativePlugin.releaseScreen({ sendToBack });
    } catch {
      // ignore
    }
  },

  async setVolumeKeyStopEnabled(enabled: boolean): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await NativePlugin.setVolumeKeyStopEnabled({ enabled });
    } catch {
      // ignore
    }
  },

  async setFlipToSilenceEnabled(enabled: boolean): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await NativePlugin.setFlipToSilenceEnabled({ enabled });
    } catch {
      // ignore
    }
  },

  async exitApp(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await NativePlugin.exitApp();
    } catch {
      // ignore
    }
  },

  async speakNativeTts(text: string, rate = 1.0, pitch = 1.0): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) return false;
    try {
      const r = await NativePlugin.speakNativeTts({ text, rate, pitch });
      return Boolean(r.started);
    } catch {
      return false;
    }
  },

  async stopNativeTts(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await NativePlugin.stopNativeTts();
    } catch {
      // ignore
    }
  },

  async getNativeTtsStatus(): Promise<{ ready: boolean; speaking: boolean; progressFrac: number }> {
    if (!Capacitor.isNativePlatform()) {
      return { ready: false, speaking: false, progressFrac: 0 };
    }
    try {
      return await NativePlugin.getNativeTtsStatus();
    } catch {
      return { ready: false, speaking: false, progressFrac: 0 };
    }
  },

  async getDeviceLocation(): Promise<{ lat: number; lng: number }> {
    return NativePlugin.getDeviceLocation();
  },

  async saveAdhanFile(relPath: string, base64Data: string): Promise<string> {
    const r = await NativePlugin.saveAdhanFile({ relPath, base64Data });
    return r.fileUri;
  },

  async getAdhanFileUri(relPath: string): Promise<string | null> {
    const r = await NativePlugin.getAdhanFileUri({ relPath });
    return r.exists && r.fileUri ? r.fileUri : null;
  },

  async deleteAdhanFile(relPath: string): Promise<void> {
    await NativePlugin.deleteAdhanFile({ relPath });
  },

  async getPermissionsAndCapabilities(): Promise<WorshipPermissionStatus> {
    if (!Capacitor.isNativePlatform()) {
      const notifPerm =
        typeof Notification !== 'undefined' ? Notification.permission === 'granted' : false;
      return {
        notificationsGranted: notifPerm,
        exactAlarmGranted: true,
        fullScreenIntentGranted: true,
        batteryOptimizationIgnored: true,
        overlayPermissionGranted: true,
        dndPolicyAccessGranted: true,
        compassAvailable: typeof window !== 'undefined' && 'DeviceOrientationEvent' in window,
        sdkInt: 0,
      };
    }
    return NativePlugin.getPermissionsAndCapabilities();
  },

  async requestNotificationPermission(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) {
      if (typeof Notification !== 'undefined') {
        const res = await Notification.requestPermission();
        return res === 'granted';
      }
      return false;
    }
    const r = await NativePlugin.requestNotificationPermission();
    return r.granted;
  },

  async openExactAlarmSettings(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await NativePlugin.openExactAlarmSettings();
    }
  },

  async openFullScreenIntentSettings(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await NativePlugin.openFullScreenIntentSettings();
    }
  },

  async openBatteryOptimizationSettings(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await NativePlugin.openBatteryOptimizationSettings();
    }
  },

  async openOverlaySettings(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await NativePlugin.openOverlaySettings();
    }
  },

  async syncSchedules(
    adhans: ScheduledAdhanAlarmPayload[],
    salawat: ScheduledSalawatAlarmPayload[],
    extras: ExtraNativeAlarmPayload[] = []
  ): Promise<{ scheduledAdhans: number; scheduledSalawat: number; scheduledExtras?: number }> {
    if (!Capacitor.isNativePlatform()) {
      return {
        scheduledAdhans: adhans.length,
        scheduledSalawat: salawat.length,
        scheduledExtras: extras.length,
      };
    }
    return NativePlugin.syncSchedules({ adhans, salawat, extras });
  },

  async stopActiveAudioService(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await NativePlugin.stopActiveAudioService();
    }
  },

  async triggerTestAdhanNow(options: {
    prayerId: string;
    prayerNameAr: string;
    cityNameAr: string;
    timeFormatted: string;
    voiceId: string;
    audioSourceType: 'asset' | 'data_file';
    audioPath: string;
    delaySeconds?: number;
  }): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await NativePlugin.triggerTestAdhanNow(options);
    }
  },

  async triggerTestSalawatNow(delaySeconds = 5): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await NativePlugin.triggerTestSalawatNow({ delaySeconds });
    }
  },

  async triggerTestDuhaNow(delaySeconds = 5): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await NativePlugin.triggerTestDuhaNow({ delaySeconds });
    }
  },

  async triggerTestDhikrOverlayNow(options: {
    titleAr?: string;
    bodyAr?: string;
    playSound?: boolean;
    delaySeconds?: number;
  }): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await NativePlugin.triggerTestDhikrOverlayNow(options);
    }
  },

  async getLaunchTrigger(): Promise<LaunchTriggerInfo> {
    if (!Capacitor.isNativePlatform()) {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const trig = params.get('trigger');
        if (trig === 'adhan') {
          return {
            launchedFromNotification: true,
            triggerType: 'adhan',
            prayerId: params.get('prayerId') || 'fajr',
            prayerNameAr: params.get('prayerNameAr') || 'الفَجْر',
            cityNameAr: params.get('cityNameAr') || 'القاهرة',
            timeFormatted: params.get('timeFormatted') || '٠٥:٠٠ ص',
            voiceId: params.get('voiceId') || 'alafasy_bundled',
            startedAtMs: Date.now(),
          };
        }
        if (
          trig === 'salawat' ||
          trig === 'iqamah' ||
          trig === 'kahf' ||
          trig === 'adhkar_morning' ||
          trig === 'adhkar_evening'
        ) {
          return {
            launchedFromNotification: true,
            triggerType: trig,
            prayerId: params.get('prayerId') || 'asr',
            prayerNameAr: params.get('prayerNameAr') || 'العَصْر',
          };
        }
      }
      return { launchedFromNotification: false, triggerType: 'none' };
    }
    return NativePlugin.getLaunchTrigger();
  },

  async clearLaunchTrigger(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await NativePlugin.clearLaunchTrigger();
    }
  },

  async startCompass(): Promise<{ available: boolean }> {
    if (!Capacitor.isNativePlatform()) {
      return { available: typeof window !== 'undefined' && 'DeviceOrientationEvent' in window };
    }
    return NativePlugin.startCompass();
  },

  async stopCompass(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await NativePlugin.stopCompass();
    }
  },

  async getCompassReading(): Promise<CompassSensorReading> {
    if (!Capacitor.isNativePlatform()) {
      return { available: false, magneticHeadingDeg: 0, accuracyLevel: 0 };
    }
    return NativePlugin.getCompassReading();
  },

  async getAppVersionInfo(): Promise<{ versionName: string; versionCode: number }> {
    if (!Capacitor.isNativePlatform()) {
      return { versionName: '11.3.0', versionCode: 24 };
    }
    try {
      return await NativePlugin.getAppVersionInfo();
    } catch {
      return { versionName: '11.3.0', versionCode: 24 };
    }
  },

  async downloadAndInstallApk(
    apkUrl: string
  ): Promise<{ started?: boolean; needsInstallPermission?: boolean }> {
    if (!Capacitor.isNativePlatform()) {
      window.open(apkUrl, '_blank', 'noopener,noreferrer');
      return { started: true };
    }
    return NativePlugin.downloadAndInstallApk({ apkUrl });
  },

  async radioPlay(stationId: string): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    await NativePlugin.radioPlay({ stationId });
  },

  async radioPause(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    await NativePlugin.radioPause();
  },

  async radioStop(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    await NativePlugin.radioStop();
  },

  async radioNext(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    await NativePlugin.radioNext();
  },

  async radioPrev(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    await NativePlugin.radioPrev();
  },

  async radioGetState(): Promise<{ stationId: string; status: string; isRunning: boolean }> {
    if (!Capacitor.isNativePlatform()) {
      return { stationId: 'cairo', status: 'idle', isRunning: false };
    }
    try {
      return await NativePlugin.radioGetState();
    } catch {
      return { stationId: 'cairo', status: 'idle', isRunning: false };
    }
  },
};
