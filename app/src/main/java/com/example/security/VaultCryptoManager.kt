package com.example.security

import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import java.net.URI
import java.security.KeyStore
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.Base64
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec

interface VaultCipher {
    fun encrypt(plaintext: String): String
    fun decrypt(ciphertext: String): String
    fun fingerprint(secret: String): String
}

/**
 * Production Android Keystore AES-256-GCM cipher.
 * Encryption keys remain non-exportable inside the Android Keystore hardware/system module.
 */
class AndroidKeystoreVaultCipher(
    private val alias: String = KEY_ALIAS
) : VaultCipher {

    private val random = SecureRandom()

    private fun getOrCreateKey(): SecretKey {
        val keyStore = KeyStore.getInstance(ANDROID_KEYSTORE).apply { load(null) }
        val existing = keyStore.getKey(alias, null) as? SecretKey
        if (existing != null) return existing

        val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, ANDROID_KEYSTORE)
        val spec = KeyGenParameterSpec.Builder(
            alias,
            KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
        )
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .setRandomizedEncryptionRequired(true)
            .build()
        generator.init(spec)
        return generator.generateKey()
    }

    override fun encrypt(plaintext: String): String {
        if (plaintext.isEmpty()) return ""
        val cipher = Cipher.getInstance(AES_GCM_TRANSFORMATION)
        cipher.init(Cipher.ENCRYPT_MODE, getOrCreateKey())
        val iv = cipher.iv
        val encrypted = cipher.doFinal(plaintext.toByteArray(Charsets.UTF_8))
        val ivB64 = Base64.getEncoder().encodeToString(iv)
        val ctB64 = Base64.getEncoder().encodeToString(encrypted)
        return "$PREFIX_V1:$ivB64:$ctB64"
    }

    override fun decrypt(ciphertext: String): String {
        if (ciphertext.isBlank()) return ""
        if (!ciphertext.startsWith("$PREFIX_V1:")) {
            throw IllegalArgumentException("Unsupported vault ciphertext format")
        }
        val parts = ciphertext.split(":")
        if (parts.size != 3) throw IllegalArgumentException("Malformed vault ciphertext")
        val iv = Base64.getDecoder().decode(parts[1])
        val encrypted = Base64.getDecoder().decode(parts[2])
        val cipher = Cipher.getInstance(AES_GCM_TRANSFORMATION)
        cipher.init(Cipher.DECRYPT_MODE, getOrCreateKey(), GCMParameterSpec(GCM_TAG_BITS, iv))
        val plainBytes = cipher.doFinal(encrypted)
        return String(plainBytes, Charsets.UTF_8)
    }

    override fun fingerprint(secret: String): String {
        if (secret.isBlank()) return ""
        val digest = MessageDigest.getInstance("SHA-256")
            .digest(("lukulu-vault-fp:$secret").toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }.take(24)
    }

    companion object {
        private const val ANDROID_KEYSTORE = "AndroidKeyStore"
        private const val KEY_ALIAS = "lukulu_hq_vault_aes256_gcm_v1"
        private const val AES_GCM_TRANSFORMATION = "AES/GCM/NoPadding"
        private const val GCM_TAG_BITS = 128
        private const val PREFIX_V1 = "v1"
    }
}

/**
 * Pure JVM AES-256-GCM cipher used for local Robolectric/JVM tests and passphrase-wrapped backups.
 */
class SoftwareAesGcmVaultCipher(
    rawKeyBytes: ByteArray = ByteArray(32).apply { SecureRandom().nextBytes(this) }
) : VaultCipher {
    private val keySpec = SecretKeySpec(rawKeyBytes.copyOf(32), "AES")
    private val random = SecureRandom()

    override fun encrypt(plaintext: String): String {
        if (plaintext.isEmpty()) return ""
        val iv = ByteArray(12).also { random.nextBytes(it) }
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, keySpec, GCMParameterSpec(128, iv))
        val encrypted = cipher.doFinal(plaintext.toByteArray(Charsets.UTF_8))
        val ivB64 = Base64.getEncoder().encodeToString(iv)
        val ctB64 = Base64.getEncoder().encodeToString(encrypted)
        return "v1:$ivB64:$ctB64"
    }

    override fun decrypt(ciphertext: String): String {
        if (ciphertext.isBlank()) return ""
        val parts = ciphertext.split(":")
        require(parts.size == 3 && parts[0] == "v1") { "Invalid ciphertext envelope" }
        val iv = Base64.getDecoder().decode(parts[1])
        val encrypted = Base64.getDecoder().decode(parts[2])
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, keySpec, GCMParameterSpec(128, iv))
        return String(cipher.doFinal(encrypted), Charsets.UTF_8)
    }

    override fun fingerprint(secret: String): String {
        if (secret.isBlank()) return ""
        val digest = MessageDigest.getInstance("SHA-256")
            .digest(("lukulu-vault-fp:$secret").toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }.take(24)
    }
}

class VaultCryptoManager(
    private val cipher: VaultCipher = createDefaultCipher()
) {
    private val secureRandom = SecureRandom()

    fun encryptPassword(plainPassword: String): String {
        if (plainPassword.isEmpty()) return ""
        return cipher.encrypt(plainPassword)
    }

    fun decryptPassword(encryptedPassword: String): String {
        if (encryptedPassword.isBlank()) return ""
        return cipher.decrypt(encryptedPassword)
    }

    fun passwordFingerprint(plainPassword: String): String {
        return cipher.fingerprint(plainPassword)
    }

    /**
     * Evaluates password security without leaking or returning the password value.
     */
    fun evaluateStrength(password: String): String {
        if (password.isBlank()) return "Unset"
        var score = 0
        if (password.length >= 12) score += 2 else if (password.length >= 8) score += 1
        if (password.any { it.isUpperCase() }) score += 1
        if (password.any { it.isLowerCase() }) score += 1
        if (password.any { it.isDigit() }) score += 1
        if (password.any { !it.isLetterOrDigit() }) score += 1
        return when {
            password.length < 8 -> "Weak"
            score >= 5 -> "Strong"
            score >= 3 -> "Moderate"
            else -> "Weak"
        }
    }

    /**
     * Generates a cryptographically random strong password (18 chars, mixed classes).
     */
    fun generateStrongPassword(length: Int = 18): String {
        val upper = "ABCDEFGHJKLMNPQRSTUVWXYZ"
        val lower = "abcdefghijkmnopqrstuvwxyz"
        val digits = "23456789"
        val symbols = "!@#$%^&*-_=+"
        val all = upper + lower + digits + symbols
        val chars = ArrayList<Char>(length.coerceAtLeast(12))
        chars.add(upper[secureRandom.nextInt(upper.length)])
        chars.add(lower[secureRandom.nextInt(lower.length)])
        chars.add(digits[secureRandom.nextInt(digits.length)])
        chars.add(symbols[secureRandom.nextInt(symbols.length)])
        while (chars.size < length.coerceAtLeast(12)) {
            chars.add(all[secureRandom.nextInt(all.length)])
        }
        for (i in chars.lastIndex downTo 1) {
            val j = secureRandom.nextInt(i + 1)
            val tmp = chars[i]
            chars[i] = chars[j]
            chars[j] = tmp
        }
        return chars.joinToString("")
    }

    /**
     * Salted PBKDF2-HMAC-SHA256 hash for the Vault Master Passcode.
     */
    fun hashPasscode(passcode: String): String {
        require(passcode.length >= 6) { "Master passcode must be at least 6 characters" }
        val salt = ByteArray(16).also { secureRandom.nextBytes(it) }
        val derived = pbkdf2(passcode.toCharArray(), salt, PBKDF2_ITERATIONS, 256)
        val saltB64 = Base64.getEncoder().encodeToString(salt)
        val hashB64 = Base64.getEncoder().encodeToString(derived)
        return "pbkdf2:$PBKDF2_ITERATIONS:$saltB64:$hashB64"
    }

    fun verifyPasscode(passcode: String, storedHash: String): Boolean {
        if (passcode.isBlank() || storedHash.isBlank()) return false
        val parts = storedHash.split(":")
        if (parts.size != 4 || parts[0] != "pbkdf2") return false
        val iterations = parts[1].toIntOrNull() ?: return false
        val salt = runCatching { Base64.getDecoder().decode(parts[2]) }.getOrNull() ?: return false
        val expected = runCatching { Base64.getDecoder().decode(parts[3]) }.getOrNull() ?: return false
        val actual = pbkdf2(passcode.toCharArray(), salt, iterations, expected.size * 8)
        return MessageDigest.isEqual(expected, actual)
    }

    /**
     * Wraps sensitive backup JSON with AES-256-GCM derived from a user backup passphrase via PBKDF2.
     */
    fun encryptBackupEnvelope(plaintextJson: String, passphrase: String): String {
        require(passphrase.length >= 8) { "Backup passphrase must be at least 8 characters" }
        val salt = ByteArray(16).also { secureRandom.nextBytes(it) }
        val keyBytes = pbkdf2(passphrase.toCharArray(), salt, PBKDF2_ITERATIONS, 256)
        val iv = ByteArray(12).also { secureRandom.nextBytes(it) }
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, SecretKeySpec(keyBytes, "AES"), GCMParameterSpec(128, iv))
        val encrypted = cipher.doFinal(plaintextJson.toByteArray(Charsets.UTF_8))
        val enc = Base64.getEncoder()
        return "lukulu-vault-enc-v1:${enc.encodeToString(salt)}:${enc.encodeToString(iv)}:${enc.encodeToString(encrypted)}"
    }

    fun decryptBackupEnvelope(envelope: String, passphrase: String): String {
        val parts = envelope.trim().split(":")
        require(parts.size == 4 && parts[0] == "lukulu-vault-enc-v1") { "Invalid encrypted vault backup file" }
        val dec = Base64.getDecoder()
        val salt = dec.decode(parts[1])
        val iv = dec.decode(parts[2])
        val payload = dec.decode(parts[3])
        val keyBytes = pbkdf2(passphrase.toCharArray(), salt, PBKDF2_ITERATIONS, 256)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, SecretKeySpec(keyBytes, "AES"), GCMParameterSpec(128, iv))
        return String(cipher.doFinal(payload), Charsets.UTF_8)
    }

    private fun pbkdf2(chars: CharArray, salt: ByteArray, iterations: Int, bits: Int): ByteArray {
        val spec = PBEKeySpec(chars, salt, iterations, bits)
        return try {
            SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded
        } finally {
            spec.clearPassword()
        }
    }

    companion object {
        private const val PBKDF2_ITERATIONS = 120_000

        fun createDefaultCipher(): VaultCipher {
            return try {
                val ks = KeyStore.getInstance("AndroidKeyStore")
                ks.load(null)
                AndroidKeystoreVaultCipher()
            } catch (_: Exception) {
                SoftwareAesGcmVaultCipher()
            }
        }

        /**
         * Restricts outbound browser launches to safe http/https URLs only.
         * Rejects javascript:, file:, data:, intent:, or empty hosts.
         */
        fun sanitizeLaunchUrl(rawUrl: String): String? {
            val trimmed = rawUrl.trim()
            if (trimmed.isBlank()) return null
            val candidate = if ("://" !in trimmed) "https://$trimmed" else trimmed
            val parsed = runCatching { URI(candidate) }.getOrNull() ?: return null
            val scheme = parsed.scheme?.lowercase() ?: return null
            if (scheme != "http" && scheme != "https") return null
            val host = parsed.host?.trim().orEmpty()
            if (host.isBlank() || !host.contains('.')) return null
            return parsed.toString()
        }

        fun maskEmail(email: String): String {
            val trimmed = email.trim()
            if (trimmed.isBlank()) return ""
            val at = trimmed.indexOf('@')
            if (at <= 1) return trimmed
            val local = trimmed.substring(0, at)
            val domain = trimmed.substring(at)
            val visible = local.take(2)
            return "$visible***$domain"
        }

        fun maskSecret(length: Int = 10): String = "•".repeat(length.coerceIn(6, 12))
    }
}
