package com.pranatma.app;

import android.app.*;
import android.content.*;
import java.time.ZonedDateTime;

public final class Reminders extends BroadcastReceiver {
    private static final String TICK = "com.pranatma.app.MOMENT";
    static final String CHANNEL = "daily";
    static final String[] ROUTES = {"path", "minute", "lights-low"};
    private static final int[] HOURS = {8, 13, 20};
    private static final String[] TITLES = {"A moment before the day", "One quiet minute", "Lights low"};
    private static final String[] MESSAGES = {
        "Find a comfortable seat. Your next practice is here.",
        "Let your shoulders drop between tasks.",
        "Settle in for four minutes at your own pace."
    };

    static int choices(Context context) {
        return context.getSharedPreferences(CHANNEL, 0).getInt("choices", 0) & 7;
    }

    static void configure(Context context, int mask) {
        context.getSharedPreferences(CHANNEL, 0).edit().putInt("choices", mask).apply();
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (mask != 0) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "Daily pauses", NotificationManager.IMPORTANCE_LOW);
            channel.setShowBadge(false);
            manager.createNotificationChannel(channel);
        }
        manager.cancel(10);
        schedule(context);
    }

    static void schedule(Context context) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        int mask = choices(context);
        ZonedDateTime now = ZonedDateTime.now();
        for (int i = 0; i < HOURS.length; i++) {
            Intent tick = new Intent(context, Reminders.class).setAction(TICK).putExtra("slot", i);
            PendingIntent alarm = PendingIntent.getBroadcast(context, i, tick,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            alarms.cancel(alarm);
            if ((mask & (1 << i)) == 0) continue;
            ZonedDateTime at = now.toLocalDate().atTime(HOURS[i], 0).atZone(now.getZone());
            if (!at.isAfter(now)) at = at.plusDays(1);
            alarms.set(AlarmManager.RTC, at.toInstant().toEpochMilli(), alarm);
        }
    }

    @Override public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        if (!TICK.equals(action)) {
            if (Intent.ACTION_BOOT_COMPLETED.equals(action) || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
                    || Intent.ACTION_TIME_CHANGED.equals(action) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
                schedule(context);
            }
            return;
        }
        schedule(context);
        int i = intent.getIntExtra("slot", -1);
        if (i < 0 || i >= HOURS.length || (choices(context) & (1 << i)) == 0) return;
        // Drop stale reminders if Android deferred delivery while asleep.
        int hour = ZonedDateTime.now().getHour();
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (hour < HOURS[i] || hour >= HOURS[i] + 2 || !manager.areNotificationsEnabled()) return;
        Intent open = new Intent(context, MainActivity.class).putExtra("section", ROUTES[i])
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent tap = PendingIntent.getActivity(context, 30 + i, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification notice = new Notification.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_pause_lotus).setContentTitle(TITLES[i])
                .setContentText(MESSAGES[i]).setContentIntent(tap).setAutoCancel(true)
                .setTimeoutAfter(3600000).setVisibility(Notification.VISIBILITY_PRIVATE).build();
        try {
            manager.notify(10, notice);
        } catch (SecurityException ignored) {
            // Permission can be withdrawn between checking and posting.
        }
    }
}
