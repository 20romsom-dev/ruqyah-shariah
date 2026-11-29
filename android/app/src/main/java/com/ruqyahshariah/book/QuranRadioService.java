package com.ruqyahshariah.book;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.MediaPlayer;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.util.Log;
import java.io.InputStream;

/**
 * Spotify / Deezer-style Foreground MediaPlayback Service for Live Holy Quran Radio.
 * - Plays live streams in background and on lock screen with WakeLock + AudioFocus.
 * - Displays rich Android MediaStyle notification with AI-generated artwork background,
 *   station name, and Previous / Play-Pause / Next / Close controls on lock screen & shade.
 * - Reloads fresh live stream URL (?live=timestamp) on every Play so it always jumps to LIVE.
 */
public class QuranRadioService extends Service {
    private static final String TAG = "QuranRadioService";

    public static final String CHANNEL_RADIO = "islamnow_quran_radio_media_v1";
    private static final int NOTIF_ID_RADIO = 7701;

    public static final String ACTION_PLAY = "com.ruqyahshariah.book.RADIO_PLAY";
    public static final String ACTION_PAUSE = "com.ruqyahshariah.book.RADIO_PAUSE";
    public static final String ACTION_TOGGLE = "com.ruqyahshariah.book.RADIO_TOGGLE";
    public static final String ACTION_NEXT = "com.ruqyahshariah.book.RADIO_NEXT";
    public static final String ACTION_PREV = "com.ruqyahshariah.book.RADIO_PREV";
    public static final String ACTION_STOP = "com.ruqyahshariah.book.RADIO_STOP";

    public static class Station {
        public final String id;
        public final String name;
        public final String subtitle;
        public final String url;
        public final String fallbackUrl;

        public Station(String id, String name, String subtitle, String url, String fallbackUrl) {
            this.id = id;
            this.name = name;
            this.subtitle = subtitle;
            this.url = url;
            this.fallbackUrl = fallbackUrl;
        }
    }

    public static final Station[] STATIONS = new Station[] {
        new Station(
            "cairo",
            "إذاعة القرآن الكريم من القاهرة",
            "إسلام ناو • بث مباشر من القاهرة",
            "https://stream.radiojar.com/8s5u5tpdtwzuv",
            "https://qurango.net/radio/tarateel"
        ),
        new Station(
            "makkah",
            "إذاعة القرآن الكريم من مكة المكرمة",
            "إسلام ناو • بث مباشر من الحرم المكي",
            "https://stream.radiojar.com/0tpy1h0kxtzuv",
            "https://qurango.net/radio/tarateel"
        ),
        new Station(
            "alafasy",
            "إذاعة الشيخ مشاري راشد العفاسي",
            "إسلام ناو • تلاوات خاشعة 24 ساعة",
            "https://qurango.net/radio/mishary_alafasi",
            null
        ),
        new Station(
            "abdulbasit",
            "إذاعة الشيخ عبد الباسط عبد الصمد",
            "إسلام ناو • المصحف المجوّد",
            "https://qurango.net/radio/abdulbasit_abdulsamad_mojawwad",
            null
        ),
        new Station(
            "albanna",
            "إذاعة الشيخ محمود علي البنا",
            "إسلام ناو • تلاوات مجوّدة نادرة",
            "https://qurango.net/radio/mahmoud_ali__albanna_mojawwad",
            null
        ),
        new Station(
            "tarateel",
            "إذاعة التراتيل الخاشعة المختارة",
            "إسلام ناو • نخبة قراء العالم الإسلامي",
            "https://qurango.net/radio/tarateel",
            null
        ),
        new Station(
            "sakeenah",
            "إذاعة آيات السكينة والطمأنينة",
            "إسلام ناو • للهدوء والانشراح",
            "https://qurango.net/radio/sakeenah",
            null
        ),
        new Station(
            "tafseer",
            "إذاعة تفسير القرآن الكريم",
            "إسلام ناو • شرح وتفسير الآيات",
            "https://qurango.net/radio/tafseer",
            null
        ),
    };

    // Static live state so Plugin / UI can query immediately
    public static volatile int sCurrentIndex = 0;
    public static volatile String sCurrentStatus = "idle"; // idle | connecting | playing | error
    public static volatile boolean sIsRunning = false;

    private MediaPlayer mediaPlayer;
    private MediaSession mediaSession;
    private PowerManager.WakeLock wakeLock;
    private AudioFocusRequest focusRequest;
    private Bitmap radioArtwork;
    private boolean usedFallback = false;
    private int currentIndex = 0;
    private String status = "idle";

    public static void stopIfPlaying(Context ctx) {
        if (!sIsRunning) return;
        try {
            Intent i = new Intent(ctx, QuranRadioService.class);
            i.setAction(ACTION_STOP);
            ctx.startService(i);
        } catch (Exception ignored) {
        }
    }

    public static int findStationIndex(String stationId) {
        if (stationId == null) return 0;
        for (int i = 0; i < STATIONS.length; i++) {
            if (STATIONS[i].id.equals(stationId)) return i;
        }
        return 0;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        ensureChannel();
        radioArtwork = loadArtworkBitmap();
        initMediaSession();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_RADIO,
                "إذاعة القرآن الكريم المباشرة",
                NotificationManager.IMPORTANCE_LOW
            );
            ch.setDescription("مشغّل إذاعة القرآن الكريم المباشرة على شاشة القفل وشريط الإشعارات");
            ch.setSound(null, null);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
    }

    private Bitmap loadArtworkBitmap() {
        try (InputStream is = getAssets().open("public/art/icon-quran-radio.webp")) {
            Bitmap bmp = BitmapFactory.decodeStream(is);
            if (bmp != null) return bmp;
        } catch (Exception ignored) {
        }
        try (InputStream is = getAssets().open("public/art/islam-now-logo.webp")) {
            Bitmap bmp = BitmapFactory.decodeStream(is);
            if (bmp != null) return bmp;
        } catch (Exception ignored) {
        }
        return BitmapFactory.decodeResource(getResources(), R.mipmap.ic_launcher);
    }

    private void initMediaSession() {
        mediaSession = new MediaSession(this, "IslamNowQuranRadio");
        mediaSession.setCallback(new MediaSession.Callback() {
            @Override
            public void onPlay() {
                startStation(currentIndex, false);
            }

            @Override
            public void onPause() {
                pauseKeepNotification();
            }

            @Override
            public void onStop() {
                stopAndDismiss();
            }

            @Override
            public void onSkipToNext() {
                int next = (currentIndex + 1) % STATIONS.length;
                startStation(next, false);
            }

            @Override
            public void onSkipToPrevious() {
                int prev = (currentIndex - 1 + STATIONS.length) % STATIONS.length;
                startStation(prev, false);
            }
        });
        mediaSession.setActive(true);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        ensureChannel();
        if (intent == null) {
            stopAndDismiss();
            return START_NOT_STICKY;
        }
        String action = intent.getAction();
        if (action == null) action = ACTION_PLAY;

        switch (action) {
            case ACTION_PLAY: {
                String stId = intent.getStringExtra("stationId");
                if (stId != null && !stId.isEmpty()) {
                    currentIndex = findStationIndex(stId);
                }
                startStation(currentIndex, false);
                break;
            }
            case ACTION_PAUSE: {
                pauseKeepNotification();
                break;
            }
            case ACTION_TOGGLE: {
                if ("playing".equals(status) || "connecting".equals(status)) {
                    pauseKeepNotification();
                } else {
                    startStation(currentIndex, false);
                }
                break;
            }
            case ACTION_NEXT: {
                int next = (currentIndex + 1) % STATIONS.length;
                startStation(next, false);
                break;
            }
            case ACTION_PREV: {
                int prev = (currentIndex - 1 + STATIONS.length) % STATIONS.length;
                startStation(prev, false);
                break;
            }
            case ACTION_STOP:
            default: {
                stopAndDismiss();
                break;
            }
        }
        return START_NOT_STICKY;
    }

    private void startStation(int idx, boolean useFallback) {
        currentIndex = ((idx % STATIONS.length) + STATIONS.length) % STATIONS.length;
        usedFallback = useFallback;
        Station st = STATIONS[currentIndex];
        String baseUrl = (useFallback && st.fallbackUrl != null) ? st.fallbackUrl : st.url;
        String sep = baseUrl.contains("?") ? "&" : "?";
        String liveUrl = baseUrl + sep + "live=" + System.currentTimeMillis();

        releasePlayerOnly();
        acquireWakeLock();
        requestAudioFocus();

        status = "connecting";
        sCurrentIndex = currentIndex;
        sCurrentStatus = status;
        sIsRunning = true;

        updateSessionAndNotification(true);
        notifyWebViewState();

        try {
            mediaPlayer = new MediaPlayer();
            mediaPlayer.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            mediaPlayer.setAudioAttributes(
                new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build()
            );
            mediaPlayer.setDataSource(liveUrl);
            mediaPlayer.setOnPreparedListener(mp -> {
                try {
                    mp.start();
                    status = "playing";
                    sCurrentStatus = status;
                    updateSessionAndNotification(true);
                    notifyWebViewState();
                } catch (Exception e) {
                    Log.e(TAG, "Error starting radio MediaPlayer", e);
                    handleStreamError(st);
                }
            });
            mediaPlayer.setOnErrorListener((mp, what, extra) -> {
                Log.w(TAG, "Radio stream error what=" + what + ", extra=" + extra);
                handleStreamError(st);
                return true;
            });
            mediaPlayer.prepareAsync();
        } catch (Exception e) {
            Log.e(TAG, "Failed preparing radio stream", e);
            handleStreamError(st);
        }
    }

    private void handleStreamError(Station st) {
        if (!usedFallback && st.fallbackUrl != null) {
            startStation(currentIndex, true);
            return;
        }
        releasePlayerOnly();
        status = "error";
        sCurrentStatus = status;
        updateSessionAndNotification(false);
        notifyWebViewState();
    }

    private void pauseKeepNotification() {
        // Release stream completely so resuming ALWAYS reloads fresh LIVE audio
        releasePlayerOnly();
        abandonAudioFocus();
        releaseWakeLock();
        status = "idle";
        sCurrentStatus = status;
        sIsRunning = true;
        updateSessionAndNotification(false);
        notifyWebViewState();
    }

    private void stopAndDismiss() {
        releasePlayerOnly();
        abandonAudioFocus();
        releaseWakeLock();
        status = "idle";
        sCurrentStatus = "idle";
        sIsRunning = false;
        if (mediaSession != null) {
            mediaSession.setPlaybackState(
                new PlaybackState.Builder()
                    .setState(PlaybackState.STATE_STOPPED, 0, 0f)
                    .build()
            );
        }
        notifyWebViewState();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } else {
            stopForeground(true);
        }
        stopSelf();
    }

    private void updateSessionAndNotification(boolean isOngoing) {
        Station st = STATIONS[currentIndex];
        boolean isPlayingNow = "playing".equals(status);
        boolean isConnectingNow = "connecting".equals(status);

        if (mediaSession != null) {
            String sub = isConnectingNow
                ? "جاري الاتصال بالبث المباشر..."
                : isPlayingNow
                ? st.subtitle + " • مباشر"
                : "متوقف مؤقتاً • اضغط تشغيل للبث المباشر";

            MediaMetadata.Builder meta = new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, st.name)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, sub)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, "إسلام ناو | Islam Now");
            if (radioArtwork != null) {
                meta.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, radioArtwork);
                meta.putBitmap(MediaMetadata.METADATA_KEY_ART, radioArtwork);
            }
            mediaSession.setMetadata(meta.build());

            int pbState = isPlayingNow
                ? PlaybackState.STATE_PLAYING
                : isConnectingNow
                ? PlaybackState.STATE_BUFFERING
                : PlaybackState.STATE_PAUSED;

            long actions =
                PlaybackState.ACTION_PLAY |
                PlaybackState.ACTION_PAUSE |
                PlaybackState.ACTION_PLAY_PAUSE |
                PlaybackState.ACTION_STOP |
                PlaybackState.ACTION_SKIP_TO_NEXT |
                PlaybackState.ACTION_SKIP_TO_PREVIOUS;

            mediaSession.setPlaybackState(
                new PlaybackState.Builder()
                    .setActions(actions)
                    .setState(pbState, PlaybackState.PLAYBACK_POSITION_UNKNOWN, isPlayingNow ? 1.0f : 0f)
                    .build()
            );
        }

        PendingIntent prevPi = servicePi(ACTION_PREV, 7711);
        PendingIntent togglePi = servicePi(ACTION_TOGGLE, 7712);
        PendingIntent nextPi = servicePi(ACTION_NEXT, 7713);
        PendingIntent stopPi = servicePi(ACTION_STOP, 7714);

        Intent openApp = new Intent(this, MainActivity.class);
        openApp.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_NEW_TASK);
        openApp.putExtra("openQuranRadio", true);
        PendingIntent contentPi = PendingIntent.getActivity(
            this,
            7710,
            openApp,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        String subText = isConnectingNow
            ? "جاري الاتصال بالبث المباشر..."
            : isPlayingNow
            ? "● بث مباشر الآن • " + st.subtitle
            : "متوقف — اضغط تشغيل لإعادة الاتصال المباشر";

        Notification.Builder nb = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? new Notification.Builder(this, CHANNEL_RADIO)
            : new Notification.Builder(this);

        nb.setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(st.name)
            .setContentText(subText)
            .setSubText("إسلام ناو • راديو القرآن")
            .setContentIntent(contentPi)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setOngoing(isOngoing)
            .setShowWhen(false)
            .setColor(0xFF0B3D2E);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            nb.setColorized(true);
        }
        if (radioArtwork != null) {
            nb.setLargeIcon(radioArtwork);
        }

        nb.addAction(new Notification.Action.Builder(android.R.drawable.ic_media_previous, "السابقة", prevPi).build());
        if (isPlayingNow || isConnectingNow) {
            nb.addAction(new Notification.Action.Builder(android.R.drawable.ic_media_pause, "إيقاف", togglePi).build());
        } else {
            nb.addAction(new Notification.Action.Builder(android.R.drawable.ic_media_play, "تشغيل", togglePi).build());
        }
        nb.addAction(new Notification.Action.Builder(android.R.drawable.ic_media_next, "التالية", nextPi).build());
        nb.addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel, "إغلاق", stopPi).build());

        Notification.MediaStyle mediaStyle = new Notification.MediaStyle()
            .setShowActionsInCompactView(0, 1, 2);
        if (mediaSession != null) {
            mediaStyle.setMediaSession(mediaSession.getSessionToken());
        }
        nb.setStyle(mediaStyle);

        Notification notif = nb.build();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIF_ID_RADIO, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(NOTIF_ID_RADIO, notif);
        }
    }

    private PendingIntent servicePi(String action, int reqCode) {
        Intent i = new Intent(this, QuranRadioService.class);
        i.setAction(action);
        return PendingIntent.getService(
            this,
            reqCode,
            i,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private void notifyWebViewState() {
        Station st = STATIONS[currentIndex];
        RuqyahWorshipPlugin.dispatchRadioStateToWebView(st.id, status);
    }

    private void requestAudioFocus() {
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return;
            AudioAttributes attrs = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                    .setAudioAttributes(attrs)
                    .setOnAudioFocusChangeListener(focusChange -> {
                        if (focusChange == AudioManager.AUDIOFOCUS_LOSS) {
                            pauseKeepNotification();
                        }
                    })
                    .build();
                am.requestAudioFocus(focusRequest);
            } else {
                am.requestAudioFocus(null, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN);
            }
        } catch (Exception ignored) {
        }
    }

    private void abandonAudioFocus() {
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && focusRequest != null) {
                am.abandonAudioFocusRequest(focusRequest);
                focusRequest = null;
            }
        } catch (Exception ignored) {
        }
    }

    private void acquireWakeLock() {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null && (wakeLock == null || !wakeLock.isHeld())) {
                wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "islamnow:quranRadioWake");
                wakeLock.setReferenceCounted(false);
                wakeLock.acquire(4 * 60 * 60 * 1000L);
            }
        } catch (Exception ignored) {
        }
    }

    private void releaseWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
            } catch (Exception ignored) {
            }
        }
    }

    private void releasePlayerOnly() {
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

    @Override
    public void onDestroy() {
        releasePlayerOnly();
        abandonAudioFocus();
        releaseWakeLock();
        sIsRunning = false;
        sCurrentStatus = "idle";
        if (mediaSession != null) {
            try {
                mediaSession.setActive(false);
                mediaSession.release();
            } catch (Exception ignored) {
            }
            mediaSession = null;
        }
        super.onDestroy();
    }
}
