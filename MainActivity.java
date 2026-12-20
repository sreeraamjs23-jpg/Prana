package com.pranatma.app;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.*;
import android.view.WindowManager;
import android.webkit.*;
import android.view.WindowInsets;
import org.json.JSONArray;

public class MainActivity extends Activity {
    WebView w;
    class Bridge {
        @JavascriptInterface public void vibrate(String p) {
            try {
                JSONArray a = new JSONArray(p);
                long[] t = new long[a.length() + 1];
                for (int i = 0; i < a.length(); i++) t[i + 1] = (long) a.getDouble(i);
                Vibrator v = getSystemService(Vibrator.class);
                if (v != null) v.vibrate(VibrationEffect.createWaveform(t, -1));
            } catch (Exception e) {}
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
    @Override public void onBackPressed() {
        w.evaluateJavascript("window.handleBack && window.handleBack()", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }
    void load(Intent i) {
        int p = i == null ? -1 : i.getIntExtra("preset", -1);
        w.loadUrl("file:///android_asset/index.html?t=" + System.nanoTime() + (p >= 0 ? "#preset=" + p : ""));
    }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); load(i); }
}
