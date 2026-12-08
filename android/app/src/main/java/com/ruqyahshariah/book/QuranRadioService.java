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
import android.net.Uri;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.util.Log;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.Map;

/**
 * Spotify / Deezer-style Foreground MediaPlayback Service for Live Holy Quran Radio.
 * - Resolves HTTPS -> HTTP 302 redirects (e.g., Radiojar Cairo Quran Radio) on a background
 *   thread BEFORE handing the final direct stream URL to MediaPlayer, and passes explicit
 *   Icecast headers (`Icy-MetaData: 0`, `Connection: keep-alive`, `User-Agent`) so Android
 *   NuPlayer streams continuously without the 20–30s Icecast buffering stall!
 * - Includes a stall watchdog (if buffering lasts > 8s, auto-reconnects fresh immediately).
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
            "ahmad_nufais",
            "إذاعة الشيخ أحمد النفيس",
            "إسلام ناو • تلاوات خاشعة 24 ساعة",
            "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/002.mp3",
            "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/018.mp3"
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

    public static volatile int sCurrentIndex = 0;
    public static volatile String sCurrentStatus = "idle";
    public static volatile boolean sIsRunning = false;

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private Runnable pendingReconnect;
    private Runnable bufferingWatchdog;

    private MediaPlayer mediaPlayer;
    private MediaSession mediaSession;
    private PowerManager.WakeLock wakeLock;
    private WifiManager.WifiLock wifiLock;
    private AudioFocusRequest focusRequest;
    private Bitmap radioArtwork;
    private volatile boolean userWantsPlaying = false;
    private volatile int playGeneration = 0;
    private boolean usedFallback = false;
    private int consecutiveRetries = 0;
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
                consecutiveRetries = 0;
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
                consecutiveRetries = 0;
                startStation((currentIndex + 1) % STATIONS.length, false);
            }

            @Override
            public void onSkipToPrevious() {
                consecutiveRetries = 0;
                startStation((currentIndex - 1 + STATIONS.length) % STATIONS.length, false);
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
                consecutiveRetries = 0;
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
                    consecutiveRetries = 0;
                    startStation(currentIndex, false);
                }
                break;
            }
            case ACTION_NEXT: {
                consecutiveRetries = 0;
                startStation((currentIndex + 1) % STATIONS.length, false);
                break;
            }
            case ACTION_PREV: {
                consecutiveRetries = 0;
                startStation((currentIndex - 1 + STATIONS.length) % STATIONS.length, false);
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

    private void cancelTimers() {
        if (pendingReconnect != null) {
            mainHandler.removeCallbacks(pendingReconnect);
            pendingReconnect = null;
        }
        if (bufferingWatchdog != null) {
            mainHandler.removeCallbacks(bufferingWatchdog);
            bufferingWatchdog = null;
        }
    }

    private void scheduleAutoReconnect(Station st, long delayMs) {
        cancelTimers();
        if (!userWantsPlaying) return;
        pendingReconnect = () -> {
            if (!userWantsPlaying) return;
            consecutiveRetries++;
            if (consecutiveRetries <= 4) {
                startStation(currentIndex, false);
            } else if (!usedFallback && st.fallbackUrl != null) {
                consecutiveRetries = 0;
                startStation(currentIndex, true);
            } else {
                releasePlayerOnly();
                status = "error";
                sCurrentStatus = status;
                updateSessionAndNotification(false);
                notifyWebViewState();
            }
        };
        mainHandler.postDelayed(pendingReconnect, delayMs);
    }

    /**
     * Resolves 301/302 redirects (e.g. stream.radiojar.com -> http://n03.radiojar.com/...)
     * so Android MediaPlayer connects directly to the Icecast edge node without stalling.
     */
    private String resolveDirectStreamUrl(String rawUrl) {
        String current = rawUrl;
        for (int hop = 0; hop < 4; hop++) {
            HttpURLConnection conn = null;
            try {
                conn = (HttpURLConnection) new URL(current).openConnection();
                conn.setInstanceFollowRedirects(false);
                conn.setConnectTimeout(5000);
                conn.setReadTimeout(5000);
                conn.setRequestProperty("Icy-MetaData", "0");
                conn.setRequestProperty("User-Agent", "IslamNowRadio/11.5");
                int code = conn.getResponseCode();
                if (code >= 300 && code < 400) {
                    String loc = conn.getHeaderField("Location");
                    if (loc != null && !loc.isEmpty()) {
                        current = loc;
                        continue;
                    }
                }
                return current;
            } catch (Exception e) {
                return current;
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
        return current;
    }

    private void startStation(int idx, boolean useFallback) {
        cancelTimers();
        userWantsPlaying = true;
        final int gen = ++playGeneration;
        currentIndex = ((idx % STATIONS.length) + STATIONS.length) % STATIONS.length;
        usedFallback = useFallback;
        final Station st = STATIONS[currentIndex];
        final String baseUrl = (useFallback && st.fallbackUrl != null) ? st.fallbackUrl : st.url;

        releasePlayerOnly();
        acquireLocks();
        requestAudioFocus();

        status = "connecting";
        sCurrentIndex = currentIndex;
        sCurrentStatus = status;
        sIsRunning = true;

        updateSessionAndNotification(true);
        notifyWebViewState();

        // Resolve redirect off main thread, then attach MediaPlayer with Icy-MetaData: 0
        new Thread(() -> {
            String resolved = resolveDirectStreamUrl(baseUrl);
            mainHandler.post(() -> {
                if (!userWantsPlaying || gen != playGeneration) return;
                attachMediaPlayer(st, resolved, gen);
            });
        }).start();
    }

    private void attachMediaPlayer(Station st, String directUrl, int gen) {
        if (!userWantsPlaying || gen != playGeneration) return;
        try {
            releasePlayerOnly();
            mediaPlayer = new MediaPlayer();
            mediaPlayer.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            mediaPlayer.setAudioAttributes(
                new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build()
            );

            Map<String, String> headers = new HashMap<>();
            headers.put("Icy-MetaData", "0");
            headers.put("Connection", "keep-alive");
            headers.put("User-Agent", "IslamNowRadio/11.5");
            mediaPlayer.setDataSource(this, Uri.parse(directUrl), headers);

            mediaPlayer.setOnPreparedListener(mp -> {
                if (!userWantsPlaying || gen != playGeneration) {
                    releasePlayerOnly();
                    return;
                }
                cancelTimers();
                try {
                    mp.setVolume(1.0f, 1.0f);
                    mp.start();
                    consecutiveRetries = 0;
                    status = "playing";
                    sCurrentStatus = status;
                    updateSessionAndNotification(true);
                    notifyWebViewState();
                } catch (Exception e) {
                    scheduleAutoReconnect(st, 1200);
                }
            });

            // Stall watchdog: if NuPlayer stalls buffering > 7 seconds, reconnect immediately instead of waiting 30s!
            mediaPlayer.setOnInfoListener((mp, what, extra) -> {
                if (what == MediaPlayer.MEDIA_INFO_BUFFERING_START) {
                    if (bufferingWatchdog != null) mainHandler.removeCallbacks(bufferingWatchdog);
                    bufferingWatchdog = () -> {
                        if (userWantsPlaying && gen == playGeneration) {
                            Log.w(TAG, "Radio buffering stall > 7s on " + st.id + " — fast reconnect");
                            startStation(currentIndex, usedFallback);
                        }
                    };
                    mainHandler.postDelayed(bufferingWatchdog, 7000);
                } else if (what == MediaPlayer.MEDIA_INFO_BUFFERING_END) {
                    if (bufferingWatchdog != null) {
                        mainHandler.removeCallbacks(bufferingWatchdog);
                        bufferingWatchdog = null;
                    }
                }
                return false;
            });

            mediaPlayer.setOnCompletionListener(mp -> {
                if (userWantsPlaying && gen == playGeneration) {
                    status = "connecting";
                    sCurrentStatus = status;
                    updateSessionAndNotification(true);
                    notifyWebViewState();
                    scheduleAutoReconnect(st, 800);
                }
            });

            mediaPlayer.setOnErrorListener((mp, what, extra) -> {
                if (userWantsPlaying && gen == playGeneration) {
                    status = "connecting";
                    sCurrentStatus = status;
                    updateSessionAndNotification(true);
                    notifyWebViewState();
                    scheduleAutoReconnect(st, 1200);
                }
                return true;
            });

            mediaPlayer.prepareAsync();
        } catch (Exception e) {
            Log.e(TAG, "attachMediaPlayer failed", e);
            scheduleAutoReconnect(st, 1200);
        }
    }

    private void pauseKeepNotification() {
        userWantsPlaying = false;
        playGeneration++;
        cancelTimers();
        releasePlayerOnly();
        abandonAudioFocus();
        releaseLocks();
        status = "idle";
        sCurrentStatus = status;
        sIsRunning = true;
        updateSessionAndNotification(false);
        notifyWebViewState();
    }

    private void stopAndDismiss() {
        userWantsPlaying = false;
        playGeneration++;
        cancelTimers();
        releasePlayerOnly();
        abandonAudioFocus();
        releaseLocks();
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
            AudioManager.OnAudioFocusChangeListener listener = focusChange -> {
                if (focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK) {
                    if (mediaPlayer != null) {
                        try {
                            mediaPlayer.setVolume(0.25f, 0.25f);
                        } catch (Exception ignored) {
                        }
                    }
                } else if (focusChange == AudioManager.AUDIOFOCUS_GAIN) {
                    if (mediaPlayer != null) {
                        try {
                            mediaPlayer.setVolume(1.0f, 1.0f);
                            if (userWantsPlaying && !mediaPlayer.isPlaying()) {
                                mediaPlayer.start();
                            }
                        } catch (Exception ignored) {
                        }
                    }
                } else if (focusChange == AudioManager.AUDIOFOCUS_LOSS) {
                    pauseKeepNotification();
                }
            };
            AudioAttributes attrs = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                    .setAudioAttributes(attrs)
                    .setOnAudioFocusChangeListener(listener)
                    .build();
                am.requestAudioFocus(focusRequest);
            } else {
                am.requestAudioFocus(listener, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN);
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

    @SuppressWarnings("deprecation")
    private void acquireLocks() {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null && (wakeLock == null || !wakeLock.isHeld())) {
                wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "islamnow:quranRadioWake");
                wakeLock.setReferenceCounted(false);
                wakeLock.acquire(2 * 60 * 60 * 1000L);
            }
        } catch (Exception ignored) {
        }
        try {
            WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            if (wm != null && (wifiLock == null || !wifiLock.isHeld())) {
                int mode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                    ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY
                    : WifiManager.WIFI_MODE_FULL_HIGH_PERF;
                wifiLock = wm.createWifiLock(mode, "islamnow:quranRadioWifi");
                wifiLock.setReferenceCounted(false);
                wifiLock.acquire();
            }
        } catch (Exception ignored) {
        }
    }

    private void releaseLocks() {
        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
            } catch (Exception ignored) {
            }
        }
        if (wifiLock != null && wifiLock.isHeld()) {
            try {
                wifiLock.release();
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
        userWantsPlaying = false;
        playGeneration++;
        cancelTimers();
        releasePlayerOnly();
        abandonAudioFocus();
        releaseLocks();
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
