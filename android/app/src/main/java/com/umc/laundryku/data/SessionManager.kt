package com.umc.laundryku.data

import android.content.Context
import com.google.gson.Gson

class SessionManager(context: Context) {
    private val prefs = context.getSharedPreferences("laundryku_prefs", Context.MODE_PRIVATE)
    private val gson = Gson()

    fun saveSession(token: String, user: UserDto) {
        prefs.edit()
            .putString("token", token)
            .putString("user_json", gson.toJson(user))
            .apply()
    }

    fun getToken(): String? = prefs.getString("token", null)

    fun getUser(): UserDto? {
        val raw = prefs.getString("user_json", null) ?: return null
        return runCatching { gson.fromJson(raw, UserDto::class.java) }.getOrNull()
    }

    fun clear() {
        prefs.edit().clear().apply()
    }
}
