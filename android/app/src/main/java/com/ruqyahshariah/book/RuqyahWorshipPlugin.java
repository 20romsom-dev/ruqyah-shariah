package com.ruqyahshariah.book;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;
import org.json.JSONArray;

@CapacitorPlugin(
    name = "RuqyahWorship",
    permissions = {
        @Permission(
            alias = "notifications",
            strings = { Manifest.permission.POST_NOTIFICATIONS }
        ),
        @Permission(
            alias = "location",
            strings = {
                Manifest.permission.ACCESS_FINE_LOCATION,
                Manifest.permission.ACCESS_COARSE_LOCATION
            }
        )
    }
)
public class RuqyahWorshipPlugin extends Plugin implements SensorEventListener {
    private SensorManager sensorManager;
    private Sensor rotationSensor;
    private Sensor accelSensor;
    private Sensor magSensor;
    private boolean compassListening = false;

    private final float[] gravity = new float[3];
    private final float[] geomagnetic = new float[3];
    private boolean hasGravity = false;
    private boolean hasMag = false;
    private volatile float latestAzimuthDeg = 0f;
    private volatile int latestAccuracy = 0;

    private static volatile TextToSpeech staticNativeTtsRef;
    private TextToSpeech nativeTts;
    private volatile boolean ttsReady = false;
    private volatile boolean ttsSpeaking = false;
    private volatile float ttsProgressFrac = 0f;
    private volatile int ttsTextLen = 1;

    public static void stopStaticNativeTts() {
        TextToSpeech tts = staticNativeTtsRef;
        if (tts != null) {
            try {
                tts.stop();
            } catch (Exception ignored) {
            }
        }
    }

    /**
     * Normalizes Uthmani diacritics, dagger alif (\u0670), alif wasla (\u0671), and Lafz Al-Jalalah
     * so Android's TextToSpeech engine pronounces Arabic Adhkar and «الله» accurately.
     */
    private static String normalizeArabicForNativeTts(String raw) {
        if (raw == null) return "";
        String t = raw
            .replaceAll("[«»﴿﴾۞✦•]", " ")
            .replace("ﷺ", " صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ ")
            .replace("ﷻ", " جَلَّ جَلَالُهُ ")
            .replace("\u0640", "")
            .replaceAll("[\u06D6-\u06ED]", " ")
            .replace('\u0671', 'ا')
            .replace("ى\u0670", "ى")
            .replace("ا\u0670", "ا")
            .replace("إِلَ\u0670ه", "إِلَه")
            .replace("الإِلَ\u0670ه", "الإِلَه")
            .replace("الرَّحْمَ\u0670ن", "الرَّحْمَن")
            .replace("رَحْمَ\u0670ن", "رَحْمَن")
            .replace("هَ\u0670ذَا", "هَذَا")
            .replace("هَ\u0670ذِهِ", "هَذِهِ")
            .replace("ذَ\u0670لِكَ", "ذَلِكَ")
            .replace("كَذَ\u0670لِكَ", "كَذَلِكَ")
            .replace("لَ\u0670كِن", "لَكِن")
            .replace("أُولَ\u0670ئِكَ", "أُولَئِكَ")
            .replace("السَّمَ\u0670وَ\u0670ت", "السَّمَاوَات")
            .replace("الصَّلَو\u0670ة", "الصَّلَاة")
            .replace("الزَّكَو\u0670ة", "الزَّكَاة")
            .replace("الحَيَو\u0670ة", "الحَيَاة")
            .replace("\u064E\u0670", "\u064Eا")
            .replace("\u0670", "")
            .replace("لِلَّهِ", "لِلهِ")
            .replace("اللَّهُ", "اللهُ")
            .replace("اللَّهِ", "اللهِ")
            .replace("اللَّهَ", "اللهَ")
            .replace("مَعَ اسْمِهِ", "مَعَ اسمهِ")
            .replace("بِاسْمِكَ", "بِسْمِكَ");
        return t.replaceAll("\\s+", " ").trim();
    }

    @Override
    public void load() {
        super.load();
        sActivePluginInstance = this;
        Context ctx = getContext();
        if (ctx != null) {
            sensorManager = (SensorManager) ctx.getSystemService(Context.SENSOR_SERVICE);
            if (sensorManager != null) {
                rotationSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
                accelSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
                magSensor = sensorManager.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD);
            }
            try {
                nativeTts = new TextToSpeech(ctx.getApplicationContext(), status -> {
                    if (status == TextToSpeech.SUCCESS && nativeTts != null) {
                        staticNativeTtsRef = nativeTts;
                        int res = nativeTts.setLanguage(new Locale("ar", "SA"));
                        if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                            res = nativeTts.setLanguage(new Locale("ar"));
                        }
                        ttsReady = true;
                        nativeTts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                            @Override
                            public void onStart(String utteranceId) {
                                ttsSpeaking = true;
                                ttsProgressFrac = 0f;
                            }

                            @Override
                            public void onRangeStart(String utteranceId, int start, int end, int frame) {
                                if (ttsTextLen > 0) {
                                    ttsProgressFrac = Math.min(1f, Math.max(0f, (float) end / (float) ttsTextLen));
                                }
                            }

                            @Override
                            public void onDone(String utteranceId) {
                                ttsProgressFrac = 1f;
                                ttsSpeaking = false;
                            }

                            @Override
                            public void onError(String utteranceId) {
                                ttsSpeaking = false;
                            }
                        });
                    }
                });
            } catch (Exception ignored) {
            }
        }
    }

    @PluginMethod
    public void releaseScreen(PluginCall call) {
        boolean back = call.getBoolean("sendToBack", true);
        if (getActivity() instanceof MainActivity) {
            ((MainActivity) getActivity()).releaseScreen(back);
        }
        call.resolve();
    }

    @PluginMethod
    public void setVolumeKeyStopEnabled(PluginCall call) {
        Context ctx = getContext();
        boolean enabled = call.getBoolean("enabled", true);
        if (ctx != null) {
            SharedPreferences prefs = ctx.getSharedPreferences(WorshipScheduleStore.PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().putBoolean(WorshipScheduleStore.KEY_STOP_ON_VOLUME, enabled).apply();
        }
        call.resolve();
    }

    @PluginMethod
    public void getPermissionsAndCapabilities(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        if (ctx == null) {
            call.resolve(ret);
            return;
        }

        boolean notifGranted = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            notifGranted = ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED;
        } else {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                notifGranted = nm.areNotificationsEnabled();
            }
        }

        boolean exactAlarm = true;
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && am != null) {
            exactAlarm = am.canScheduleExactAlarms();
        }

        boolean fullScreenGranted = true;
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE && nm != null) {
            fullScreenGranted = nm.canUseFullScreenIntent();
        }

        boolean batteryIgnored = false;
        PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && pm != null) {
            batteryIgnored = pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
        }

        boolean dndAccess = nm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && nm.isNotificationPolicyAccessGranted();
        boolean overlayGranted = DhikrOverlayManager.canDrawOverlay(ctx);
        boolean hasCompass = rotationSensor != null || (accelSensor != null && magSensor != null);

        ret.put("notificationsGranted", notifGranted);
        ret.put("exactAlarmGranted", exactAlarm);
        ret.put("fullScreenIntentGranted", fullScreenGranted);
        ret.put("batteryOptimizationIgnored", batteryIgnored);
        ret.put("overlayPermissionGranted", overlayGranted);
        ret.put("dndPolicyAccessGranted", dndAccess);
        ret.put("compassAvailable", hasCompass);
        ret.put("sdkInt", Build.VERSION.SDK_INT);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        if (getPermissionState("notifications") == PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("notifications", call, "notifPermCallback");
    }

    @PermissionCallback
    private void notifPermCallback(PluginCall call) {
        boolean granted = getPermissionState("notifications") == PermissionState.GRANTED;
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void getDeviceLocation(PluginCall call) {
        if (getPermissionState("location") != PermissionState.GRANTED) {
            requestPermissionForAlias("location", call, "locPermCallback");
            return;
        }
        resolveCurrentLocation(call);
    }

    @PermissionCallback
    private void locPermCallback(PluginCall call) {
        if (getPermissionState("location") == PermissionState.GRANTED) {
            resolveCurrentLocation(call);
        } else {
            call.reject("Location permission denied");
        }
    }

    @SuppressLint("MissingPermission")
    private void resolveCurrentLocation(PluginCall call) {
        Context ctx = getContext();
        if (ctx == null) {
            call.reject("No context");
            return;
        }
        LocationManager lm = (LocationManager) ctx.getSystemService(Context.LOCATION_SERVICE);
        if (lm == null) {
            call.reject("LocationManager unavailable");
            return;
        }
        Location best = null;
        for (String provider : new String[] { LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER, LocationManager.PASSIVE_PROVIDER }) {
            try {
                Location loc = lm.getLastKnownLocation(provider);
                if (loc != null && (best == null || loc.getTime() > best.getTime())) {
                    best = loc;
                }
            } catch (Exception ignored) {
            }
        }
        if (best != null) {
            JSObject ret = new JSObject();
            ret.put("lat", best.getLatitude());
            ret.put("lng", best.getLongitude());
            call.resolve(ret);
        } else {
            call.reject("No recent GPS fix available");
        }
    }

    @PluginMethod
    public void saveAdhanFile(PluginCall call) {
        Context ctx = getContext();
        String relPath = call.getString("relPath");
        String base64Data = call.getString("base64Data");
        if (ctx == null || relPath == null || base64Data == null) {
            call.reject("Missing file parameters");
            return;
        }
        try {
            File outFile = new File(ctx.getFilesDir(), relPath);
            File parent = outFile.getParentFile();
            if (parent != null && !parent.exists()) {
                parent.mkdirs();
            }
            byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(bytes);
            }
            JSObject ret = new JSObject();
            ret.put("fileUri", Uri.fromFile(outFile).toString());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed writing Adhan file", e);
        }
    }

    @PluginMethod
    public void getAdhanFileUri(PluginCall call) {
        Context ctx = getContext();
        String relPath = call.getString("relPath");
        JSObject ret = new JSObject();
        if (ctx != null && relPath != null) {
            File f = new File(ctx.getFilesDir(), relPath);
            if (f.exists() && f.length() > 0) {
                ret.put("exists", true);
                ret.put("fileUri", Uri.fromFile(f).toString());
                call.resolve(ret);
                return;
            }
        }
        ret.put("exists", false);
        call.resolve(ret);
    }

    @PluginMethod
    public void deleteAdhanFile(PluginCall call) {
        Context ctx = getContext();
        String relPath = call.getString("relPath");
        if (ctx != null && relPath != null) {
            File f = new File(ctx.getFilesDir(), relPath);
            if (f.exists()) {
                f.delete();
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void openExactAlarmSettings(PluginCall call) {
        Context ctx = getContext();
        if (ctx != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            try {
                Intent i = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
                i.setData(Uri.parse("package:" + ctx.getPackageName()));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(i);
            } catch (Exception ignored) {
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void openFullScreenIntentSettings(PluginCall call) {
        Context ctx = getContext();
        if (ctx != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            try {
                Intent i = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT);
                i.setData(Uri.parse("package:" + ctx.getPackageName()));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(i);
            } catch (Exception ignored) {
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void openBatteryOptimizationSettings(PluginCall call) {
        Context ctx = getContext();
        if (ctx != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                Intent direct = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                direct.setData(Uri.parse("package:" + ctx.getPackageName()));
                direct.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(direct);
            } catch (Exception e) {
                try {
                    Intent i = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(i);
                } catch (Exception ignored) {
                }
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void openOverlaySettings(PluginCall call) {
        Context ctx = getContext();
        if (ctx != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                Intent i = new Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + ctx.getPackageName())
                );
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(i);
            } catch (Exception ignored) {
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void syncSchedules(PluginCall call) {
        Context ctx = getContext();
        if (ctx == null) {
            call.resolve();
            return;
        }
        JSArray adhansArr = call.getArray("adhans", new JSArray());
        JSArray salawatArr = call.getArray("salawat", new JSArray());
        JSArray extrasArr = call.getArray("extras", new JSArray());
        try {
            JSONArray adhansJson = new JSONArray(adhansArr.toString());
            JSONArray salawatJson = new JSONArray(salawatArr.toString());
            JSONArray extrasJson = new JSONArray(extrasArr.toString());
            int[] counts = WorshipScheduleStore.saveAndScheduleAll(ctx, adhansJson, salawatJson, extrasJson);
            JSObject ret = new JSObject();
            ret.put("scheduledAdhans", counts[0]);
            ret.put("scheduledSalawat", counts[1]);
            ret.put("scheduledExtras", counts[2]);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to schedule worship alarms", e);
        }
    }

    @PluginMethod
    public void stopActiveAudioService(PluginCall call) {
        Context ctx = getContext();
        if (ctx != null) {
            Intent stopIntent = new Intent(ctx, AdhanPlaybackService.class);
            stopIntent.setAction(AdhanPlaybackService.ACTION_STOP_AUDIO);
            ctx.startService(stopIntent);
        }
        DhikrOverlayManager.dismiss();
        stopStaticNativeTts();
        call.resolve();
    }

    @PluginMethod
    public void triggerTestAdhanNow(PluginCall call) {
        Context ctx = getContext();
        if (ctx == null) {
            call.resolve();
            return;
        }
        int delaySec = call.getInt("delaySeconds", 5);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) {
            Intent intent = new Intent(ctx, WorshipAlarmReceiver.class);
            intent.setAction("com.ruqyahshariah.book.ACTION_ADHAN_ALARM");
            intent.putExtra("alarmType", "adhan");
            intent.putExtra("alarmId", 9999);
            intent.putExtra("prayerId", call.getString("prayerId", "asr"));
            intent.putExtra("prayerNameAr", call.getString("prayerNameAr", "العَصْر"));
            intent.putExtra("cityNameAr", call.getString("cityNameAr", "القاهرة"));
            intent.putExtra("timeFormatted", call.getString("timeFormatted", ""));
            intent.putExtra("voiceId", call.getString("voiceId", "alafasy_bundled"));
            intent.putExtra("audioSourceType", call.getString("audioSourceType", "asset"));
            intent.putExtra("audioPath", call.getString("audioPath", "public/audio/adhans/adhan_alafasy.mp3"));
            intent.putExtra("playSound", true);

            PendingIntent pi = PendingIntent.getBroadcast(
                ctx,
                9999,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            WorshipScheduleStore.scheduleAlarmClockSafe(ctx, am, System.currentTimeMillis() + delaySec * 1000L, pi, 9999);
        }
        call.resolve();
    }

    @PluginMethod
    public void triggerTestSalawatNow(PluginCall call) {
        Context ctx = getContext();
        if (ctx == null) {
            call.resolve();
            return;
        }
        int delaySec = call.getInt("delaySeconds", 5);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) {
            Intent intent = new Intent(ctx, WorshipAlarmReceiver.class);
            intent.setAction("com.ruqyahshariah.book.ACTION_SALAWAT_ALARM");
            intent.putExtra("alarmType", "salawat");
            intent.putExtra("alarmId", 9998);
            intent.putExtra("playSound", true);
            intent.putExtra("audioSourceType", "asset");
            intent.putExtra("audioPath", "public/audio/salawat_alafasy.mp3");

            PendingIntent pi = PendingIntent.getBroadcast(
                ctx,
                9998,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            WorshipScheduleStore.scheduleAlarmClockSafe(ctx, am, System.currentTimeMillis() + delaySec * 1000L, pi, 9998);
        }
        call.resolve();
    }

    @PluginMethod
    public void triggerTestDuhaNow(PluginCall call) {
        Context ctx = getContext();
        if (ctx == null) {
            call.resolve();
            return;
        }
        int delaySec = call.getInt("delaySeconds", 5);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) {
            Intent intent = new Intent(ctx, WorshipAlarmReceiver.class);
            intent.setAction("com.ruqyahshariah.book.ACTION_EXTRA_WORSHIP_ALARM");
            intent.putExtra("alarmType", "duha");
            intent.putExtra("alarmId", 9997);
            intent.putExtra("titleAr", "☀️ حَانَ وَقْتُ صَلَاةِ الضُّحَى");
            intent.putExtra("bodyAr", "صَلَاةُ الأَوَّابِينَ — ركعتان تُجزئان عن صدقة كل مفصل من جسمك.");
            intent.putExtra("playSound", true);
            intent.putExtra("showOverlay", true);
            intent.putExtra("audioSourceType", "asset");
            intent.putExtra("audioPath", "public/audio/duha_bird_real.mp3");

            PendingIntent pi = PendingIntent.getBroadcast(
                ctx,
                9997,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            WorshipScheduleStore.scheduleAlarmClockSafe(ctx, am, System.currentTimeMillis() + delaySec * 1000L, pi, 9997);
        }
        call.resolve();
    }

    @PluginMethod
    public void triggerTestDhikrOverlayNow(PluginCall call) {
        Context ctx = getContext();
        if (ctx == null) {
            call.resolve();
            return;
        }
        int delaySec = call.getInt("delaySeconds", 3);
        String titleAr = call.getString("titleAr", "۞ تَسْبِيحٌ وَتَحْمِيدٌ");
        String bodyAr = call.getString("bodyAr", "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ.");
        boolean playSound = call.getBoolean("playSound", false);

        if (delaySec <= 0) {
            DhikrOverlayManager.show(ctx, titleAr, bodyAr);
            call.resolve();
            return;
        }

        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) {
            Intent intent = new Intent(ctx, WorshipAlarmReceiver.class);
            intent.setAction("com.ruqyahshariah.book.ACTION_EXTRA_WORSHIP_ALARM");
            intent.putExtra("alarmType", "random_dhikr");
            intent.putExtra("alarmId", 9996);
            intent.putExtra("titleAr", titleAr);
            intent.putExtra("bodyAr", bodyAr);
            intent.putExtra("playSound", playSound);
            intent.putExtra("showOverlay", true);
            intent.putExtra("audioSourceType", "asset");
            intent.putExtra("audioPath", "public/audio/accu_badge_chime.mp3");

            PendingIntent pi = PendingIntent.getBroadcast(
                ctx,
                9996,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            WorshipScheduleStore.scheduleExactSafe(am, System.currentTimeMillis() + delaySec * 1000L, pi);
        }
        call.resolve();
    }

    @PluginMethod
    public void getLaunchTrigger(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        if (ctx == null) {
            ret.put("launchedFromNotification", false);
            ret.put("triggerType", "none");
            call.resolve(ret);
            return;
        }

        Intent actIntent = getActivity() != null ? getActivity().getIntent() : null;
        if (actIntent != null && actIntent.getBooleanExtra("launchedFromNotification", false)) {
            ret.put("launchedFromNotification", true);
            ret.put("triggerType", actIntent.getStringExtra("triggerType"));
            ret.put("prayerId", actIntent.getStringExtra("prayerId"));
            ret.put("prayerNameAr", actIntent.getStringExtra("prayerNameAr"));
            ret.put("cityNameAr", actIntent.getStringExtra("cityNameAr"));
            ret.put("timeFormatted", actIntent.getStringExtra("timeFormatted"));
            ret.put("voiceId", actIntent.getStringExtra("voiceId"));
            ret.put("startedAtMs", actIntent.getLongExtra("startedAtMs", System.currentTimeMillis()));
            call.resolve(ret);
            return;
        }

        SharedPreferences prefs = ctx.getSharedPreferences(WorshipScheduleStore.PREFS_NAME, Context.MODE_PRIVATE);
        if (prefs.getBoolean("active_launched", false)) {
            ret.put("launchedFromNotification", true);
            ret.put("triggerType", prefs.getString("active_trigger_type", "none"));
            ret.put("prayerId", prefs.getString("active_prayer_id", "fajr"));
            ret.put("prayerNameAr", prefs.getString("active_prayer_name", "الفَجْر"));
            ret.put("cityNameAr", prefs.getString("active_city_name", "القاهرة"));
            ret.put("timeFormatted", prefs.getString("active_time_fmt", ""));
            ret.put("voiceId", prefs.getString("active_voice_id", "alafasy_bundled"));
            ret.put("startedAtMs", prefs.getLong("active_started_ms", System.currentTimeMillis()));
            call.resolve(ret);
            return;
        }

        ret.put("launchedFromNotification", false);
        ret.put("triggerType", "none");
        call.resolve(ret);
    }

    @PluginMethod
    public void clearLaunchTrigger(PluginCall call) {
        if (getActivity() != null && getActivity().getIntent() != null) {
            getActivity().getIntent().removeExtra("launchedFromNotification");
        }
        Context ctx = getContext();
        if (ctx != null) {
            SharedPreferences prefs = ctx.getSharedPreferences(WorshipScheduleStore.PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().putBoolean("active_launched", false).putString("active_trigger_type", "none").apply();
        }
        call.resolve();
    }

    @PluginMethod
    public void startCompass(PluginCall call) {
        JSObject ret = new JSObject();
        if (sensorManager == null) {
            ret.put("available", false);
            call.resolve(ret);
            return;
        }
        if (!compassListening) {
            if (rotationSensor != null) {
                compassListening = sensorManager.registerListener(this, rotationSensor, SensorManager.SENSOR_DELAY_UI);
            } else if (accelSensor != null && magSensor != null) {
                boolean ok1 = sensorManager.registerListener(this, accelSensor, SensorManager.SENSOR_DELAY_UI);
                boolean ok2 = sensorManager.registerListener(this, magSensor, SensorManager.SENSOR_DELAY_UI);
                compassListening = ok1 && ok2;
            }
        }
        ret.put("available", compassListening);
        call.resolve(ret);
    }

    @PluginMethod
    public void stopCompass(PluginCall call) {
        if (sensorManager != null && compassListening) {
            sensorManager.unregisterListener(this);
            compassListening = false;
        }
        call.resolve();
    }

    @PluginMethod
    public void getCompassReading(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("available", compassListening);
        ret.put("magneticHeadingDeg", latestAzimuthDeg);
        ret.put("accuracyLevel", latestAccuracy);
        call.resolve(ret);
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event == null) return;
        if (event.sensor.getType() == Sensor.TYPE_ROTATION_VECTOR) {
            float[] rotMatrix = new float[9];
            float[] orientation = new float[3];
            SensorManager.getRotationMatrixFromVector(rotMatrix, event.values);
            SensorManager.getOrientation(rotMatrix, orientation);
            float deg = (float) Math.toDegrees(orientation[0]);
            latestAzimuthDeg = (deg + 360f) % 360f;
            if (latestAccuracy == 0) latestAccuracy = 3;
        } else if (event.sensor.getType() == Sensor.TYPE_ACCELEROMETER) {
            final float alpha = 0.85f;
            gravity[0] = alpha * gravity[0] + (1 - alpha) * event.values[0];
            gravity[1] = alpha * gravity[1] + (1 - alpha) * event.values[1];
            gravity[2] = alpha * gravity[2] + (1 - alpha) * event.values[2];
            hasGravity = true;
            computeAccelMagAzimuth();
        } else if (event.sensor.getType() == Sensor.TYPE_MAGNETIC_FIELD) {
            final float alpha = 0.85f;
            geomagnetic[0] = alpha * geomagnetic[0] + (1 - alpha) * event.values[0];
            geomagnetic[1] = alpha * geomagnetic[1] + (1 - alpha) * event.values[1];
            geomagnetic[2] = alpha * geomagnetic[2] + (1 - alpha) * event.values[2];
            hasMag = true;
            computeAccelMagAzimuth();
        }
    }

    private void computeAccelMagAzimuth() {
        if (!hasGravity || !hasMag) return;
        float[] R = new float[9];
        float[] I = new float[9];
        if (SensorManager.getRotationMatrix(R, I, gravity, geomagnetic)) {
            float[] orientation = new float[3];
            SensorManager.getOrientation(R, orientation);
            float deg = (float) Math.toDegrees(orientation[0]);
            latestAzimuthDeg = (deg + 360f) % 360f;
        }
    }

    @PluginMethod
    public void speakNativeTts(PluginCall call) {
        String rawText = call.getString("text", "");
        String text = normalizeArabicForNativeTts(rawText);
        float rate = call.getFloat("rate", 1.0f);
        float pitch = call.getFloat("pitch", 1.0f);
        JSObject ret = new JSObject();
        if (nativeTts == null || !ttsReady || text.isEmpty()) {
            ret.put("started", false);
            call.resolve(ret);
            return;
        }
        try {
            int langRes = nativeTts.setLanguage(new Locale("ar", "SA"));
            if (langRes == TextToSpeech.LANG_MISSING_DATA || langRes == TextToSpeech.LANG_NOT_SUPPORTED) {
                nativeTts.setLanguage(new Locale("ar"));
            }
            nativeTts.setSpeechRate(Math.max(0.5f, Math.min(2.0f, rate)));
            nativeTts.setPitch(Math.max(0.6f, Math.min(1.5f, pitch)));
            ttsTextLen = Math.max(1, text.length());
            ttsProgressFrac = 0f;
            ttsSpeaking = true;
            int code = nativeTts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "ruqyah_utt_" + System.currentTimeMillis());
            ret.put("started", code == TextToSpeech.SUCCESS);
        } catch (Exception e) {
            ttsSpeaking = false;
            ret.put("started", false);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void stopNativeTts(PluginCall call) {
        if (nativeTts != null) {
            try {
                nativeTts.stop();
            } catch (Exception ignored) {
            }
        }
        ttsSpeaking = false;
        call.resolve();
    }

    @PluginMethod
    public void getNativeTtsStatus(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("ready", ttsReady);
        ret.put("speaking", ttsSpeaking);
        ret.put("progressFrac", ttsProgressFrac);
        call.resolve(ret);
    }

    @PluginMethod
    public void getAppVersionInfo(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        if (ctx == null) {
            ret.put("versionName", "11.3.0");
            ret.put("versionCode", 24);
            call.resolve(ret);
            return;
        }
        try {
            PackageInfo pi = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0);
            ret.put("versionName", pi.versionName != null ? pi.versionName : "11.3.0");
            long vCode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                ? pi.getLongVersionCode()
                : pi.versionCode;
            ret.put("versionCode", vCode);
            ret.put("packageName", ctx.getPackageName());
        } catch (Exception e) {
            ret.put("versionName", "11.3.0");
            ret.put("versionCode", 24);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void downloadAndInstallApk(PluginCall call) {
        Context ctx = getContext();
        String apkUrl = call.getString("apkUrl", "");
        if (ctx == null || apkUrl == null || apkUrl.isEmpty()) {
            call.reject("Missing apkUrl");
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (!ctx.getPackageManager().canRequestPackageInstalls()) {
                try {
                    Intent permIntent = new Intent(
                        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + ctx.getPackageName())
                    );
                    permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(permIntent);
                } catch (Exception ignored) {
                }
                JSObject ret = new JSObject();
                ret.put("needsInstallPermission", true);
                call.resolve(ret);
                return;
            }
        }

        new Thread(() -> {
            HttpURLConnection conn = null;
            try {
                File outDir = new File(ctx.getCacheDir(), "updates");
                if (!outDir.exists()) outDir.mkdirs();
                File apkFile = new File(outDir, "ruqyah-update.apk");
                if (apkFile.exists()) apkFile.delete();

                URL url = new URL(apkUrl);
                conn = (HttpURLConnection) url.openConnection();
                conn.setInstanceFollowRedirects(true);
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(60000);
                conn.connect();

                int code = conn.getResponseCode();
                if (code < 200 || code >= 300) {
                    call.reject("تعذّر تحميل ملف التحديث (HTTP " + code + ")");
                    return;
                }

                try (InputStream is = conn.getInputStream(); FileOutputStream fos = new FileOutputStream(apkFile)) {
                    byte[] buf = new byte[16384];
                    int r;
                    while ((r = is.read(buf)) != -1) {
                        fos.write(buf, 0, r);
                    }
                }

                if (!apkFile.exists() || apkFile.length() < 100_000) {
                    call.reject("ملف التحديث غير مكتمل");
                    return;
                }

                Uri contentUri = FileProvider.getUriForFile(
                    ctx,
                    ctx.getPackageName() + ".fileprovider",
                    apkFile
                );
                Intent installIntent = new Intent(Intent.ACTION_VIEW);
                installIntent.setDataAndType(contentUri, "application/vnd.android.package-archive");
                installIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                ctx.startActivity(installIntent);

                JSObject ret = new JSObject();
                ret.put("started", true);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("تعذّر تحميل أو تثبيت التحديث: " + e.getMessage(), e);
            } finally {
                if (conn != null) conn.disconnect();
            }
        }).start();
    }

    private static volatile RuqyahWorshipPlugin sActivePluginInstance = null;

    public static void dispatchAdhanCompletedToWebView() {
        RuqyahWorshipPlugin inst = sActivePluginInstance;
        if (inst == null || inst.getBridge() == null || inst.getBridge().getWebView() == null) return;
        inst.getBridge().getWebView().post(() ->
            inst.getBridge().getWebView().evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('ruqyah-adhan-completed'));",
                null
            )
        );
    }

    public static void dispatchFlipStopToWebView() {
        RuqyahWorshipPlugin inst = sActivePluginInstance;
        if (inst == null || inst.getBridge() == null || inst.getBridge().getWebView() == null) return;
        inst.getBridge().getWebView().post(() ->
            inst.getBridge().getWebView().evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('ruqyah-stop-all-audio', { detail: { source: 'flip-silence' } }));",
                null
            )
        );
    }

    @PluginMethod
    public void setFlipToSilenceEnabled(PluginCall call) {
        boolean enabled = call.getBoolean("enabled", true);
        Context ctx = getContext();
        if (ctx != null) {
            SharedPreferences prefs = ctx.getSharedPreferences(WorshipScheduleStore.PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().putBoolean(WorshipScheduleStore.KEY_FLIP_TO_SILENCE, enabled).apply();
        }
        JSObject ret = new JSObject();
        ret.put("enabled", enabled);
        call.resolve(ret);
    }

    @PluginMethod
    public void exitApp(PluginCall call) {
        call.resolve();
        if (getActivity() != null) {
            getActivity().runOnUiThread(() -> {
                try {
                    getActivity().finishAffinity();
                } catch (Exception e) {
                    getActivity().finish();
                }
            });
        }
    }

    public static void dispatchRadioStateToWebView(String stationId, String status) {
        RuqyahWorshipPlugin inst = sActivePluginInstance;
        if (inst == null || inst.getBridge() == null || inst.getBridge().getWebView() == null) return;
        String safeId = stationId != null ? stationId.replace("'", "") : "cairo";
        String safeStatus = status != null ? status.replace("'", "") : "idle";
        String js =
            "window.dispatchEvent(new CustomEvent('islamnow-radio-state', { detail: { stationId: '" +
            safeId +
            "', status: '" +
            safeStatus +
            "' } }));";
        inst.getBridge().getWebView().post(() -> inst.getBridge().getWebView().evaluateJavascript(js, null));
    }

    private void sendRadioServiceAction(String action, String stationId) {
        Context ctx = getContext();
        if (ctx == null) return;
        Intent svc = new Intent(ctx, QuranRadioService.class);
        svc.setAction(action);
        if (stationId != null && !stationId.isEmpty()) {
            svc.putExtra("stationId", stationId);
        }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !QuranRadioService.ACTION_STOP.equals(action)) {
                ctx.startForegroundService(svc);
            } else {
                ctx.startService(svc);
            }
        } catch (Exception ignored) {
        }
    }

    @PluginMethod
    public void radioPlay(PluginCall call) {
        String stationId = call.getString("stationId", "cairo");
        sendRadioServiceAction(QuranRadioService.ACTION_PLAY, stationId);
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void radioPause(PluginCall call) {
        sendRadioServiceAction(QuranRadioService.ACTION_PAUSE, null);
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void radioStop(PluginCall call) {
        sendRadioServiceAction(QuranRadioService.ACTION_STOP, null);
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void radioNext(PluginCall call) {
        sendRadioServiceAction(QuranRadioService.ACTION_NEXT, null);
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void radioPrev(PluginCall call) {
        sendRadioServiceAction(QuranRadioService.ACTION_PREV, null);
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void radioGetState(PluginCall call) {
        int idx = QuranRadioService.sCurrentIndex;
        if (idx < 0 || idx >= QuranRadioService.STATIONS.length) idx = 0;
        JSObject ret = new JSObject();
        ret.put("stationId", QuranRadioService.STATIONS[idx].id);
        ret.put("status", QuranRadioService.sCurrentStatus);
        ret.put("isRunning", QuranRadioService.sIsRunning);
        call.resolve(ret);
    }

    @Override
    protected void handleOnDestroy() {
        if (sActivePluginInstance == this) {
            sActivePluginInstance = null;
        }
        if (nativeTts != null) {
            try {
                nativeTts.stop();
                nativeTts.shutdown();
            } catch (Exception ignored) {
            }
            nativeTts = null;
            staticNativeTtsRef = null;
        }
        super.handleOnDestroy();
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        if (sensor != null && (sensor.getType() == Sensor.TYPE_MAGNETIC_FIELD || sensor.getType() == Sensor.TYPE_ROTATION_VECTOR)) {
            latestAccuracy = accuracy;
        }
    }
}
