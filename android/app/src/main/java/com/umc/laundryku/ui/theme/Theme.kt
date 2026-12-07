package com.umc.laundryku.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import java.text.NumberFormat
import java.util.Locale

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

fun clientPaymentFee(channel: String, base: Int): Int = when {
    channel == "cod" || channel == "cash" -> 0
    channel == "qris" -> maxOf(500, Math.round(base * 0.007).toInt())
    channel == "gopay" || channel == "shopeepay" -> 1500
    channel.startsWith("va_") -> 4000
    channel == "alfamart" || channel == "indomaret" -> 2500
    channel == "akulaku" || channel == "kredivo" -> 2000
    else -> 0
}
