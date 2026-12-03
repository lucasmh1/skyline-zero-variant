package com.skylinezero.game

import android.annotation.SuppressLint
import android.content.Context
import android.content.res.Configuration
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import java.io.ByteArrayInputStream
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.View
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader

/**
 * SKYLINE ZERO — Native Android Game Host Activity.
 *
 * Hosts the bundled Three.js + Rapier 3D flight simulation completely offline
 * from local APK assets (`assets/www/`) using AndroidX `WebViewAssetLoader`.
 * Enforces landscape immersive fullscreen, native SharedPreferences save sync,
 * haptic feedback, pause/resume lifecycle hooks, and hardware back-button routing.
 */
class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var loadingOverlay: LinearLayout
    private lateinit var errorOverlay: LinearLayout
    private lateinit var errorMessageText: TextView
    private lateinit var assetLoader: WebViewAssetLoader

    companion object {
        private const val PREFS_NAME = "skyline_zero_native_save"
        private const val KEY_SAVE_JSON = "player_save_v1"
        private const val LOCAL_GAME_URL =
            "https://appassets.androidplatform.net/assets/www/index.html"
    }

    override fun attachBaseContext(newBase: Context) {
        // Prevent Android system Accessibility/Display Font Size scaling from clipping fixed game HUD/menus
        val config = Configuration(newBase.resources.configuration)
        config.fontScale = 1.0f
        super.attachBaseContext(newBase.createConfigurationContext(config))
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Edge-to-edge landscape immersive presentation with display cutout support
        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.attributes.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        }

        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.gameWebView)
        loadingOverlay = findViewById(R.id.loadingOverlay)
        errorOverlay = findViewById(R.id.errorOverlay)
        errorMessageText = findViewById(R.id.errorMessageText)

        findViewById<Button>(R.id.retryButton).setOnClickListener {
            errorOverlay.visibility = View.GONE
            loadingOverlay.visibility = View.VISIBLE
            webView.loadUrl(LOCAL_GAME_URL)
        }

        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        configureWebView()
        registerBackNavigation()
        enterImmersiveMode()

        webView.loadUrl(LOCAL_GAME_URL)
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        webView.setBackgroundColor(Color.parseColor("#070A0F"))
        webView.overScrollMode = View.OVER_SCROLL_NEVER
        webView.isVerticalScrollBarEnabled = false
        webView.isHorizontalScrollBarEnabled = false
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null)

        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        settings.builtInZoomControls = false
        settings.displayZoomControls = false
        settings.setSupportZoom(false)
        // Lock WebView text zoom to 100% so system Font Size (e.g. Samsung S25 Ultra huge font) never breaks game UI
        settings.textZoom = 100

        if (BuildConfig.DEBUG) {
            WebView.setWebContentsDebuggingEnabled(true)
        }

        webView.addJavascriptInterface(SkylineAndroidBridge(), "SkylineAndroid")

        webView.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean {
                return true
            }
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                val host = request.url.host ?: ""
                if (host != "appassets.androidplatform.net") {
                    // 100% offline app (no INTERNET permission): return empty 204 so no network errors are logged
                    return WebResourceResponse(
                        "text/plain",
                        "utf-8",
                        204,
                        "No Content",
                        emptyMap(),
                        ByteArrayInputStream(ByteArray(0))
                    )
                }
                return assetLoader.shouldInterceptRequest(request.url)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                // Keep navigation strictly locked to local bundled game assets
                val host = request.url.host ?: ""
                return host != "appassets.androidplatform.net"
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                loadingOverlay.animate()
                    .alpha(0f)
                    .setDuration(260)
                    .withEndAction {
                        loadingOverlay.visibility = View.GONE
                        loadingOverlay.alpha = 1f
                    }
                    .start()
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                if (request?.isForMainFrame == true) {
                    showErrorState(
                        "Unable to load local game bundle (${error?.description ?: "Missing assets/www"})."
                    )
                }
            }

            override fun onRenderProcessGone(
                view: WebView?,
                detail: RenderProcessGoneDetail?
            ): Boolean {
                showErrorState("Graphics renderer reset. Tap Retry to relaunch SKYLINE ZERO.")
                return true
            }
        }
    }

    private fun showErrorState(message: String) {
        runOnUiThread {
            loadingOverlay.visibility = View.GONE
            errorMessageText.text = message
            errorOverlay.visibility = View.VISIBLE
        }
    }

    private fun registerBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                webView.evaluateJavascript(
                    "(function(){ return window.SkylineGameHooks ? window.SkylineGameHooks.onBackPressed() : false; })()"
                ) { result ->
                    if (result != "true") {
                        finish()
                    }
                }
            }
        })
    }

    private fun enterImmersiveMode() {
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        controller.hide(WindowInsetsCompat.Type.systemBars())
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            enterImmersiveMode()
        }
    }

    override fun onPause() {
        webView.evaluateJavascript(
            "if (window.SkylineGameHooks) window.SkylineGameHooks.onAppPause();",
            null
        )
        webView.onPause()
        webView.pauseTimers()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        enterImmersiveMode()
        webView.resumeTimers()
        webView.onResume()
        webView.evaluateJavascript(
            "if (window.SkylineGameHooks) window.SkylineGameHooks.onAppResume();",
            null
        )
    }

    override fun onDestroy() {
        webView.removeJavascriptInterface("SkylineAndroid")
        webView.destroy()
        super.onDestroy()
    }

    inner class SkylineAndroidBridge {
        @JavascriptInterface
        fun isAndroidNative(): Boolean = true

        @JavascriptInterface
        fun saveData(json: String) {
            val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            prefs.edit().putString(KEY_SAVE_JSON, json).apply()
        }

        @JavascriptInterface
        fun loadData(): String {
            val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            return prefs.getString(KEY_SAVE_JSON, "") ?: ""
        }

        private fun getSystemVibrator(): Vibrator? {
            return try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
                    vm?.defaultVibrator
                } else {
                    @Suppress("DEPRECATION")
                    getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
                }
            } catch (_: Exception) {
                null
            }
        }

        @JavascriptInterface
        fun vibrate(durationMs: Long) {
            vibrateAmplitude(durationMs, VibrationEffect.DEFAULT_AMPLITUDE)
        }

        @JavascriptInterface
        fun vibrateAmplitude(durationMs: Long, amplitude: Int) {
            val clampedMs = durationMs.coerceIn(10L, 260L)
            val clampedAmp = if (amplitude == VibrationEffect.DEFAULT_AMPLITUDE) {
                VibrationEffect.DEFAULT_AMPLITUDE
            } else {
                amplitude.coerceIn(1, 255)
            }
            try {
                val vibrator = getSystemVibrator() ?: return
                if (!vibrator.hasVibrator()) return
                val effAmp = if (vibrator.hasAmplitudeControl()) {
                    clampedAmp
                } else {
                    VibrationEffect.DEFAULT_AMPLITUDE
                }
                vibrator.vibrate(VibrationEffect.createOneShot(clampedMs, effAmp))
            } catch (_: Exception) {
                // Ignore if device has no vibration hardware
            }
        }

        @JavascriptInterface
        fun vibrateWaveform(timingsCsv: String, amplitudesCsv: String) {
            try {
                val vibrator = getSystemVibrator() ?: return
                if (!vibrator.hasVibrator()) return
                val timings = timingsCsv.split(",")
                    .mapNotNull { it.trim().toLongOrNull()?.coerceIn(0L, 400L) }
                    .toLongArray()
                val rawAmps = amplitudesCsv.split(",")
                    .mapNotNull { it.trim().toIntOrNull()?.coerceIn(0, 255) }
                    .toIntArray()
                if (timings.isEmpty() || timings.size != rawAmps.size) return

                if (vibrator.hasAmplitudeControl()) {
                    vibrator.vibrate(VibrationEffect.createWaveform(timings, rawAmps, -1))
                } else {
                    // Fallback pattern without amplitude control
                    val fallbackAmps = rawAmps.map { if (it > 0) VibrationEffect.DEFAULT_AMPLITUDE else 0 }.toIntArray()
                    vibrator.vibrate(VibrationEffect.createWaveform(timings, fallbackAmps, -1))
                }
            } catch (_: Exception) {
                // Ignore if device cannot play waveform
            }
        }

        @JavascriptInterface
        fun cancelHaptics() {
            try {
                getSystemVibrator()?.cancel()
            } catch (_: Exception) {
                // Ignore
            }
        }

        @JavascriptInterface
        fun exitApp() {
            runOnUiThread { finish() }
        }
    }
}
