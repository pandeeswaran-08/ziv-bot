package com.ziv.assistant.storage

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey

class SecureTokenStorage(context: Context) {

    private val prefs: SharedPreferences by lazy {
        val masterKey = MasterKey.Builder(context.applicationContext)
            .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
            .build()

        EncryptedSharedPreferences.create(
            context.applicationContext,
            PREFS_NAME,
            masterKey,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
        )
    }

    fun isValidKey(key: String): Boolean = KEY_PATTERN.matches(key)

    fun saveToken(key: String, value: String): Boolean {
        if (!isValidKey(key) || value.length > MAX_TOKEN_LENGTH) return false
        prefs.edit().putString(key, value).apply()
        return true
    }

    fun readToken(key: String): String? {
        if (!isValidKey(key)) return null
        return prefs.getString(key, null)
    }

    fun clearToken(key: String): Boolean {
        if (!isValidKey(key)) return false
        prefs.edit().remove(key).apply()
        return true
    }

    companion object {
        private const val PREFS_NAME = "ziv_secure_tokens"
        private const val MAX_TOKEN_LENGTH = 4096
        private val KEY_PATTERN = Regex("^[a-zA-Z0-9_.-]{1,64}$")
    }
}
