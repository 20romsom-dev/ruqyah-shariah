package com.ruqyahshariah.book;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.PowerManager;
import android.util.Log;
import androidx.core.app.NotificationCompat;

/**
 * Receives exact background alarms for Adhan, Iqamah, Salawat, Duha (real bird chirp),
 * Friday Al-Kahf, Morning/Evening Adhkar, and Periodic Dhikr Overlays — even when the app is closed.
 */
public class WorshipAlarmReceiver extends BroadcastReceiver {
    private static final String TAG = "WorshipAlarmReceiver";
    private static final int NOTIF_ID_DHIKR_BASE = 7200;

    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null) return;

        String mode = intent.getStringExtra("alarmType");
        if (mode == null || mode.isEmpty()) mode = "adhan";
        boolean playSound = intent.getBooleanExtra("playSound", true);
        boolean showOverlay = intent.getBooleanExtra(
            "showOverlay",
            "random_dhikr".equals(mode) || "duha".equals(mode)
        );

        Log.i(TAG, "Alarm received: mode=" + mode + ", playSound=" + playSound + ", showOverlay=" + showOverlay);

        boolean shouldWakeScreen =
            "adhan".equals(mode) ||
            "iqamah".equals(mode) ||
            "adhkar_morning".equals(mode) ||
            "adhkar_evening".equals(mode);

        // Acquire short wake lock so CPU (and screen for Adhan/Iqamah/Adhkar) wakes immediately
        acquireBriefWakeLock(context, shouldWakeScreen);

        // For random Dhikr reminders: when overlay permission is granted, show ONLY the clean floating
        // text box (with close button ✕) + optional chime sound — NO duplicate heads-up notification overlapping it!
        if ("random_dhikr".equals(mode)) {
            String titleAr = intent.getStringExtra("titleAr");
            String bodyAr = intent.getStringExtra("bodyAr");
            String audioPath = intent.getStringExtra("audioPath");
            if (audioPath == null || audioPath.isEmpty()) {
                audioPath = "public/audio/accu_badge_chime.mp3";
            }
            if (showOverlay && DhikrOverlayManager.canDrawOverlay(context)) {
                DhikrOverlayManager.show(context, titleAr, bodyAr);
                if (playSound) {
                    DhikrOverlayManager.playShortChime(context, audioPath);
                }
                return;
            }
            // Fallback if overlay permission not granted: post notification (+ chime if enabled)
            postReminderNotificationDirect(context, mode, titleAr, bodyAr);
            if (playSound) {
                DhikrOverlayManager.playShortChime(context, audioPath);
            }
            return;
        }

        // For Duha reminder: when overlay permission is granted, show the Duha overlay card + play real bird song
        // cleanly without overlapping heads-up banner!
        if ("duha".equals(mode) && showOverlay && DhikrOverlayManager.canDrawOverlay(context)) {
            String titleAr = intent.getStringExtra("titleAr");
            String bodyAr = intent.getStringExtra("bodyAr");
            String audioPath = intent.getStringExtra("audioPath");
            if (audioPath == null || audioPath.isEmpty()) {
                audioPath = "public/audio/duha_bird_real.mp3";
            }
            DhikrOverlayManager.show(
                context,
                titleAr != null ? titleAr : "☀️ حَانَ وَقْتُ صَلَاةِ الضُّحَى",
                bodyAr != null ? bodyAr : "صَلَاةُ الأَوَّابِينَ — ركعتان تُجزئان عن صدقة كل مفصل من جسمك."
            );
            if (playSound) {
                DhikrOverlayManager.playShortChime(context, audioPath);
            }
            return;
        }

        // Handle silent Kahf directly without starting a ForegroundService
        if ("kahf".equals(mode) && !playSound) {
            String titleAr = intent.getStringExtra("titleAr");
            String bodyAr = intent.getStringExtra("bodyAr");
            postReminderNotificationDirect(context, mode, titleAr, bodyAr);
            return;
        }

        // For all audio-playing alarms (Adhan, Iqamah, Salawat, Duha bird chirp, Kahf/Adhkar/Dhikr with sound):
        Intent svc = new Intent(context, AdhanPlaybackService.class);
        svc.putExtras(intent);

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(svc);
            } else {
                context.startService(svc);
            }
        } catch (Exception e) {
            Log.e(TAG, "Failed to start AdhanPlaybackService from background, posting fallback notification", e);
            String titleAr = intent.getStringExtra("titleAr");
            String bodyAr = intent.getStringExtra("bodyAr");
            if ("adhan".equals(mode)) {
                String pName = intent.getStringExtra("prayerNameAr");
                titleAr = "حان الآن موعد صلاة " + (pName != null ? pName : "");
                bodyAr = "اضغط لفتح شاشة الأذان الآن";
            } else if ("salawat".equals(mode)) {
                titleAr = "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ ﷺ";
                bodyAr = "تذكير بالصلاة والسلام على رسول الله ﷺ";
            }
            if (showOverlay) {
                DhikrOverlayManager.show(context, titleAr, bodyAr);
            }
            postReminderNotificationDirect(context, mode, titleAr, bodyAr);
        }
    }

    @SuppressWarnings("deprecation")
    private void acquireBriefWakeLock(Context context, boolean wakeScreen) {
        try {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            if (pm == null) return;
            int flags = wakeScreen
                ? (PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP | PowerManager.ON_AFTER_RELEASE)
                : PowerManager.PARTIAL_WAKE_LOCK;
            PowerManager.WakeLock wl = pm.newWakeLock(flags, "ruqyah:alarmReceiverWake");
            wl.setReferenceCounted(false);
            wl.acquire(10_000L);
        } catch (Exception e) {
            Log.w(TAG, "WakeLock acquire warning", e);
        }
    }

    private void postReminderNotificationDirect(Context context, String mode, String titleAr, String bodyAr) {
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationChannel ch = new NotificationChannel(
                    AdhanPlaybackService.CHANNEL_SALAWAT,
                    "تذكيرات الذكر والصلاة على النبي ﷺ والضحى",
                    NotificationManager.IMPORTANCE_HIGH
                );
                ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                ch.setSound(null, null);
                nm.createNotificationChannel(ch);
            }

            Intent openIntent = new Intent(context, MainActivity.class);
            openIntent.setFlags(
                Intent.FLAG_ACTIVITY_SINGLE_TOP |
                Intent.FLAG_ACTIVITY_CLEAR_TOP |
                Intent.FLAG_ACTIVITY_NEW_TASK
            );
            openIntent.putExtra("launchedFromNotification", true);
            openIntent.putExtra("triggerType", mode);

            PendingIntent contentPi = PendingIntent.getActivity(
                context,
                8295,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            String safeTitle = (titleAr != null && !titleAr.isEmpty()) ? titleAr : "۞ تَذْكِيرٌ بِالذِّكْرِ وَالدُّعَاءِ";
            String safeBody = (bodyAr != null && !bodyAr.isEmpty()) ? bodyAr : "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ";

            Notification n = new NotificationCompat.Builder(context, AdhanPlaybackService.CHANNEL_SALAWAT)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(safeTitle)
                .setContentText(safeBody)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(safeBody))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(true)
                .setContentIntent(contentPi)
                .build();

            nm.notify(NOTIF_ID_DHIKR_BASE + (int) (System.currentTimeMillis() % 40), n);
        } catch (Exception e) {
            Log.e(TAG, "Failed posting direct reminder notification", e);
        }
    }
}
