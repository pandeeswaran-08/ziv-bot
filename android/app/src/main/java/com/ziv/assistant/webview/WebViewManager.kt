package com.ziv.assistant.webview

import android.annotation.SuppressLint
import android.content.Context
import android.os.Build
import android.webkit.WebSettings
import android.webkit.WebView
import androidx.webkit.WebViewAssetLoader
import com.ziv.assistant.BuildConfig
import com.ziv.assistant.bridge.ZivNativeBridge
import com.ziv.assistant.permissions.PermissionManager

class WebViewManager(
    private val context: Context,
    private val permissionManager: PermissionManager,
    private val onProgress: (Int) -> Unit,
    private val onLoadError: (String) -> Unit
) {
    private val assetLoader = WebViewAssetLoader.Builder()
        .setDomain(TRUSTED_HOST)
        .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(context))
        .build()

    @SuppressLint("SetJavaScriptEnabled")
    fun configure(webView: WebView, bridge: ZivNativeBridge) {
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            @Suppress("DEPRECATION")
            allowFileAccessFromFileURLs = false
            @Suppress("DEPRECATION")
            allowUniversalAccessFromFileURLs = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                safeBrowsingEnabled = true
            }
            mediaPlaybackRequiresUserGesture = false
        }

        webView.webViewClient = ZivWebViewClient(
            context = context,
            assetLoader = assetLoader,
            trustedHost = TRUSTED_HOST,
            onLoadError = onLoadError
        )
        webView.webChromeClient = ZivWebChromeClient(
            permissionManager = permissionManager,
            onProgressChangedCallback = onProgress
        )
        webView.addJavascriptInterface(bridge, BRIDGE_NAME)
        webView.loadUrl(ENTRY_URL)
    }

    companion object {
        const val TRUSTED_HOST = "appassets.androidplatform.net"
        const val TRUSTED_ORIGIN = "https://$TRUSTED_HOST"
        const val ENTRY_URL = "$TRUSTED_ORIGIN/assets/www/index.html"
        const val BRIDGE_NAME = "ZivNative"
    }
}
