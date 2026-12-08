package com.ruqyahshariah.book;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Persists scheduled Adhan, Salawat, Iqamah, Duha (real bird chirp), Friday Al-Kahf,
 * Morning/Evening Adhkar, and Randomized Dhikr Overlay alarms in SharedPreferences,
 * cancels previously registered PendingIntents cleanly on reschedule, and restores future
 * alarms on reboot, app update, exact-alarm permission change, or time/timezone change.
 */
public class WorshipScheduleStore {
    private static final String TAG = "WorshipScheduleStore";
    public static final String PREFS_NAME = "ruqyah_worship_native_prefs";
    public static final String KEY_STOP_ON_VOLUME = "stop_audio_on_volume_key";
    public static final String KEY_FLIP_TO_SILENCE = "flip_phone_to_silence_audio";
    private static final String KEY_ADHANS_JSON = "scheduled_adhans_json";
    private static final String KEY_SALAWAT_JSON = "scheduled_salawat_json";
    private static final String KEY_EXTRAS_JSON = "scheduled_extras_json";
    private static final String KEY_REGISTERED_IDS = "registered_alarm_ids_json";

    public static synchronized int[] saveAndScheduleAll(
        Context context,
        JSONArray adhans,
        JSONArray salawat,
        JSONArray extras
    ) {
        cancelAllRegisteredAlarms(context);

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
            .putString(KEY_ADHANS_JSON, adhans != null ? adhans.toString() : "[]")
            .putString(KEY_SALAWAT_JSON, salawat != null ? salawat.toString() : "[]")
            .putString(KEY_EXTRAS_JSON, extras != null ? extras.toString() : "[]")
            .apply();

        return scheduleFutureFromPrefs(context);
    }

    public static synchronized int[] scheduleFutureFromPrefs(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return new int[] { 0, 0, 0 };

        long nowMs = System.currentTimeMillis();
        JSONArray regIds = new JSONArray();
        int adhanCount = 0;
        int salawatCount = 0;
        int extrasCount = 0;

        try {
            JSONArray adhans = new JSONArray(prefs.getString(KEY_ADHANS_JSON, "[]"));
            for (int i = 0; i < adhans.length(); i++) {
                JSONObject o = adhans.getJSONObject(i);
                long triggerAt = o.getLong("triggerAtMs");
                if (triggerAt <= nowMs + 1000) continue;

                int id = o.getInt("id");
                Intent intent = new Intent(context, WorshipAlarmReceiver.class);
                intent.setAction("com.ruqyahshariah.book.ACTION_ADHAN_ALARM");
                intent.putExtra("alarmType", "adhan");
                intent.putExtra("alarmId", id);
                intent.putExtra("prayerId", o.optString("prayerId", "fajr"));
                intent.putExtra("prayerNameAr", o.optString("prayerNameAr", "الفَجْر"));
                intent.putExtra("cityNameAr", o.optString("cityNameAr", "القاهرة"));
                intent.putExtra("timeFormatted", o.optString("timeFormatted", ""));
                intent.putExtra("voiceId", o.optString("voiceId", "alafasy_bundled"));
                intent.putExtra("audioSourceType", o.optString("audioSourceType", "asset"));
                intent.putExtra("audioPath", o.optString("audioPath", "public/audio/adhans/adhan_alafasy.mp3"));
                intent.putExtra("playSound", true);

                PendingIntent pi = PendingIntent.getBroadcast(
                    context,
                    id,
                    intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );
                // Adhan MUST use setAlarmClock to bypass Doze throttling and grant full FGS/Activity exemptions
                scheduleAlarmClockSafe(context, am, triggerAt, pi, id);
                regIds.put(id);
                adhanCount++;
            }

            JSONArray salawat = new JSONArray(prefs.getString(KEY_SALAWAT_JSON, "[]"));
            for (int i = 0; i < salawat.length(); i++) {
                JSONObject o = salawat.getJSONObject(i);
                long triggerAt = o.getLong("triggerAtMs");
                if (triggerAt <= nowMs + 1000) continue;

                boolean conflict = false;
                for (int j = 0; j < adhans.length(); j++) {
                    long adT = adhans.getJSONObject(j).getLong("triggerAtMs");
                    if (Math.abs(adT - triggerAt) <= 4 * 60 * 1000L) {
                        conflict = true;
                        break;
                    }
                }
                if (conflict) continue;

                int id = o.getInt("id");
                Intent intent = new Intent(context, WorshipAlarmReceiver.class);
                intent.setAction("com.ruqyahshariah.book.ACTION_SALAWAT_ALARM");
                intent.putExtra("alarmType", "salawat");
                intent.putExtra("alarmId", id);
                intent.putExtra("playSound", true);
                intent.putExtra("audioSourceType", o.optString("audioSourceType", "asset"));
                intent.putExtra("audioPath", o.optString("audioPath", "public/audio/salawat_alafasy.mp3"));

                PendingIntent pi = PendingIntent.getBroadcast(
                    context,
                    id,
                    intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );
                // Use AlarmClock for Salawat as well so Deep Doze / OEM battery killers never silence it
                scheduleAlarmClockSafe(context, am, triggerAt, pi, id);
                regIds.put(id);
                salawatCount++;
            }

            JSONArray extras = new JSONArray(prefs.getString(KEY_EXTRAS_JSON, "[]"));
            for (int i = 0; i < extras.length(); i++) {
                JSONObject o = extras.getJSONObject(i);
                long triggerAt = o.getLong("triggerAtMs");
                if (triggerAt <= nowMs + 1000) continue;

                int id = o.getInt("id");
                String alarmType = o.optString("alarmType", "random_dhikr");
                boolean playSound = o.optBoolean("playSound", false);
                boolean showOverlay = o.optBoolean(
                    "showOverlay",
                    "random_dhikr".equals(alarmType) || "duha".equals(alarmType)
                );

                Intent intent = new Intent(context, WorshipAlarmReceiver.class);
                intent.setAction("com.ruqyahshariah.book.ACTION_EXTRA_WORSHIP_ALARM");
                intent.putExtra("alarmType", alarmType);
                intent.putExtra("alarmId", id);
                intent.putExtra("titleAr", o.optString("titleAr", "تذكير بالذكر والدعاء"));
                intent.putExtra("bodyAr", o.optString("bodyAr", ""));
                intent.putExtra("prayerId", o.optString("prayerId", ""));
                intent.putExtra("prayerNameAr", o.optString("prayerNameAr", ""));
                intent.putExtra("playSound", playSound);
                intent.putExtra("showOverlay", showOverlay);
                intent.putExtra("audioSourceType", "asset");
                intent.putExtra("audioPath", o.optString("audioPath", ""));

                PendingIntent pi = PendingIntent.getBroadcast(
                    context,
                    id,
                    intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );
                if (
                    "iqamah".equals(alarmType) ||
                    "duha".equals(alarmType) ||
                    "kahf".equals(alarmType) ||
                    "adhkar_morning".equals(alarmType) ||
                    "adhkar_evening".equals(alarmType)
                ) {
                    scheduleAlarmClockSafe(context, am, triggerAt, pi, id);
                } else {
                    scheduleExactSafe(am, triggerAt, pi);
                }
                regIds.put(id);
                extrasCount++;
            }
        } catch (Exception e) {
            Log.e(TAG, "Error scheduling future worship alarms", e);
        }

        prefs.edit().putString(KEY_REGISTERED_IDS, regIds.toString()).apply();
        Log.i(
            TAG,
            "Scheduled native alarms -> adhans=" + adhanCount + ", salawat=" + salawatCount + ", extras=" + extrasCount
        );
        return new int[] { adhanCount, salawatCount, extrasCount };
    }

    public static synchronized void cancelAllRegisteredAlarms(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        try {
            JSONArray regIds = new JSONArray(prefs.getString(KEY_REGISTERED_IDS, "[]"));
            for (int i = 0; i < regIds.length(); i++) {
                int id = regIds.getInt(i);
                for (String act : new String[] {
                    "com.ruqyahshariah.book.ACTION_ADHAN_ALARM",
                    "com.ruqyahshariah.book.ACTION_SALAWAT_ALARM",
                    "com.ruqyahshariah.book.ACTION_EXTRA_WORSHIP_ALARM"
                }) {
                    Intent intent = new Intent(context, WorshipAlarmReceiver.class);
                    intent.setAction(act);
                    PendingIntent pi = PendingIntent.getBroadcast(
                        context,
                        id,
                        intent,
                        PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
                    );
                    if (pi != null) {
                        am.cancel(pi);
                        pi.cancel();
                    }
                }
            }
        } catch (Exception e) {
            Log.e(TAG, "Error canceling registered alarms", e);
        }
        prefs.edit().putString(KEY_REGISTERED_IDS, "[]").apply();
    }

    /**
     * Schedules an alarm using AlarmManager.setAlarmClock() when permitted, which bypasses
     * Doze throttling and grants Android 12-16 background ForegroundService + Activity exemptions.
     */
    public static void scheduleAlarmClockSafe(
        Context context,
        AlarmManager am,
        long triggerAtMs,
        PendingIntent operationPi,
        int requestCode
    ) {
        try {
            boolean canExact = true;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                canExact = am.canScheduleExactAlarms();
            }
            if (canExact && Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                Intent showIntent = new Intent(context, MainActivity.class);
                showIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                PendingIntent showPi = PendingIntent.getActivity(
                    context,
                    30000 + (requestCode % 5000),
                    showIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );
                AlarmManager.AlarmClockInfo info = new AlarmManager.AlarmClockInfo(triggerAtMs, showPi);
                am.setAlarmClock(info, operationPi);
                return;
            }
        } catch (SecurityException se) {
            Log.w(TAG, "setAlarmClock denied, falling back to scheduleExactSafe", se);
        } catch (Exception e) {
            Log.w(TAG, "setAlarmClock failed, falling back to scheduleExactSafe", e);
        }
        scheduleExactSafe(am, triggerAtMs, operationPi);
    }

    public static void scheduleExactSafe(AlarmManager am, long triggerAtMs, PendingIntent pi) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (am.canScheduleExactAlarms()) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
                } else {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
                }
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
            } else {
                am.setExact(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
            }
        } catch (SecurityException se) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
        }
    }
}
