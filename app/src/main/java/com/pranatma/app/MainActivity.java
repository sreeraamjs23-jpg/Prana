package com.pranatma.app;
import android.app.Activity;
import android.net.Uri;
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
    private FrameLayout frame;
    private boolean recovering;
    private boolean foreground;
    private static final long START_TIMEOUT_MS = 8000;
    private CountDownTimer minute;
    private android.widget.TextView launchCover;
    private final Runnable startTimeout = () -> {
        if (launchCover == null || w == null || !foreground || isFinishing() || isDestroyed()) return;
        WebView stalled = w;
        w = null;
        frame.removeView(stalled);
        stalled.destroy();
        showRecovery();
    };
    private int pendingChoices;
    private static final int SAVE_CARD = 61;
    private Uri pendingCard;

    private void cardError() {
        runOnUiThread(() -> android.widget.Toast.makeText(this,
                "Couldn’t export the image. Try Copy Invite Link.", android.widget.Toast.LENGTH_LONG).show());
    }

    @SuppressWarnings("deprecation")
    private void presentCard(Uri card, String text, boolean save) {
        if (isFinishing() || isDestroyed()) return;
        try {
            if (save) {
                pendingCard = card;
                startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("image/png")
                    .addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE, "Prāṇātma.png"), SAVE_CARD);
            } else {
                Intent send = new Intent(Intent.ACTION_SEND).setType("image/png")
                    .putExtra(Intent.EXTRA_STREAM, card).putExtra(Intent.EXTRA_TEXT, text)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                send.setClipData(android.content.ClipData.newUri(getContentResolver(), "Prāṇātma", card));
                startActivity(Intent.createChooser(send, "Share Prāṇātma"));
            }
        } catch (RuntimeException e) { cardError(); }
    }

    @SuppressWarnings("deprecation")
    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != SAVE_CARD) return;
        Uri source = pendingCard;
        pendingCard = null;
        if (result != RESULT_OK || data == null || data.getData() == null) return;
        Uri target = data.getData();
        // The answering app chooses this address. A file path could point at our own storage.
        if (source == null || !"content".equals(target.getScheme())) { cardError(); return; }
        new Thread(() -> {
            try (java.io.InputStream input = getContentResolver().openInputStream(source);
                 java.io.OutputStream output = getContentResolver().openOutputStream(target)) {
                if (input == null || output == null) throw new java.io.IOException();
                byte[] buffer = new byte[16384];
                for (int n; (n = input.read(buffer)) != -1;) output.write(buffer, 0, n);
            } catch (java.io.IOException | RuntimeException e) { cardError(); }
        }).start();
    }

    class Bridge {
        @JavascriptInterface public void exportCard(String data, String text, boolean save) {
            String prefix = "data:image/png;base64,";
            if (data == null || text == null || text.length() > 512 || data.length() > 6000000
                    || !data.startsWith(prefix + "iVBORw0KGgo")) { cardError(); return; }
            try {
                byte[] png = android.util.Base64.decode(data.substring(prefix.length()), android.util.Base64.DEFAULT);
                Uri card = CardProvider.store(MainActivity.this, png);
                runOnUiThread(() -> presentCard(card, text, save));
            } catch (java.io.IOException | RuntimeException e) { cardError(); }
        }
        @JavascriptInterface public void clearCards() {
            CardProvider.sweep(MainActivity.this, true);
        }
        @JavascriptInterface public boolean soundAllowed() {
            android.media.AudioManager audio = getSystemService(android.media.AudioManager.class);
            return audio != null && audio.getRingerMode() == android.media.AudioManager.RINGER_MODE_NORMAL
                    && audio.getStreamVolume(android.media.AudioManager.STREAM_MUSIC) > 0;
        }
        @JavascriptInterface public int reminderMinute(int slot) {
            return Reminders.minute(MainActivity.this, slot);
        }
        @JavascriptInterface public void setTimes(int morning, int midday, int evening) {
            Reminders.times(MainActivity.this, morning, midday, evening);
        }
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
                        hint("Long press Home and choose Widgets, then Prāṇātma.");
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

        /** Plays one named pattern. Returns false when this phone cannot vibrate. */
        @JavascriptInterface public boolean pulse(String name) {
            if ("stop".equals(name)) {
                stopVibration();
                return true;
            }
            try {
                Vibrator v = vibrator();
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
    }
    @SuppressWarnings("deprecation")
    private Vibrator vibrator() {
        if (Build.VERSION.SDK_INT >= 31) {
            VibratorManager manager = getSystemService(VibratorManager.class);
            return manager == null ? null : manager.getDefaultVibrator();
        }
        return getSystemService(Vibrator.class);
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
    private void stopVibration() {
        try {
            Vibrator v = vibrator();
            if (v != null) v.cancel();
        } catch (RuntimeException ignored) {
            // Nothing to stop.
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
        getWindow().setStatusBarColor(Color.parseColor("#07090F"));
        getWindow().setNavigationBarColor(Color.parseColor("#07090F"));
        // Leave room for the status and navigation bars on edge-to-edge Android.
        frame = new FrameLayout(this);
        frame.setBackgroundColor(Color.parseColor("#07090F"));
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
        attachPlayer(getIntent());
    }
    private void attachPlayer(Intent intent) {
        try {
            w = new WebView(this);
        } catch (RuntimeException unavailable) {
            showRecovery();
            return;
        }
        if (recovering) w.setLayerType(android.view.View.LAYER_TYPE_SOFTWARE, null);
        w.setBackgroundColor(Color.parseColor("#07090F"));
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        // Android packaged assets are available even with filesystem access disabled.
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        w.addJavascriptInterface(new Bridge(), "Android");
        w.setWebViewClient(new WebViewClient() {
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                if (view != w) return true;
                dismissCover();
                w = null;
                frame.removeView(view);
                view.destroy();
                if (isFinishing() || isDestroyed()) return true;
                // Never replay a widget intent or resume a timed hold after a crash.
                if (!recovering) {
                    recovering = true;
                    frame.post(() -> {
                        if (!isFinishing() && !isDestroyed() && w == null) {
                            attachPlayer(null);
                            hint("Practice interrupted. Breathe naturally. Simple guide enabled.");
                        }
                    });
                } else {
                    showRecovery();
                }
                return true;
            }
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
        frame.addView(w);
        launchCover = new android.widget.TextView(this);
        android.widget.TextView title = launchCover;
        title.setText(R.string.widget_title);
        title.setGravity(android.view.Gravity.CENTER);
        title.setTextSize(28);
        title.setTextColor(0xffffdfa0);
        title.setTypeface(android.graphics.Typeface.SERIF);
        title.setBackgroundColor(0xff07090f);
        title.setClickable(true);
        frame.addView(title);
        if (foreground) watchStart(w);
        load(intent);
        w.post(this::registerShortcuts);
    }

    // A visible HTML shell does not guarantee that the player has bound its buttons.
    // Check the script independently of onPageFinished, which waits for optional images.
    private void watchStart(WebView view) {
        frame.removeCallbacks(startTimeout);
        frame.postDelayed(startTimeout, START_TIMEOUT_MS);
        checkPlayer(view);
    }
    private void checkPlayer(WebView view) {
        if (view != w || launchCover == null || !foreground || isDestroyed()) return;
        view.evaluateJavascript("window.pranatmaReady === true", result -> {
            if (view != w || launchCover == null || !foreground || isDestroyed()) return;
            if (!"true".equals(result)) {
                frame.postDelayed(() -> checkPlayer(view), 150);
                return;
            }
            view.postVisualStateCallback(1, new WebView.VisualStateCallback() {
                @Override public void onComplete(long requestId) {
                    if (view == w && !isDestroyed()) dismissCover();
                }
            });
        });
    }
    private void dismissCover() {
        frame.removeCallbacks(startTimeout);
        if (launchCover != null) frame.removeView(launchCover);
        launchCover = null;
    }

    // This screen must work even if the WebView provider cannot be created.
    private void showRecovery() {
        dismissCover();
        android.view.View panel = getLayoutInflater().inflate(R.layout.recovery, frame, false);
        frame.addView(panel);
        android.widget.Button start = panel.findViewById(R.id.quiet_minute);
        start.setOnClickListener(v -> {
            if (minute != null) {
                stopMinute();
                return;
            }
            minute = new CountDownTimer(60000, 1000) {
                @Override public void onTick(long left) {
                    start.setText(getString(R.string.stop_minute, (left + 999) / 1000));
                }
                @Override public void onFinish() {
                    stopMinute();
                    hint(getString(R.string.minute_done));
                }
            };
            minute.start();
        });
        panel.findViewById(R.id.retry_player).setOnClickListener(v -> {
            stopMinute();
            frame.removeView(panel);
            recovering = true;
            attachPlayer(null);
        });
    }
    private void stopMinute() {
        if (minute == null) return;
        minute.cancel();
        minute = null;
        android.widget.Button start = frame.findViewById(R.id.quiet_minute);
        if (start != null) start.setText(R.string.start_minute);
    }
    @Override protected void onPause() {
        foreground = false;
        frame.removeCallbacks(startTimeout);
        stopVibration();
        stopMinute();
        if (w != null) {
            w.evaluateJavascript("window.pausePractice && window.pausePractice()", null);
            w.onPause();
        }
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        foreground = true;
        if (w == null) return;
        w.onResume();
        if (launchCover != null) watchStart(w);
        w.evaluateJavascript("window.refreshWidget && window.refreshWidget()", null);
    }
    // API 26–32 need the old callback. API 33+ uses the registered dispatcher above.
    @android.annotation.SuppressLint("GestureBackNavigation")
    @Override public void onBackPressed() {
        if (Build.VERSION.SDK_INT < 33) handleBack();
        else super.onBackPressed();
    }
    private void handleBack() {
        if (w == null || launchCover != null) { finish(); return; }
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
        String value;
        try {
            value = intent == null ? null : intent.getStringExtra("section");
        } catch (RuntimeException unreadable) { return null; }
        for (String name : SECTIONS) if (name.equals(value)) return name;
        for (String name : Reminders.ROUTES) if (name.equals(value)) return name;
        return null;
    }

    // Any app can open this activity, and unknown parcelled extras throw when read.
    private static int preset(Intent i) {
        try {
            return i == null ? -1 : i.getIntExtra("preset", -1);
        } catch (RuntimeException unreadable) { return -1; }
    }

    void load(Intent i) {
        int p = preset(i);
        String name = section(i);
        if ("minute".equals(name) || "lights-low".equals(name)) name = "practice=" + name;
        String fragment = name != null ? "#" + name : (p >= 0 && p < 6 ? "#preset=" + p : "");
        w.loadUrl("file:///android_asset/index.html?t=" + System.nanoTime() + (recovering ? "&recovery=1" : "") + fragment);
    }
    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        if (w == null) return;
        // Reopening the app must not reload the player or discard a paused practice.
        int p = preset(i);
        String name = section(i);
        if (name != null) {
            w.evaluateJavascript("window.openSection && window.openSection('" + name + "')", null);
        } else if (p >= 0 && p < 6) {
            w.evaluateJavascript("window.openPreset && window.openPreset(" + p + ")", null);
        }
    }
}
