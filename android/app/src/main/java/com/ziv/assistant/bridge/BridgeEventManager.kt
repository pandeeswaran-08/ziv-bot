package com.ziv.assistant.bridge

import android.os.Handler
import android.os.Looper
import android.webkit.WebView
import org.json.JSONObject

class BridgeEventManager(
    private val webViewProvider: () -> WebView?,
    private val trustedOrigin: String
) {
    private val mainHandler = Handler(Looper.getMainLooper())

    fun emit(type: String, requestId: String? = null, payload: JSONObject? = null) {
        val eventJson = JSONObject().apply {
            put("type", type)
            if (requestId != null) put("requestId", requestId)
            if (payload != null) put("payload", payload)
        }.toString()

        mainHandler.post {
            val webView = webViewProvider() ?: return@post
            val currentUrl = webView.url ?: return@post
            if (!currentUrl.startsWith(trustedOrigin)) return@post
            val safeJs = "window.onZivNativeEvent && window.onZivNativeEvent($eventJson);"
            webView.evaluateJavascript(safeJs, null)
        }
    }
}
