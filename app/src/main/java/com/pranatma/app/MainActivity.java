package com.pranatma.app;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.Color;
import android.graphics.drawable.Icon;
import android.widget.FrameLayout;
import java.util.ArrayList;
import java.util.List;
import android.os.*;
import android.view.WindowManager;
import android.webkit.*;
import android.view.WindowInsets;
import android.window.OnBackInvokedDispatcher;

public class MainActivity extends Activity {
    WebView w;
    private int pendingChoices;
    class Bridge {
        @JavascriptInterface public int routine() {
            android.appwidget.AppWidgetManager widgets = android.appwidget.AppWidgetManager.getInstance(MainActivity.this);
            int state = Reminders.choices(MainActivity.this);
            if (widgets.isRequestPinAppWidgetSupported()) state |= 8;
            if (widgets.getAppWidgetIds(new android.content.ComponentName(MainActivity.this, BreathWidget.class)).length > 0) state |= 16;
            if ((state & 7) != 0 && !getSystemService(android.app.NotificationManager.class).areNotificationsEnabled()) state |= 32;
            return state;
        }
        @JavascriptInterface public void chooseRoutine(int choice) {
            if (choice < -1 || choice > 7) return;
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed()) return;
                if (choice == -1) {
                    try {
                        android.appwidget.AppWidgetManager.getInstance(MainActivity.this).requestPinAppWidget(
                            new android.content.ComponentName(MainActivity.this, BreathWidget.class), null, null);
                    } catch (IllegalStateException | SecurityException ignored) {
                        hint("Long press Home and choose Widgets, then Pranatma.");
                    }
                } else if (choice != 0 && Build.VERSION.SDK_INT >= 33 &&
                        checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    pendingChoices = choice;
                    requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, 71);
                } else {
                    Reminders.configure(MainActivity.this, choice);
                    if (choice != 0 && !getSystemService(android.app.NotificationManager.class).areNotificationsEnabled())
                        hint("Reminders are blocked in Android notification settings.");
                }
            });
        }

        @JavascriptInterface public void pulse(String name) {
            if (name == null || !name.matches("(single|double)(-soft|-strong)?")) return;
            boolean soft = name.endsWith("-soft"), strong = name.endsWith("-strong");
            int amplitude = soft ? 55 : strong ? 255 : VibrationEffect.DEFAULT_AMPLITUDE;
            name = name.split("-")[0];
            long[] timings;
            if ("single".equals(name)) timings = new long[]{0, 28};
            else if ("double".equals(name)) timings = new long[]{0, 22, 60, 22};
            else return;
            Vibrator v = getSystemService(Vibrator.class);
            try {
                if (v != null && v.hasVibrator()) {
                    int[] levels = new int[timings.length];
                    for (int k = 1; k < timings.length; k += 2) {
                        levels[k] = amplitude;
                        timings[k] = soft ? timings[k] / 2 : strong ? timings[k] * 2 : timings[k];
                    }
                    v.vibrate(VibrationEffect.createWaveform(timings, levels, -1));
                }
            } catch (SecurityException ignored) {
                // A disabled optional capability must not stop the session.
            }
        }
    }
    private void hint(String message) {
        android.widget.Toast.makeText(this, message, android.widget.Toast.LENGTH_LONG).show();
    }
    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code != 71) return;
        boolean allowed = results.length > 0 && results[0] == android.content.pm.PackageManager.PERMISSION_GRANTED;
        Reminders.configure(this, allowed ? pendingChoices : 0);
        pendingChoices = 0;
        if (!allowed) hint("Reminders are off. You can enable them later in Settings.");
    }
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setStatusBarColor(Color.parseColor("#09121D"));
        getWindow().setNavigationBarColor(Color.parseColor("#09121D"));
        w = new WebView(this);
        w.setBackgroundColor(Color.parseColor("#09121D"));
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        // Android packaged assets are available even with filesystem access disabled.
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        w.addJavascriptInterface(new Bridge(), "Android");
        w.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (request.isForMainFrame() && request.hasGesture()
                        && "https://pranatma.com/privacy/".equals(request.getUrl().toString())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl()));
                    } catch (android.content.ActivityNotFoundException | SecurityException ignored) {
                        android.widget.Toast.makeText(MainActivity.this, "Open pranatma.com/privacy/ in your browser",
                                android.widget.Toast.LENGTH_LONG).show();
                    }
                }
                return true; // Never expose the vibration bridge to other pages.
            }
        });
        // Leave room for the status and navigation bars on edge-to-edge Android.
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(Color.parseColor("#09121D"));
        frame.addView(w);
        if (Build.VERSION.SDK_INT >= 35) {
            frame.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                frame.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
        setContentView(frame);
        load(getIntent());
        w.post(this::registerShortcuts);
    }
    @Override protected void onPause() {
        w.evaluateJavascript("window.pausePractice && window.pausePractice()", null);
        w.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        w.onResume();
        w.evaluateJavascript("window.refreshWidget && window.refreshWidget()", null);
    }
    // API 26–32 need the old callback. API 33+ uses the registered dispatcher above.
    @android.annotation.SuppressLint("GestureBackNavigation")
    @Override public void onBackPressed() {
        if (Build.VERSION.SDK_INT < 33) handleBack();
        else super.onBackPressed();
    }
    private void handleBack() {
        w.evaluateJavascript("window.handleBack && window.handleBack()", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }
    private static final String[] SECTIONS = {"path", "studio", "explore"};
    private void registerShortcuts() {
        ShortcutManager manager = getSystemService(ShortcutManager.class);
        if (manager == null || isFinishing() || isDestroyed()) return;
        try {
            if (manager.getDynamicShortcuts().size() == SECTIONS.length || manager.isRateLimitingActive()) return;
            int[] labels = {R.string.my_path, R.string.studio, R.string.explore};
            List<ShortcutInfo> items = new ArrayList<>();
            for (int i = 0; i < Math.min(SECTIONS.length, manager.getMaxShortcutCountPerActivity()); i++) {
                Intent intent = new Intent(this, MainActivity.class)
                        .setAction(Intent.ACTION_VIEW)
                        .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP)
                        .putExtra("section", SECTIONS[i]);
                items.add(new ShortcutInfo.Builder(this, SECTIONS[i])
                        .setShortLabel(getString(labels[i]))
                        .setIcon(Icon.createWithResource(this, R.mipmap.ic_launcher))
                        .setRank(i).setIntent(intent).build());
            }
            manager.setDynamicShortcuts(items);
        } catch (IllegalStateException | SecurityException ignored) {
            // Work profiles and locked launchers may disable shortcuts.
        }
    }

    // Return only known constants. Never interpolate external intent text into JavaScript.
    private String section(Intent intent) {
        String value = intent == null ? null : intent.getStringExtra("section");
        for (String name : SECTIONS) if (name.equals(value)) return name;
        for (String name : Reminders.ROUTES) if (name.equals(value)) return name;
        return null;
    }

    void load(Intent i) {
        int p = i == null ? -1 : i.getIntExtra("preset", -1);
        String name = section(i);
        if ("minute".equals(name) || "lights-low".equals(name)) name = "practice=" + name;
        String fragment = name != null ? "#" + name : (p >= 0 && p < 6 ? "#preset=" + p : "");
        w.loadUrl("file:///android_asset/index.html?t=" + System.nanoTime() + fragment);
    }
    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        // Reopening the app must not reload the player or discard a paused practice.
        int p = i == null ? -1 : i.getIntExtra("preset", -1);
        String name = section(i);
        if (name != null) {
            w.evaluateJavascript("window.openSection && window.openSection('" + name + "')", null);
        } else if (p >= 0 && p < 6) {
            w.evaluateJavascript("window.openPreset && window.openPreset(" + p + ")", null);
        }
    }
}
