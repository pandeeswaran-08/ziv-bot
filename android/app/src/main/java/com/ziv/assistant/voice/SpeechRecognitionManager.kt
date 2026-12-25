package com.ziv.assistant.voice

import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import com.ziv.assistant.bridge.BridgeEventManager
import org.json.JSONObject
import java.util.Locale

class SpeechRecognitionManager(
    private val context: Context,
    private val events: BridgeEventManager
) {
    private val mainHandler = Handler(Looper.getMainLooper())
    private var recognizer: SpeechRecognizer? = null
    private var activeRequestId: String? = null
    private var isListening = false

    fun startListening(requestId: String, languageTag: String = "en-IN") {
        mainHandler.post {
            if (!SpeechRecognizer.isRecognitionAvailable(context)) {
                events.emit(
                    "stt_error",
                    requestId,
                    JSONObject().put("message", "Speech recognition service is unavailable on this device.")
                )
                return@post
            }

            stopInternal()
            activeRequestId = requestId

            val sr = SpeechRecognizer.createSpeechRecognizer(context)
            recognizer = sr
            sr.setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) {
                    isListening = true
                    events.emit("stt_state", activeRequestId, JSONObject().put("state", "listening"))
                }

                override fun onBeginningOfSpeech() {}
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}

                override fun onEndOfSpeech() {
                    isListening = false
                    events.emit("stt_state", activeRequestId, JSONObject().put("state", "processing"))
                }

                override fun onError(error: Int) {
                    isListening = false
                    events.emit(
                        "stt_error",
                        activeRequestId,
                        JSONObject()
                            .put("code", error)
                            .put("message", mapError(error))
                    )
                }

                override fun onResults(results: Bundle?) {
                    isListening = false
                    val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                    val text = matches?.firstOrNull().orEmpty()
                    events.emit("stt_result", activeRequestId, JSONObject().put("text", text))
                    events.emit("stt_state", activeRequestId, JSONObject().put("state", "idle"))
                }

                override fun onPartialResults(partialResults: Bundle?) {
                    val matches = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                    val text = matches?.firstOrNull().orEmpty()
                    if (text.isNotEmpty()) {
                        events.emit("stt_partial", activeRequestId, JSONObject().put("text", text))
                    }
                }

                override fun onEvent(eventType: Int, params: Bundle?) {}
            })

            val resolvedLang = resolveLanguage(languageTag)
            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, resolvedLang)
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            }
            sr.startListening(intent)
        }
    }

    fun stopListening(requestId: String? = null) {
        mainHandler.post {
            stopInternal()
            events.emit("stt_state", requestId ?: activeRequestId, JSONObject().put("state", "idle"))
        }
    }

    fun destroy() {
        mainHandler.post { stopInternal() }
    }

    private fun stopInternal() {
        if (isListening) {
            recognizer?.stopListening()
        }
        recognizer?.destroy()
        recognizer = null
        isListening = false
    }

    private fun resolveLanguage(tag: String): String {
        return when (tag.trim()) {
            "en-IN", "ta-IN" -> tag.trim()
            else -> Locale.forLanguageTag("en-IN").toLanguageTag().ifBlank { Locale.getDefault().toLanguageTag() }
        }
    }

    private fun mapError(code: Int): String = when (code) {
        SpeechRecognizer.ERROR_AUDIO -> "Audio recording error"
        SpeechRecognizer.ERROR_CLIENT -> "Client error"
        SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "Microphone permission required"
        SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT -> "Network error"
        SpeechRecognizer.ERROR_NO_MATCH -> "No speech recognized"
        SpeechRecognizer.ERROR_RECOGNIZER_BUSY -> "Recognizer busy"
        SpeechRecognizer.ERROR_SERVER -> "Recognition server error"
        SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "No speech input"
        else -> "Speech recognition error ($code)"
    }
}
