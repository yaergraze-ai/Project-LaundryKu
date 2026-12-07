package com.umc.laundryku.ui

import androidx.annotation.DrawableRes
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.umc.laundryku.R
import com.umc.laundryku.ui.theme.*
import kotlin.math.*

/* 100% Authentic Official Bundled Transparent PNG Payment Logos (Zero text boxes / zero drawn SVG) */
@DrawableRes
fun paymentLogoDrawable(channel: String?): Int = when (channel?.lowercase()?.trim()) {
    "qris" -> R.drawable.pay_qris
    "dana" -> R.drawable.pay_dana
    "gopay" -> R.drawable.pay_gopay
    "ovo" -> R.drawable.pay_ovo
    "shopeepay" -> R.drawable.pay_shopeepay
    "va_bca" -> R.drawable.pay_va_bca
    "va_mandiri" -> R.drawable.pay_va_mandiri
    "va_bni" -> R.drawable.pay_va_bni
    "va_bri" -> R.drawable.pay_va_bri
    "va_permata" -> R.drawable.pay_va_permata
    "va_cimb" -> R.drawable.pay_va_cimb
    "va_bsi" -> R.drawable.pay_va_bsi
    "alfamart" -> R.drawable.pay_alfamart
    "indomaret" -> R.drawable.pay_indomaret
    "akulaku" -> R.drawable.pay_akulaku
    "kredivo" -> R.drawable.pay_kredivo
    else -> R.drawable.pay_cod
}

val ALL_PAYMENT_LOGO_KEYS = listOf(
    "qris", "dana", "gopay", "ovo", "shopeepay",
    "va_bca", "va_mandiri", "va_bni", "va_bri", "va_permata", "va_cimb", "va_bsi",
    "alfamart", "indomaret", "akulaku", "kredivo", "cod"
)

@DrawableRes
fun servicePhotoDrawable(imageKey: String?, category: String? = null): Int = when {
    imageKey?.contains("bedcover", ignoreCase = true) == true || category == "bedcover" -> R.drawable.img_service_bedcover
    imageKey?.contains("shoe", ignoreCase = true) == true || category == "sepatu" -> R.drawable.img_service_shoe
    imageKey?.contains("hero", ignoreCase = true) == true -> R.drawable.img_hero_linen
    else -> R.drawable.img_service_express
}

@Composable
fun PaymentLogoPill(
    channel: String?,
    width: Dp = 66.dp,
    height: Dp = 32.dp,
    onDark: Boolean = false
) {
    val radius = if (height >= 40.dp) 12.dp else 9.dp
    Surface(
        modifier = Modifier
            .width(width)
            .height(height)
            .border(
                width = 1.dp,
                color = if (onDark) Color(0x73FFFFFF) else HairlineBorder,
                shape = RoundedCornerShape(radius)
            ),
        shape = RoundedCornerShape(radius),
        color = PureWhite,
        shadowElevation = if (onDark) 4.dp else 1.5.dp
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 7.dp, vertical = 4.dp),
            contentAlignment = Alignment.Center
        ) {
            Image(
                painter = painterResource(paymentLogoDrawable(channel)),
                contentDescription = "Logo ${channel ?: "pembayaran"}",
                contentScale = ContentScale.Fit,
                modifier = Modifier.fillMaxSize()
            )
        }
    }
}

@Composable
fun QrisEwalletLogoStrip(onDark: Boolean = false, feeLabel: String? = null) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            items(listOf("qris", "dana", "gopay", "ovo", "shopeepay")) { ch ->
                PaymentLogoPill(channel = ch, width = 58.dp, height = 28.dp, onDark = onDark)
            }
        }
        if (!feeLabel.isNullOrBlank()) {
            Text(
                text = "Scan dari semua e-wallet & m-banking · Admin $feeLabel",
                fontSize = 11.sp,
                fontWeight = FontWeight.SemiBold,
                color = if (onDark) MintGlow else ForestTeal
            )
        }
    }
}

/* Luminous Ambient Radial Mesh Background matching Web's components.css body mesh */
@Composable
fun AmbientMeshContainer(
    modifier: Modifier = Modifier,
    content: @Composable BoxScope.() -> Unit
) {
    Box(
        modifier = modifier
            .fillMaxSize()
            .background(WarmAlabaster)
            .background(
                Brush.radialGradient(
                    colors = listOf(Color(0x18156156), Color.Transparent),
                    center = Offset(120f, 80f),
                    radius = 780f
                )
            )
            .background(
                Brush.radialGradient(
                    colors = listOf(Color(0x14C86438), Color.Transparent),
                    center = Offset(980f, 340f),
                    radius = 650f
                )
            ),
        content = content
    )
}

/* Spring-bouncy Elevated Glow Card matching Web AnimatedCard */
@Composable
fun BouncyGlowCard(
    modifier: Modifier = Modifier,
    containerColor: Color = PureWhite,
    borderColor: Color = HairlineBorder,
    cornerRadius: Dp = 22.dp,
    onClick: (() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit
) {
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.975f else 1f,
        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMedium),
        label = "card-spring"
    )

    val clickMod = if (onClick != null) {
        Modifier.clickable(interactionSource = interactionSource, indication = null, onClick = onClick)
    } else {
        Modifier
    }

    Column(
        modifier = modifier
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .shadow(
                elevation = if (pressed) 2.dp else 8.dp,
                shape = RoundedCornerShape(cornerRadius),
                ambientColor = Color(0x20156156),
                spotColor = Color(0x1A11181C)
            )
            .clip(RoundedCornerShape(cornerRadius))
            .background(containerColor)
            .border(1.dp, borderColor, RoundedCornerShape(cornerRadius))
            .then(clickMod),
        content = content
    )
}

/* Apple Wallet Metallic Pass Card (Emerald / Sapphire / Obsidian / Retail) with specular glow */
enum class PassVariant { EMERALD, SAPPHIRE, OBSIDIAN, RETAIL }

@Composable
fun MetallicWalletPass(
    variant: PassVariant,
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit
) {
    val colors = when (variant) {
        PassVariant.EMERALD -> listOf(Color(0xFF197466), Color(0xFF13554B), ForestTealDark)
        PassVariant.SAPPHIRE -> listOf(SapphireBlue, SapphireMid, SapphireDark)
        PassVariant.OBSIDIAN -> listOf(ObsidianLight, Color(0xFF182023), ObsidianDark)
        PassVariant.RETAIL -> listOf(Color(0xFF2A3532), Color(0xFF171E1C))
    }
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.98f else 1f,
        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMedium),
        label = "pass-spring"
    )
    val clickMod = if (onClick != null) {
        Modifier.clickable(interactionSource = interactionSource, indication = null, onClick = onClick)
    } else {
        Modifier
    }

    Box(
        modifier = modifier
            .fillMaxWidth()
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .shadow(
                elevation = 14.dp,
                shape = RoundedCornerShape(26.dp),
                ambientColor = colors.first().copy(alpha = 0.4f),
                spotColor = colors.last().copy(alpha = 0.35f)
            )
            .clip(RoundedCornerShape(26.dp))
            .background(Brush.linearGradient(colors))
            .then(clickMod)
    ) {
        // Specular radial sheen circle top-right matching Web .wallet-pass::after
        Box(
            modifier = Modifier
                .size(180.dp)
                .align(Alignment.TopEnd)
                .offset(x = 46.dp, y = (-52).dp)
                .clip(CircleShape)
                .background(Brush.radialGradient(listOf(Color(0x2CFFFFFF), Color.Transparent)))
        )
        Column(
            modifier = Modifier.fillMaxWidth().padding(20.dp),
            content = content
        )
    }
}

/* Cirebon Location Landmark Presets + Haversine Distance (1:1 parity with Web MapPicker.jsx) */
data class CirebonLandmark(
    val label: String,
    val lat: Double,
    val lng: Double,
    val address: String
)

val CIREBON_LANDMARKS = listOf(
    CirebonLandmark("Kesambi (Outlet)", -6.732023, 108.552316, "Jl. Kesambi No. 18, Kesambi, Kota Cirebon"),
    CirebonLandmark("Kampus UMC Watubelah", -6.75741, 108.49792, "Jl. Fatahillah No. 40, Watubelah, Sumber, Cirebon"),
    CirebonLandmark("CSB Mall / Cipto", -6.71862, 108.55045, "Jl. Dr. Cipto Mangunkusumo, Pekiringan, Cirebon"),
    CirebonLandmark("Kejaksan / Stasiun", -6.70581, 108.55532, "Jl. Siliwangi, Kejaksan, Kota Cirebon"),
    CirebonLandmark("Harjamukti / Perumnas", -6.75312, 108.56125, "Perumnas Harjamukti, Kota Cirebon")
)

fun haversineKmFromOutlet(lat: Double, lng: Double): Double {
    val outletLat = -6.732023
    val outletLng = 108.552316
    val r = 6371.0
    val dLat = Math.toRadians(outletLat - lat)
    val dLng = Math.toRadians(outletLng - lng)
    val a = sin(dLat / 2).pow(2) + cos(Math.toRadians(lat)) * cos(Math.toRadians(outletLat)) * sin(dLng / 2).pow(2)
    val km = r * 2.0 * atan2(sqrt(a), sqrt(1.0 - a))
    return (km * 10.0).roundToInt() / 10.0
}

@Composable
fun LiveActivityStageTrack(status: String) {
    val target = statusProgressStep(status)
    val animatedPct by animateFloatAsState(
        targetValue = target,
        animationSpec = spring(dampingRatio = Spring.DampingRatioLowBouncy, stiffness = Spring.StiffnessLow),
        label = "live-progress"
    )
    Column(verticalArrangement = Arrangement.spacedBy(7.dp)) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(6.dp)
                .clip(RoundedCornerShape(99.dp))
                .background(Color(0x38FFFFFF))
        ) {
            Box(
                modifier = Modifier
                    .fillMaxWidth(animatedPct.coerceIn(0.14f, 1f))
                    .fillMaxHeight()
                    .clip(RoundedCornerShape(99.dp))
                    .background(MintGlow)
            )
        }
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            listOf("Jemput", "Cuci", "Setrika", "Antar").forEach { lbl ->
                Text(lbl, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = Color(0xD8FFFFFF))
            }
        }
    }
}
