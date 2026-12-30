package com.pranatma.app;

import android.app.*;
import android.content.*;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.SystemClock;
import java.io.IOException;
import java.io.InputStream;
import java.time.LocalDate;
import java.time.ZonedDateTime;

public final class Reminders extends BroadcastReceiver {
    private static final String TICK = "com.pranatma.app.MOMENT";
    private static final String LATER = "com.pranatma.app.LATER";
    private static final String AGAIN = "com.pranatma.app.AGAIN";
    private static final int FLAGS = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
    private static final int NOTICE = 10;
    static final String CHANNEL = "daily", BOWL = "daily-bowl";
    static final String[] ROUTES = {"path", "minute", "lights-low"};
    /** These start a practice at once, because the person tapped a button that says so. */
    static final String[] BEGIN = {"begin-today", "begin-minute"};
    static final String[] LABELS = {"My Path", "One quiet minute", "Lights Low"};
    static final String[] MESSAGES = {
        "Begin softly, before the day gets loud.",
        "Leave one slow breath between two tasks.",
        "Give the day four minutes to fade."
    };
    private static final String[] SCENES = {"morning", "midday", "evening"};
    private static final String[] TITLES = {"A moment before the day", "One quiet minute", "Lights Low"};
    private static final String[] RETURNS = {"Ready for your pause after tea?", "Ready for a pause at your desk?", "Ready for your pause before sleep?"};
    private static final int[] DEFAULTS = {480, 780, 1200};

    static Bitmap picture(Context context, int slot, boolean compact) {
        BitmapFactory.Options options = new BitmapFactory.Options();
        options.inSampleSize = compact ? 2 : 1;
        try (InputStream input = context.getAssets().open(SCENES[slot] + ".webp")) {
            return BitmapFactory.decodeStream(input, null, options);
        } catch (IOException ignored) { return null; }
    }

    static PendingIntent open(Context context, int slot) {
        Intent open = new Intent(context, MainActivity.class).putExtra("section", ROUTES[slot])
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(context, 30 + slot, open, FLAGS);
    }

    static PendingIntent beginning(Context context, int which) {
        Intent open = new Intent(context, MainActivity.class).putExtra("section", BEGIN[which])
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(context, 40 + which, open, FLAGS);
    }

    private static Notification.Action begin(Context context, int which, String label) {
        return new Notification.Action.Builder(null, label, beginning(context, which)).build();
    }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(CHANNEL, 0);
    }

    static int minute(Context c, int slot) {
        if (slot < 0 || slot >= DEFAULTS.length) return -1;
        return prefs(c).getInt("time" + slot, DEFAULTS[slot]);
    }

    static void times(Context c, int morning, int midday, int evening) {
        if (morning < 0 || morning >= 720 || midday < 720 || midday >= 1080 ||
                evening < 1080 || evening >= 1440) return;
        prefs(c).edit().putInt("time0", morning).putInt("time1", midday).putInt("time2", evening).apply();
    }

    /** Moments 1 to 3 are tea, desk and bedtime. They match the morning, midday and evening slots. */
    static void returning(Context c, int moment, int days) {
        if (moment < 0 || moment > 3 || days < 0 || days > 14) return;
        prefs(c).edit().putInt("moment", moment)
                .putLong("rest", days == 0 ? 0 : LocalDate.now().toEpochDay() + days).apply();
    }

    static int choices(Context context) {
        return prefs(context).getInt("choices", 0) & 7;
    }

    private static void prepare(Context context) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        // A channel keeps its first sound forever, so the silent one from older versions is replaced.
        manager.deleteNotificationChannel(CHANNEL);
        NotificationChannel channel = new NotificationChannel(BOWL, "Daily pauses", NotificationManager.IMPORTANCE_DEFAULT);
        channel.setDescription("One soft bowl at the times you choose.");
        channel.setShowBadge(false);
        channel.enableVibration(false);
        channel.setSound(android.net.Uri.parse("android.resource://" + context.getPackageName()
                    + "/raw/" + context.getResources().getResourceEntryName(R.raw.bowl)),
                new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION)
                        .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        manager.createNotificationChannel(channel);
    }

    static void configure(Context context, int mask) {
        if (mask == 0) prefs(context).edit().clear().apply();
        else prefs(context).edit().putInt("choices", mask).apply();
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (mask != 0) prepare(context);
        manager.cancel(NOTICE);
        schedule(context, true);
    }

    private static PendingIntent later(Context c, int slot) {
        Intent delivery = new Intent(c, Reminders.class).setAction(AGAIN).putExtra("slot", slot);
        return PendingIntent.getBroadcast(c, slot, delivery, FLAGS);
    }

    private static void schedule(Context context, boolean reset) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        int mask = choices(context);
        ZonedDateTime now = ZonedDateTime.now();
        for (int i = 0; i < DEFAULTS.length; i++) {
            if (reset) alarms.cancel(later(context, i));
            Intent tick = new Intent(context, Reminders.class).setAction(TICK).putExtra("slot", i);
            PendingIntent alarm = PendingIntent.getBroadcast(context, i, tick, FLAGS);
            alarms.cancel(alarm);
            if ((mask & (1 << i)) == 0) continue;
            int time = minute(context, i);
            ZonedDateTime at = now.toLocalDate().atTime(time / 60, time % 60).atZone(now.getZone());
            if (!at.isAfter(now)) at = now.toLocalDate().plusDays(1).atTime(time / 60, time % 60).atZone(now.getZone());
            alarms.set(AlarmManager.RTC, at.toInstant().toEpochMilli(), alarm);
        }
    }

    @Override public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(action) || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
                || Intent.ACTION_TIME_CHANGED.equals(action) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            if (choices(context) != 0) prepare(context);
            schedule(context, true);
            BreathWidget.refresh(context);
            return;
        }
        boolean deferred = AGAIN.equals(action);
        if (!TICK.equals(action) && !deferred && !LATER.equals(action)) return;
        int i = intent.getIntExtra("slot", -1);
        if (i < 0 || i >= DEFAULTS.length || (choices(context) & (1 << i)) == 0) return;
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (LATER.equals(action)) {
            manager.cancel(NOTICE);
            long when = SystemClock.elapsedRealtime() + 15 * 60000L;
            prefs(context).edit().putLong("due" + i, when).apply();
            context.getSystemService(AlarmManager.class).set(AlarmManager.ELAPSED_REALTIME, when, later(context, i));
            return;
        }
        // Inexact, non-waking alarms may arrive much later. Never replay missed pauses.
        if (deferred) {
            long late = SystemClock.elapsedRealtime() - prefs(context).getLong("due" + i, -3600000L);
            prefs(context).edit().remove("due" + i).apply();
            if (late < 0 || late > 45 * 60000L) return;
        } else {
            schedule(context, false);
            ZonedDateTime now = ZonedDateTime.now();
            int time = minute(context, i);
            ZonedDateTime due = now.toLocalDate().atTime(time / 60, time % 60).atZone(now.getZone());
            long late = now.toInstant().toEpochMilli() - due.toInstant().toEpochMilli();
            if (late < 0 || late > 60 * 60000L) return;
        }
        if (LocalDate.now().toEpochDay() < prefs(context).getLong("rest", 0)) return;
        if (!manager.areNotificationsEnabled()) return;
        PendingIntent tap = open(context, i);
        Notification.Builder note = new Notification.Builder(context, BOWL)
                .setSmallIcon(R.drawable.ic_pause_lotus).setColor(0xFFD99B52)
                .setContentTitle(prefs(context).getInt("moment", 0) == i + 1 ? RETURNS[i] : TITLES[i]).setContentText(MESSAGES[i])
                .setContentIntent(tap).setAutoCancel(true).setOnlyAlertOnce(true)
                .setTimeoutAfter(3600000).setVisibility(Notification.VISIBILITY_PRIVATE)
                .addAction(begin(context, 0, "Begin today"))
                .addAction(begin(context, 1, "One minute"));
        Bitmap scene = picture(context, i, false);
        if (scene != null) {
            Notification.BigPictureStyle style = new Notification.BigPictureStyle().bigPicture(scene).setSummaryText(MESSAGES[i]);
            if (android.os.Build.VERSION.SDK_INT >= 31) style.setContentDescription("A quiet mountain lake");
            note.setStyle(style);
        }
        if (!deferred) {
            Intent postpone = new Intent(context, Reminders.class).setAction(LATER).putExtra("slot", i);
            note.addAction(new Notification.Action.Builder(null, "In 15 min",
                    PendingIntent.getBroadcast(context, i, postpone, FLAGS)).build());
        }
        try {
            manager.notify(NOTICE, note.build());
        } catch (SecurityException ignored) {
            // Permission may change while the notification is being prepared.
        }
    }
}
