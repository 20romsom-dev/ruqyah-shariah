package com.ruqyahshariah.book;

import android.content.Context;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.util.Log;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * Displays a compact, custom-designed Islamic floating text card (overlay) on screen
 * for Tasbih, Istighfar, Selected Duas, and Duha reminders — even when the app is completely closed.
 * Includes a clear close button (✕) and auto-dismisses cleanly after 20 seconds.
 */
public class DhikrOverlayManager {
    private static final String TAG = "DhikrOverlayManager";
    private static final long AUTO_DISMISS_MS = 20_000L;

    private static final Handler mainHandler = new Handler(Looper.getMainLooper());
    private static View currentOverlayView = null;
    private static WindowManager currentWindowManager = null;
    private static Runnable pendingDismissRunnable = null;

    public static boolean canDrawOverlay(Context context) {
        if (context == null) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            return Settings.canDrawOverlays(context);
        }
        return true;
    }

    public static boolean show(Context context, String titleAr, String bodyAr) {
        if (context == null || !canDrawOverlay(context)) {
            return false;
        }
        final Context appCtx = context.getApplicationContext();
        final String safeTitle = (titleAr != null && !titleAr.trim().isEmpty())
            ? titleAr.trim()
            : "۞ تَذْكِيرٌ بِالذِّكْرِ وَالدُّعَاءِ";
        final String safeBody = (bodyAr != null && !bodyAr.trim().isEmpty())
            ? bodyAr.trim()
            : "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ";

        mainHandler.post(() -> showOnMainThread(appCtx, safeTitle, safeBody));
        return true;
    }

    public static void playShortChime(Context context, String assetPath) {
        if (context == null || assetPath == null || assetPath.isEmpty()) return;
        final Context appCtx = context.getApplicationContext();
        new Thread(() -> {
            android.media.MediaPlayer mp = null;
            try {
                mp = new android.media.MediaPlayer();
                android.media.AudioManager am = (android.media.AudioManager) appCtx.getSystemService(Context.AUDIO_SERVICE);
                int usage = android.media.AudioAttributes.USAGE_NOTIFICATION;
                if (am != null && am.getStreamVolume(android.media.AudioManager.STREAM_NOTIFICATION) == 0) {
                    usage = android.media.AudioAttributes.USAGE_MEDIA;
                }
                mp.setAudioAttributes(
                    new android.media.AudioAttributes.Builder()
                        .setUsage(usage)
                        .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build()
                );
                try {
                    android.content.res.AssetFileDescriptor afd = appCtx.getAssets().openFd(assetPath);
                    mp.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
                    afd.close();
                } catch (Exception openErr) {
                    java.io.File tmp = new java.io.File(appCtx.getCacheDir(), "chime_" + Math.abs(assetPath.hashCode()) + ".mp3");
                    if (!tmp.exists() || tmp.length() == 0) {
                        try (java.io.InputStream is = appCtx.getAssets().open(assetPath); java.io.FileOutputStream fos = new java.io.FileOutputStream(tmp)) {
                            byte[] buf = new byte[8192];
                            int r;
                            while ((r = is.read(buf)) != -1) fos.write(buf, 0, r);
                        }
                    }
                    mp.setDataSource(tmp.getAbsolutePath());
                }
                final android.media.MediaPlayer finalMp = mp;
                mp.setOnCompletionListener(player -> {
                    try {
                        player.release();
                    } catch (Exception ignored) {
                    }
                });
                mp.setOnErrorListener((player, what, extra) -> {
                    try {
                        player.release();
                    } catch (Exception ignored) {
                    }
                    return true;
                });
                mp.prepare();
                mp.start();
                mainHandler.postDelayed(() -> {
                    try {
                        if (finalMp.isPlaying()) finalMp.stop();
                        finalMp.release();
                    } catch (Exception ignored) {
                    }
                }, 12_000L);
            } catch (Exception e) {
                Log.w(TAG, "Failed playing overlay chime: " + assetPath, e);
                if (mp != null) {
                    try {
                        mp.release();
                    } catch (Exception ignored) {
                    }
                }
            }
        }).start();
    }

    public static void dismiss() {
        mainHandler.post(DhikrOverlayManager::dismissOnMainThread);
    }

    private static void dismissOnMainThread() {
        if (pendingDismissRunnable != null) {
            mainHandler.removeCallbacks(pendingDismissRunnable);
            pendingDismissRunnable = null;
        }
        if (currentOverlayView != null && currentWindowManager != null) {
            try {
                currentWindowManager.removeViewImmediate(currentOverlayView);
            } catch (Exception e) {
                try {
                    currentWindowManager.removeView(currentOverlayView);
                } catch (Exception ignored) {
                }
            }
        }
        currentOverlayView = null;
    }

    private static int dp(Context ctx, int value) {
        return Math.round(
            TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP,
                value,
                ctx.getResources().getDisplayMetrics()
            )
        );
    }

    private static void showOnMainThread(Context ctx, String titleAr, String bodyAr) {
        try {
            dismissOnMainThread();

            WindowManager wm = (WindowManager) ctx.getSystemService(Context.WINDOW_SERVICE);
            if (wm == null) return;
            currentWindowManager = wm;

            // Outer container with margin so the card floats gracefully near top of screen
            LinearLayout root = new LinearLayout(ctx);
            root.setOrientation(LinearLayout.VERTICAL);
            root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
            int outerPadH = dp(ctx, 14);
            int outerPadV = dp(ctx, 10);
            root.setPadding(outerPadH, outerPadV, outerPadH, outerPadV);

            // Custom-designed Islamic Emerald & Gold compact card
            LinearLayout card = new LinearLayout(ctx);
            card.setOrientation(LinearLayout.VERTICAL);
            card.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
            card.setPadding(dp(ctx, 16), dp(ctx, 12), dp(ctx, 16), dp(ctx, 14));

            GradientDrawable cardBg = new GradientDrawable(
                GradientDrawable.Orientation.TR_BL,
                new int[] { Color.parseColor("#F50A2B23"), Color.parseColor("#F5123D32") }
            );
            cardBg.setCornerRadius(dp(ctx, 18));
            cardBg.setStroke(dp(ctx, 2), Color.parseColor("#D4AF37"));
            card.setBackground(cardBg);
            card.setElevation(dp(ctx, 12));

            // Header row: App/Category badge on right (RTL start) + Close button on left (RTL end)
            LinearLayout headerRow = new LinearLayout(ctx);
            headerRow.setOrientation(LinearLayout.HORIZONTAL);
            headerRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
            headerRow.setGravity(Gravity.CENTER_VERTICAL);
            LinearLayout.LayoutParams headerParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            );
            headerParams.bottomMargin = dp(ctx, 8);
            headerRow.setLayoutParams(headerParams);

            // Category / Title pill
            TextView badgeTv = new TextView(ctx);
            badgeTv.setText(titleAr);
            badgeTv.setTextColor(Color.parseColor("#F6D776"));
            badgeTv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f);
            badgeTv.setTypeface(Typeface.DEFAULT_BOLD);
            badgeTv.setPadding(dp(ctx, 10), dp(ctx, 4), dp(ctx, 10), dp(ctx, 4));
            GradientDrawable badgeBg = new GradientDrawable();
            badgeBg.setColor(Color.parseColor("#26D4AF37"));
            badgeBg.setCornerRadius(dp(ctx, 10));
            badgeBg.setStroke(dp(ctx, 1), Color.parseColor("#66D4AF37"));
            badgeTv.setBackground(badgeBg);

            LinearLayout.LayoutParams badgeParams = new LinearLayout.LayoutParams(
                0,
                LinearLayout.LayoutParams.WRAP_CONTENT,
                1f
            );
            badgeParams.setMarginEnd(dp(ctx, 10));
            badgeTv.setLayoutParams(badgeParams);

            // Prominent tactile Close Button (✕)
            TextView closeBtn = new TextView(ctx);
            closeBtn.setText("✕");
            closeBtn.setTextColor(Color.parseColor("#FFF8E7"));
            closeBtn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f);
            closeBtn.setTypeface(Typeface.DEFAULT_BOLD);
            closeBtn.setGravity(Gravity.CENTER);
            closeBtn.setContentDescription("إغلاق التذكير");
            int btnSize = dp(ctx, 32);
            LinearLayout.LayoutParams closeParams = new LinearLayout.LayoutParams(btnSize, btnSize);
            closeBtn.setLayoutParams(closeParams);

            GradientDrawable closeBg = new GradientDrawable();
            closeBg.setShape(GradientDrawable.OVAL);
            closeBg.setColor(Color.parseColor("#33FFFFFF"));
            closeBg.setStroke(dp(ctx, 1), Color.parseColor("#88D4AF37"));
            closeBtn.setBackground(closeBg);
            closeBtn.setOnClickListener(v -> dismissOnMainThread());

            headerRow.addView(badgeTv);
            headerRow.addView(closeBtn);
            card.addView(headerRow);

            // Subtle gold divider
            View divider = new View(ctx);
            LinearLayout.LayoutParams divParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                dp(ctx, 1)
            );
            divParams.bottomMargin = dp(ctx, 8);
            divider.setLayoutParams(divParams);
            divider.setBackgroundColor(Color.parseColor("#33D4AF37"));
            card.addView(divider);

            // Dhikr / Dua text body
            TextView bodyTv = new TextView(ctx);
            bodyTv.setText(bodyAr);
            bodyTv.setTextColor(Color.parseColor("#FFFDF7"));
            bodyTv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16.5f);
            bodyTv.setLineSpacing(dp(ctx, 4), 1.0f);
            bodyTv.setGravity(Gravity.CENTER);
            card.addView(bodyTv);

            // Subtle footer label with app name
            TextView footerTv = new TextView(ctx);
            footerTv.setText("إسلام ناو • Islam Now");
            footerTv.setTextColor(Color.parseColor("#99E6D3A3"));
            footerTv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10.5f);
            footerTv.setGravity(Gravity.CENTER);
            LinearLayout.LayoutParams footerParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            );
            footerParams.topMargin = dp(ctx, 8);
            footerTv.setLayoutParams(footerParams);
            card.addView(footerTv);

            root.addView(card);

            int overlayType = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                : WindowManager.LayoutParams.TYPE_PHONE;

            int flags =
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE |
                WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL |
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED;

            int screenWidth = ctx.getResources().getDisplayMetrics().widthPixels;
            int cardWidth = Math.min(screenWidth, dp(ctx, 460));

            WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                cardWidth,
                WindowManager.LayoutParams.WRAP_CONTENT,
                overlayType,
                flags,
                PixelFormat.TRANSLUCENT
            );
            lp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
            lp.y = dp(ctx, 44);

            // Smooth entrance animation
            root.setAlpha(0f);
            root.setTranslationY(-dp(ctx, 24));
            wm.addView(root, lp);
            currentOverlayView = root;

            root.animate().alpha(1f).translationY(0f).setDuration(260).start();

            pendingDismissRunnable = DhikrOverlayManager::dismissOnMainThread;
            mainHandler.postDelayed(pendingDismissRunnable, AUTO_DISMISS_MS);
        } catch (Exception e) {
            Log.e(TAG, "Failed to display Dhikr overlay", e);
        }
    }
}
