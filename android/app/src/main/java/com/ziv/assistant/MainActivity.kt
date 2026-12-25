package com.ziv.assistant

import android.graphics.Color
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.google.android.material.button.MaterialButton
import com.ziv.assistant.alarm.AlarmHelper
import com.ziv.assistant.bridge.BridgeEventManager
import com.ziv.assistant.bridge.ZivNativeBridge
import com.ziv.assistant.music.MusicPlayerManager
import com.ziv.assistant.notifications.ZivNotificationManager
import com.ziv.assistant.permissions.PermissionManager
import com.ziv.assistant.storage.SecureTokenStorage
import com.ziv.assistant.usage.ScreenTimeManager
import com.ziv.assistant.voice.SpeechRecognitionManager
import com.ziv.assistant.voice.TextToSpeechManager
import com.ziv.assistant.webview.WebViewManager

class MainActivity : AppCompatActivity() {

    private var webView: WebView? = null
    private lateinit var permissionManager: PermissionManager
    private lateinit var speechManager: SpeechRecognitionManager
    private lateinit var ttsManager: TextToSpeechManager
    private lateinit var notificationManager: ZivNotificationManager
    private lateinit var musicPlayerManager: MusicPlayerManager

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val root = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#050507"))
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        val wv = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#050507"))
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        }
        webView = wv

        val progressBar = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            isIndeterminate = false
            max = 100
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                8,
                Gravity.TOP
            )
        }

        val errorTitle = TextView(this).apply {
            setTextColor(Color.parseColor("#F4F4F5"))
            textSize = 18f
            text = "Unable to load ZIV interface"
        }
        val errorDetail = TextView(this).apply {
            setTextColor(Color.parseColor("#A1A1AA"))
            textSize = 14f
        }
        val retryBtn = MaterialButton(this).apply {
            text = "Retry"
            setOnClickListener {
                wv.loadUrl(WebViewManager.ENTRY_URL)
            }
        }
        val errorOverlay = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#050507"))
            setPadding(48, 48, 48, 48)
            visibility = View.GONE
            addView(errorTitle)
            addView(errorDetail)
            addView(retryBtn)
        }

        root.addView(wv)
        root.addView(progressBar)
        root.addView(errorOverlay)
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime())
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            insets
        }
        setContentView(root)

        permissionManager = PermissionManager(this)
        val events = BridgeEventManager(
            webViewProvider = { webView },
            trustedOrigin = WebViewManager.TRUSTED_ORIGIN
        )
        speechManager = SpeechRecognitionManager(this, events)
        ttsManager = TextToSpeechManager(this, events)
        val tokenStorage = SecureTokenStorage(this)
        notificationManager = ZivNotificationManager(this).apply { ensureChannel() }
        val screenTimeManager = ScreenTimeManager(this)
        val alarmHelper = AlarmHelper(this)
        musicPlayerManager = MusicPlayerManager(this, events)

        val applySystemBars: (Boolean) -> Unit = { isDark ->
            val bg = Color.parseColor(if (isDark) "#050507" else "#F5F4F0")
            window.statusBarColor = bg
            window.navigationBarColor = bg
            root.setBackgroundColor(bg)
            wv.setBackgroundColor(bg)
            WindowInsetsControllerCompat(window, root).apply {
                isAppearanceLightStatusBars = !isDark
                isAppearanceLightNavigationBars = !isDark
            }
        }
        applySystemBars(true)

        val bridge = ZivNativeBridge(
            context = this,
            webViewProvider = { webView },
            trustedOrigin = WebViewManager.TRUSTED_ORIGIN,
            events = events,
            permissionManager = permissionManager,
            speechManager = speechManager,
            ttsManager = ttsManager,
            tokenStorage = tokenStorage,
            notificationManager = notificationManager,
            screenTimeManager = screenTimeManager,
            alarmHelper = alarmHelper,
            musicPlayerManager = musicPlayerManager,
            onThemeChanged = applySystemBars
        )

        val webViewManager = WebViewManager(
            context = this,
            permissionManager = permissionManager,
            onProgress = { progress ->
                progressBar.progress = progress
                progressBar.visibility = if (progress >= 100) View.GONE else View.VISIBLE
                if (progress >= 100) errorOverlay.visibility = View.GONE
            },
            onLoadError = { message ->
                errorDetail.text = message
                errorOverlay.visibility = View.VISIBLE
            }
        )
        webViewManager.configure(wv, bridge)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val current = webView
                if (current != null && current.canGoBack()) {
                    current.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })
    }

    override fun onResume() {
        super.onResume()
        webView?.onResume()
    }

    override fun onPause() {
        webView?.onPause()
        super.onPause()
    }

    override fun onDestroy() {
        musicPlayerManager.release()
        speechManager.destroy()
        ttsManager.shutdown()
        webView?.apply {
            stopLoading()
            removeJavascriptInterface(WebViewManager.BRIDGE_NAME)
            destroy()
        }
        webView = null
        super.onDestroy()
    }
}
