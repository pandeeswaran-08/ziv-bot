package com.ziv.assistant.permissions

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.OpenableColumns
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat

data class SelectedPdfMeta(
    val uri: String,
    val name: String,
    val sizeBytes: Long
)

class PermissionManager(private val activity: ComponentActivity) {

    private var micCallback: ((Boolean) -> Unit)? = null
    private var notificationCallback: ((Boolean) -> Unit)? = null
    private var pdfCallback: ((SelectedPdfMeta?) -> Unit)? = null
    private var audioCallback: ((SelectedPdfMeta?) -> Unit)? = null
    private var webFileChooserCallback: ((Array<Uri>?) -> Unit)? = null

    private val micLauncher = activity.registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        micCallback?.invoke(granted)
        micCallback = null
    }

    private val notificationLauncher = activity.registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        notificationCallback?.invoke(granted)
        notificationCallback = null
    }

    private val pdfLauncher = activity.registerForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri == null) {
            pdfCallback?.invoke(null)
            pdfCallback = null
            webFileChooserCallback?.invoke(null)
            webFileChooserCallback = null
            return@registerForActivityResult
        }

        try {
            activity.contentResolver.takePersistableUriPermission(
                uri,
                Intent.FLAG_GRANT_READ_URI_PERMISSION
            )
        } catch (_: SecurityException) {
            // Some providers only grant temporary read access; content:// URI remains valid for the session.
        }

        val meta = readPdfMetadata(uri)
        pdfCallback?.invoke(meta)
        pdfCallback = null
        webFileChooserCallback?.invoke(arrayOf(uri))
        webFileChooserCallback = null
    }

    fun hasMicrophonePermission(): Boolean {
        return ContextCompat.checkSelfPermission(
            activity,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED
    }

    fun requestMicrophonePermission(onResult: (Boolean) -> Unit) {
        if (hasMicrophonePermission()) {
            onResult(true)
            return
        }
        micCallback = onResult
        micLauncher.launch(Manifest.permission.RECORD_AUDIO)
    }

    fun hasNotificationPermission(): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                activity,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }
    }

    fun requestNotificationPermission(onResult: (Boolean) -> Unit) {
        if (hasNotificationPermission() || Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            onResult(true)
            return
        }
        notificationCallback = onResult
        notificationLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
    }

    private val audioLauncher = activity.registerForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri == null) {
            audioCallback?.invoke(null)
            audioCallback = null
            return@registerForActivityResult
        }
        try {
            activity.contentResolver.takePersistableUriPermission(
                uri,
                Intent.FLAG_GRANT_READ_URI_PERMISSION
            )
        } catch (_: SecurityException) {
            // Session read permission remains available for this URI.
        }
        val meta = readPdfMetadata(uri)
        audioCallback?.invoke(meta)
        audioCallback = null
    }

    fun pickPdf(onResult: (SelectedPdfMeta?) -> Unit) {
        pdfCallback = onResult
        pdfLauncher.launch(arrayOf("application/pdf"))
    }

    fun pickAudio(onResult: (SelectedPdfMeta?) -> Unit) {
        audioCallback = onResult
        audioLauncher.launch(arrayOf("audio/*"))
    }

    fun openWebFileChooser(mimeTypes: Array<String>, onResult: (Array<Uri>?) -> Unit) {
        webFileChooserCallback?.invoke(null)
        webFileChooserCallback = onResult
        val filter = if (mimeTypes.isNotEmpty() && mimeTypes.any { it.isNotBlank() }) {
            mimeTypes
        } else {
            arrayOf("application/pdf")
        }
        pdfLauncher.launch(filter)
    }

    private fun readPdfMetadata(uri: Uri): SelectedPdfMeta {
        var displayName = "document.pdf"
        var size = -1L
        activity.contentResolver.query(
            uri,
            arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE),
            null,
            null,
            null
        )?.use { cursor ->
            if (cursor.moveToFirst()) {
                val nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                val sizeIdx = cursor.getColumnIndex(OpenableColumns.SIZE)
                if (nameIdx >= 0) displayName = cursor.getString(nameIdx) ?: displayName
                if (sizeIdx >= 0 && !cursor.isNull(sizeIdx)) size = cursor.getLong(sizeIdx)
            }
        }
        return SelectedPdfMeta(uri = uri.toString(), name = displayName, sizeBytes = size)
    }
}
