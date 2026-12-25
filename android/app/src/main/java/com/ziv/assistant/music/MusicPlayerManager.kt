package com.ziv.assistant.music

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.net.Uri
import android.os.Handler
import android.os.Looper
import com.ziv.assistant.bridge.BridgeEventManager
import org.json.JSONObject

/**
 * Dedicated media playback manager for ZIV Mini Music Player.
 * Runs on USAGE_MEDIA (respects media volume) and is strictly synchronized
 * so pause/stop always halts playback immediately without leaking audio.
 */
class MusicPlayerManager(
    private val context: Context,
    private val events: BridgeEventManager
) {
    private val lock = Any()
    private val mainHandler = Handler(Looper.getMainLooper())
    private var mediaPlayer: MediaPlayer? = null
    private var currentUri: String? = null
    private var currentVolume: Float = 0.8f
    private var currentSpeed: Float = 1.0f

    fun play(uriString: String) {
        synchronized(lock) {
            if (uriString.isBlank()) return

            // Resume if same track is already prepared & paused
            val existing = mediaPlayer
            if (existing != null && currentUri == uriString) {
                runCatching {
                    existing.setVolume(currentVolume, currentVolume)
                    if (!existing.isPlaying) existing.start()
                    emitState(true)
                    return
                }
            }

            releaseLocked()
            currentUri = uriString

            runCatching {
                val mp = MediaPlayer().apply {
                    setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_MEDIA)
                            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                            .build()
                    )
                    setDataSource(context.applicationContext, Uri.parse(uriString))
                    setVolume(currentVolume, currentVolume)
                    if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.M) {
                        playbackParams = playbackParams.setSpeed(currentSpeed)
                    }
                    isLooping = false
                    setOnCompletionListener {
                        emitState(false)
                        events.emit("music_ended", null, JSONObject())
                    }
                    setOnErrorListener { _, _, _ ->
                        stop()
                        true
                    }
                    prepare()
                    start()
                }
                mediaPlayer = mp
                emitState(true)
            }.onFailure {
                releaseLocked()
                emitState(false)
            }
        }
    }

    fun pause() {
        synchronized(lock) {
            runCatching {
                mediaPlayer?.let { mp ->
                    if (mp.isPlaying) mp.pause()
                }
            }
            emitState(false)
        }
    }

    fun stop() {
        synchronized(lock) {
            releaseLocked()
            emitState(false)
        }
    }

    fun setVolume(volume: Float) {
        synchronized(lock) {
            currentVolume = volume.coerceIn(0f, 1f)
            runCatching {
                mediaPlayer?.setVolume(currentVolume, currentVolume)
            }
        }
    }

    fun setSpeed(speed: Float) {
        synchronized(lock) {
            currentSpeed = speed.coerceIn(0.5f, 2.0f)
            if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.M) {
                runCatching {
                    mediaPlayer?.let { mp ->
                        val wasPlaying = mp.isPlaying
                        mp.playbackParams = mp.playbackParams.setSpeed(currentSpeed)
                        if (!wasPlaying && mp.isPlaying) mp.pause()
                    }
                }
            }
        }
    }

    fun release() {
        synchronized(lock) {
            releaseLocked()
        }
    }

    private fun releaseLocked() {
        val mp = mediaPlayer
        mediaPlayer = null
        currentUri = null
        if (mp != null) {
            runCatching {
                if (mp.isPlaying) mp.stop()
            }
            runCatching { mp.reset() }
            runCatching { mp.release() }
        }
    }

    private fun emitState(playing: Boolean) {
        mainHandler.post {
            events.emit("music_state", null, JSONObject().put("playing", playing))
        }
    }
}
