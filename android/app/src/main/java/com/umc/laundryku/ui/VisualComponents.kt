package com.umc.laundryku.ui

import android.graphics.Bitmap
import androidx.annotation.DrawableRes
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Backspace
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import coil.request.ImageRequest
import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.qrcode.QRCodeWriter
import com.umc.laundryku.R
import com.umc.laundryku.data.ChannelMetaDto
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
    modifier: Modifier = Modifier.fillMaxWidth(),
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

/* Native Scannable QR Ticket Code (100% parity with Web QRCodeSVG) */
@Composable
fun QrTicketImage(content: String, size: Dp = 88.dp) {
    val bmp = remember(content) {
        runCatching {
            val hints = mapOf(EncodeHintType.MARGIN to 1)
            val matrix = QRCodeWriter().encode(content, BarcodeFormat.QR_CODE, 256, 256, hints)
            val w = matrix.width
            val h = matrix.height
            val pixels = IntArray(w * h)
            for (y in 0 until h) {
                for (x in 0 until w) {
                    pixels[y * w + x] = if (matrix.get(x, y)) 0xFF11181C.toInt() else 0xFFFFFFFF.toInt()
                }
            }
            Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).apply {
                setPixels(pixels, 0, w, 0, 0, w, h)
            }
        }.getOrNull()
    }
    if (bmp != null) {
        Column(
            modifier = Modifier
                .clip(RoundedCornerShape(14.dp))
                .background(PureWhite)
                .border(1.dp, HairlineBorder, RoundedCornerShape(14.dp))
                .padding(8.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            Image(
                bitmap = bmp.asImageBitmap(),
                contentDescription = "QR Tiket $content",
                modifier = Modifier.size(size)
            )
            Text("QR TIKET", fontSize = 9.sp, fontWeight = FontWeight.ExtraBold, color = InkMuted)
        }
    }
}

/* Native 60fps Interactive Retina Slippy-Tile Map (CartoDB Voyager OpenStreetMap) */
private fun latLngToWorldTile(lat: Double, lng: Double, zoom: Int): Pair<Double, Double> {
    val n = 2.0.pow(zoom)
    val x = (lng + 180.0) / 360.0 * n
    val latRad = Math.toRadians(lat.coerceIn(-85.0, 85.0))
    val y = (1.0 - ln(tan(latRad) + 1.0 / cos(latRad)) / PI) / 2.0 * n
    return x to y
}

private fun worldTileToLatLng(tx: Double, ty: Double, zoom: Int): Pair<Double, Double> {
    val n = 2.0.pow(zoom)
    val lng = tx / n * 360.0 - 180.0
    val latRad = atan(sinh(PI * (1.0 - 2.0 * ty / n)))
    val lat = Math.toDegrees(latRad)
    return ((lat * 1_000_000).roundToInt() / 1_000_000.0) to ((lng * 1_000_000).roundToInt() / 1_000_000.0)
}

@Composable
fun InteractiveCirebonMap(
    lat: Double,
    lng: Double,
    height: Dp = 200.dp,
    onPinMoved: (Double, Double) -> Unit
) {
    var zoom by remember { mutableStateOf(15) }
    var boxSize by remember { mutableStateOf(IntSize(600, 400)) }
    val density = LocalDensity.current
    val tileDp = 256.dp
    val tilePx = with(density) { tileDp.toPx() }
    val currentLat by rememberUpdatedState(lat)
    val currentLng by rememberUpdatedState(lng)
    val currentOnMove by rememberUpdatedState(onPinMoved)

    val (worldX, worldY) = latLngToWorldTile(lat, lng, zoom)
    val centerTileX = floor(worldX).toInt()
    val centerTileY = floor(worldY).toInt()
    val fracX = (worldX - centerTileX).toFloat()
    val fracY = (worldY - centerTileY).toFloat()

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(height)
            .clip(RoundedCornerShape(18.dp))
            .background(Color(0xFFE7E4DC))
            .border(1.dp, HairlineBorder, RoundedCornerShape(18.dp))
            .onSizeChanged { boxSize = it }
            .pointerInput(zoom) {
                detectTapGestures { offset ->
                    val dxTiles = (offset.x - boxSize.width / 2f) / tilePx
                    val dyTiles = (offset.y - boxSize.height / 2f) / tilePx
                    val (wx, wy) = latLngToWorldTile(currentLat, currentLng, zoom)
                    val (nLat, nLng) = worldTileToLatLng(wx + dxTiles, wy + dyTiles, zoom)
                    currentOnMove(nLat, nLng)
                }
            }
            .pointerInput(zoom) {
                detectDragGestures { change, dragAmount ->
                    change.consume()
                    val (wx, wy) = latLngToWorldTile(currentLat, currentLng, zoom)
                    val (nLat, nLng) = worldTileToLatLng(
                        wx - dragAmount.x / tilePx,
                        wy - dragAmount.y / tilePx,
                        zoom
                    )
                    currentOnMove(nLat, nLng)
                }
            }
    ) {
        // Render 3x3 grid of crisp OpenStreetMap tiles centered exactly on (lat, lng)
        val context = LocalContext.current
        val halfW = boxSize.width / 2f
        val halfH = boxSize.height / 2f
        for (dy in -1..1) {
            for (dx in -1..1) {
                val tx = centerTileX + dx
                val ty = centerTileY + dy
                val url = "https://tile.openstreetmap.org/$zoom/$tx/$ty.png"
                val req = remember(url) {
                    ImageRequest.Builder(context)
                        .data(url)
                        .addHeader("User-Agent", "LaundryKuAndroid/1.0 (https://laundryku-web.vercel.app)")
                        .crossfade(true)
                        .build()
                }
                val offsetX = (halfW + (dx - fracX) * tilePx).roundToInt()
                val offsetY = (halfH + (dy - fracY) * tilePx).roundToInt()

                AsyncImage(
                    model = req,
                    contentDescription = null,
                    contentScale = ContentScale.FillBounds,
                    modifier = Modifier
                        .offset { IntOffset(offsetX, offsetY) }
                        .size(tileDp)
                )
            }
        }

        // Center Forest Teal Pin Marker
        Box(
            modifier = Modifier
                .align(Alignment.Center)
                .size(34.dp)
                .shadow(8.dp, CircleShape)
                .clip(CircleShape)
                .background(ForestTeal)
                .border(3.dp, PureWhite, CircleShape),
            contentAlignment = Alignment.Center
        ) {
            Icon(Icons.Default.Star, null, tint = PureWhite, modifier = Modifier.size(16.dp))
        }

        // Zoom + / - Controls top-right
        Column(
            modifier = Modifier.align(Alignment.TopEnd).padding(10.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(32.dp)
                    .shadow(4.dp, RoundedCornerShape(10.dp))
                    .clip(RoundedCornerShape(10.dp))
                    .background(PureWhite)
                    .clickable { zoom = (zoom + 1).coerceAtMost(17) },
                contentAlignment = Alignment.Center
            ) { Icon(Icons.Default.Add, "Zoom In", tint = InkPrimary, modifier = Modifier.size(17.dp)) }
            Box(
                modifier = Modifier
                    .size(32.dp)
                    .shadow(4.dp, RoundedCornerShape(10.dp))
                    .clip(RoundedCornerShape(10.dp))
                    .background(PureWhite)
                    .clickable { zoom = (zoom - 1).coerceAtLeast(12) },
                contentAlignment = Alignment.Center
            ) { Icon(Icons.Default.Remove, "Zoom Out", tint = InkPrimary, modifier = Modifier.size(17.dp)) }
        }

        // Bottom coordinates badge
        Box(
            modifier = Modifier
                .align(Alignment.BottomStart)
                .padding(10.dp)
                .clip(RoundedCornerShape(99.dp))
                .background(Color(0xD9FFFFFF))
                .padding(horizontal = 10.dp, vertical = 4.dp)
        ) {
            Text(
                text = "Geser/ketuk peta · ${String.format(java.util.Locale.US, "%.4f", lat)}, ${String.format(java.util.Locale.US, "%.4f", lng)}",
                fontSize = 10.5.sp,
                fontWeight = FontWeight.Bold,
                color = InkPrimary
            )
        }
    }
}

/* Single source of truth fee calculation from server /api/payments/channels metadata */
fun computeFeeFromChannel(ch: ChannelMetaDto?, baseAmount: Int): Int {
    val base = maxOf(0, baseAmount)
    if (ch == null || ch.id == "cod" || ch.id == "cash") return 0
    return if (ch.feeType == "percent_min") {
        maxOf(ch.feeMin, (base * ch.feeRate).roundToInt())
    } else {
        maxOf(0, ch.feeFlat)
    }
}

data class FloatingNavItem(
    val key: String,
    val label: String,
    val icon: ImageVector,
    val badgeCount: Int = 0
)

/* ==========================================================================
   ANIMATED FLOATING LIQUID-GLASS BOTTOM BAR (Spring Glide + Bounce + Haptic)
   ========================================================================== */
@Composable
fun AnimatedFloatingBottomBar(
    items: List<FloatingNavItem>,
    selectedKey: String,
    onSelect: (String) -> Unit
) {
    if (items.isEmpty()) return
    val haptic = LocalHapticFeedback.current
    val selectedIndex = items.indexOfFirst { it.key == selectedKey }.coerceAtLeast(0)
    val pulseTransition = rememberInfiniteTransition(label = "badge-pulse")
    val badgeScale by pulseTransition.animateFloat(
        initialValue = 0.9f,
        targetValue = 1.18f,
        animationSpec = infiniteRepeatable(tween(900), RepeatMode.Reverse),
        label = "badge-scale"
    )

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .navigationBarsPadding()
            .padding(horizontal = 14.dp, vertical = 10.dp)
    ) {
        Surface(
            modifier = Modifier
                .fillMaxWidth()
                .height(70.dp)
                .shadow(
                    elevation = 20.dp,
                    shape = RoundedCornerShape(30.dp),
                    ambientColor = Color(0x30156156),
                    spotColor = Color(0x38156156)
                ),
            shape = RoundedCornerShape(30.dp),
            color = Color(0xFAFFFFFF),
            border = androidx.compose.foundation.BorderStroke(1.dp, Color(0x1E156156))
        ) {
            BoxWithConstraints(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 6.dp, vertical = 6.dp)
            ) {
                val slotWidth = maxWidth / items.size
                val indicatorOffset by animateDpAsState(
                    targetValue = slotWidth * selectedIndex,
                    animationSpec = spring(
                        dampingRatio = Spring.DampingRatioMediumBouncy,
                        stiffness = Spring.StiffnessMediumLow
                    ),
                    label = "bottombar-slide"
                )

                // Gliding Spring Active Pill with Teal Gradient Glow
                Box(
                    modifier = Modifier
                        .offset(x = indicatorOffset)
                        .width(slotWidth)
                        .fillMaxHeight()
                        .padding(horizontal = 2.dp)
                        .clip(RoundedCornerShape(24.dp))
                        .background(
                            Brush.linearGradient(
                                listOf(ForestTealBright, ForestTeal, ForestTealDark)
                            )
                        )
                )

                Row(
                    modifier = Modifier.fillMaxSize(),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    items.forEach { item ->
                        val isSelected = item.key == selectedKey
                        val iconScale by animateFloatAsState(
                            targetValue = if (isSelected) 1.16f else 0.95f,
                            animationSpec = spring(
                                dampingRatio = Spring.DampingRatioMediumBouncy,
                                stiffness = Spring.StiffnessMedium
                            ),
                            label = "icon-scale-${item.key}"
                        )
                        val iconLift by animateDpAsState(
                            targetValue = if (isSelected) (-1).dp else 1.dp,
                            animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy),
                            label = "icon-lift-${item.key}"
                        )
                        val tint by animateColorAsState(
                            targetValue = if (isSelected) PureWhite else InkMuted,
                            animationSpec = tween(220),
                            label = "icon-tint-${item.key}"
                        )
                        val interaction = remember { MutableInteractionSource() }

                        Column(
                            modifier = Modifier
                                .weight(1f)
                                .fillMaxHeight()
                                .clip(RoundedCornerShape(24.dp))
                                .clickable(interactionSource = interaction, indication = null) {
                                    if (!isSelected) {
                                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                        onSelect(item.key)
                                    }
                                },
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.Center
                        ) {
                            Box(contentAlignment = Alignment.TopEnd) {
                                Icon(
                                    imageVector = item.icon,
                                    contentDescription = item.label,
                                    tint = tint,
                                    modifier = Modifier
                                        .offset(y = iconLift)
                                        .size(22.dp)
                                        .graphicsLayer {
                                            scaleX = iconScale
                                            scaleY = iconScale
                                        }
                                )
                                if (item.badgeCount > 0) {
                                    Box(
                                        modifier = Modifier
                                            .offset(x = 6.dp, y = (-3).dp)
                                            .size(9.dp)
                                            .graphicsLayer {
                                                scaleX = badgeScale
                                                scaleY = badgeScale
                                            }
                                            .clip(CircleShape)
                                            .background(Terracotta)
                                            .border(1.5.dp, PureWhite, CircleShape)
                                    )
                                }
                            }
                            Spacer(Modifier.height(2.dp))
                            Text(
                                text = item.label,
                                fontSize = if (isSelected) 11.sp else 10.sp,
                                fontWeight = if (isSelected) FontWeight.ExtraBold else FontWeight.SemiBold,
                                color = tint,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }
        }
    }
}

/* ==========================================================================
   LOCAL PIN APP LOCK OVERLAY (4-Digit Security Lock)
   ========================================================================== */
@Composable
fun AppPinLockScreen(
    userName: String,
    onVerifyPin: (String) -> Boolean,
    onUnlocked: () -> Unit,
    onLogoutInstead: () -> Unit
) {
    var pin by remember { mutableStateOf("") }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    fun pushDigit(d: String) {
        if (pin.length >= 4) return
        val next = pin + d
        pin = next
        errorMsg = null
        if (next.length == 4) {
            if (onVerifyPin(next)) {
                onUnlocked()
            } else {
                errorMsg = "PIN salah. Coba lagi."
                pin = ""
            }
        }
    }

    AmbientMeshContainer {
        Column(
            modifier = Modifier.fillMaxSize().padding(28.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Box(
                modifier = Modifier.size(64.dp).clip(CircleShape).background(ForestTealTint),
                contentAlignment = Alignment.Center
            ) {
                Icon(Icons.Default.Lock, null, tint = ForestTeal, modifier = Modifier.size(30.dp))
            }
            Spacer(Modifier.height(16.dp))
            Text("Kunci Keamanan LaundryKu", fontSize = 21.sp, fontWeight = FontWeight.ExtraBold, color = InkPrimary)
            Text("Masukkan PIN 4 digit untuk akun $userName", fontSize = 13.sp, color = InkSecondary)
            Spacer(Modifier.height(22.dp))

            Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                repeat(4) { idx ->
                    val filled = idx < pin.length
                    Box(
                        modifier = Modifier
                            .size(16.dp)
                            .clip(CircleShape)
                            .background(if (filled) ForestTeal else SoftTray)
                            .border(1.5.dp, if (filled) ForestTeal else HairlineBorder, CircleShape)
                    )
                }
            }

            if (errorMsg != null) {
                Spacer(Modifier.height(10.dp))
                Text(errorMsg!!, color = StatusDanger, fontSize = 13.sp, fontWeight = FontWeight.Bold)
            }

            Spacer(Modifier.height(28.dp))
            val rows = listOf(listOf("1", "2", "3"), listOf("4", "5", "6"), listOf("7", "8", "9"), listOf("", "0", "DEL"))
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                rows.forEach { row ->
                    Row(horizontalArrangement = Arrangement.spacedBy(18.dp)) {
                        row.forEach { key ->
                            if (key.isEmpty()) {
                                Spacer(Modifier.size(68.dp))
                            } else {
                                Surface(
                                    modifier = Modifier
                                        .size(68.dp)
                                        .clip(CircleShape)
                                        .clickable {
                                            if (key == "DEL") {
                                                if (pin.isNotEmpty()) pin = pin.dropLast(1)
                                            } else pushDigit(key)
                                        },
                                    shape = CircleShape,
                                    color = PureWhite,
                                    shadowElevation = 2.dp
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        if (key == "DEL") {
                                            Icon(Icons.AutoMirrored.Filled.Backspace, "Hapus", tint = InkPrimary)
                                        } else {
                                            Text(key, fontSize = 22.sp, fontWeight = FontWeight.ExtraBold, color = InkPrimary)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            Spacer(Modifier.height(24.dp))
            androidx.compose.material3.TextButton(onClick = onLogoutInstead) {
                Text("Lupa PIN? Keluar & Masuk Ulang", color = Terracotta, fontWeight = FontWeight.Bold)
            }
        }
    }
}
