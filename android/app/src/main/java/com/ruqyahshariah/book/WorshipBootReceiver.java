package com.ruqyahshariah.book;

import android.app.AlarmManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Restores all future scheduled Adhan, Iqamah, Salawat, Duha & Dhikr alarms automatically
 * after device reboot, package update, exact-alarm permission grant, manual clock change,
 * or timezone change without creating duplicates.
 */
public class WorshipBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null) return;
        String action = intent.getAction();
        if (action == null) return;

        if (
            Intent.ACTION_BOOT_COMPLETED.equals(action) ||
            Intent.ACTION_MY_PACKAGE_REPLACED.equals(action) ||
            Intent.ACTION_TIME_CHANGED.equals(action) ||
            Intent.ACTION_TIMEZONE_CHANGED.equals(action) ||
            "android.intent.action.QUICKBOOT_POWERON".equals(action) ||
            AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED.equals(action)
        ) {
            WorshipScheduleStore.cancelAllRegisteredAlarms(context);
            WorshipScheduleStore.scheduleFutureFromPrefs(context);
        }
    }
}
