package com.pranatma.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Shader;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.widget.RemoteViews;
import java.io.IOException;
import java.io.InputStream;
import java.time.LocalTime;

/** Three sizes of one quiet card. The launcher gets local artwork, the hour and WidgetState, nothing else. */
public final class BreathWidget extends AppWidgetProvider {
    private static final String ONE_BREATH = "com.pranatma.app.ONE_BREATH";
    private static final String REST = "com.pranatma.app.REST";
    private static final int FLAGS = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
    private static final int[] IDS = {R.id.b0, R.id.b1, R.id.b2, R.id.b4, R.id.b5};
    private static final int[] PRESETS = {4, 5, 6, 2, 3};
    private static final int[] ORBS = {R.drawable.orb_spark, R.drawable.orb_giant, R.drawable.orb_alchemist,
            R.drawable.orb_sentinel, R.drawable.orb_architect, R.drawable.orb_vessel};
    private static final int[] LAYOUTS = {R.layout.widget_small, R.layout.widget, R.layout.widget_tall};
    /** Four seconds in, six out, and a moment for the launcher to draw. */
    private static final long BREATH_MS = 12000;

    @Override public void onReceive(Context c, Intent intent) {
        String action = intent.getAction();
        if (ONE_BREATH.equals(action)) breathe(c);
        else if (REST.equals(action)) refresh(c);
        else super.onReceive(c, intent);
    }

    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle options) {
        update(c, m, id, false);
    }

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) update(c, m, id, false);
    }

    static void refresh(Context c) {
        draw(c, false);
    }

    private static int draw(Context c, boolean breathing) {
        AppWidgetManager manager = AppWidgetManager.getInstance(c);
        if (manager == null) return 0;
        int[] ids = manager.getAppWidgetIds(new ComponentName(c, BreathWidget.class));
        for (int id : ids) update(c, manager, id, breathing);
        return ids.length;
    }

    /**
     * One breath, drawn by the launcher from a finished animation that ends exactly as the card rests.
     * The alarm only stops a later redraw from playing it again.
     */
    private static void breathe(Context c) {
        if (draw(c, true) == 0) return;
        c.getSystemService(AlarmManager.class).set(AlarmManager.RTC, System.currentTimeMillis() + BREATH_MS,
                PendingIntent.getBroadcast(c, 61, new Intent(c, BreathWidget.class).setAction(REST), FLAGS));
    }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("widget_state", Context.MODE_PRIVATE);
    }

    static void save(Context c, String name, String title, int day, int totalDays, int cycle, int activeDays, String accent, int look) {
        if (!WidgetState.valid(name, title, day, totalDays, cycle, activeDays, accent, look)) return;
        SharedPreferences.Editor edit = prefs(c).edit().clear();
        if (!name.isEmpty()) edit.putString("name", name).putString("title", title).putInt("day", day)
                .putInt("cycle", cycle).putInt("active", activeDays).putString("accent", accent).putInt("look", look);
        edit.apply();
        refresh(c);
    }

    private static void update(Context c, AppWidgetManager m, int id, boolean breathing) {
        Bundle o = m.getAppWidgetOptions(id);
        RemoteViews upright = card(c, o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH),
                o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT), breathing);
        RemoteViews sideways = card(c, o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH),
                o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT), breathing);
        m.updateAppWidget(id, new RemoteViews(sideways, upright));
    }

    static RemoteViews card(Context c, int width, int height, boolean breathing) {
        SharedPreferences saved = prefs(c);
        int hour = LocalTime.now().getHour(), slot = WidgetState.slot(hour), kind = WidgetState.kind(width, height);
        int who = WidgetState.indexOf(saved.getString("name", ""));
        boolean known = who >= 0;
        boolean light = known ? WidgetState.light(saved.getInt("look", 0), hour)
                : (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) != Configuration.UI_MODE_NIGHT_YES;
        int day = saved.getInt("day", 1), cycle = saved.getInt("cycle", 1), active = saved.getInt("active", 0);
        int accent = Color.parseColor(saved.getString("accent", "#ffbf68"));
        int ink = light ? 0xff16202e : 0xfffff2d8, soft = light ? 0xff344453 : 0xffccd5dd, gold = light ? 0xff81420f : 0xfff2c584;

        String heading = known ? "Day " + day + " · " + WidgetState.NAMES[who] : Reminders.LABELS[slot];
        String under = known && active > 0 ? WidgetState.days(active) : known ? "Your breath is ready" : "Tap for one breath";
        RemoteViews v = new RemoteViews(c.getPackageName(), LAYOUTS[kind]);
        if (width <= 0 || height <= 0) { width = 320; height = 140; }
        v.setImageViewBitmap(R.id.scene, scene(c, light, width, height));

        // The orb and the words are the only parts that move, so only they are replaced.
        RemoteViews orb = new RemoteViews(c.getPackageName(), breathing ? R.layout.widget_orb_breath : R.layout.widget_orb);
        orb.setImageViewBitmap(R.id.orb, orb(c, who, known ? day : 0, accent, light));
        v.removeAllViews(R.id.orb_place);
        v.addView(R.id.orb_place, orb);
        RemoteViews words = new RemoteViews(c.getPackageName(), breathing ? R.layout.widget_words_breath : R.layout.widget_words);
        words.setTextViewText(R.id.title, heading);
        words.setTextViewText(R.id.line, under);
        words.setTextColor(R.id.title, ink);
        words.setTextColor(R.id.line, soft);
        if (breathing) {
            words.setTextColor(R.id.breathe_in, ink);
            words.setTextColor(R.id.breathe_out, ink);
        }
        v.removeAllViews(R.id.words_place);
        v.addView(R.id.words_place, words);
        v.setViewVisibility(R.id.words_place, kind == WidgetState.SMALL && width < 190 ? View.GONE : View.VISIBLE);

        v.setOnClickPendingIntent(R.id.card, Reminders.open(c, known ? 0 : slot));
        v.setContentDescription(R.id.orb_place, "Take one slow breath here");
        v.setOnClickPendingIntent(R.id.orb_place, still(c) ? Reminders.open(c, 1)
                : PendingIntent.getBroadcast(c, 60, new Intent(c, BreathWidget.class).setAction(ONE_BREATH), FLAGS));
        v.setOnClickPendingIntent(R.id.go, Reminders.beginning(c, known ? 0 : 1));
        v.setContentDescription(R.id.go, known ? "Begin today’s breath" : "Begin one calm minute");
        if (kind == WidgetState.SMALL) return v;

        v.setTextViewText(R.id.badge, known ? "Cycle " + cycle : c.getString(R.string.widget_title));
        v.setTextColor(R.id.badge, gold);
        if (kind == WidgetState.TALL) {
            v.setTextViewText(R.id.prompt, known ? saved.getString("title", "") : Reminders.MESSAGES[slot]);
            v.setTextColor(R.id.prompt, ink);
            v.setTextViewText(R.id.hint, "Tap the light for one slow breath");
            v.setTextColor(R.id.hint, soft);
        }
        for (int i = 0; i < (kind == WidgetState.TALL ? IDS.length : 3); i++) {
            Intent in = new Intent(c, MainActivity.class);
            in.setData(Uri.parse("pranatma://preset/" + PRESETS[i]));
            in.putExtra("preset", PRESETS[i]);
            in.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            pill(v, IDS[i], light, PendingIntent.getActivity(c, PRESETS[i], in, FLAGS));
        }
        pill(v, R.id.b3, light, Reminders.beginning(c, 1));
        return v;
    }

    private static void pill(RemoteViews v, int id, boolean light, PendingIntent tap) {
        v.setInt(id, "setBackgroundResource", light ? R.drawable.widget_pill_light : R.drawable.widget_pill);
        v.setTextColor(id, light ? 0xff5f300a : 0xfff6dfbd);
        v.setOnClickPendingIntent(id, tap);
    }

    /** People who turned animations off get the quiet minute instead of a card that cannot move. */
    private static boolean still(Context c) {
        return Settings.Global.getFloat(c.getContentResolver(), Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f;
    }

    /** The same sky as the app itself, at a quarter of its size. */
    private static Bitmap sky(Context c, boolean light) {
        BitmapFactory.Options small = new BitmapFactory.Options();
        small.inSampleSize = 4;
        try (InputStream input = c.getAssets().open(light ? "dawn.webp" : "dusk.webp")) {
            return BitmapFactory.decodeStream(input, null, small);
        } catch (IOException missing) { return null; }
    }

    /** The landscape fills the card behind a veil that keeps every word readable. */
    private static Bitmap scene(Context c, boolean light, int width, int height) {
        float scale = Math.min(1.6f, 560f / Math.max(width, height));
        int w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
        Bitmap card = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(card);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        float round = c.getResources().getDimension(R.dimen.widget_radius) / c.getResources().getDisplayMetrics().density * scale;
        RectF all = new RectF(0, 0, w, h);
        int veil = light ? 0xfffff8ea : 0xff090f19;
        paint.setColor(veil);
        canvas.drawRoundRect(all, round, round, paint);
        Bitmap picture = sky(c, light);
        if (picture != null) {
            BitmapShader art = new BitmapShader(picture, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP);
            float fill = Math.max(w / (float) picture.getWidth(), h / (float) picture.getHeight());
            Matrix fit = new Matrix();
            fit.setScale(fill, fill);
            fit.postTranslate((w - picture.getWidth() * fill) / 2, (h - picture.getHeight() * fill) / 2);
            art.setLocalMatrix(fit);
            paint.setShader(art);
            canvas.drawRoundRect(all, round, round, paint);
        }
        int bare = veil & 0xffffff;
        paint.setShader(new LinearGradient(0, 0, w, 0, new int[]{bare | 0x90000000, bare | 0x30000000}, null, Shader.TileMode.CLAMP));
        canvas.drawRoundRect(all, round, round, paint);
        paint.setShader(new LinearGradient(0, 0, 0, h, new int[]{bare, bare | 0x78000000}, null, Shader.TileMode.CLAMP));
        canvas.drawRoundRect(all, round, round, paint);
        return card;
    }

    /** The character inside a ring of 21 days. The days behind are lit and today is the bright bead. */
    private static Bitmap orb(Context c, int who, int day, int accent, boolean light) {
        int side = 216;
        Bitmap out = Bitmap.createBitmap(side, side, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(out);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        Bitmap art = BitmapFactory.decodeResource(c.getResources(), who < 0 ? R.drawable.orb_ember : ORBS[who]);
        float inset = day > 0 ? 17 : 0;
        if (art != null) canvas.drawBitmap(art, null, new RectF(inset, inset, side - inset, side - inset), paint);
        if (day <= 0) return out;
        RectF ring = new RectF(8, 8, side - 8, side - 8);
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeCap(Paint.Cap.ROUND);
        paint.setStrokeWidth(5.5f);
        for (int i = 0; i < 21; i++) {
            paint.setColor(i < day - 1 ? (light ? 0xffb0641c : accent) : light ? 0x3381420f : 0x33ffe7c0);
            canvas.drawArc(ring, -90 + i * 360f / 21 + 4.4f, 360f / 21 - 8.8f, false, paint);
        }
        double at = Math.toRadians(-90 + (day - .5) * 360 / 21);
        float r = ring.width() / 2, x = side / 2f + r * (float) Math.cos(at), y = side / 2f + r * (float) Math.sin(at);
        paint.setStyle(Paint.Style.FILL);
        paint.setColor(light ? 0xff81420f : 0xfffff2d8);
        canvas.drawCircle(x, y, 7.5f, paint);
        return out;
    }
}
