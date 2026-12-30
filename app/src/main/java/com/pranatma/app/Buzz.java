package com.pranatma.app;

import android.content.Context;
import android.os.*;

/** Plays the named patterns of Touch, from the page or from a session that runs in the background. */
final class Buzz {
    private Buzz() {}

    /** Returns false when this phone cannot vibrate. */
    static boolean play(Context context, String name) {
        try {
            Vibrator v = vibrator(context);
            if (v == null || !v.hasVibrator()) return false;
            Touch touch = Touch.of(name, v.hasAmplitudeControl());
            if (touch == null) return false;
            boolean tap = name.startsWith("tap");
            VibrationEffect effect = tap && Build.VERSION.SDK_INT >= 29
                ? VibrationEffect.createPredefined(name.endsWith("-soft") ? VibrationEffect.EFFECT_TICK
                    : name.endsWith("-strong") ? VibrationEffect.EFFECT_HEAVY_CLICK : VibrationEffect.EFFECT_CLICK)
                : VibrationEffect.createWaveform(touch.timings, touch.levels, -1);
            play(v, effect, tap);
            return true;
        } catch (RuntimeException ignored) {
            // A disabled optional capability must not stop the session.
            return false;
        }
    }
    @SuppressWarnings("deprecation")
    static Vibrator vibrator(Context context) {
        if (Build.VERSION.SDK_INT >= 31) {
            VibratorManager manager = context.getSystemService(VibratorManager.class);
            return manager == null ? null : manager.getDefaultVibrator();
        }
        return context.getSystemService(Vibrator.class);
    }
    /** Taps follow the phone's touch feedback setting. Breath cues are part of the session, so they do not. */
    @SuppressWarnings("deprecation")
    private static void play(Vibrator v, VibrationEffect effect, boolean tap) {
        if (Build.VERSION.SDK_INT >= 33)
            v.vibrate(effect, VibrationAttributes.createForUsage(
                tap ? VibrationAttributes.USAGE_TOUCH : VibrationAttributes.USAGE_MEDIA));
        else
            v.vibrate(effect, new android.media.AudioAttributes.Builder().setUsage(tap
                ? android.media.AudioAttributes.USAGE_ASSISTANCE_SONIFICATION
                : android.media.AudioAttributes.USAGE_MEDIA).build());
    }
}
