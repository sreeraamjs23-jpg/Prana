package com.pranatma.app;
import android.app.PendingIntent;
import android.appwidget.*;
import android.content.*;
import android.net.Uri;
import android.widget.RemoteViews;

public class BreathWidget extends AppWidgetProvider {
    static final int[] IDS = {R.id.b0, R.id.b1, R.id.b2, R.id.b3};
    static final int[] PRESETS = {4, 5, 2, 3}; // 0 and 1 remain reserved for old shortcuts.
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
            for (int i = 0; i < 4; i++) {
                Intent in = new Intent(c, MainActivity.class);
                in.setData(Uri.parse("pranatma://preset/" + PRESETS[i]));
                in.putExtra("preset", PRESETS[i]);
                in.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                v.setOnClickPendingIntent(IDS[i], PendingIntent.getActivity(c, PRESETS[i], in, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
            }
            Intent open = new Intent(c, MainActivity.class);
            v.setOnClickPendingIntent(R.id.title, PendingIntent.getActivity(c, 9, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
            m.updateAppWidget(id, v);
        }
    }
}
