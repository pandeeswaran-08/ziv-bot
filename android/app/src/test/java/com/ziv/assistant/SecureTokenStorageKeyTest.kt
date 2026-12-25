package com.ziv.assistant

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SecureTokenStorageKeyTest {

    private val keyPattern = Regex("^[a-zA-Z0-9_.-]{1,64}$")

    @Test
    fun validKeysAreAccepted() {
        assertTrue(keyPattern.matches("auth_access_token"))
        assertTrue(keyPattern.matches("ziv.refresh.1"))
    }

    @Test
    fun invalidKeysAreRejected() {
        assertFalse(keyPattern.matches(""))
        assertFalse(keyPattern.matches("../etc/passwd"))
        assertFalse(keyPattern.matches("bad key with spaces"))
    }
}
