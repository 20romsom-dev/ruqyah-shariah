package com.ruqyahshariah.book;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;
import java.io.File;

/**
 * Foreground MediaPlayback Service that plays Adhan or Salawat audio reliably
 * when the app is in background, removed from recents, or when the screen is locked.
 * Adhan strictly preempts Salawat if Adhan is already playing or triggered.
 */
public class AdhanPlaybackService extends Service {
    public static final String CHANNEL_ADHAN = "ruqyah_adhan_high_channel_v1";
    public static final String CHANNEL_SALAWAT = "ruqyah_salawat_channel_v1";
    public static final String ACTION_STOP_AUDIO = "com.ruqyahshariah.book.ACTION_STOP_AUDIO";

    private static final int NOTIF_ID_ADHAN = 7001;
    private static final int NOTIF_ID_SALAWAT = 7002;

    private MediaPlayer mediaPlayer;
    private PowerManager.WakeLock wakeLock;
    private String currentPlayingMode = "none"; // "adhan" | "salawat" | "none"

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
                "نداء الأذان ومواقيت الصلاة",
                NotificationManager.IMPORTANCE_HIGH
            );
            adhanCh.setDescription("تنبيهات دخول وقت الصلاة وتشغيل الأذان");
            adhanCh.setSound(null, null); // MediaPlayer plays the exact synchronized Adhan audio
            adhanCh.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(adhanCh);

            NotificationChannel salawatCh = new NotificationChannel(
                CHANNEL_SALAWAT,
                "تذكير الصلاة على النبي ﷺ",
                NotificationManager.IMPORTANCE_HIGH
            );
            salawatCh.setDescription("التذكير الدوري بالصلاة والسلام على رسول الله ﷺ");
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

        // Strict Adhan priority: if Adhan is currently playing, ignore incoming Salawat reminder
        if ("salawat".equals(mode) && "adhan".equals(currentPlayingMode) && mediaPlayer != null && mediaPlayer.isPlaying()) {
            return START_NOT_STICKY;
        }

        stopMediaPlayerOnly();
        acquireWakeLock();

        long startedAtMs = System.currentTimeMillis();
        currentPlayingMode = mode;

        if ("adhan".equals(mode)) {
            String prayerId = intent.getStringExtra("prayerId");
            String prayerNameAr = intent.getStringExtra("prayerNameAr");
            String cityNameAr = intent.getStringExtra("cityNameAr");
            String timeFormatted = intent.getStringExtra("timeFormatted");
            String voiceId = intent.getStringExtra("voiceId");

            saveActiveTriggerToPrefs("adhan", prayerId, prayerNameAr, cityNameAr, timeFormatted, voiceId, startedAtMs);

            Intent openIntent = new Intent(this, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_NEW_TASK);
            openIntent.putExtra("launchedFromNotification", true);
            openIntent.putExtra("triggerType", "adhan");
            openIntent.putExtra("prayerId", prayerId);
            openIntent.putExtra("prayerNameAr", prayerNameAr);
            openIntent.putExtra("cityNameAr", cityNameAr);
            openIntent.putExtra("timeFormatted", timeFormatted);
            openIntent.putExtra("voiceId", voiceId);
            openIntent.putExtra("startedAtMs", startedAtMs);

            PendingIntent fullScreenPi = PendingIntent.getActivity(
                this,
                8101,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            Intent stopIntent = new Intent(this, AdhanPlaybackService.class);
            stopIntent.setAction(ACTION_STOP_AUDIO);
            PendingIntent stopPi = PendingIntent.getService(
                this,
                8102,
                stopIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            Notification notif = new NotificationCompat.Builder(this, CHANNEL_ADHAN)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle("حان الآن موعد صلاة " + (prayerNameAr != null ? prayerNameAr : ""))
                .setContentText((cityNameAr != null ? cityNameAr : "") + " • " + (timeFormatted != null ? timeFormatted : ""))
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setContentIntent(fullScreenPi)
                .setFullScreenIntent(fullScreenPi, true)
                .addAction(android.R.drawable.ic_media_pause, "إيقاف الأذان", stopPi)
                .build();

            startForegroundCompat(NOTIF_ID_ADHAN, notif);
        } else {
            saveActiveTriggerToPrefs("salawat", "", "", "", "", "", startedAtMs);

            Intent openIntent = new Intent(this, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_NEW_TASK);
            openIntent.putExtra("launchedFromNotification", true);
            openIntent.putExtra("triggerType", "salawat");

            PendingIntent contentPi = PendingIntent.getActivity(
                this,
                8201,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            Intent stopIntent = new Intent(this, AdhanPlaybackService.class);
            stopIntent.setAction(ACTION_STOP_AUDIO);
            PendingIntent stopPi = PendingIntent.getService(
                this,
                8202,
                stopIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            Notification notif = new NotificationCompat.Builder(this, CHANNEL_SALAWAT)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle("اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ ﷺ")
                .setContentText("تذكير بالصلاة والسلام على رسول الله ﷺ")
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(true)
                .setContentIntent(contentPi)
                .addAction(android.R.drawable.ic_media_pause, "إيقاف الصوت", stopPi)
                .build();

            startForegroundCompat(NOTIF_ID_SALAWAT, notif);
        }

        String sourceType = intent.getStringExtra("audioSourceType");
        String audioPath = intent.getStringExtra("audioPath");
        playAudioSource(sourceType, audioPath);

        return START_NOT_STICKY;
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
