package com.umc.laundryku.data

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import com.google.gson.Gson
import java.security.KeyStore
import java.security.MessageDigest
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

class SessionManager(context: Context) {
    private val prefs = context.getSharedPreferences("laundryku_secure_prefs", Context.MODE_PRIVATE)
    private val gson = Gson()
    private val keyAlias = "laundryku_session_aes_key_v1"

    private fun getOrCreateKey(): SecretKey? = runCatching {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getKey(keyAlias, null) as? SecretKey) ?: run {
            val keyGen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
            val spec = KeyGenParameterSpec.Builder(
                keyAlias,
                KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
            )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build()
            keyGen.init(spec)
            keyGen.generateKey()
        }
    }.getOrNull()

    private fun encrypt(plain: String): String {
        val key = getOrCreateKey() ?: return "PLAIN:$plain"
        return runCatching {
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.ENCRYPT_MODE, key)
            val iv = cipher.iv
            val encrypted = cipher.doFinal(plain.toByteArray(Charsets.UTF_8))
            val combined = ByteArray(iv.size + encrypted.size)
            System.arraycopy(iv, 0, combined, 0, iv.size)
            System.arraycopy(encrypted, 0, combined, iv.size, encrypted.size)
            "GCM:" + Base64.encodeToString(combined, Base64.NO_WRAP)
        }.getOrElse { "PLAIN:$plain" }
    }

    private fun decrypt(stored: String?): String? {
        if (stored.isNullOrBlank()) return null
        if (stored.startsWith("PLAIN:")) return stored.removePrefix("PLAIN:")
        if (!stored.startsWith("GCM:")) return stored
        val key = getOrCreateKey() ?: return null
        return runCatching {
            val raw = Base64.decode(stored.removePrefix("GCM:"), Base64.NO_WRAP)
            if (raw.size <= 12) return null
            val iv = raw.copyOfRange(0, 12)
            val body = raw.copyOfRange(12, raw.size)
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(128, iv))
            String(cipher.doFinal(body), Charsets.UTF_8)
        }.getOrNull()
    }

    private fun hashPin(pin: String): String {
        val digest = MessageDigest.getInstance("SHA-256").digest("laundryku_pin_salt:$pin".toByteArray())
        return digest.joinToString("") { "%02x".format(it) }
    }

    fun saveSession(token: String, user: UserDto) {
        prefs.edit()
            .putString("token_enc", encrypt(token))
            .putString("user_enc", encrypt(gson.toJson(user)))
            .apply()
    }

    fun updateToken(token: String) {
        prefs.edit().putString("token_enc", encrypt(token)).apply()
    }

    fun getToken(): String? = decrypt(prefs.getString("token_enc", null))

    fun getUser(): UserDto? {
        val raw = decrypt(prefs.getString("user_enc", null)) ?: return null
        return runCatching { gson.fromJson(raw, UserDto::class.java) }.getOrNull()
    }

    fun setAppPin(pin: String?) {
        if (pin.isNullOrBlank()) {
            prefs.edit().remove("app_pin_hash").apply()
        } else {
            prefs.edit().putString("app_pin_hash", hashPin(pin)).apply()
        }
    }

    fun hasAppPin(): Boolean = !prefs.getString("app_pin_hash", null).isNullOrBlank()

    fun verifyAppPin(pin: String): Boolean {
        val saved = prefs.getString("app_pin_hash", null) ?: return true
        return saved == hashPin(pin)
    }

    fun clear() {
        prefs.edit()
            .remove("token_enc")
            .remove("user_enc")
            .apply()
    }
}
