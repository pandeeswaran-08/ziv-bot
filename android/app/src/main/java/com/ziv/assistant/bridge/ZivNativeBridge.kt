package com.ziv.assistant.bridge

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.webkit.JavascriptInterface
import android.webkit.WebView
import com.ziv.assistant.BuildConfig
import com.ziv.assistant.alarm.AlarmHelper
import com.ziv.assistant.alarm.AlarmPlayer
import com.ziv.assistant.music.MusicPlayerManager
import com.ziv.assistant.notifications.ZivNotificationManager
import com.ziv.assistant.permissions.PermissionManager
import com.ziv.assistant.storage.SecureTokenStorage
import com.ziv.assistant.usage.ScreenTimeManager
import com.ziv.assistant.voice.SpeechRecognitionManager
import com.ziv.assistant.voice.TextToSpeechManager
import org.json.JSONObject
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

class ZivNativeBridge(
    private val context: Context,
    private val webViewProvider: () -> WebView?,
    private val trustedOrigin: String,
    private val events: BridgeEventManager,
    private val permissionManager: PermissionManager,
    private val speechManager: SpeechRecognitionManager,
    private val ttsManager: TextToSpeechManager,
    private val tokenStorage: SecureTokenStorage,
    private val notificationManager: ZivNotificationManager,
    private val screenTimeManager: ScreenTimeManager,
    private val alarmHelper: AlarmHelper,
    private val musicPlayerManager: MusicPlayerManager,
    private val onThemeChanged: (Boolean) -> Unit
) {
    private val mainHandler = Handler(Looper.getMainLooper())

    private fun isTrustedOrigin(): Boolean {
        if (Looper.myLooper() == Looper.getMainLooper()) {
            return webViewProvider()?.url?.startsWith(trustedOrigin) == true
        }
        var trusted = false
        val latch = CountDownLatch(1)
        mainHandler.post {
            trusted = webViewProvider()?.url?.startsWith(trustedOrigin) == true
            latch.countDown()
        }
        latch.await(250, TimeUnit.MILLISECONDS)
        return trusted
    }

    private fun sanitizeId(requestId: String?): String =
        requestId?.take(64)?.replace(Regex("[^a-zA-Z0-9_.-]"), "") ?: ""

    @JavascriptInterface
    fun isAndroidApp(): Boolean = isTrustedOrigin()

    @JavascriptInterface
    fun getAppVersion(): String {
        if (!isTrustedOrigin()) return "{}"
        return JSONObject().apply {
            put("versionName", BuildConfig.VERSION_NAME)
            put("versionCode", BuildConfig.VERSION_CODE)
        }.toString()
    }

    @JavascriptInterface
    fun getPlatformInfo(): String {
        if (!isTrustedOrigin()) return "{}"
        return JSONObject().apply {
            put("platform", "android")
            put("sdkInt", Build.VERSION.SDK_INT)
            put("release", Build.VERSION.RELEASE)
            put("manufacturer", Build.MANUFACTURER)
            put("model", Build.MODEL)
        }.toString()
    }

    @JavascriptInterface
    fun getNetworkStatus(): String {
        if (!isTrustedOrigin()) return "{}"
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
        val network = cm?.activeNetwork
        val caps = if (network != null) cm.getNetworkCapabilities(network) else null
        val connected = caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true
        val transport = when {
            caps == null -> "none"
            caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "wifi"
            caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "cellular"
            caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> "ethernet"
            else -> "other"
        }
        return JSONObject().apply {
            put("connected", connected)
            put("transport", transport)
        }.toString()
    }

    @JavascriptInterface
    fun startListening(requestId: String?, languageTag: String?) {
        if (!isTrustedOrigin()) return
        val reqId = sanitizeId(requestId)
        val lang = languageTag?.take(16) ?: "en-IN"
        mainHandler.post {
            permissionManager.requestMicrophonePermission { granted ->
                if (!granted) {
                    events.emit("stt_error", reqId, JSONObject().put("message", "Microphone permission denied"))
                    return@requestMicrophonePermission
                }
                speechManager.startListening(reqId, lang)
            }
        }
    }

    @JavascriptInterface
    fun stopListening(requestId: String?) {
        if (!isTrustedOrigin()) return
        speechManager.stopListening(sanitizeId(requestId))
    }

    @JavascriptInterface
    fun speak(requestId: String?, text: String?, languageTag: String?) {
        if (!isTrustedOrigin()) return
        val safeText = text?.take(2000).orEmpty()
        if (safeText.isBlank()) return
        ttsManager.speak(sanitizeId(requestId), safeText, languageTag?.take(16) ?: "en-IN")
    }

    @JavascriptInterface
    fun stopSpeaking(requestId: String?) {
        if (!isTrustedOrigin()) return
        ttsManager.stop(sanitizeId(requestId))
    }

    @JavascriptInterface
    fun pickPdf(requestId: String?) {
        if (!isTrustedOrigin()) return
        val reqId = sanitizeId(requestId)
        mainHandler.post {
            permissionManager.pickPdf { meta ->
                if (meta == null) {
                    events.emit("pdf_cancelled", reqId, JSONObject())
                } else {
                    events.emit(
                        "pdf_selected",
                        reqId,
                        JSONObject()
                            .put("uri", meta.uri)
                            .put("name", meta.name)
                            .put("sizeBytes", meta.sizeBytes)
                    )
                }
            }
        }
    }

    @JavascriptInterface
    fun saveToken(requestId: String?, key: String?, value: String?) {
        if (!isTrustedOrigin()) return
        val reqId = sanitizeId(requestId)
        val ok = key != null && value != null && tokenStorage.saveToken(key, value)
        events.emit("storage_saved", reqId, JSONObject().put("ok", ok))
    }

    @JavascriptInterface
    fun readToken(requestId: String?, key: String?) {
        if (!isTrustedOrigin()) return
        val reqId = sanitizeId(requestId)
        val value = if (key != null) tokenStorage.readToken(key) else null
        events.emit(
            "storage_read",
            reqId,
            JSONObject().put("value", value ?: JSONObject.NULL)
        )
    }

    @JavascriptInterface
    fun clearToken(requestId: String?, key: String?) {
        if (!isTrustedOrigin()) return
        val reqId = sanitizeId(requestId)
        val ok = key != null && tokenStorage.clearToken(key)
        events.emit("storage_cleared", reqId, JSONObject().put("ok", ok))
    }

    @JavascriptInterface
    fun showTestNotification(requestId: String?, title: String?, body: String?) {
        if (!isTrustedOrigin()) return
        val reqId = sanitizeId(requestId)
        val safeTitle = title?.take(80)?.ifBlank { "ZIV Mini" } ?: "ZIV Mini"
        val safeBody = body?.take(240)?.ifBlank { "Local notification test succeeded." } ?: "Local notification test succeeded."
        mainHandler.post {
            permissionManager.requestNotificationPermission { granted ->
                val sent = granted && notificationManager.showTestNotification(safeTitle, safeBody)
                events.emit("notification_result", reqId, JSONObject().put("sent", sent))
            }
        }
    }

    @JavascriptInterface
    fun getScreenTime(requestId: String?) {
        if (!isTrustedOrigin()) return
        val reqId = sanitizeId(requestId)
        val data = screenTimeManager.getTodayScreenTime()
        events.emit("screen_time", reqId, data)
    }

    @JavascriptInterface
    fun openUsageAccessSettings(requestId: String?) {
        if (!isTrustedOrigin()) return
        val reqId = sanitizeId(requestId)
        val opened = screenTimeManager.openUsageAccessSettings()
        events.emit("usage_settings_opened", reqId, JSONObject().put("opened", opened))
    }

    @JavascriptInterface
    fun pickAudio(requestId: String?) {
        if (!isTrustedOrigin()) return
        val reqId = sanitizeId(requestId)
        mainHandler.post {
            permissionManager.pickAudio { meta ->
                if (meta == null) {
                    events.emit("audio_cancelled", reqId, JSONObject())
                } else {
                    events.emit(
                        "audio_selected",
                        reqId,
                        JSONObject()
                            .put("uri", meta.uri)
                            .put("name", meta.name)
                            .put("sizeBytes", meta.sizeBytes)
                    )
                }
            }
        }
    }

    @JavascriptInterface
    fun scheduleAlarm(
        requestId: String?,
        alarmId: Int,
        hour: Int,
        minute: Int,
        label: String?,
        songUri: String?
    ) {
        if (!isTrustedOrigin()) return
        val reqId = sanitizeId(requestId)
        val safeLabel = label?.take(80)?.ifBlank { "Alarm" } ?: "Alarm"
        val ok = alarmHelper.scheduleAlarm(alarmId, hour, minute, safeLabel, songUri)
        events.emit("alarm_scheduled", reqId, JSONObject().put("alarmId", alarmId).put("ok", ok))
    }

    @JavascriptInterface
    fun cancelAlarm(requestId: String?, alarmId: Int) {
        if (!isTrustedOrigin()) return
        val reqId = sanitizeId(requestId)
        val ok = alarmHelper.cancelAlarm(alarmId)
        events.emit("alarm_cancelled", reqId, JSONObject().put("alarmId", alarmId).put("ok", ok))
    }

    @JavascriptInterface
    fun previewAlarmSong(requestId: String?, songUri: String?) {
        if (!isTrustedOrigin()) return
        AlarmPlayer.play(context, songUri)
        events.emit("alarm_preview", sanitizeId(requestId), JSONObject().put("playing", true))
    }

    @JavascriptInterface
    fun stopAlarmSong(requestId: String?) {
        if (!isTrustedOrigin()) return
        AlarmPlayer.stop()
        events.emit("alarm_preview", sanitizeId(requestId), JSONObject().put("playing", false))
    }

    @JavascriptInterface
    fun musicPlay(uri: String?) {
        if (!isTrustedOrigin() || uri.isNullOrBlank()) return
        musicPlayerManager.play(uri)
    }

    @JavascriptInterface
    fun musicPause() {
        if (!isTrustedOrigin()) return
        musicPlayerManager.pause()
    }

    @JavascriptInterface
    fun musicStop() {
        if (!isTrustedOrigin()) return
        musicPlayerManager.stop()
    }

    @JavascriptInterface
    fun musicSetVolume(volume: Double) {
        if (!isTrustedOrigin()) return
        musicPlayerManager.setVolume(volume.toFloat())
    }

    @JavascriptInterface
    fun musicSetSpeed(speed: Double) {
        if (!isTrustedOrigin()) return
        musicPlayerManager.setSpeed(speed.toFloat())
    }

    @JavascriptInterface
    fun setTheme(isDark: Boolean) {
        if (!isTrustedOrigin()) return
        mainHandler.post { onThemeChanged(isDark) }
    }
}
