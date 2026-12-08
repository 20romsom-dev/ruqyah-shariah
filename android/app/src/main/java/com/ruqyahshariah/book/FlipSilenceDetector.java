package com.ruqyahshariah.book;

import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.util.Log;

/**
 * Ultra-low-power Flip-Phone-to-Silence detector.
 * - Uses Sensor.TYPE_ACCELEROMETER at SENSOR_DELAY_NORMAL (200ms) — ONLY while audio is playing or foreground is active.
 * - Triggers callback once when the phone is flipped from face-up (z > +4.0) to face-down (z < -7.5)
 *   or rotated strongly face-down after a brief grace period.
 * - Unregisters immediately on stop() so there is ZERO background battery drain when idle.
 */
public class FlipSilenceDetector implements SensorEventListener {
    private static final String TAG = "FlipSilenceDetector";

    public interface OnFlipDetectedListener {
        void onFlipToSilence();
    }

    private final Context context;
    private final OnFlipDetectedListener listener;
    private SensorManager sensorManager;
    private Sensor accelSensor;
    private boolean running = false;
    private boolean sawFaceUp = false;
    private int faceDownConfirmCount = 0;
    private long startedAtMs = 0L;
    private long lastTriggerMs = 0L;

    public FlipSilenceDetector(Context context, OnFlipDetectedListener listener) {
        this.context = context.getApplicationContext();
        this.listener = listener;
    }

    public synchronized void start() {
        if (running) return;
        try {
            sensorManager = (SensorManager) context.getSystemService(Context.SENSOR_SERVICE);
            if (sensorManager == null) return;
            accelSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
            if (accelSensor == null) return;
            sawFaceUp = false;
            faceDownConfirmCount = 0;
            startedAtMs = System.currentTimeMillis();
            sensorManager.registerListener(this, accelSensor, SensorManager.SENSOR_DELAY_NORMAL);
            running = true;
        } catch (Exception e) {
            Log.w(TAG, "Failed starting FlipSilenceDetector", e);
        }
    }

    public synchronized void stop() {
        if (!running) return;
        running = false;
        sawFaceUp = false;
        faceDownConfirmCount = 0;
        if (sensorManager != null) {
            try {
                sensorManager.unregisterListener(this);
            } catch (Exception ignored) {
            }
        }
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (!running || event == null || event.values == null || event.values.length < 3) return;
        long now = System.currentTimeMillis();
        // Grace period of 1.2s after start so initial pickup/placement doesn't false-trigger
        if (now - startedAtMs < 1200L) return;
        // Cooldown of 2.5s between triggers
        if (now - lastTriggerMs < 2500L) return;

        float z = event.values[2];
        if (z > 4.0f) {
            sawFaceUp = true;
            faceDownConfirmCount = 0;
        } else if (sawFaceUp && z < -7.5f) {
            faceDownConfirmCount++;
            // Require 2 consecutive readings (~400ms) face-down to avoid accidental bumps
            if (faceDownConfirmCount >= 2) {
                lastTriggerMs = now;
                sawFaceUp = false;
                faceDownConfirmCount = 0;
                Log.i(TAG, "Phone flipped face-down — triggering instant silence");
                if (listener != null) {
                    listener.onFlipToSilence();
                }
            }
        } else if (z > -4.0f) {
            faceDownConfirmCount = 0;
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        // not needed
    }
}
