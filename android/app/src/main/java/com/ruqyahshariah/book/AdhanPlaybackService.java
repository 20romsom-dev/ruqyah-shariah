package com.ruqyahshariah.book;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.database.ContentObserver;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.core.app.NotificationCompat;
import java.io.File;

/**
 * Foreground MediaPlayback Service that plays Adhan, Iqamah («قد قامت الصلاة» by Alafasy),
 * Salawat, Friday Al-Kahf Alarm, Morning/Evening Adhkar Chime, or Randomized Dhikr notifications
 * reliably in background or lockscreen, AND stops immediately if the user presses hardware
 * Volume Up / Volume Down when `stop_audio_on_volume_key` is enabled!
 */
public class AdhanPlaybackService extends Service {
    public static final String CHANNEL_ADHAN = "ruqyah_adhan_high_channel_v1";
    public static final String CHANNEL_SALAWAT = "ruqyah_salawat_channel_v1";
    public static final String ACTION_STOP_AUDIO = "com.ruqyahshariah.book.ACTION_STOP_AUDIO";

    private static final int NOTIF_ID_ADHAN = 7001;
    private static final int NOTIF_ID_SALAWAT = 7002;
    private static final int NOTIF_ID_EXTRA_SILENT = 7009;

    private MediaPlayer mediaPlayer;
    private PowerManager.WakeLock wakeLock;
    private String currentPlayingMode = "none";
    private long playbackStartedWallMs = 0L;
    private int initialAlarmVol = -1;
    private int initialMusicVol = -1;
    private ContentObserver volumeObserver;
    private BroadcastReceiver volumeBroadcastReceiver;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void ensureChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;

            NotificationChannel adhanCh = new NotificationChannel(
                CHANNEL_ADHAN,
                "نداء الأذان والإقامة ومواقيت الصلاة",
                NotificationManager.IMPORTANCE_HIGH
            );
            adhanCh.setDescription("تنبيهات دخول وقت الصلاة والإقامة وسورة الكهف");
            adhanCh.setSound(null, null);
            adhanCh.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(adhanCh);

            NotificationChannel salawatCh = new NotificationChannel(
                CHANNEL_SALAWAT,
                "تذكيرات الذكر والصلاة على النبي ﷺ والأذكار",
                NotificationManager.IMPORTANCE_HIGH
            );
            salawatCh.setDescription("التذكيرات الدورية بالأدعية والتسبيح والاستغفار وأذكار الصباح والمساء");
            salawatCh.setSound(null, null);
            salawatCh.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(salawatCh);
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        ensureChannels();

        if (intent == null || ACTION_STOP_AUDIO.equals(intent.getAction())) {
            stopCurrentAudioAndService();
            return START_NOT_STICKY;
        }

        String mode = intent.getStringExtra("alarmType");
        if (mode == null) mode = "adhan";

        // Strict Adhan/Iqamah priority: if Adhan or Iqamah is playing, ignore minor reminders
        if (
            !("adhan".equals(mode) || "iqamah".equals(mode)) &&
            ("adhan".equals(currentPlayingMode) || "iqamah".equals(currentPlayingMode)) &&
            mediaPlayer != null &&
            mediaPlayer.isPlaying()
        ) {
            return START_NOT_STICKY;
        }

        // Silent text-only notification (e.g. randomized Dhikr without chime or midway between Adhan & Iqamah)
        boolean playSound = intent.getBooleanExtra("playSound", true);
        if (("random_dhikr".equals(mode) || "kahf".equals(mode)) && !playSound) {
            postSilentReminderNotification(mode, intent);
            if (mediaPlayer == null || !mediaPlayer.isPlaying()) {
                stopSelf();
            }
            return START_NOT_STICKY;
        }

        stopMediaPlayerOnly();
        acquireWakeLock();

        long startedAtMs = System.currentTimeMillis();
        playbackStartedWallMs = startedAtMs;
        currentPlayingMode = mode;

        Intent stopIntent = new Intent(this, AdhanPlaybackService.class);
        stopIntent.setAction(ACTION_STOP_AUDIO);
        PendingIntent stopPi = PendingIntent.getService(
            this,
            8102,
            stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        if ("adhan".equals(mode) || "iqamah".equals(mode)) {
            String prayerId = intent.getStringExtra("prayerId");
            String prayerNameAr = intent.getStringExtra("prayerNameAr");
            String cityNameAr = intent.getStringExtra("cityNameAr");
            String timeFormatted = intent.getStringExtra("timeFormatted");
            String voiceId = intent.getStringExtra("voiceId");
            String titleAr = "iqamah".equals(mode)
                ? ("قَدْ قَامَتِ الصَّلَاةُ • صَلَاةُ " + (prayerNameAr != null ? prayerNameAr : ""))
                : ("حان الآن موعد صلاة " + (prayerNameAr != null ? prayerNameAr : ""));
            String bodyAr = "iqamah".equals(mode)
                ? intent.getStringExtra("bodyAr")
                : ((cityNameAr != null ? cityNameAr : "") + " • " + (timeFormatted != null ? timeFormatted : ""));

            saveActiveTriggerToPrefs(mode, prayerId, prayerNameAr, cityNameAr, timeFormatted, voiceId, startedAtMs);

            Intent openIntent = new Intent(this, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_NEW_TASK);
            openIntent.putExtra("launchedFromNotification", true);
            openIntent.putExtra("triggerType", mode);
            openIntent.putExtra("prayerId", prayerId);
            openIntent.putExtra("prayerNameAr", prayerNameAr);
            openIntent.putExtra("cityNameAr", cityNameAr);
            openIntent.putExtra("timeFormatted", timeFormatted);
            openIntent.putExtra("voiceId", voiceId);
            openIntent.putExtra("startedAtMs", startedAtMs);

            PendingIntent fullScreenPi = PendingIntent.getActivity(
                this,
                "iqamah".equals(mode) ? 8105 : 8101,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            Notification notif = new NotificationCompat.Builder(this, CHANNEL_ADHAN)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(titleAr)
                .setContentText(bodyAr != null ? bodyAr : "قَدْ قَامَتِ الصَّلَاةُ")
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setContentIntent(fullScreenPi)
                .setFullScreenIntent(fullScreenPi, true)
                .addAction(android.R.drawable.ic_media_pause, "إيقاف الصوت", stopPi)
                .build();

            startForegroundCompat(NOTIF_ID_ADHAN, notif);
        } else {
            String titleAr = intent.getStringExtra("titleAr");
            String bodyAr = intent.getStringExtra("bodyAr");
            if (titleAr == null || titleAr.isEmpty()) {
                titleAr = "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ ﷺ";
            }
            if (bodyAr == null || bodyAr.isEmpty()) {
                bodyAr = "تذكير بالصلاة والسلام على رسول الله ﷺ";
            }

            saveActiveTriggerToPrefs(mode, "", "", "", "", "", startedAtMs);

            Intent openIntent = new Intent(this, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_NEW_TASK);
            openIntent.putExtra("launchedFromNotification", true);
            openIntent.putExtra("triggerType", mode);

            PendingIntent contentPi = PendingIntent.getActivity(
                this,
                8201,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_SALAWAT)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(titleAr)
                .setContentText(bodyAr)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(bodyAr))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory("kahf".equals(mode) ? NotificationCompat.CATEGORY_ALARM : NotificationCompat.CATEGORY_REMINDER)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(true)
                .setContentIntent(contentPi)
                .addAction(android.R.drawable.ic_media_pause, "إيقاف الصوت", stopPi);

            if ("kahf".equals(mode)) {
                builder.setFullScreenIntent(contentPi, true);
            }

            startForegroundCompat(NOTIF_ID_SALAWAT, builder.build());
        }

        String sourceType = intent.getStringExtra("audioSourceType");
        String audioPath = intent.getStringExtra("audioPath");
        if ("iqamah".equals(mode) && (audioPath == null || audioPath.isEmpty())) {
            audioPath = "public/audio/iqamah_alafasy.mp3";
        }
        registerVolumeButtonStopWatcher();
        playAudioSource(sourceType, audioPath);

        return START_NOT_STICKY;
    }

    private void postSilentReminderNotification(String mode, Intent intent) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        String titleAr = intent.getStringExtra("titleAr");
        String bodyAr = intent.getStringExtra("bodyAr");
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_NEW_TASK);
        openIntent.putExtra("launchedFromNotification", true);
        openIntent.putExtra("triggerType", mode);
        PendingIntent contentPi = PendingIntent.getActivity(
            this,
            8290,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        Notification n = new NotificationCompat.Builder(this, CHANNEL_SALAWAT)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(titleAr != null ? titleAr : "تذكير بالذكر والدعاء")
            .setContentText(bodyAr != null ? bodyAr : "")
            .setStyle(new NotificationCompat.BigTextStyle().bigText(bodyAr != null ? bodyAr : ""))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(contentPi)
            .build();
        nm.notify(NOTIF_ID_EXTRA_SILENT + (int) (System.currentTimeMillis() % 50), n);
    }

    private boolean isStopOnVolumeEnabled() {
        SharedPreferences prefs = getSharedPreferences(WorshipScheduleStore.PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getBoolean(WorshipScheduleStore.KEY_STOP_ON_VOLUME, true);
    }

    private void registerVolumeButtonStopWatcher() {
        unregisterVolumeButtonStopWatcher();
        if (!isStopOnVolumeEnabled()) return;

        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (am != null) {
            initialAlarmVol = am.getStreamVolume(AudioManager.STREAM_ALARM);
            initialMusicVol = am.getStreamVolume(AudioManager.STREAM_MUSIC);
        }

        volumeObserver = new ContentObserver(new Handler(Looper.getMainLooper())) {
            @Override
            public void onChange(boolean selfChange) {
                super.onChange(selfChange);
                if (!isStopOnVolumeEnabled()) return;
                if (System.currentTimeMillis() - playbackStartedWallMs < 450) return;
                AudioManager audioMgr = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
                if (audioMgr != null) {
                    int curAlarm = audioMgr.getStreamVolume(AudioManager.STREAM_ALARM);
                    int curMusic = audioMgr.getStreamVolume(AudioManager.STREAM_MUSIC);
                    if (curAlarm != initialAlarmVol || curMusic != initialMusicVol) {
                        stopCurrentAudioAndService();
                    }
                }
            }
        };
        try {
            getContentResolver().registerContentObserver(Settings.System.CONTENT_URI, true, volumeObserver);
        } catch (Exception ignored) {
        }

        volumeBroadcastReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (!isStopOnVolumeEnabled()) return;
                if (System.currentTimeMillis() - playbackStartedWallMs < 450) return;
                stopCurrentAudioAndService();
            }
        };
        try {
            IntentFilter filter = new IntentFilter("android.media.VOLUME_CHANGED_ACTION");
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                registerReceiver(volumeBroadcastReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
            } else {
                registerReceiver(volumeBroadcastReceiver, filter);
            }
        } catch (Exception ignored) {
        }
    }

    private void unregisterVolumeButtonStopWatcher() {
        if (volumeObserver != null) {
            try {
                getContentResolver().unregisterContentObserver(volumeObserver);
            } catch (Exception ignored) {
            }
            volumeObserver = null;
        }
        if (volumeBroadcastReceiver != null) {
            try {
                unregisterReceiver(volumeBroadcastReceiver);
            } catch (Exception ignored) {
            }
            volumeBroadcastReceiver = null;
        }
    }

    private void startForegroundCompat(int notifId, Notification notif) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(notifId, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(notifId, notif);
        }
    }

    private void playAudioSource(String sourceType, String audioPath) {
        try {
            mediaPlayer = new MediaPlayer();
            mediaPlayer.setAudioAttributes(
                new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build()
            );

            boolean loaded = false;
            if ("data_file".equals(sourceType) && audioPath != null) {
                File f = new File(getFilesDir(), audioPath);
                if (f.exists() && f.length() > 0) {
                    mediaPlayer.setDataSource(f.getAbsolutePath());
                    loaded = true;
                }
            }
            if (!loaded) {
                String fallbackAsset = (audioPath != null && !audioPath.isEmpty())
                    ? audioPath
                    : "public/audio/adhans/adhan_alafasy.mp3";
                try {
                    AssetFileDescriptor afd = getAssets().openFd(fallbackAsset);
                    mediaPlayer.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
                    afd.close();
                    loaded = true;
                } catch (Exception e) {
                    AssetFileDescriptor afd2 = getAssets().openFd("public/audio/adhans/adhan_alafasy.mp3");
                    mediaPlayer.setDataSource(afd2.getFileDescriptor(), afd2.getStartOffset(), afd2.getLength());
                    afd2.close();
                    loaded = true;
                }
            }

            mediaPlayer.setOnCompletionListener(mp -> stopCurrentAudioAndService());
            mediaPlayer.setOnErrorListener((mp, what, extra) -> {
                stopCurrentAudioAndService();
                return true;
            });
            mediaPlayer.prepare();
            mediaPlayer.start();
        } catch (Exception e) {
            stopCurrentAudioAndService();
        }
    }

    private void saveActiveTriggerToPrefs(
        String triggerType,
        String prayerId,
        String prayerNameAr,
        String cityNameAr,
        String timeFormatted,
        String voiceId,
        long startedAtMs
    ) {
        SharedPreferences prefs = getSharedPreferences(WorshipScheduleStore.PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
            .putBoolean("active_launched", true)
            .putString("active_trigger_type", triggerType)
            .putString("active_prayer_id", prayerId != null ? prayerId : "")
            .putString("active_prayer_name", prayerNameAr != null ? prayerNameAr : "")
            .putString("active_city_name", cityNameAr != null ? cityNameAr : "")
            .putString("active_time_fmt", timeFormatted != null ? timeFormatted : "")
            .putString("active_voice_id", voiceId != null ? voiceId : "")
            .putLong("active_started_ms", startedAtMs)
            .apply();
    }

    private void clearActiveTriggerPrefs() {
        SharedPreferences prefs = getSharedPreferences(WorshipScheduleStore.PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
            .putBoolean("active_launched", false)
            .putString("active_trigger_type", "none")
            .apply();
    }

    private void acquireWakeLock() {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null && (wakeLock == null || !wakeLock.isHeld())) {
                wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ruqyah:adhanWakeLock");
                wakeLock.acquire(4 * 60 * 1000L);
            }
        } catch (Exception ignored) {
        }
    }

    private void stopMediaPlayerOnly() {
        if (mediaPlayer != null) {
            try {
                if (mediaPlayer.isPlaying()) mediaPlayer.stop();
            } catch (Exception ignored) {
            }
            try {
                mediaPlayer.release();
            } catch (Exception ignored) {
            }
            mediaPlayer = null;
        }
    }

    private void stopCurrentAudioAndService() {
        currentPlayingMode = "none";
        unregisterVolumeButtonStopWatcher();
        stopMediaPlayerOnly();
        clearActiveTriggerPrefs();
        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
            } catch (Exception ignored) {
            }
        }
        stopForeground(true);
        stopSelf();
    }

    @Override
    public void onDestroy() {
        unregisterVolumeButtonStopWatcher();
        stopMediaPlayerOnly();
        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
            } catch (Exception ignored) {
            }
        }
        super.onDestroy();
    }
}
