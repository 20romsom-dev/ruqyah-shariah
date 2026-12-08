package com.ruqyahshariah.book;

import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

import java.lang.ref.WeakReference;

public class MainActivity extends BridgeActivity {
    private static WeakReference<MainActivity> activeInstance;
    private FlipSilenceDetector flipSilenceDetector;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        activeInstance = new WeakReference<>(this);
        registerPlugin(RuqyahWorshipPlugin.class);
        super.onCreate(savedInstanceState);
        applyLockScreenFlags();

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            WebSettings settings = webView.getSettings();
            settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
            settings.setMediaPlaybackRequiresUserGesture(false);
            webView.clearCache(true);
        }

        flipSilenceDetector = new FlipSilenceDetector(this, () -> {
            SharedPreferences prefs = getSharedPreferences(WorshipScheduleStore.PREFS_NAME, Context.MODE_PRIVATE);
            if (!prefs.getBoolean(WorshipScheduleStore.KEY_FLIP_TO_SILENCE, true)) return;
            try {
                Intent stopSvc = new Intent(this, AdhanPlaybackService.class);
                stopSvc.setAction(AdhanPlaybackService.ACTION_STOP_AUDIO);
                startService(stopSvc);
            } catch (Exception ignored) {
            }
            QuranRadioService.stopIfPlaying(this);
            RuqyahWorshipPlugin.stopStaticNativeTts();
            if (this.bridge != null && this.bridge.getWebView() != null) {
                this.bridge.getWebView().post(() ->
                    this.bridge.getWebView().evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('ruqyah-stop-all-audio', { detail: { source: 'flip-silence' } }));",
                        null
                    )
                );
            }
        });

        getOnBackPressedDispatcher().addCallback(this, new androidx.activity.OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (MainActivity.this.bridge != null && MainActivity.this.bridge.getWebView() != null) {
                    MainActivity.this.bridge.getWebView().post(() ->
                        MainActivity.this.bridge.getWebView().evaluateJavascript(
                            "window.dispatchEvent(new CustomEvent('islamnow-android-back', { cancelable: true }));",
                            null
                        )
                    );
                } else {
                    finish();
                }
            }
        });
    }

    @Override
    public void onResume() {
        super.onResume();
        SharedPreferences prefs = getSharedPreferences(WorshipScheduleStore.PREFS_NAME, Context.MODE_PRIVATE);
        if (flipSilenceDetector != null && prefs.getBoolean(WorshipScheduleStore.KEY_FLIP_TO_SILENCE, true)) {
            flipSilenceDetector.start();
        }
    }

    @Override
    public void onPause() {
        if (flipSilenceDetector != null) {
            flipSilenceDetector.stop();
        }
        super.onPause();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        applyLockScreenFlags();
        if (intent != null && intent.getBooleanExtra("launchedFromNotification", false)) {
            if (this.bridge != null && this.bridge.getWebView() != null) {
                this.bridge.getWebView().post(() ->
                    this.bridge.getWebView().evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('ruqyah-native-launch-trigger'));",
                        null
                    )
                );
            }
        } else if (intent != null && intent.getBooleanExtra("openQuranRadio", false)) {
            if (this.bridge != null && this.bridge.getWebView() != null) {
                this.bridge.getWebView().post(() ->
                    this.bridge.getWebView().evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('islamnow-open-quran-radio'));",
                        null
                    )
                );
            }
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event != null && event.getAction() == KeyEvent.ACTION_DOWN) {
            int code = event.getKeyCode();
            if (code == KeyEvent.KEYCODE_VOLUME_UP || code == KeyEvent.KEYCODE_VOLUME_DOWN) {
                SharedPreferences prefs = getSharedPreferences(
                    WorshipScheduleStore.PREFS_NAME,
                    Context.MODE_PRIVATE
                );
                boolean stopOnVol = prefs.getBoolean(WorshipScheduleStore.KEY_STOP_ON_VOLUME, true);
                if (stopOnVol && AdhanPlaybackService.isAdhanOrIqamahPlaying) {
                    // Only stop Adhan/Iqamah — let Volume Up/Down work normally for Radio, Mushaf, Videos, etc.!
                    try {
                        Intent stopSvc = new Intent(this, AdhanPlaybackService.class);
                        stopSvc.setAction(AdhanPlaybackService.ACTION_STOP_AUDIO);
                        startService(stopSvc);
                    } catch (Exception ignored) {
                    }
                    if (this.bridge != null && this.bridge.getWebView() != null) {
                        this.bridge.getWebView().post(() ->
                            this.bridge.getWebView().evaluateJavascript(
                                "window.dispatchEvent(new CustomEvent('ruqyah-stop-adhan-only'));",
                                null
                            )
                        );
                    }
                    return true;
                }
                // Even if Adhan is playing inside WebView overlay only (e.g. manual test), let WebView check ONLY Adhan
                if (stopOnVol && this.bridge != null && this.bridge.getWebView() != null) {
                    this.bridge.getWebView().post(() ->
                        this.bridge.getWebView().evaluateJavascript(
                            "window.dispatchEvent(new CustomEvent('ruqyah-stop-adhan-only'));",
                            null
                        )
                    );
                }
            }
        }
        return super.dispatchKeyEvent(event);
    }

    private boolean launchedByAlarm = false;

    private void applyLockScreenFlags() {
        Intent i = getIntent();
        boolean isAdhanWake = i != null && i.getBooleanExtra("launchedFromNotification", false);
        launchedByAlarm = isAdhanWake;
        if (isAdhanWake) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                setShowWhenLocked(true);
                setTurnScreenOn(true);
            } else {
                getWindow().addFlags(
                    WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
                    WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                );
            }
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        } else {
            releaseScreen(false);
        }
    }

    public static void releaseScreenStatic(boolean sendToBack) {
        MainActivity act = activeInstance != null ? activeInstance.get() : null;
        if (act != null && !act.isFinishing() && !act.isDestroyed()) {
            act.releaseScreen(sendToBack);
        }
    }

    public void releaseScreen(boolean sendToBack) {
        runOnUiThread(() -> {
            getWindow().clearFlags(
                WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON |
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON |
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
            );
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                setShowWhenLocked(false);
                setTurnScreenOn(false);
            }
            if (sendToBack && launchedByAlarm) {
                launchedByAlarm = false;
                moveTaskToBack(true);
            }
        });
    }
}
