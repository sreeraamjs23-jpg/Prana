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
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.window.OnBackInvokedDispatcher;

public class MainActivity extends Activity {
    WebView w;
    private FrameLayout frame;
    private boolean recovering;
    private boolean foreground;
    /** The only pages the app may hand to another app: its privacy page and single YouTube videos. */
    private static final String OUTSIDE = "https://pranatma\\.com/privacy/|https://www\\.youtube\\.com/watch\\?v=[A-Za-z0-9_-]{11}";
    private static final long START_TIMEOUT_MS = 8000;
    private CountDownTimer minute;
    private android.view.View launchCover;
    private final Runnable startTimeout = () -> {
        if (launchCover == null || w == null || !foreground || isFinishing() || isDestroyed()) return;
        WebView stalled = w;
        w = null;
        frame.removeView(stalled);
        stalled.destroy();
        showRecovery();
    };
    private int[] safe = new int[4];
    private boolean dayBars;
    private int pendingChoices;
    private static final int SAVE_CARD = 61;
    private Uri pendingCard;
    private static final int SAVE_HISTORY = 62;
    private byte[] pendingHistory;
    private static final int OPEN_COPY = 63;
    private volatile String openedCopy = "";
    private static final java.util.concurrent.ExecutorService keeper = java.util.concurrent.Executors.newSingleThreadExecutor();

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

    private void historyNote(String text) {
        runOnUiThread(() -> android.widget.Toast.makeText(this, text, android.widget.Toast.LENGTH_LONG).show());
    }
    @SuppressWarnings("deprecation")
    private void askWhereToSave(byte[] history, String name) {
        if (isFinishing() || isDestroyed()) return;
        try {
            pendingHistory = history;
            startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json")
                .addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE, name), SAVE_HISTORY);
        } catch (RuntimeException e) { pendingHistory = null; historyNote("Couldn’t save the file."); }
    }
    /** The history goes straight from memory to the place the person picked. No copy is kept. */
    private void writeHistory(Uri target) {
        byte[] history = pendingHistory;
        pendingHistory = null;
        if (target == null) return;
        if (history == null || !"content".equals(target.getScheme())) { historyNote("Couldn’t save the file. Please try again."); return; }
        new Thread(() -> {
            try (java.io.OutputStream output = getContentResolver().openOutputStream(target)) {
                if (output == null) throw new java.io.IOException();
                output.write(history);
                output.flush();
                historyNote("File saved.");
            } catch (java.io.IOException | RuntimeException e) { historyNote("Couldn’t save the file. Please try again."); }
        }).start();
    }

    /** The page asks for the text itself, so nothing from the file is ever run as code. */
    private void readCopy(Uri source) {
        if (source == null) return;
        new Thread(() -> {
            String text = "";
            if ("content".equals(source.getScheme())) {
                try (java.io.InputStream input = getContentResolver().openInputStream(source)) {
                    if (input != null) text = Kept.text(input);
                } catch (java.io.IOException | RuntimeException ignored) { /* The page says it could not be read. */ }
            }
            openedCopy = text;
            runOnUiThread(() -> { if (w != null) w.evaluateJavascript("window.copyReady && window.copyReady()", null); });
        }).start();
    }
    @SuppressWarnings("deprecation")
    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == SAVE_HISTORY) { writeHistory(result == RESULT_OK && data != null ? data.getData() : null); return; }
        if (code == OPEN_COPY) { readCopy(result == RESULT_OK && data != null ? data.getData() : null); return; }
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

    private Shop shop;
    private Shop counter() {
        if (shop == null) shop = new Shop(this, (owned, plan, price, yearPrice, note) -> {
            if (w != null) w.evaluateJavascript("window.shopNews && window.shopNews(" + owned + "," + org.json.JSONObject.quote(price) + "," + org.json.JSONObject.quote(note)
                + "," + org.json.JSONObject.quote(plan) + "," + org.json.JSONObject.quote(yearPrice) + ")", null);
        });
        return shop;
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
        /** An invite to breathe together, as plain words. The person picks who gets it. */
        @JavascriptInterface public void shareInvite(String text) {
            if (text == null || text.length() > 400) return;
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed()) return;
                try {
                    startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain")
                        .putExtra(Intent.EXTRA_TEXT, text), "Invite someone"));
                } catch (RuntimeException e) { historyNote("Couldn’t open sharing."); }
            });
        }
        @JavascriptInterface public void saveHistory(String json, boolean locked) {
            if (json == null || json.length() > 6000000 || !json.startsWith("{")) { historyNote("Couldn’t save the file."); return; }
            byte[] history = json.getBytes(java.nio.charset.StandardCharsets.UTF_8);
            runOnUiThread(() -> askWhereToSave(history, locked ? "pranatma-backup.json" : "pranatma-history.json"));
        }
        /** Progress as Android's backup will carry it. An empty copy replaces the one before it. */
        @JavascriptInterface public void keepProgress(String json) {
            java.io.File files = getFilesDir();
            keeper.execute(() -> Kept.write(files, json));
        }
        @JavascriptInterface public String keptProgress() {
            return Kept.read(getFilesDir());
        }
        /** Rescue copies stay on this phone. Only three names exist. */
        @JavascriptInterface public void keepRescue(String slot, String json) {
            java.io.File files = getFilesDir();
            keeper.execute(() -> Kept.keep(files, slot, json));
        }
        @JavascriptInterface public String rescue(String slot) {
            return Kept.rescue(getFilesDir(), slot);
        }
        /** The practice that is open now, so that closing the app cannot lose it. */
        @JavascriptInterface public void keepSession(String json) {
            java.io.File files = getFilesDir();
            // In line behind the rescue copy, so the note is never removed before its record is kept.
            keeper.execute(() -> Kept.open(files, json));
        }
        @JavascriptInterface public String openSession() {
            java.io.File files = getFilesDir();
            try {
                return keeper.submit(() -> Kept.opened(files)).get(2, java.util.concurrent.TimeUnit.SECONDS);
            } catch (java.util.concurrent.ExecutionException | java.util.concurrent.TimeoutException e) {
                return "";
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return "";
            }
        }
        @JavascriptInterface public void openCopy() {
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed()) return;
                try {
                    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*")
                        .addCategory(Intent.CATEGORY_OPENABLE), OPEN_COPY);
                } catch (RuntimeException e) { historyNote("Couldn’t open your files."); }
            });
        }
        /** Hands over the chosen file once, then forgets it. */
        @JavascriptInterface public String takeCopy() {
            String text = openedCopy;
            openedCopy = "";
            return text;
        }
        /** Opens a fresh player over the progress that was just brought back. */
        @JavascriptInterface public void restart() {
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed() || w == null) return;
                WebView old = w;
                w = null;
                frame.removeView(old);
                old.destroy();
                attachPlayer(null);
            });
        }
        @JavascriptInterface public void setThemeChrome(boolean light) {
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed()) return;
                dayBars = light;
                showBarIcons();
            });
        }
        /** The home screen card. WidgetState refuses anything outside its short list and bounds. */
        @JavascriptInterface public void updateWidgetState(String characterName, String practiceTitle, int day, int totalDays,
                int cycle, int activeDays, String accentHex, int look) {
            BreathWidget.save(getApplicationContext(), characterName, practiceTitle, day, totalDays, cycle, activeDays, accentHex, look);
        }
        @JavascriptInterface public void clearCards() {
            CardProvider.sweep(MainActivity.this, true);
        }
        /** Why the guide would be quiet now: "zero" media volume, a "silent" phone, or nothing. */
        @JavascriptInterface public String soundBlock() {
            android.media.AudioManager audio = getSystemService(android.media.AudioManager.class);
            if (audio == null || audio.getStreamVolume(android.media.AudioManager.STREAM_MUSIC) <= 0) return "zero";
            return SessionService.heard(audio, false) ? "" : "silent";
        }
        @JavascriptInterface public int reminderMinute(int slot) {
            return Reminders.minute(MainActivity.this, slot);
        }
        @JavascriptInterface public void setTimes(int morning, int midday, int evening) {
            Reminders.times(MainActivity.this, morning, midday, evening);
        }
        /** Which daily moment to mention, and how many days reminders should stay quiet. */
        @JavascriptInterface public void setReturn(int moment, int restDays) {
            Reminders.returning(MainActivity.this, moment, restDays);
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
            return Buzz.play(MainActivity.this, name);
        }
        /** Hands the running session to the service. An empty script means the session has ended. */
        @JavascriptInterface public boolean carry(String title, String cues, int elapsed, int length, int volume, boolean running, boolean aloud) {
            if (title == null || title.length() > 80 || cues == null || cues.length() > 4000000
                    || elapsed < 0 || length < 0 || volume < 0 || volume > 100) return false;
            Script script = cues.isEmpty() ? null : Script.parse(cues);
            if (script == null && !cues.isEmpty()) return false;
            return onMain(false, () -> {
                if (isDestroyed()) return false;
                if (script == null) {
                    SessionService.drop(MainActivity.this);
                    return true;
                }
                return SessionService.carry(MainActivity.this, title, script, elapsed, length, volume / 100f, running, aloud);
            });
        }
        /** "running", "paused", "done" or "none", then the elapsed milliseconds. */
        /** The answer is the last one Google Play gave. News of a change arrives through shopNews. */
        @JavascriptInterface public boolean shop(String action) {
            if (action != null && !"owned".equals(action)) runOnUiThread(() -> { if (!isDestroyed()) counter().act(action); });
            return getSharedPreferences("shop", MODE_PRIVATE).getBoolean("owned", false);
        }
        /** Which way Plus was bought: "life", "year", "both" or nothing. */
        @JavascriptInterface public String shopPlan() { return Shop.plan(getSharedPreferences("shop", MODE_PRIVATE)); }
        @JavascriptInterface public String carried() {
            return onMain("none 0", SessionService::report);
        }
    }
    /** Bridge calls arrive on another thread. The page waits a moment for the answer. */
    private <T> T onMain(T otherwise, java.util.concurrent.Callable<T> work) {
        java.util.concurrent.FutureTask<T> task = new java.util.concurrent.FutureTask<>(work);
        runOnUiThread(task);
        try {
            return task.get(2, java.util.concurrent.TimeUnit.SECONDS);
        } catch (java.util.concurrent.ExecutionException | java.util.concurrent.TimeoutException e) {
            return otherwise;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return otherwise;
        }
    }
    private void stopVibration() {
        try {
            Vibrator v = Buzz.vibrator(this);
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
        frame = new FrameLayout(this);
        frame.setBackgroundColor(Color.parseColor("#07090F"));
        drawBehindBars();
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
        setContentView(frame);
        showBarIcons();
        SessionService.listen(() -> {
            if (w != null) w.evaluateJavascript("window.syncSession && window.syncSession()", null);
        });
        attachPlayer(getIntent());
    }

    /** The landscape fills the whole screen. The page and native panels keep their controls inside the safe area. */
    @SuppressWarnings("deprecation")
    private void drawBehindBars() {
        android.view.Window window = getWindow();
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams layout = window.getAttributes();
            layout.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30
                ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(layout);
        }
        if (Build.VERSION.SDK_INT >= 29) {
            window.setStatusBarContrastEnforced(false);
            window.setNavigationBarContrastEnforced(false);
        }
        if (Build.VERSION.SDK_INT >= 30) window.setDecorFitsSystemWindows(false);
        frame.setOnApplyWindowInsetsListener((view, insets) -> {
            int keyboard;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(
                    WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                keyboard = insets.getInsets(WindowInsets.Type.ime()).bottom;
                safe = new int[]{bars.top, bars.right, bars.bottom, bars.left};
            } else {
                int bottom = insets.getSystemWindowInsetBottom(), bar = insets.getStableInsetBottom();
                keyboard = bottom > bar ? bottom : 0;
                safe = new int[]{insets.getSystemWindowInsetTop(), insets.getSystemWindowInsetRight(),
                    Math.min(bottom, bar), insets.getSystemWindowInsetLeft()};
                if (Build.VERSION.SDK_INT >= 28 && insets.getDisplayCutout() != null) {
                    android.view.DisplayCutout cutout = insets.getDisplayCutout();
                    safe = new int[]{Math.max(safe[0], cutout.getSafeInsetTop()), Math.max(safe[1], cutout.getSafeInsetRight()),
                        Math.max(safe[2], cutout.getSafeInsetBottom()), Math.max(safe[3], cutout.getSafeInsetLeft())};
                }
            }
            if (keyboard > 0) safe[2] = 0; // The keyboard already covers the navigation bar.
            frame.setPadding(0, 0, 0, keyboard);
            sendInsets();
            return Build.VERSION.SDK_INT >= 30 ? WindowInsets.CONSUMED : insets.consumeSystemWindowInsets();
        });
    }
    private void sendInsets() {
        View panel = frame.findViewById(R.id.recovery);
        if (panel != null) panel.setPadding(safe[3], safe[0], safe[1], safe[2]);
        if (w == null) return;
        float density = getResources().getDisplayMetrics().density;
        StringBuilder sizes = new StringBuilder();
        for (int px : safe) sizes.append(sizes.length() == 0 ? "" : ",").append(px / density);
        w.evaluateJavascript("window.setInsets && window.setInsets(" + sizes + ")", null);
    }
    /** Dark icons over the day landscape. Light icons over dusk, the launch cover and the recovery screen. */
    @SuppressWarnings("deprecation")
    private void showBarIcons() {
        boolean dark = dayBars && w != null && launchCover == null;
        View decor = getWindow().getDecorView();
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController bars = decor.getWindowInsetsController();
            int icons = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if (bars != null) bars.setSystemBarsAppearance(dark ? icons : 0, icons);
        } else {
            decor.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | (dark ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0));
        }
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
                SessionService.drop(MainActivity.this);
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
                        && request.getUrl().toString().matches(OUTSIDE)) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl()));
                    } catch (android.content.ActivityNotFoundException | SecurityException ignored) {
                        android.widget.Toast.makeText(MainActivity.this, "Open " + request.getUrl().getHost() + " in your browser",
                                android.widget.Toast.LENGTH_LONG).show();
                    }
                }
                return true; // Never expose the vibration bridge to other pages.
            }
        });
        frame.addView(w);
        // The same lotus, in the same place, as the picture Android shows before the app exists.
        launchCover = new android.view.View(this);
        launchCover.setBackgroundResource(R.drawable.launch);
        launchCover.setClickable(true);
        frame.addView(launchCover);
        dayBars = false;
        showBarIcons();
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
            sendInsets();
            view.postVisualStateCallback(1, new WebView.VisualStateCallback() {
                @Override public void onComplete(long requestId) {
                    if (view == w && !isDestroyed()) unveil();
                }
            });
        });
    }
    // The still lotus melts away as the page's own opening begins, so there is no cut between them.
    private void unveil() {
        android.view.View cover = launchCover;
        if (cover == null) return;
        frame.removeCallbacks(startTimeout);
        launchCover = null;
        showBarIcons();
        w.evaluateJavascript("window.unveil && window.unveil()", null);
        cover.setClickable(false);
        cover.animate().alpha(0f).setDuration(450).withEndAction(() -> frame.removeView(cover));
    }
    private void dismissCover() {
        frame.removeCallbacks(startTimeout);
        if (launchCover != null) frame.removeView(launchCover);
        launchCover = null;
        showBarIcons();
    }

    // This screen must work even if the WebView provider cannot be created.
    private void showRecovery() {
        dismissCover();
        android.view.View panel = getLayoutInflater().inflate(R.layout.recovery, frame, false);
        frame.addView(panel);
        sendInsets();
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
        SessionService.away(this, true);
        if (w != null) {
            // The page stops its own cues here. The service carries a running session on.
            w.evaluateJavascript("window.pausePractice && window.pausePractice(true)", null);
            w.onPause();
        }
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        foreground = true;
        SessionService.away(this, false);
        // A slow payment may have arrived since the last visit, or a confirmation may still be owed.
        counter().act("check");
        if (w == null) return;
        w.onResume();
        if (launchCover != null) watchStart(w);
        w.evaluateJavascript("window.refreshWidget && window.refreshWidget()", null);
        w.evaluateJavascript("window.syncSession && window.syncSession(true)", null);
    }
    @Override protected void onDestroy() {
        if (shop != null) shop.close();
        SessionService.listen(null);
        SessionService.drop(this);
        super.onDestroy();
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
            int[] labels = {R.string.my_path, R.string.studio, R.string.explore};
            // Shortcuts outlive an update, so a renamed section has to be written again.
            List<String> shown = new ArrayList<>();
            for (ShortcutInfo item : manager.getDynamicShortcuts()) shown.add(String.valueOf(item.getShortLabel()));
            boolean current = shown.size() == SECTIONS.length;
            for (int label : labels) current &= shown.contains(getString(label));
            if (current || manager.isRateLimitingActive()) return;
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
        for (String name : Reminders.BEGIN) if (name.equals(value)) return name;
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
        else if (name != null && name.startsWith("begin-")) name = name.replace('-', '=');
        String fragment = name != null ? "#" + name : (p >= 0 && p < 7 ? "#preset=" + p : "");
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
        } else if (p >= 0 && p < 7) {
            w.evaluateJavascript("window.openPreset && window.openPreset(" + p + ")", null);
        }
    }
}
