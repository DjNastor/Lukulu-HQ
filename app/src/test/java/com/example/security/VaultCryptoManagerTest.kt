package com.example.security

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class VaultCryptoManagerTest {

    private fun testCrypto(): VaultCryptoManager {
        val key = ByteArray(32) { i -> (i * 7 + 3).toByte() }
        return VaultCryptoManager(SoftwareAesGcmVaultCipher(key))
    }

    @Test
    fun aesGcmEncryptDecryptRoundtripUsesRandomIvAndNeverStoresPlaintext() {
        val crypto = testCrypto()
        val secret = "Pr0m0ly!Lukulu#2026"
        val enc1 = crypto.encryptPassword(secret)
        val enc2 = crypto.encryptPassword(secret)

        assertTrue(enc1.startsWith("v1:"))
        assertFalse(enc1.contains(secret))
        assertNotEquals(enc1, enc2)
        assertEquals(secret, crypto.decryptPassword(enc1))
        assertEquals(secret, crypto.decryptPassword(enc2))
    }

    @Test
    fun masterPasscodeHashVerifiesCorrectPasscodeAndRejectsWrongPasscode() {
        val crypto = testCrypto()
        val hash = crypto.hashPasscode("LukuluMaster99!")

        assertTrue(hash.startsWith("pbkdf2:"))
        assertTrue(crypto.verifyPasscode("LukuluMaster99!", hash))
        assertFalse(crypto.verifyPasscode("WrongPasscode", hash))
        assertFalse(crypto.verifyPasscode("", hash))
    }

    @Test
    fun backupEnvelopeEncryptsAndRejectsWrongPassphrase() {
        val crypto = testCrypto()
        val payload = """{"platforms":[{"platformName":"Promoly"}]}"""
        val envelope = crypto.encryptBackupEnvelope(payload, "CorrectHorseBattery1")

        assertTrue(envelope.startsWith("lukulu-vault-enc-v1:"))
        assertFalse(envelope.contains("Promoly"))
        assertEquals(payload, crypto.decryptBackupEnvelope(envelope, "CorrectHorseBattery1"))

        val failed = runCatching {
            crypto.decryptBackupEnvelope(envelope, "WrongPassphrase99")
        }
        assertTrue(failed.isFailure)
    }

    @Test
    fun sanitizeLaunchUrlPermitsHttpsAndRejectsUnsafeSchemes() {
        assertEquals("https://promoly.com", VaultCryptoManager.sanitizeLaunchUrl("https://promoly.com"))
        assertEquals("https://promoly.com", VaultCryptoManager.sanitizeLaunchUrl("promoly.com"))
        assertEquals("http://localhost.localdomain", VaultCryptoManager.sanitizeLaunchUrl("http://localhost.localdomain"))
        assertNull(VaultCryptoManager.sanitizeLaunchUrl("javascript:alert(1)"))
        assertNull(VaultCryptoManager.sanitizeLaunchUrl("file:///etc/passwd"))
        assertNull(VaultCryptoManager.sanitizeLaunchUrl("data:text/html,<script>alert(1)</script>"))
        assertNull(VaultCryptoManager.sanitizeLaunchUrl("not a url"))
    }

    @Test
    fun passwordStrengthAndGeneratorMeetSecurityBaseline() {
        val crypto = testCrypto()
        assertEquals("Unset", crypto.evaluateStrength(""))
        assertEquals("Weak", crypto.evaluateStrength("12345"))
        assertEquals("Moderate", crypto.evaluateStrength("Lukulu2026"))
        assertEquals("Strong", crypto.evaluateStrength("Lukulu#HQ!2026Strong"))

        val generated = crypto.generateStrongPassword()
        assertTrue(generated.length >= 16)
        assertEquals("Strong", crypto.evaluateStrength(generated))
    }
}
