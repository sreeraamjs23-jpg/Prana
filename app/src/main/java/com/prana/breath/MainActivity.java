package com.prana.breath;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.*;
import android.view.WindowManager;
import android.webkit.*;
import android.view.WindowInsets;
import android.window.OnBackInvokedDispatcher;

public class MainActivity extends Activity {
    WebView w;
    class Bridge {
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
                return true; // Never expose the vibration bridge to other pages.
            }
        });
        // Leave room for the status and navigation bars on edge-to-edge Android.
        if (Build.VERSION.SDK_INT >= 35) {
            w.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
        }
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
        setContentView(w);
        load(getIntent());
    }
    @Override protected void onPause() {
        w.evaluateJavascript("window.pausePractice && window.pausePractice()", null);
        w.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        w.onResume();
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
    void load(Intent i) {
        int p = i == null ? -1 : i.getIntExtra("preset", -1);
        w.loadUrl("file:///android_asset/index.html?t=" + System.nanoTime() + (p >= 0 && p < 6 ? "#preset=" + p : ""));
    }
    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        // Reopening the app must not reload the player or discard a paused practice.
        int p = i == null ? -1 : i.getIntExtra("preset", -1);
        if (p >= 0 && p < 6) {
            w.evaluateJavascript("window.openPreset && window.openPreset(" + p + ")", null);
        }
    }
}
