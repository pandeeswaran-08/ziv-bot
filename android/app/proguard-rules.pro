# Keep @JavascriptInterface methods on ZivNativeBridge
-keepclassmembers class com.ziv.assistant.bridge.ZivNativeBridge {
    @android.webkit.JavascriptInterface <methods>;
}
