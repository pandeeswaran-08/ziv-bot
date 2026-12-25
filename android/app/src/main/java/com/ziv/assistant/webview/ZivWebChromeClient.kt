package com.ziv.assistant.webview

import android.net.Uri
import android.webkit.ConsoleMessage
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import com.ziv.assistant.BuildConfig
import com.ziv.assistant.permissions.PermissionManager

class ZivWebChromeClient(
    private val permissionManager: PermissionManager,
    private val onProgressChangedCallback: (Int) -> Unit
) : WebChromeClient() {

    override fun onProgressChanged(view: WebView?, newProgress: Int) {
        super.onProgressChanged(view, newProgress)
        onProgressChangedCallback(newProgress)
    }

    override fun onShowFileChooser(
        webView: WebView?,
        filePathCallback: ValueCallback<Array<Uri>>,
        fileChooserParams: FileChooserParams?
    ): Boolean {
        val acceptTypes = fileChooserParams?.acceptTypes ?: arrayOf("application/pdf")
        permissionManager.openWebFileChooser(acceptTypes) { uris ->
            filePathCallback.onReceiveValue(uris)
        }
        return true
    }

    override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean {
        if (BuildConfig.DEBUG && consoleMessage != null) {
            android.util.Log.d(
                "ZivWebViewConsole",
                "${consoleMessage.messageLevel()}: ${consoleMessage.message()} (${consoleMessage.lineNumber()})"
            )
        }
        return true
    }
}
