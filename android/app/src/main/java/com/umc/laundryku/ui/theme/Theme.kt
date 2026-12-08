package com.umc.laundryku.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

val WarmAlabaster = Color(0xFFF4F2EE)
val PureWhite = Color(0xFFFFFFFF)
val SoftTray = Color(0xFFEAE7E0)
val HairlineBorder = Color(0x1411181C)
val ForestTeal = Color(0xFF156156)
val ForestTealBright = Color(0xFF1E8A78)
val ForestTealDark = Color(0xFF0C3A33)
val ForestTealTint = Color(0xFFE6F2EF)
val MintGlow = Color(0xFF8CF0DA)
val Terracotta = Color(0xFFC86438)
val TerracottaTint = Color(0xFFFAEDE7)
val SapphireBlue = Color(0xFF1266D4)
val SapphireTint = Color(0xFFE7F0FD)
val SapphireMid = Color(0xFF0B469B)
val SapphireDark = Color(0xFF072C66)
val ObsidianLight = Color(0xFF273236)
val ObsidianDark = Color(0xFF101618)
val InkPrimary = Color(0xFF11181C)
val InkSecondary = Color(0xFF4B524D)
val InkMuted = Color(0xFF767E78)
val StatusSuccess = Color(0xFF16794B)
val StatusSuccessBg = Color(0xFFE5F6EE)
val StatusWarn = Color(0xFFA85E12)
val StatusWarnBg = Color(0xFFFDF3E3)
val StatusDanger = Color(0xFFC53030)
val StatusDangerBg = Color(0xFFFDECEC)

private val LaundryColorScheme = lightColorScheme(
    primary = ForestTeal,
    onPrimary = PureWhite,
    primaryContainer = ForestTealTint,
    onPrimaryContainer = ForestTealDark,
    secondary = Terracotta,
    onSecondary = PureWhite,
    secondaryContainer = TerracottaTint,
    onSecondaryContainer = Terracotta,
    background = WarmAlabaster,
    onBackground = InkPrimary,
    surface = PureWhite,
    onSurface = InkPrimary,
    surfaceVariant = SoftTray,
    onSurfaceVariant = InkSecondary,
    error = StatusDanger,
    onError = PureWhite,
)

@Composable
fun LaundryKuTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = LaundryColorScheme,
        content = content
    )
}

fun formatRupiah(amount: Double): String {
    val nf = NumberFormat.getNumberInstance(Locale("id", "ID"))
    return "Rp ${nf.format(amount.toLong())}"
}

fun formatRupiah(amount: Int): String = formatRupiah(amount.toDouble())

fun statusLabel(status: String): String = when (status) {
    "menunggu_jemput" -> "Menunggu Jemput"
    "dijemput_kurir" -> "Dijemput Kurir"
    "antrean_cuci" -> "Antrean Cuci"
    "sedang_dicuci" -> "Sedang Dicuci"
    "setrika_packing" -> "Setrika & Packing"
    "siap_antar" -> "Siap Antar"
    "diantar_kurir" -> "Diantar Kurir"
    "selesai" -> "Selesai"
    "dibatalkan" -> "Dibatalkan"
    else -> status
}

fun statusProgressStep(status: String): Float = when (status) {
    "menunggu_jemput" -> 0.16f
    "dijemput_kurir" -> 0.30f
    "antrean_cuci" -> 0.44f
    "sedang_dicuci" -> 0.58f
    "setrika_packing" -> 0.72f
    "siap_antar" -> 0.84f
    "diantar_kurir" -> 0.92f
    "selesai" -> 1.0f
    else -> 0.18f
}

fun paymentStatusLabel(status: String): String = when (status) {
    "belum_bayar" -> "Belum Bayar"
    "menunggu_pembayaran" -> "Menunggu Bayar"
    "lunas" -> "Lunas"
    "kadaluarsa" -> "Kedaluwarsa"
    "gagal" -> "Gagal"
    else -> status
}

fun parseIsoTimeMillis(iso: String?): Long? {
    if (iso.isNullOrBlank()) return null
    val patterns = listOf(
        "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",
        "yyyy-MM-dd'T'HH:mm:ss'Z'",
        "yyyy-MM-dd'T'HH:mm:ss.SSSXXX",
        "yyyy-MM-dd'T'HH:mm:ssXXX",
        "yyyy-MM-dd HH:mm:ss Z"
    )
    for (p in patterns) {
        try {
            val sdf = SimpleDateFormat(p, Locale.US)
            if (p.endsWith("'Z'")) sdf.timeZone = TimeZone.getTimeZone("UTC")
            val parsed = sdf.parse(iso.trim())
            if (parsed != null) return parsed.time
        } catch (_: Exception) {
        }
    }
    return null
}

fun formatWibDateTime(iso: String?): String {
    val ms = parseIsoTimeMillis(iso) ?: return "-"
    val sdf = SimpleDateFormat("dd MMM yyyy, HH:mm", Locale("id", "ID"))
    sdf.timeZone = TimeZone.getTimeZone("Asia/Jakarta")
    return "${sdf.format(Date(ms))} WIB"
}

fun formatWibShortDate(iso: String?): String {
    val ms = parseIsoTimeMillis(iso) ?: return "-"
    val sdf = SimpleDateFormat("dd MMM yyyy", Locale("id", "ID"))
    sdf.timeZone = TimeZone.getTimeZone("Asia/Jakarta")
    return sdf.format(Date(ms))
}

data class CountdownInfo(val expired: Boolean, val text: String, val urgent: Boolean)

fun formatCountdownLabel(iso: String?, nowMs: Long = System.currentTimeMillis()): CountdownInfo {
    val target = parseIsoTimeMillis(iso) ?: return CountdownInfo(false, "", false)
    val diff = target - nowMs
    if (diff <= 0L) return CountdownInfo(true, "Waktu habis", true)
    val totalSec = diff / 1000L
    val hours = totalSec / 3600L
    val mins = (totalSec % 3600L) / 60L
    val secs = totalSec % 60L
    val text = if (hours > 0) {
        "%d jam %02d mnt %02d dtk".format(hours, mins, secs)
    } else {
        "%02d mnt %02d dtk".format(mins, secs)
    }
    return CountdownInfo(false, text, diff <= 5 * 60_000L)
}

data class VoucherExpiryInfo(val label: String, val soon: Boolean)

fun formatVoucherExpiryLabel(iso: String?): VoucherExpiryInfo {
    val target = parseIsoTimeMillis(iso) ?: return VoucherExpiryInfo("-", false)
    val diff = target - System.currentTimeMillis()
    if (diff <= 0L) return VoucherExpiryInfo("Sudah berakhir", true)
    val days = ((diff + 86_399_999L) / 86_400_000L).toInt()
    val dateStr = formatWibShortDate(iso)
    return when {
        days <= 1 -> VoucherExpiryInfo("Berakhir hari ini ($dateStr)", true)
        days <= 3 -> VoucherExpiryInfo("Sisa $days hari · s/d $dateStr", true)
        else -> VoucherExpiryInfo("Berlaku s/d $dateStr", false)
    }
}
