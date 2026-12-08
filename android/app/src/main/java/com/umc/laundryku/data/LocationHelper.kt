package com.umc.laundryku.data

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.location.Geocoder
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.CancellationSignal
import android.os.Looper
import androidx.core.content.ContextCompat
import com.google.gson.Gson
import com.google.gson.JsonArray
import com.google.gson.JsonObject
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import okhttp3.OkHttpClient
import okhttp3.Request
import java.net.URLEncoder
import java.util.Locale
import java.util.concurrent.TimeUnit
import kotlin.coroutines.resume
import kotlin.math.abs
import kotlin.math.roundToInt

data class ResolvedLocation(
    val lat: Double,
    val lng: Double,
    val address: String,
    val district: String
)

data class PlaceSuggestion(
    val title: String,
    val address: String,
    val district: String,
    val lat: Double,
    val lng: Double
)

object LocationHelper {
    private val gson = Gson()
    private val httpClient: OkHttpClient by lazy {
        OkHttpClient.Builder()
            .connectTimeout(7, TimeUnit.SECONDS)
            .readTimeout(8, TimeUnit.SECONDS)
            .build()
    }

    private const val USER_AGENT = "LaundryKuAndroid/1.0 (https://laundryku-web.vercel.app)"

    fun hasLocationPermission(context: Context): Boolean {
        val fine = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        val coarse = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
        return fine || coarse
    }

    private fun isValidCoord(loc: Location?): Boolean {
        if (loc == null) return false
        return !(abs(loc.latitude) < 0.0001 && abs(loc.longitude) < 0.0001)
    }

    private fun round6(v: Double): Double = (v * 1_000_000.0).roundToInt() / 1_000_000.0

    @SuppressLint("MissingPermission")
    suspend fun getCurrentDeviceLocation(context: Context): Pair<Double, Double>? {
        if (!hasLocationPermission(context)) return null
        val lm = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return null

        val candidateProviders = buildList {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                add(LocationManager.FUSED_PROVIDER)
            }
            add(LocationManager.GPS_PROVIDER)
            add(LocationManager.NETWORK_PROVIDER)
            add(LocationManager.PASSIVE_PROVIDER)
        }.distinct()

        // 1. Try fresh active fix first (API 30+ getCurrentLocation / API < 30 single update)
        val activeProviders = candidateProviders.filter { p ->
            p != LocationManager.PASSIVE_PROVIDER && runCatching { lm.isProviderEnabled(p) }.getOrDefault(false)
        }
        for (provider in activeProviders) {
            val fresh = withTimeoutOrNull(5500L) {
                requestSingleFix(context, lm, provider)
            }
            if (isValidCoord(fresh)) {
                return round6(fresh!!.latitude) to round6(fresh.longitude)
            }
        }

        // 2. Fallback to freshest valid lastKnownLocation across all providers
        val bestLast = candidateProviders
            .mapNotNull { p -> runCatching { lm.getLastKnownLocation(p) }.getOrNull() }
            .filter { isValidCoord(it) }
            .maxByOrNull { it.time }

        if (bestLast != null) {
            return round6(bestLast.latitude) to round6(bestLast.longitude)
        }
        return null
    }

    @SuppressLint("MissingPermission")
    private suspend fun requestSingleFix(
        context: Context,
        lm: LocationManager,
        provider: String
    ): Location? = suspendCancellableCoroutine { cont ->
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val signal = CancellationSignal()
            cont.invokeOnCancellation { signal.cancel() }
            runCatching {
                lm.getCurrentLocation(
                    provider,
                    signal,
                    ContextCompat.getMainExecutor(context)
                ) { loc ->
                    if (cont.isActive) cont.resume(loc)
                }
            }.onFailure {
                if (cont.isActive) cont.resume(null)
            }
        } else {
            val listener = object : LocationListener {
                override fun onLocationChanged(location: Location) {
                    runCatching { lm.removeUpdates(this) }
                    if (cont.isActive) cont.resume(location)
                }
                @Deprecated("Deprecated in Java")
                override fun onStatusChanged(provider: String?, status: Int, extras: android.os.Bundle?) {}
                override fun onProviderEnabled(provider: String) {}
                override fun onProviderDisabled(provider: String) {}
            }
            cont.invokeOnCancellation { runCatching { lm.removeUpdates(listener) } }
            runCatching {
                @Suppress("DEPRECATION")
                lm.requestSingleUpdate(provider, listener, Looper.getMainLooper())
            }.onFailure {
                if (cont.isActive) cont.resume(null)
            }
        }
    }

    private fun JsonObject.str(key: String): String? =
        get(key)?.takeIf { !it.isJsonNull }?.asString?.trim()?.takeIf { it.isNotBlank() }

    private fun formatNominatim(obj: JsonObject): Pair<String, String> {
        val addr = obj.getAsJsonObject("address")
        if (addr != null) {
            val road = addr.str("road")
                ?: addr.str("pedestrian")
                ?: addr.str("residential")
                ?: addr.str("neighbourhood")
                ?: addr.str("hamlet")
            val house = addr.str("house_number")
            val street = listOfNotNull(road, house?.let { "No. $it" }).joinToString(" ").trim()
            val village = addr.str("village") ?: addr.str("suburb") ?: addr.str("quarter") ?: addr.str("city_block")
            val subdistrict = addr.str("city_district") ?: addr.str("subdistrict") ?: addr.str("municipality")
            val city = addr.str("city") ?: addr.str("town") ?: addr.str("county") ?: addr.str("state_district")
            val postcode = addr.str("postcode")

            val parts = listOfNotNull(street.takeIf { it.isNotBlank() }, village, subdistrict, city, postcode).distinct()
            val district = listOfNotNull(subdistrict ?: village, city).distinct().joinToString(", ").ifBlank { "Cirebon" }
            if (parts.size >= 2) {
                return parts.joinToString(", ") to district
            }
        }
        val display = obj.str("display_name")
            ?.split(",")
            ?.map { it.trim() }
            ?.filter { it.isNotBlank() }
            ?.take(4)
            ?.joinToString(", ")
            .orEmpty()
        return display to "Cirebon"
    }

    suspend fun reverseGeocodeIndonesian(
        context: Context,
        lat: Double,
        lng: Double
    ): ResolvedLocation = withContext(Dispatchers.IO) {
        val cleanLat = round6(lat)
        val cleanLng = round6(lng)

        // 1. Primary: OpenStreetMap Nominatim (Indonesian locale, reliable on phones & emulators)
        val fromOsm = runCatching {
            val url = "https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=$cleanLat&lon=$cleanLng&accept-language=id&addressdetails=1"
            val req = Request.Builder()
                .url(url)
                .header("User-Agent", USER_AGENT)
                .header("Accept", "application/json")
                .build()
            httpClient.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@use null
                val body = resp.body?.string() ?: return@use null
                val obj = gson.fromJson(body, JsonObject::class.java) ?: return@use null
                val (addr, dist) = formatNominatim(obj)
                if (addr.isNotBlank()) ResolvedLocation(cleanLat, cleanLng, addr, dist) else null
            }
        }.getOrNull()
        if (fromOsm != null) return@withContext fromOsm

        // 2. Fallback: Android native Geocoder
        val fromAndroid = runCatching {
            if (!Geocoder.isPresent()) return@runCatching null
            val geocoder = Geocoder(context, Locale("id", "ID"))
            @Suppress("DEPRECATION")
            val list = geocoder.getFromLocation(cleanLat, cleanLng, 1)
            val first = list?.firstOrNull() ?: return@runCatching null
            val line = first.getAddressLine(0)?.trim().orEmpty()
            val dist = listOfNotNull(first.subLocality, first.locality ?: first.subAdminArea)
                .distinct()
                .joinToString(", ")
                .ifBlank { "Cirebon" }
            if (line.isNotBlank()) ResolvedLocation(cleanLat, cleanLng, line, dist) else null
        }.getOrNull()
        if (fromAndroid != null) return@withContext fromAndroid

        ResolvedLocation(cleanLat, cleanLng, "Koordinat $cleanLat, $cleanLng", "Cirebon")
    }

    suspend fun searchAddressIndonesia(query: String): List<PlaceSuggestion> = withContext(Dispatchers.IO) {
        val clean = query.trim()
        if (clean.length < 3) return@withContext emptyList()
        runCatching {
            val qEnc = URLEncoder.encode(clean, "UTF-8")
            val url = "https://nominatim.openstreetmap.org/search?format=jsonv2&q=$qEnc&countrycodes=id&accept-language=id&addressdetails=1&limit=5&viewbox=108.35,-6.60,108.75,-6.90"
            val req = Request.Builder()
                .url(url)
                .header("User-Agent", USER_AGENT)
                .header("Accept", "application/json")
                .build()
            httpClient.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@use emptyList()
                val body = resp.body?.string() ?: return@use emptyList()
                val arr: JsonArray = gson.fromJson(body, JsonArray::class.java) ?: return@use emptyList()
                arr.mapNotNull { el ->
                    val obj = el.asJsonObject
                    val lat = obj.str("lat")?.toDoubleOrNull() ?: return@mapNotNull null
                    val lon = obj.str("lon")?.toDoubleOrNull() ?: return@mapNotNull null
                    val (address, district) = formatNominatim(obj)
                    val title = obj.str("name") ?: address.substringBefore(",").ifBlank { clean }
                    PlaceSuggestion(
                        title = title,
                        address = address.ifBlank { obj.str("display_name") ?: title },
                        district = district,
                        lat = round6(lat),
                        lng = round6(lon)
                    )
                }
            }
        }.getOrDefault(emptyList())
    }
}
