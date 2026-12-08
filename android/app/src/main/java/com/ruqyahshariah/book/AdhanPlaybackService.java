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
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;

/**
 * Foreground MediaPlayback Service that plays:
 * - Adhan (with selected voice + mandatory full-screen video/images Activity launch)
 * - Iqamah («قد قامت الصلاة» by Alafasy)
 * - Salawat on the Prophet ﷺ in background
 * - Duha Prayer Reminder with real natural bird song audio + floating overlay card
 * - Friday Al-Kahf, Morning/Evening Adhkar, and Randomized Dhikr Overlay reminders
 *
 * Works reliably in background, when app is closed, and on lock screen.
 * Stops immediately if hardware Volume Up/Down is pressed (when enabled).
 */
public class AdhanPlaybackService extends Service {
    private static final String TAG = "AdhanPlaybackService";

    public static final String CHANNEL_ADHAN = "ruqyah_adhan_high_channel_v2";
    public static final String CHANNEL_QUIET_PLAYBACK = "ruqyah_quiet_playback_channel_v3";
    public static final String CHANNEL_SALAWAT = "ruqyah_salawat_channel_v2";
    public static final String ACTION_STOP_AUDIO = "com.ruqyahshariah.book.ACTION_STOP_AUDIO";

    private static final int NOTIF_ID_ADHAN = 7001;
    private static final int NOTIF_ID_SALAWAT = 7002;
    private static final int NOTIF_ID_EXTRA_SILENT = 7009;

    public static volatile boolean isAdhanOrIqamahPlaying = false;

    private MediaPlayer mediaPlayer;
    private PowerManager.WakeLock wakeLock;
    private AudioFocusRequest activeAudioFocusRequest;
    private String currentPlayingMode = "none";
    private long playbackStartedWallMs = 0L;
    private int initialAlarmVol = -1;
    private int initialMusicVol = -1;
    private ContentObserver volumeObserver;
    private BroadcastReceiver volumeBroadcastReceiver;
    private FlipSilenceDetector flipSilenceDetector;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private boolean isScreenUnlockedAndOn() {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            android.app.KeyguardManager km = (android.app.KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
            boolean screenOn = pm != null && pm.isInteractive();
            boolean locked = km != null && km.isKeyguardLocked();
            return screenOn && !locked;
        } catch (Exception e) {
            return false;
        }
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
            adhanCh.setDescription("تنبيهات دخول وقت الصلاة والإقامة وسورة الكهف عند قفل الشاشة");
            adhanCh.setSound(null, null);
            adhanCh.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            adhanCh.setBypassDnd(true);
            nm.createNotificationChannel(adhanCh);

            NotificationChannel quietCh = new NotificationChannel(
                CHANNEL_QUIET_PLAYBACK,
                "تشغيل صوت الأذان والأذكار (بدون نافذة منبثقة)",
                NotificationManager.IMPORTANCE_LOW
            );
            quietCh.setDescription("تشغيل الصوت في الخلفية بدون إظهار شريط إشعار علوي فوق شاشة الأذان أو الأذكار");
            quietCh.setSound(null, null);
            quietCh.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(quietCh);

            NotificationChannel salawatCh = new NotificationChannel(
                CHANNEL_SALAWAT,
                "تذكيرات الذكر والصلاة على النبي ﷺ والضحى",
                NotificationManager.IMPORTANCE_HIGH
            );
            salawatCh.setDescription("التذكيرات الدورية بالأدعية والتسبيح والاستغفار وصلاة الضحى والصلاة على النبي ﷺ");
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
        if (mode == null || mode.isEmpty()) mode = "adhan";
        boolean playSound = intent.getBooleanExtra("playSound", true);
        boolean showOverlay = intent.getBooleanExtra(
            "showOverlay",
            "random_dhikr".equals(mode) || "duha".equals(mode)
        );

        // Strict Adhan/Iqamah priority: if Adhan or Iqamah is currently playing, ignore minor reminders
        if (
            !("adhan".equals(mode) || "iqamah".equals(mode)) &&
            ("adhan".equals(currentPlayingMode) || "iqamah".equals(currentPlayingMode)) &&
            mediaPlayer != null &&
            mediaPlayer.isPlaying()
        ) {
            // Note: foreground notification is already active for Adhan/Iqamah, safe to return
            return START_NOT_STICKY;
        }

        if ("adhan".equals(mode) || "iqamah".equals(mode)) {
            QuranRadioService.stopIfPlaying(this);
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

        boolean isAdhkarCinema =
            "adhkar_morning".equals(mode) ||
            "adhkar_evening".equals(mode) ||
            "adhkar_sleep".equals(mode) ||
            "nufais_sakinah".equals(mode) ||
            "nufais_ruqyah".equals(mode);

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
            openIntent.setFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK |
                Intent.FLAG_ACTIVITY_SINGLE_TOP |
                Intent.FLAG_ACTIVITY_CLEAR_TOP |
                Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
            );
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

            boolean directNoBanner = isScreenUnlockedAndOn() && DhikrOverlayManager.canDrawOverlay(this);
            String targetChannel = directNoBanner ? CHANNEL_QUIET_PLAYBACK : CHANNEL_ADHAN;

            NotificationCompat.Builder adhanBuilder = new NotificationCompat.Builder(this, targetChannel)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(titleAr)
                .setContentText(bodyAr != null ? bodyAr : "قَدْ قَامَتِ الصَّلَاةُ")
                .setPriority(directNoBanner ? NotificationCompat.PRIORITY_LOW : NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setContentIntent(fullScreenPi)
                .addAction(android.R.drawable.ic_media_pause, "إيقاف الصوت", stopPi);

            if (!directNoBanner) {
                adhanBuilder.setFullScreenIntent(fullScreenPi, true);
            }

            // MUST call startForeground immediately before anything else
            startForegroundCompat(NOTIF_ID_ADHAN, adhanBuilder.build());

            // Mandatory full-screen Adhan video/images screen launch even when screen is ON / user is in another app
            try {
                startActivity(openIntent);
            } catch (Exception e) {
                Log.w(TAG, "Direct startActivity for Adhan/Iqamah fell back to FullScreenIntent notification", e);
            }
        } else if (isAdhkarCinema) {
            boolean isMorning = "adhkar_morning".equals(mode);
            boolean isSleep = "adhkar_sleep".equals(mode);
            boolean isNufaisSakinah = "nufais_sakinah".equals(mode);
            boolean isNufaisRuqyah = "nufais_ruqyah".equals(mode);
            String titleAr = intent.getStringExtra("titleAr");
            String bodyAr = intent.getStringExtra("bodyAr");
            if (titleAr == null || titleAr.isEmpty()) {
                if (isSleep) {
                    titleAr = "🌌 حَانَ مَوْعِدُ أَذْكَارِ النَّوْمِ";
                } else if (isNufaisSakinah) {
                    titleAr = "✨ آيَاتُ السَّكِينَةِ (الشَّيْخُ أَحْمَد النُّفَيْس)";
                } else if (isNufaisRuqyah) {
                    titleAr = "🛡️ الرُّقْيَةُ الشَّرْعِيَّةُ (الشَّيْخُ أَحْمَد النُّفَيْس)";
                } else {
                    titleAr = isMorning
                        ? "☀️ أَذْكَارُ الصَّبَاحِ الكَامِلَةُ (بِصَوْتِ العَفَاسِي)"
                        : "🌙 أَذْكَارُ المَسَاءِ الكَامِلَةُ (بِصَوْتِ العَفَاسِي)";
                }
            }
            if (bodyAr == null || bodyAr.isEmpty()) {
                bodyAr = isSleep
                    ? "تُعرض الآن أذكار النوم المباركة للحفظ والطمأنينة."
                    : "تعمل الآن تلقائياً بالصوت والصور والكتابة المتزامنة.";
            }

            saveActiveTriggerToPrefs(mode, "", "", "", "", "", startedAtMs);

            Intent openIntent = new Intent(this, MainActivity.class);
            openIntent.setFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK |
                Intent.FLAG_ACTIVITY_SINGLE_TOP |
                Intent.FLAG_ACTIVITY_CLEAR_TOP |
                Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
            );
            openIntent.putExtra("launchedFromNotification", true);
            openIntent.putExtra("triggerType", mode);
            openIntent.putExtra("startedAtMs", startedAtMs);

            int reqCode = isMorning ? 8211 : isSleep ? 8213 : isNufaisSakinah ? 8214 : isNufaisRuqyah ? 8215 : 8212;
            PendingIntent fullScreenPi = PendingIntent.getActivity(
                this,
                reqCode,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            boolean directNoBanner = isScreenUnlockedAndOn() && DhikrOverlayManager.canDrawOverlay(this);
            String targetChannel = directNoBanner ? CHANNEL_QUIET_PLAYBACK : CHANNEL_ADHAN;

            NotificationCompat.Builder adhkarBuilder = new NotificationCompat.Builder(this, targetChannel)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(titleAr)
                .setContentText(bodyAr)
                .setPriority(directNoBanner ? NotificationCompat.PRIORITY_LOW : NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOngoing(playSound)
                .setAutoCancel(!playSound)
                .setContentIntent(fullScreenPi);

            if (playSound) {
                adhkarBuilder.addAction(android.R.drawable.ic_media_pause, "إيقاف الأذكار", stopPi);
            }

            if (!directNoBanner) {
                adhkarBuilder.setFullScreenIntent(fullScreenPi, true);
            }

            startForegroundCompat(NOTIF_ID_ADHAN, adhkarBuilder.build());

            // Launch full-screen Adhkar / Nufais Sakinah / Nufais Ruqyah overlay automatically!
            try {
                startActivity(openIntent);
            } catch (Exception e) {
                Log.w(TAG, "Direct startActivity for Adhkar/Nufais Cinema fell back to FullScreenIntent notification", e);
            }

            // For WebView-played modes (adhkar_sleep, nufais_sakinah, nufais_ruqyah), stop foreground service cleanly
            // WITHOUT clearing active trigger prefs so WebView immediately picks up and auto-plays!
            if (!playSound) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                    stopForeground(STOP_FOREGROUND_DETACH);
                } else {
                    stopForeground(false);
                }
                stopSelf();
                return START_NOT_STICKY;
            }
        } else {
            String titleAr = intent.getStringExtra("titleAr");
            String bodyAr = intent.getStringExtra("bodyAr");
            if ("duha".equals(mode)) {
                if (titleAr == null || titleAr.isEmpty()) {
                    titleAr = "☀️ حَانَ وَقْتُ صَلَاةِ الضُّحَى";
                }
                if (bodyAr == null || bodyAr.isEmpty()) {
                    bodyAr = "صَلَاةُ الأَوَّابِينَ — ركعتان تُجزئان عن صدقة كل مفصل من جسمك.";
                }
            } else if ("salawat".equals(mode)) {
                if (titleAr == null || titleAr.isEmpty()) {
                    titleAr = "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ ﷺ";
                }
                if (bodyAr == null || bodyAr.isEmpty()) {
                    bodyAr = "تذكير بالصلاة والسلام على رسول الله ﷺ";
                }
            } else {
                if (titleAr == null || titleAr.isEmpty()) {
                    titleAr = "۞ تَذْكِيرٌ بِالذِّكْرِ وَالدُّعَاءِ";
                }
                if (bodyAr == null || bodyAr.isEmpty()) {
                    bodyAr = "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ";
                }
            }

            saveActiveTriggerToPrefs(mode, "", "", "", "", "", startedAtMs);

            Intent openIntent = new Intent(this, MainActivity.class);
            openIntent.setFlags(
                Intent.FLAG_ACTIVITY_SINGLE_TOP |
                Intent.FLAG_ACTIVITY_CLEAR_TOP |
                Intent.FLAG_ACTIVITY_NEW_TASK
            );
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

            // MUST call startForeground immediately
            startForegroundCompat(NOTIF_ID_SALAWAT, builder.build());
        }

        if (!playSound) {
            postSilentReminderNotification(mode, intent);
            stopCurrentAudioAndService();
            return START_NOT_STICKY;
        }

        String sourceType = intent.getStringExtra("audioSourceType");
        String audioPath = intent.getStringExtra("audioPath");
        if ("iqamah".equals(mode) && (audioPath == null || audioPath.isEmpty())) {
            audioPath = "public/audio/iqamah_alafasy.mp3";
        } else if ("salawat".equals(mode) && (audioPath == null || audioPath.isEmpty())) {
            audioPath = "public/audio/salawat_alafasy.mp3";
        } else if ("duha".equals(mode) && (audioPath == null || audioPath.isEmpty())) {
            audioPath = "public/audio/duha_bird_real.mp3";
        } else if ("adhkar_morning".equals(mode)) {
            audioPath = "public/audio/adhkar/morning_alafasy.mp3";
        } else if ("adhkar_evening".equals(mode)) {
            audioPath = "public/audio/adhkar/evening_alafasy.mp3";
        }

        playAudioSource(mode, sourceType, audioPath);
        isAdhanOrIqamahPlaying = ("adhan".equals(mode) || "iqamah".equals(mode));
        if (isAdhanOrIqamahPlaying) {
            registerVolumeButtonStopWatcher();
        } else {
            unregisterVolumeButtonStopWatcher();
        }

        // Flip-to-silence: active ONLY while this service is playing audio, zero battery drain when idle
        SharedPreferences prefs = getSharedPreferences(WorshipScheduleStore.PREFS_NAME, Context.MODE_PRIVATE);
        if (prefs.getBoolean(WorshipScheduleStore.KEY_FLIP_TO_SILENCE, true)) {
            if (flipSilenceDetector == null) {
                flipSilenceDetector = new FlipSilenceDetector(this, () -> {
                    RuqyahWorshipPlugin.dispatchFlipStopToWebView();
                    stopCurrentAudioAndService();
                });
            }
            flipSilenceDetector.start();
        }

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
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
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
                if (System.currentTimeMillis() - playbackStartedWallMs < 1500) return;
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
                if (!isStopOnVolumeEnabled() || intent == null) return;
                if (System.currentTimeMillis() - playbackStartedWallMs < 1200) return;
                int streamType = intent.getIntExtra("android.media.EXTRA_VOLUME_STREAM_TYPE", -1);
                if (
                    streamType == AudioManager.STREAM_ALARM ||
                    streamType == AudioManager.STREAM_MUSIC ||
                    streamType == AudioManager.STREAM_RING ||
                    streamType == AudioManager.STREAM_NOTIFICATION ||
                    streamType == -1
                ) {
                    Log.i(TAG, "Hardware volume button pressed (stream=" + streamType + ") — stopping Adhan/Audio immediately");
                    stopCurrentAudioAndService();
                }
            }
        };
        try {
            IntentFilter filter = new IntentFilter("android.media.VOLUME_CHANGED_ACTION");
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                registerReceiver(volumeBroadcastReceiver, filter, Context.RECEIVER_EXPORTED);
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

    private AudioAttributes buildAudioAttributesForMode(String mode) {
        boolean isPrimaryAlarm = "adhan".equals(mode) || "iqamah".equals(mode) || "kahf".equals(mode);
        int usage = isPrimaryAlarm ? AudioAttributes.USAGE_ALARM : AudioAttributes.USAGE_MEDIA;

        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (am != null) {
            int alarmVol = am.getStreamVolume(AudioManager.STREAM_ALARM);
            int musicVol = am.getStreamVolume(AudioManager.STREAM_MUSIC);
            if (isPrimaryAlarm && alarmVol == 0 && musicVol > 0) {
                usage = AudioAttributes.USAGE_MEDIA;
            } else if (!isPrimaryAlarm && musicVol == 0 && alarmVol > 0) {
                usage = AudioAttributes.USAGE_ALARM;
            }
        }

        return new AudioAttributes.Builder()
            .setUsage(usage)
            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
            .build();
    }

    private void requestAudioFocusCompat(String mode, AudioAttributes attrs) {
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return;
            boolean isPrimaryAlarm = "adhan".equals(mode) || "iqamah".equals(mode);
            int focusGain = isPrimaryAlarm
                ? AudioManager.AUDIOFOCUS_GAIN_TRANSIENT
                : AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK;

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                activeAudioFocusRequest = new AudioFocusRequest.Builder(focusGain)
                    .setAudioAttributes(attrs)
                    .setAcceptsDelayedFocusGain(false)
                    .build();
                am.requestAudioFocus(activeAudioFocusRequest);
            } else {
                int stream = (attrs.getUsage() == AudioAttributes.USAGE_ALARM)
                    ? AudioManager.STREAM_ALARM
                    : AudioManager.STREAM_MUSIC;
                am.requestAudioFocus(null, stream, focusGain);
            }
        } catch (Exception e) {
            Log.w(TAG, "AudioFocus request warning", e);
        }
    }

    private void abandonAudioFocusCompat() {
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && activeAudioFocusRequest != null) {
                am.abandonAudioFocusRequest(activeAudioFocusRequest);
                activeAudioFocusRequest = null;
            }
        } catch (Exception ignored) {
        }
    }

    private boolean setMediaPlayerAssetSource(MediaPlayer mp, String assetPath) {
        if (assetPath == null || assetPath.isEmpty()) return false;
        try {
            AssetFileDescriptor afd = getAssets().openFd(assetPath);
            mp.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
            afd.close();
            return true;
        } catch (Exception openFdErr) {
            // Fallback if asset is compressed inside APK: extract to cache and play from file
            try {
                File tmp = new File(getCacheDir(), "ruqyah_audio_" + Math.abs(assetPath.hashCode()) + ".mp3");
                if (!tmp.exists() || tmp.length() == 0) {
                    try (InputStream is = getAssets().open(assetPath); FileOutputStream fos = new FileOutputStream(tmp)) {
                        byte[] buf = new byte[8192];
                        int r;
                        while ((r = is.read(buf)) != -1) {
                            fos.write(buf, 0, r);
                        }
                    }
                }
                if (tmp.exists() && tmp.length() > 0) {
                    mp.setDataSource(tmp.getAbsolutePath());
                    return true;
                }
            } catch (Exception copyErr) {
                Log.e(TAG, "Failed loading asset audio: " + assetPath, copyErr);
            }
        }
        return false;
    }

    private void playAudioSource(String mode, String sourceType, String audioPath) {
        try {
            AudioAttributes attrs = buildAudioAttributesForMode(mode);
            requestAudioFocusCompat(mode, attrs);

            mediaPlayer = new MediaPlayer();
            mediaPlayer.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            mediaPlayer.setAudioAttributes(attrs);

            boolean loaded = false;
            if ("data_file".equals(sourceType) && audioPath != null) {
                File f = new File(getFilesDir(), audioPath);
                if (f.exists() && f.length() > 0) {
                    mediaPlayer.setDataSource(f.getAbsolutePath());
                    loaded = true;
                }
            }
            if (!loaded) {
                String primaryAsset = (audioPath != null && !audioPath.isEmpty())
                    ? audioPath
                    : "public/audio/adhans/adhan_alafasy.mp3";
                loaded = setMediaPlayerAssetSource(mediaPlayer, primaryAsset);
                if (!loaded) {
                    String defaultFallback = "salawat".equals(mode)
                        ? "public/audio/salawat_alafasy.mp3"
                        : "duha".equals(mode)
                        ? "public/audio/duha_bird_real.mp3"
                        : "public/audio/adhans/adhan_alafasy.mp3";
                    loaded = setMediaPlayerAssetSource(mediaPlayer, defaultFallback);
                }
            }

            if (!loaded) {
                Log.e(TAG, "No playable audio source resolved for mode=" + mode + ", path=" + audioPath);
                stopCurrentAudioAndService();
                return;
            }

            mediaPlayer.setVolume(1.0f, 1.0f);
            mediaPlayer.setOnCompletionListener(mp -> stopCurrentAudioAndService());
            mediaPlayer.setOnErrorListener((mp, what, extra) -> {
                Log.e(TAG, "MediaPlayer error what=" + what + ", extra=" + extra);
                stopCurrentAudioAndService();
                return true;
            });
            mediaPlayer.prepare();
            playbackStartedWallMs = System.currentTimeMillis();
            mediaPlayer.start();
            Log.i(TAG, "Started background audio playback: mode=" + mode + ", path=" + audioPath);
        } catch (Exception e) {
            Log.e(TAG, "Exception starting audio playback for mode=" + mode, e);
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
                wakeLock.setReferenceCounted(false);
                boolean isLongAdhkar = "adhkar_morning".equals(currentPlayingMode) || "adhkar_evening".equals(currentPlayingMode);
                wakeLock.acquire(isLongAdhkar ? (20 * 60 * 1000L) : (6 * 60 * 1000L));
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
        abandonAudioFocusCompat();
    }

    private void stopCurrentAudioAndService() {
        boolean wasAdhanOrIqamah = isAdhanOrIqamahPlaying;
        String finishedMode = currentPlayingMode;
        currentPlayingMode = "none";
        isAdhanOrIqamahPlaying = false;
        unregisterVolumeButtonStopWatcher();
        if (flipSilenceDetector != null) {
            flipSilenceDetector.stop();
        }
        stopMediaPlayerOnly();
        clearActiveTriggerPrefs();
        if (wasAdhanOrIqamah || "adhkar_morning".equals(finishedMode) || "adhkar_evening".equals(finishedMode)) {
            RuqyahWorshipPlugin.dispatchAdhanCompletedToWebView();
            MainActivity.releaseScreenStatic(true);
        } else if ("salawat".equals(finishedMode) || "random_dhikr".equals(finishedMode) || "duha".equals(finishedMode)) {
            DhikrOverlayManager.dismiss();
        }
        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
            } catch (Exception ignored) {
            }
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } else {
            stopForeground(true);
        }
        stopSelf();
    }

    @Override
    public void onDestroy() {
        isAdhanOrIqamahPlaying = false;
        unregisterVolumeButtonStopWatcher();
        if (flipSilenceDetector != null) {
            flipSilenceDetector.stop();
        }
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
