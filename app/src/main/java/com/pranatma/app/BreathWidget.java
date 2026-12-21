package com.pranatma.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;
import java.time.LocalTime;

/** The launcher gets local time and public artwork only. */
public final class BreathWidget extends AppWidgetProvider {
    private static final int[] IDS = {R.id.b0, R.id.b1, R.id.b2, R.id.b3};
    private static final int[] PRESETS = {4, 5, 2, 3};
    private static final String[] LABELS = {"Equal breathing", "Long exhale", "Alternate nostrils", "Resonance"};

    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle options) {
        update(c, m, id, options);
    }

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) update(c, m, id, m.getAppWidgetOptions(id));
    }

    static void refresh(Context c) {
        AppWidgetManager manager = AppWidgetManager.getInstance(c);
        int[] ids = manager.getAppWidgetIds(new android.content.ComponentName(c, BreathWidget.class));
        new BreathWidget().onUpdate(c, manager, ids);
    }

    private static void update(Context c, AppWidgetManager m, int id, Bundle options) {
        int hour = LocalTime.now().getHour();
        int slot = hour < 5 || hour >= 18 ? 2 : hour < 12 ? 0 : 1;
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        v.setTextViewText(R.id.title, Reminders.LABELS[slot] + "  ›");
        v.setTextViewText(R.id.prompt, Reminders.MESSAGES[slot]);
        boolean tall = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT) >= 190;
        v.setViewVisibility(R.id.prompt, tall ? View.VISIBLE : View.GONE);
        v.setContentDescription(R.id.moment, "Prāṇātma. Open " + Reminders.LABELS[slot]);
        v.setImageViewBitmap(R.id.scene, Reminders.picture(c, slot, true));
        v.setOnClickPendingIntent(R.id.moment, Reminders.open(c, slot));
        for (int i = 0; i < PRESETS.length; i++) {
            Intent in = new Intent(c, MainActivity.class);
            in.setData(Uri.parse("pranatma://preset/" + PRESETS[i]));
            in.putExtra("preset", PRESETS[i]);
            in.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            v.setContentDescription(IDS[i], "Open " + LABELS[i]);
            v.setOnClickPendingIntent(IDS[i], PendingIntent.getActivity(c, PRESETS[i], in,
                    PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        }
        m.updateAppWidget(id, v);
    }
}
