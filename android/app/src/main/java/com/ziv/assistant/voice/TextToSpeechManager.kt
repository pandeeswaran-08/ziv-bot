package com.ziv.assistant.voice

import android.content.Context
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import com.ziv.assistant.bridge.BridgeEventManager
import org.json.JSONObject
import java.util.Locale

class TextToSpeechManager(
    context: Context,
    private val events: BridgeEventManager
) : TextToSpeech.OnInitListener {

    private var tts: TextToSpeech? = TextToSpeech(context.applicationContext, this)
    private var ready = false

    override fun onInit(status: Int) {
        ready = status == TextToSpeech.SUCCESS
        if (!ready) return
        setSupportedLanguage("en-IN")
        tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String?) {
                events.emit("tts_state", utteranceId, JSONObject().put("state", "speaking"))
            }

            override fun onDone(utteranceId: String?) {
                events.emit("tts_state", utteranceId, JSONObject().put("state", "idle"))
            }

            @Deprecated("Deprecated in Java")
            override fun onError(utteranceId: String?) {
                events.emit("tts_state", utteranceId, JSONObject().put("state", "error"))
            }
        })
    }

    fun speak(requestId: String, text: String, languageTag: String = "en-IN") {
        val engine = tts
        if (!ready || engine == null) {
            events.emit("tts_error", requestId, JSONObject().put("message", "TextToSpeech not initialized"))
            return
        }
        val cleanText = text.trim().take(2000)
        if (cleanText.isEmpty()) return

        setSupportedLanguage(languageTag)
        engine.speak(cleanText, TextToSpeech.QUEUE_FLUSH, null, requestId)
    }

    fun stop(requestId: String? = null) {
        tts?.stop()
        events.emit("tts_state", requestId, JSONObject().put("state", "idle"))
    }

    fun shutdown() {
        tts?.stop()
        tts?.shutdown()
        tts = null
        ready = false
    }

    private fun setSupportedLanguage(tag: String) {
        val engine = tts ?: return
        val requested = when (tag.trim()) {
            "ta-IN" -> Locale("ta", "IN")
            "en-IN" -> Locale("en", "IN")
            else -> Locale("en", "IN")
        }
        val res = engine.setLanguage(requested)
        if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
            val fallback = engine.setLanguage(Locale("en", "IN"))
            if (fallback == TextToSpeech.LANG_MISSING_DATA || fallback == TextToSpeech.LANG_NOT_SUPPORTED) {
                engine.language = Locale.US
            }
        }
    }
}
