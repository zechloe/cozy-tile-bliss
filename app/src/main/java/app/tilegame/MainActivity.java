package app.tilegame;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.MediaStore;
import android.util.Log;
import android.view.DisplayCutout;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/** Shows the game full screen and gives it storage, photos, vibration and the back button. The game itself is in assets. */
public class MainActivity extends Activity {
    private static final String TAG = "TileGame", HOST = "app.tilegame", HOME = "https://" + HOST + "/index.html";
    private static final int PHOTO = 1;
    private static final String GALLERY = "com.sec.android.gallery3d";
    private static final long AWAKE = 5 * 60 * 1000;
    private FrameLayout root;
    private WebView web;
    private boolean ready, measured;
    private volatile float top;
    private String told = "";
    private ValueCallback<Uri[]> photo;
    private final Handler clock = new Handler(Looper.getMainLooper());
    private final Runnable sleepy = () -> getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.peach));
        setContentView(root);
        // keep the top bar clear of the camera
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            DisplayCutout c = Build.VERSION.SDK_INT >= 28 ? insets.getDisplayCutout() : null;
            top = c == null ? 0 : c.getSafeInsetTop() / getResources().getDisplayMetrics().density;
            if (measured) tellPage();
            else open();
            return insets;
        });
        start();
        clock.postDelayed(this::open, 600); // in case the phone never says
    }

    /** The page opens once it is known how much room the camera needs, so nothing moves afterwards. */
    private void open() {
        if (measured) return;
        measured = true;
        web.loadUrl(HOME);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void start() {
        ready = false;
        told = "";
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.peach));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHapticFeedbackEnabled(false);
        web.setSoundEffectsEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setBlockNetworkLoads(true); // nothing is ever fetched from the internet
        s.setAllowFileAccess(false);
        s.setTextZoom(100); // the game follows the phone's font size itself, so no word leaves its button
        if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        web.addJavascriptInterface(new Bridge(), "Phone");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest q) {
                return serve(q.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest q) {
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                ready = true;
                tellPage();
            }

            @Override // if the phone runs short of memory, open the game again instead of crashing
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                if (view != web) return true;
                root.removeView(view);
                view.destroy();
                if (!isFinishing()) start();
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> done, FileChooserParams p) {
                gotPhoto(null);
                photo = done;
                try {
                    startActivityForResult(gallery(), PHOTO);
                } catch (ActivityNotFoundException e) {
                    gotPhoto(null);
                }
                return true;
            }

            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) Log.e(TAG, "page: " + m.message() + " " + m.sourceId() + ":" + m.lineNumber());
                return true;
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        if (measured) web.loadUrl(HOME);
        fullScreen();
    }

    /** The page lives at an address inside the app, so its pictures and songs load as they do on a website. */
    private WebResourceResponse serve(Uri u) {
        String path = u.getPath();
        if (HOST.equals(u.getHost()) && path != null && path.length() > 1 && !path.contains("..")) try {
            String n = path.substring(1), type = n.endsWith(".html") ? "text/html" : n.endsWith(".js") ? "text/javascript"
                    : n.endsWith(".webp") ? "image/webp" : n.endsWith(".mp3") ? "audio/mpeg" : n.endsWith(".woff2") ? "font/woff2" : "application/octet-stream";
            return new WebResourceResponse(type, type.startsWith("text") ? "utf-8" : null, getAssets().open(n));
        } catch (IOException e) {
            if (!path.equals("/favicon.ico")) Log.w(TAG, "not in the app: " + path);
        }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
    }

    /** Room for the camera, and the phone's font size. */
    private void tellPage() {
        if (!ready || web == null) return;
        String now = top + " " + getResources().getConfiguration().fontScale;
        if (now.equals(told)) return;
        told = now;
        web.evaluateJavascript("UI.text(" + getResources().getConfiguration().fontScale + ");if(Phone.top()+'px'!==document.documentElement.style.getPropertyValue('--top')){"
                + "document.documentElement.style.setProperty('--top',Phone.top()+'px');dispatchEvent(new Event('resize'))}", null);
    }

    /** Samsung's Gallery itself. The phone's default photo app only if Gallery isn't there. */
    private Intent gallery() {
        Intent one = new Intent(Intent.ACTION_PICK, MediaStore.Images.Media.EXTERNAL_CONTENT_URI).setType("image/*");
        Intent g = new Intent(one).setPackage(GALLERY);
        if (g.resolveActivity(getPackageManager()) != null) return g;
        if (one.resolveActivity(getPackageManager()) != null) return one;
        return new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
    }

    /** Copies the photo straight away, while the phone still lets the game read it. */
    private Uri copy(Uri u) {
        File dir = PickProvider.folder(this);
        File[] old = dir.listFiles();
        if (old != null) for (File f : old) f.delete();
        File f = new File(dir, System.currentTimeMillis() + ".img");
        try (InputStream in = getContentResolver().openInputStream(u); OutputStream o = new FileOutputStream(f)) {
            if (in == null) throw new IOException("no picture came back");
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n);
            return PickProvider.uri(f);
        } catch (Exception e) {
            Log.w(TAG, "the photo could not be read: " + e.getClass().getSimpleName());
            if (web != null) web.post(() -> web.evaluateJavascript("UI.toast('That Photo Could Not Open')", null));
            return null;
        }
    }

    private void gotPhoto(Uri u) {
        ValueCallback<Uri[]> p = photo;
        photo = null;
        if (p != null) p.onReceiveValue(u == null ? null : new Uri[]{u});
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != PHOTO) return;
        Uri u = result == RESULT_OK && data != null ? data.getData() : null;
        if (u == null) {
            gotPhoto(null);
            return;
        }
        new Thread(() -> {
            Uri copy = copy(u);
            runOnUiThread(() -> gotPhoto(copy));
        }).start();
    }

    @SuppressWarnings("deprecation")
    private void fullScreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getDecorView().getWindowInsetsController();
            if (c == null) return;
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    /** The screen stays on while someone plays, and sleeps as usual once nobody has touched it for five minutes. */
    private void stayAwake() {
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        clock.removeCallbacks(sleepy);
        clock.postDelayed(sleepy, AWAKE);
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent e) {
        if (e.getActionMasked() == MotionEvent.ACTION_DOWN) stayAwake();
        return super.dispatchTouchEvent(e);
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        tellPage();
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) fullScreen();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (!ready) {
            moveTaskToBack(true);
            return;
        }
        web.evaluateJavascript("appBack()", r -> {
            // nothing left to close: step out to the phone's home screen but stay ready, so coming back is instant
            if (!"true".equals(r)) moveTaskToBack(true);
        });
    }

    @Override
    protected void onPause() {
        if (ready) web.evaluateJavascript("UI.put()", null);
        web.onPause();
        clock.removeCallbacks(sleepy);
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        stayAwake();
        fullScreen();
    }

    @Override
    protected void onDestroy() {
        clock.removeCallbacksAndMessages(null);
        root.removeAllViews();
        web.destroy();
        super.onDestroy();
    }

    /** What the game can ask the phone to do. */
    private class Bridge {
        private final SharedPreferences saved = getSharedPreferences("progress", Context.MODE_PRIVATE);

        /** How far the camera reaches down into the screen. */
        @JavascriptInterface
        public float top() {
            return top;
        }

        @JavascriptInterface
        public String get(String key) {
            return saved.getString(key, null);
        }

        @JavascriptInterface
        public void set(String key, String value) {
            saved.edit().putString(key, value).apply();
        }

        @JavascriptInterface
        @SuppressWarnings("deprecation")
        public void buzz(String pattern) {
            Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (v == null || !v.hasVibrator()) return;
            // "25,70,40": buzz, rest, buzz, in milliseconds
            if (pattern == null || !pattern.matches("\\d{1,6}(,\\d{1,6}){0,20}")) return;
            String[] p = pattern.split(",");
            long[] t = new long[p.length + 1];
            int[] a = new int[p.length + 1];
            for (int i = 0; i < p.length; i++) {
                t[i + 1] = Math.max(1, Math.min(Integer.parseInt(p[i]), 200));
                a[i + 1] = i % 2 == 0 ? 110 : 0;
            }
            v.vibrate(v.hasAmplitudeControl() ? VibrationEffect.createWaveform(t, a, -1) : VibrationEffect.createWaveform(t, -1));
        }
    }
}
