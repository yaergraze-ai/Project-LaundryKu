package com.umc.laundryku.ui

import android.Manifest
import android.content.ClipboardManager
import android.content.Context
import android.graphics.Bitmap
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.annotation.DrawableRes
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Backspace
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ContentPaste
import androidx.compose.material.icons.filled.DoneAll
import androidx.compose.material.icons.filled.Key
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.NearMe
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.SuggestionChip
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.material3.pulltorefresh.PullToRefreshDefaults
import androidx.compose.material3.pulltorefresh.rememberPullToRefreshState
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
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
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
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
import com.umc.laundryku.data.LocationHelper
import com.umc.laundryku.data.PlaceSuggestion
import com.umc.laundryku.ui.theme.*
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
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

/* Luminous Living Ambient Radial Mesh Background (density-scaled breathing aura) */
@Composable
fun AmbientMeshContainer(
    modifier: Modifier = Modifier,
    content: @Composable BoxScope.() -> Unit
) {
    val density = LocalDensity.current
    val driftPx = with(density) { 42.dp.toPx() }
    val drift = rememberInfiniteTransition(label = "ambient-mesh")
    val orbShift by drift.animateFloat(
        initialValue = -driftPx,
        targetValue = driftPx,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 6200, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "mesh-orb"
    )
    val breathScale by drift.animateFloat(
        initialValue = 0.94f,
        targetValue = 1.09f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 5400, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "mesh-breath"
    )
    val tealBrush = remember {
        Brush.radialGradient(colors = listOf(Color(0x34156156), Color.Transparent))
    }
    val terraBrush = remember {
        Brush.radialGradient(colors = listOf(Color(0x28C86438), Color.Transparent))
    }
    val mintBrush = remember {
        Brush.radialGradient(colors = listOf(Color(0x241E8A78), Color.Transparent))
    }

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(WarmAlabaster)
    ) {
        Box(
            modifier = Modifier
                .size(380.dp)
                .offset(x = (-100).dp, y = (-90).dp)
                .graphicsLayer {
                    translationX = orbShift
                    translationY = orbShift * 0.65f
                    scaleX = breathScale
                    scaleY = breathScale
                }
                .background(tealBrush, CircleShape)
        )
        Box(
            modifier = Modifier
                .size(340.dp)
                .align(Alignment.TopEnd)
                .offset(x = 95.dp, y = 48.dp)
                .graphicsLayer {
                    translationX = -orbShift * 0.85f
                    translationY = orbShift * 0.55f
                    scaleX = 2f - breathScale
                    scaleY = 2f - breathScale
                }
                .background(terraBrush, CircleShape)
        )
        Box(
            modifier = Modifier
                .size(320.dp)
                .align(Alignment.BottomCenter)
                .offset(y = 110.dp)
                .graphicsLayer {
                    translationX = orbShift * 0.5f
                    scaleX = breathScale
                    scaleY = breathScale
                }
                .background(mintBrush, CircleShape)
        )
        content()
    }
}

/* Shimmer Loading Block & Order Detail Skeleton (replaces plain CircularProgressIndicator) */
@Composable
fun ShimmerBox(
    modifier: Modifier = Modifier,
    cornerRadius: Dp = 14.dp
) {
    val transition = rememberInfiniteTransition(label = "shimmer")
    val progress by transition.animateFloat(
        initialValue = -1f,
        targetValue = 2f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1250, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "shimmer-x"
    )
    var widthPx by remember { mutableStateOf(600f) }
    val startX = progress * widthPx
    val brush = Brush.linearGradient(
        colors = listOf(Color(0xFFEAE7DF), Color(0xFFF8F6F1), Color(0xFFEAE7DF)),
        start = Offset(startX, 0f),
        end = Offset(startX + widthPx * 0.55f, widthPx * 0.2f)
    )
    Box(
        modifier = modifier
            .onSizeChanged { if (it.width > 0) widthPx = it.width.toFloat() }
            .clip(RoundedCornerShape(cornerRadius))
            .background(brush)
    )
}

@Composable
fun OrderDetailSkeleton() {
    AmbientMeshContainer {
        Column(
            modifier = Modifier.fillMaxSize().padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                ShimmerBox(Modifier.size(42.dp), cornerRadius = 99.dp)
                Column(verticalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.weight(1f)) {
                    ShimmerBox(Modifier.fillMaxWidth(0.55f).height(20.dp), cornerRadius = 8.dp)
                    ShimmerBox(Modifier.fillMaxWidth(0.38f).height(14.dp), cornerRadius = 99.dp)
                }
            }
            ShimmerBox(Modifier.fillMaxWidth().height(190.dp), cornerRadius = 26.dp)
            ShimmerBox(Modifier.fillMaxWidth().height(130.dp), cornerRadius = 22.dp)
            ShimmerBox(Modifier.fillMaxWidth().height(170.dp), cornerRadius = 22.dp)
        }
    }
}

/* Tactile Spring Primary CTA Button with Haptic Squash + Diagonal Metallic Sheen Sweep */
@Composable
fun SpringPrimaryButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier.fillMaxWidth(),
    enabled: Boolean = true,
    isLoading: Boolean = false,
    height: Dp = 52.dp,
    icon: ImageVector? = null,
    colors: List<Color> = listOf(ForestTealBright, ForestTeal, ForestTealDark)
) {
    val haptic = LocalHapticFeedback.current
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed && enabled && !isLoading) 0.94f else 1f,
        animationSpec = spring(dampingRatio = 0.55f, stiffness = Spring.StiffnessMedium),
        label = "spring-btn-scale"
    )
    var widthPx by remember { mutableStateOf(600f) }
    val sheenTransition = rememberInfiniteTransition(label = "btn-sheen")
    val sheenPhase by sheenTransition.animateFloat(
        initialValue = -0.45f,
        targetValue = 1.45f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 2800, delayMillis = 1200, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "btn-sheen-phase"
    )
    val sheenBrush = remember {
        Brush.linearGradient(
            colors = listOf(Color.Transparent, Color(0x30FFFFFF), Color(0x4DFFFFFF), Color.Transparent),
            start = Offset(0f, 0f),
            end = Offset(180f, 120f)
        )
    }

    Box(
        modifier = modifier
            .height(height)
            .onSizeChanged { if (it.width > 0) widthPx = it.width.toFloat() }
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
                alpha = if (enabled) 1f else 0.48f
            }
            .shadow(
                elevation = if (pressed && enabled) 2.dp else if (enabled) 10.dp else 0.dp,
                shape = RoundedCornerShape(99.dp),
                ambientColor = colors.first().copy(alpha = 0.42f),
                spotColor = colors.last().copy(alpha = 0.36f)
            )
            .clip(RoundedCornerShape(99.dp))
            .background(Brush.horizontalGradient(colors))
            .clickable(
                interactionSource = interaction,
                indication = null,
                enabled = enabled && !isLoading
            ) {
                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                onClick()
            },
        contentAlignment = Alignment.Center
    ) {
        if (enabled && !isLoading) {
            Box(
                modifier = Modifier
                    .width(120.dp)
                    .fillMaxHeight()
                    .graphicsLayer { translationX = (sheenPhase - 0.5f) * widthPx }
                    .background(sheenBrush)
            )
        }
        Row(
            modifier = Modifier.padding(horizontal = 20.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally)
        ) {
            if (isLoading) {
                CircularProgressIndicator(modifier = Modifier.size(19.dp), color = PureWhite, strokeWidth = 2.2.dp)
            } else {
                if (icon != null) {
                    Icon(icon, contentDescription = null, tint = PureWhite, modifier = Modifier.size(18.dp))
                }
                Text(
                    text = text,
                    color = PureWhite,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 14.5.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }
}

/* Native Material 3 Pull-to-Refresh Container with Forest Teal Spinner (zero phantom spinners!) */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PullRefreshContainer(
    isSyncing: Boolean,
    onRefresh: () -> Unit,
    modifier: Modifier = Modifier.fillMaxSize(),
    content: @Composable BoxScope.() -> Unit
) {
    var userPulled by remember { mutableStateOf(false) }
    val refreshState = rememberPullToRefreshState()

    LaunchedEffect(userPulled, isSyncing) {
        if (userPulled) {
            delay(450)
            var waited = 0
            while (isSyncing && waited < 3500) {
                delay(150)
                waited += 150
            }
            userPulled = false
        }
    }

    PullToRefreshBox(
        isRefreshing = userPulled,
        onRefresh = {
            if (!userPulled) {
                userPulled = true
                onRefresh()
            }
        },
        state = refreshState,
        modifier = modifier,
        indicator = {
            PullToRefreshDefaults.Indicator(
                state = refreshState,
                isRefreshing = userPulled,
                containerColor = PureWhite,
                color = ForestTeal,
                modifier = Modifier.align(Alignment.TopCenter)
            )
        },
        content = content
    )
}

/* Staggered GPU-only Density-Scaled Spring Glide Entrance (visibly rhythmic across all DPIs) */
@Composable
fun MotionReveal(
    index: Int = 0,
    delayStepMs: Int = 55,
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit
) {
    val density = LocalDensity.current
    val travelPx = with(density) { 44.dp.toPx() }
    val progress = remember { Animatable(0f) }
    LaunchedEffect(Unit) {
        delay(65L + (index.coerceAtMost(7) * delayStepMs).toLong())
        progress.animateTo(
            targetValue = 1f,
            animationSpec = spring(
                dampingRatio = 0.70f,
                stiffness = 240f
            )
        )
    }
    Box(
        modifier = modifier.graphicsLayer {
            val p = progress.value
            val clamped = p.coerceIn(0f, 1f)
            alpha = clamped
            translationY = (1f - p) * travelPx
            val s = 0.92f + (0.08f * p)
            scaleX = s
            scaleY = s
        }
    ) {
        content()
    }
}

/* Pulsing Live Activity Dot with expanding halo */
@Composable
fun PulsingLiveDot(
    color: Color = MintGlow,
    size: Dp = 8.dp
) {
    val pulse = rememberInfiniteTransition(label = "live-dot")
    val haloScale by pulse.animateFloat(
        initialValue = 1f,
        targetValue = 2.2f,
        animationSpec = infiniteRepeatable(tween(1200, easing = FastOutSlowInEasing), RepeatMode.Restart),
        label = "halo-scale"
    )
    val haloAlpha by pulse.animateFloat(
        initialValue = 0.65f,
        targetValue = 0f,
        animationSpec = infiniteRepeatable(tween(1200, easing = FastOutSlowInEasing), RepeatMode.Restart),
        label = "halo-alpha"
    )
    Box(modifier = Modifier.size(size * 1.9f), contentAlignment = Alignment.Center) {
        Box(
            modifier = Modifier
                .size(size)
                .graphicsLayer {
                    scaleX = haloScale
                    scaleY = haloScale
                    alpha = haloAlpha
                }
                .clip(CircleShape)
                .background(color)
        )
        Box(
            modifier = Modifier
                .size(size)
                .clip(CircleShape)
                .background(color)
        )
    }
}

/* Animated Progress Bar Track with spring fill */
@Composable
fun AnimatedProgressTrack(
    progress: Float,
    modifier: Modifier = Modifier,
    trackColor: Color = Color(0x29FFFFFF),
    fillColors: List<Color> = listOf(MintGlow, ForestTealBright),
    height: Dp = 7.dp
) {
    var mounted by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { mounted = true }
    val animated by animateFloatAsState(
        targetValue = if (mounted) progress.coerceIn(0.04f, 1f) else 0.04f,
        animationSpec = spring(
            dampingRatio = 0.78f,
            stiffness = Spring.StiffnessLow
        ),
        label = "progress-track"
    )
    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(height)
            .clip(RoundedCornerShape(99.dp))
            .background(trackColor)
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth(animated)
                .fillMaxHeight()
                .clip(RoundedCornerShape(99.dp))
                .background(Brush.horizontalGradient(fillColors))
        )
    }
}

enum class HeroTone { EMERALD, SAPPHIRE, AMBER, DANGER }

/* Modern Gradient Security / Sheet Hero Banner with spring-pop icon */
@Composable
fun SecurityHeroBanner(
    icon: ImageVector,
    title: String,
    subtitle: String,
    tone: HeroTone = HeroTone.EMERALD
) {
    val gradient = when (tone) {
        HeroTone.EMERALD -> listOf(ForestTealBright, ForestTeal, ForestTealDark)
        HeroTone.SAPPHIRE -> listOf(SapphireBlue, SapphireMid, SapphireDark)
        HeroTone.AMBER -> listOf(Color(0xFFD97736), Terracotta, Color(0xFF8C3B1A))
        HeroTone.DANGER -> listOf(Color(0xFFDC3E3E), StatusDanger, Color(0xFF881B1B))
    }
    val pop = remember { Animatable(0.75f) }
    LaunchedEffect(Unit) {
        pop.animateTo(1f, spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMedium))
    }

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(22.dp))
            .background(Brush.linearGradient(gradient))
    ) {
        Box(
            modifier = Modifier
                .size(130.dp)
                .align(Alignment.TopEnd)
                .offset(x = 34.dp, y = (-36).dp)
                .clip(CircleShape)
                .background(Brush.radialGradient(listOf(Color(0x30FFFFFF), Color.Transparent)))
        )
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 15.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(13.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(46.dp)
                    .graphicsLayer {
                        scaleX = pop.value
                        scaleY = pop.value
                    }
                    .clip(RoundedCornerShape(15.dp))
                    .background(Color(0x2BFFFFFF))
                    .border(1.dp, Color(0x40FFFFFF), RoundedCornerShape(15.dp)),
                contentAlignment = Alignment.Center
            ) {
                Icon(icon, contentDescription = null, tint = PureWhite, modifier = Modifier.size(23.dp))
            }
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(title, fontSize = 16.5.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                Text(subtitle, fontSize = 12.sp, color = Color(0xDEFFFFFF), lineHeight = 16.sp)
            }
        }
    }
}

/* Modern Rounded Password Field with Animated Visibility Toggle & Leading Icon */
@Composable
fun ModernPasswordField(
    label: String,
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier.fillMaxWidth(),
    placeholder: String = "Masukkan kata sandi",
    leadingIcon: ImageVector = Icons.Default.Key,
    isError: Boolean = false
) {
    var visible by remember { mutableStateOf(false) }
    val haptic = LocalHapticFeedback.current
    val eyeScale by animateFloatAsState(
        targetValue = if (visible) 1.12f else 1f,
        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy),
        label = "pw-eye-scale"
    )
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(label, fontSize = 13.sp) },
        placeholder = { Text(placeholder, color = InkMuted, fontSize = 13.5.sp) },
        leadingIcon = {
            Icon(
                leadingIcon,
                contentDescription = null,
                tint = if (isError) StatusDanger else ForestTeal,
                modifier = Modifier.size(19.dp)
            )
        },
        trailingIcon = {
            IconButton(
                onClick = {
                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                    visible = !visible
                }
            ) {
                Icon(
                    imageVector = if (visible) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                    contentDescription = if (visible) "Sembunyikan sandi" else "Lihat sandi",
                    tint = if (visible) ForestTeal else InkMuted,
                    modifier = Modifier
                        .size(20.dp)
                        .graphicsLayer {
                            scaleX = eyeScale
                            scaleY = eyeScale
                        }
                )
            }
        },
        visualTransformation = if (visible) VisualTransformation.None else PasswordVisualTransformation(),
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
        singleLine = true,
        isError = isError,
        shape = RoundedCornerShape(16.dp),
        colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = ForestTeal,
            unfocusedBorderColor = HairlineBorder,
            focusedContainerColor = Color(0xFFFAFBF9),
            unfocusedContainerColor = Color(0xFFF6F5F1),
            focusedLabelColor = ForestTeal
        ),
        modifier = modifier
    )
}

/* Animated 4-Segment Password Strength Meter + 2x2 Live Rule Checkmarks */
@Composable
fun AnimatedPasswordStrengthMeter(password: String) {
    val hasLen = password.length >= 8
    val hasUpper = password.any { it.isUpperCase() }
    val hasLower = password.any { it.isLowerCase() }
    val hasDigit = password.any { it.isDigit() }
    val score = listOf(hasLen, hasUpper, hasLower, hasDigit).count { it }

    val (label, toneColor, toneBg) = when (score) {
        0, 1 -> Triple("Lemah", StatusDanger, StatusDangerBg)
        2 -> Triple("Cukup", Terracotta, TerracottaTint)
        3 -> Triple("Hampir Kuat", SapphireBlue, Color(0xFFE6F0FC))
        else -> Triple("Sangat Kuat", ForestTeal, ForestTealTint)
    }
    val animColor by animateColorAsState(toneColor, tween(280), label = "pw-str-color")

    AnimatedVisibility(
        visible = password.isNotEmpty(),
        enter = fadeIn(tween(220)) + expandVertically(spring(dampingRatio = 0.85f)),
        exit = fadeOut(tween(160)) + shrinkVertically()
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(Color(0xFFF6F5F1))
                .border(1.dp, HairlineBorder, RoundedCornerShape(16.dp))
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Kekuatan Sandi", fontSize = 11.5.sp, fontWeight = FontWeight.Bold, color = InkSecondary)
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(99.dp))
                        .background(toneBg)
                        .padding(horizontal = 9.dp, vertical = 2.dp)
                ) {
                    Text(label, fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = animColor)
                }
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                repeat(4) { idx ->
                    val active = idx < score
                    val segColor by animateColorAsState(
                        targetValue = if (active) animColor else Color(0x2011181C),
                        animationSpec = tween(260),
                        label = "seg-$idx"
                    )
                    val segHeight by animateDpAsState(
                        targetValue = if (active) 6.dp else 4.5.dp,
                        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy),
                        label = "seg-h-$idx"
                    )
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .height(segHeight)
                            .clip(RoundedCornerShape(99.dp))
                            .background(segColor)
                    )
                }
            }
            val rules = listOf(
                "Min. 8 karakter" to hasLen,
                "Huruf kapital (A-Z)" to hasUpper,
                "Huruf kecil (a-z)" to hasLower,
                "Angka (0-9)" to hasDigit
            )
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                rules.chunked(2).forEach { pair ->
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        pair.forEach { (text, ok) ->
                            val bg by animateColorAsState(if (ok) ForestTealTint else PureWhite, tween(220), label = "r-bg")
                            val fg by animateColorAsState(if (ok) ForestTeal else InkMuted, tween(220), label = "r-fg")
                            val checkScale by animateFloatAsState(
                                targetValue = if (ok) 1f else 0.72f,
                                animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy),
                                label = "r-scale"
                            )
                            Row(
                                modifier = Modifier
                                    .weight(1f)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(bg)
                                    .padding(horizontal = 8.dp, vertical = 5.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(5.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(15.dp)
                                        .graphicsLayer {
                                            scaleX = checkScale
                                            scaleY = checkScale
                                        }
                                        .clip(CircleShape)
                                        .background(if (ok) ForestTeal else Color(0x1F11181C)),
                                    contentAlignment = Alignment.Center
                                ) {
                                    if (ok) Icon(Icons.Default.Check, null, tint = PureWhite, modifier = Modifier.size(10.dp))
                                }
                                Text(text, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = fg, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            }
                        }
                    }
                }
            }
        }
    }
}

/* 6-Box Animated Squircle OTP Input with 1-Tap Clipboard Paste */
@Composable
fun OtpDigitBoxes(
    value: String,
    onValueChange: (String) -> Unit,
    label: String = "Kode OTP 6 Digit",
    modifier: Modifier = Modifier.fillMaxWidth()
) {
    val context = LocalContext.current
    val haptic = LocalHapticFeedback.current
    val cursorPulse = rememberInfiniteTransition(label = "otp-cursor")
    val cursorAlpha by cursorPulse.animateFloat(
        initialValue = 1f,
        targetValue = 0.15f,
        animationSpec = infiniteRepeatable(tween(550), RepeatMode.Reverse),
        label = "otp-blink"
    )

    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(label, fontSize = 12.5.sp, fontWeight = FontWeight.Bold, color = InkSecondary)
            Row(
                modifier = Modifier
                    .clip(RoundedCornerShape(99.dp))
                    .background(ForestTealTint)
                    .clickable {
                        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                        val clip = cm.primaryClip?.getItemAt(0)?.coerceToText(context)?.toString().orEmpty()
                        val digits = clip.filter(Char::isDigit).take(6)
                        if (digits.isNotBlank()) {
                            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                            onValueChange(digits)
                        }
                    }
                    .padding(horizontal = 10.dp, vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                Icon(Icons.Default.ContentPaste, null, tint = ForestTeal, modifier = Modifier.size(13.dp))
                Text("Tempel Kode", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = ForestTeal)
            }
        }

        BasicTextField(
            value = value,
            onValueChange = { raw ->
                val clean = raw.filter(Char::isDigit).take(6)
                if (clean.length > value.length) {
                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                }
                onValueChange(clean)
            },
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
            singleLine = true,
            cursorBrush = SolidColor(Color.Transparent),
            textStyle = TextStyle(color = Color.Transparent, fontSize = 1.sp),
            modifier = Modifier.fillMaxWidth(),
            decorationBox = {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    repeat(6) { idx ->
                        val ch = value.getOrNull(idx)
                        val isFilled = ch != null
                        val isActive = idx == value.length.coerceAtMost(5) && value.length < 6
                        val boxScale by animateFloatAsState(
                            targetValue = if (isFilled) 1.03f else 1f,
                            animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMedium),
                            label = "otp-box-$idx"
                        )
                        val borderColor by animateColorAsState(
                            targetValue = when {
                                isActive -> ForestTeal
                                isFilled -> ForestTealBright
                                else -> HairlineBorder
                            },
                            animationSpec = tween(180),
                            label = "otp-b-$idx"
                        )
                        val bgColor by animateColorAsState(
                            targetValue = when {
                                isFilled -> ForestTealTint
                                isActive -> PureWhite
                                else -> Color(0xFFF6F5F1)
                            },
                            animationSpec = tween(180),
                            label = "otp-bg-$idx"
                        )
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .height(54.dp)
                                .graphicsLayer {
                                    scaleX = boxScale
                                    scaleY = boxScale
                                }
                                .clip(RoundedCornerShape(14.dp))
                                .background(bgColor)
                                .border(if (isActive || isFilled) 1.8.dp else 1.dp, borderColor, RoundedCornerShape(14.dp)),
                            contentAlignment = Alignment.Center
                        ) {
                            if (ch != null) {
                                Text(
                                    text = ch.toString(),
                                    fontSize = 21.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    color = ForestTealDark,
                                    textAlign = TextAlign.Center
                                )
                            } else if (isActive) {
                                Box(
                                    modifier = Modifier
                                        .width(2.dp)
                                        .height(22.dp)
                                        .graphicsLayer { alpha = cursorAlpha }
                                        .clip(RoundedCornerShape(99.dp))
                                        .background(ForestTeal)
                                )
                            } else {
                                Box(
                                    modifier = Modifier
                                        .size(6.dp)
                                        .clip(CircleShape)
                                        .background(Color(0x2411181C))
                                )
                            }
                        }
                    }
                }
            }
        )
    }
}

/* Luxury Rounded ModalBottomSheet Wrapper (replaces plain AlertDialogs) */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PremiumBottomSheet(
    onDismissRequest: () -> Unit,
    content: @Composable ColumnScope.() -> Unit
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    ModalBottomSheet(
        onDismissRequest = onDismissRequest,
        sheetState = sheetState,
        shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp),
        containerColor = PureWhite,
        scrimColor = Color(0x780D1615),
        dragHandle = {
            Box(
                modifier = Modifier
                    .padding(top = 12.dp, bottom = 6.dp)
                    .width(42.dp)
                    .height(4.5.dp)
                    .clip(RoundedCornerShape(99.dp))
                    .background(Color(0x2E11181C))
            )
        }
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .imePadding()
                .verticalScroll(rememberScrollState())
                .padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 26.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
            content = content
        )
    }
}

/* Tactile Spring Card (lively thumb feedback + emerald border highlight, zero dizzying 3D skew) */
@Composable
fun BouncyGlowCard(
    modifier: Modifier = Modifier.fillMaxWidth(),
    containerColor: Color = PureWhite,
    borderColor: Color = HairlineBorder,
    cornerRadius: Dp = 22.dp,
    onClick: (() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit
) {
    val haptic = LocalHapticFeedback.current
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed && onClick != null) 0.958f else 1f,
        animationSpec = spring(dampingRatio = 0.60f, stiffness = Spring.StiffnessMediumLow),
        label = "card-spring"
    )
    val activeBorder by animateColorAsState(
        targetValue = if (pressed && onClick != null) ForestTealBright.copy(alpha = 0.65f) else borderColor,
        animationSpec = tween(150),
        label = "card-border"
    )

    val clickMod = if (onClick != null) {
        Modifier.clickable(interactionSource = interactionSource, indication = null) {
            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
            onClick()
        }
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
                elevation = if (pressed && onClick != null) 2.dp else 10.dp,
                shape = RoundedCornerShape(cornerRadius),
                ambientColor = Color(0x28156156),
                spotColor = Color(0x2011181C)
            )
            .clip(RoundedCornerShape(cornerRadius))
            .background(containerColor)
            .border(if (pressed && onClick != null) 1.5.dp else 1.1.dp, activeBorder, RoundedCornerShape(cornerRadius))
            .then(clickMod),
        content = content
    )
}

/* Apple Wallet Metallic Pass Card (Emerald / Sapphire / Obsidian / Retail) with full-span width-aware sheen */
enum class PassVariant { EMERALD, SAPPHIRE, OBSIDIAN, RETAIL }

@Composable
fun MetallicWalletPass(
    variant: PassVariant,
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit
) {
    val colors = when (variant) {
        PassVariant.EMERALD -> listOf(Color(0xFF1B7D6E), Color(0xFF13554B), ForestTealDark)
        PassVariant.SAPPHIRE -> listOf(SapphireBlue, SapphireMid, SapphireDark)
        PassVariant.OBSIDIAN -> listOf(ObsidianLight, Color(0xFF182023), ObsidianDark)
        PassVariant.RETAIL -> listOf(Color(0xFF2A3532), Color(0xFF171E1C))
    }
    val haptic = LocalHapticFeedback.current
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed && onClick != null) 0.96f else 1f,
        animationSpec = spring(dampingRatio = 0.60f, stiffness = Spring.StiffnessMediumLow),
        label = "pass-spring"
    )
    val clickMod = if (onClick != null) {
        Modifier.clickable(interactionSource = interactionSource, indication = null) {
            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
            onClick()
        }
    } else {
        Modifier
    }

    val sheenTransition = rememberInfiniteTransition(label = "pass-sheen")
    val sheenPhase by sheenTransition.animateFloat(
        initialValue = -0.65f,
        targetValue = 1.65f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 3600, delayMillis = 1200, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "sheen-phase"
    )
    val orbFloat by sheenTransition.animateFloat(
        initialValue = -14f,
        targetValue = 16f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 4400, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "orb-float"
    )

    Box(
        modifier = modifier
            .fillMaxWidth()
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .shadow(
                elevation = if (pressed && onClick != null) 6.dp else 16.dp,
                shape = RoundedCornerShape(26.dp),
                ambientColor = colors.first().copy(alpha = 0.45f),
                spotColor = colors.last().copy(alpha = 0.40f)
            )
            .clip(RoundedCornerShape(26.dp))
            .background(Brush.linearGradient(colors))
            .then(clickMod)
    ) {
        // Seamless full-canvas diagonal pearlescent sheen + subtle top-right highlight (ZERO hard vertical box edges!)
        Box(
            modifier = Modifier
                .matchParentSize()
                .drawBehind {
                    val w = size.width
                    val h = size.height
                    if (w <= 0f || h <= 0f) return@drawBehind

                    // Full-card soft diagonal ribbon (gradient spans entire card so edges fade smoothly to transparent)
                    val cx = sheenPhase * w
                    val dx = w * 0.34f
                    val dy = dx * 0.44f
                    drawRect(
                        brush = Brush.linearGradient(
                            colorStops = arrayOf(
                                0.00f to Color.Transparent,
                                0.32f to Color(0x0CFFFFFF),
                                0.50f to Color(0x22FFFFFF),
                                0.68f to Color(0x0CFFFFFF),
                                1.00f to Color.Transparent
                            ),
                            start = Offset(cx - dx, h * 0.5f - dy),
                            end = Offset(cx + dx, h * 0.5f + dy)
                        )
                    )

                    // Subtle top-right ambient specular glow
                    val orbCenter = Offset(w * 0.92f + orbFloat, h * 0.08f + orbFloat * 0.5f)
                    val orbRadius = maxOf(w, h) * 0.48f
                    drawCircle(
                        brush = Brush.radialGradient(
                            colors = listOf(Color(0x19FFFFFF), Color.Transparent),
                            center = orbCenter,
                            radius = orbRadius
                        ),
                        radius = orbRadius,
                        center = orbCenter
                    )
                }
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
    height: Dp = 205.dp,
    locatingGps: Boolean = false,
    onRequestGps: (() -> Unit)? = null,
    onPinMoved: (Double, Double) -> Unit
) {
    var zoom by remember { mutableStateOf(15) }
    var boxSize by remember { mutableStateOf(IntSize(600, 400)) }
    var isDragging by remember { mutableStateOf(false) }
    val density = LocalDensity.current
    val tileDp = 256.dp
    val tilePx = with(density) { tileDp.toPx() }
    val currentLat by rememberUpdatedState(lat)
    val currentLng by rememberUpdatedState(lng)
    val currentOnMove by rememberUpdatedState(onPinMoved)

    val pinLift by animateDpAsState(
        targetValue = if (isDragging) (-10).dp else 0.dp,
        animationSpec = spring(dampingRatio = 0.62f, stiffness = Spring.StiffnessMedium),
        label = "map-pin-lift"
    )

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
                detectDragGestures(
                    onDragStart = { isDragging = true },
                    onDragEnd = { isDragging = false },
                    onDragCancel = { isDragging = false }
                ) { change, dragAmount ->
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

        // Shopee-Style Center Floating Pin Marker with lift-when-dragging spring
        Column(
            modifier = Modifier
                .align(Alignment.Center)
                .offset(y = (-14).dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Box(
                modifier = Modifier
                    .offset(y = pinLift)
                    .size(36.dp)
                    .shadow(10.dp, CircleShape, ambientColor = ForestTeal, spotColor = ForestTeal)
                    .clip(CircleShape)
                    .background(Brush.linearGradient(listOf(ForestTealBright, ForestTeal)))
                    .border(3.dp, PureWhite, CircleShape),
                contentAlignment = Alignment.Center
            ) {
                Icon(Icons.Default.LocationOn, null, tint = PureWhite, modifier = Modifier.size(19.dp))
            }
            Box(
                modifier = Modifier
                    .padding(top = 2.dp)
                    .width(if (isDragging) 14.dp else 10.dp)
                    .height(4.dp)
                    .clip(CircleShape)
                    .background(Color(0x4511181C))
            )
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
                    .clickable { zoom = (zoom + 1).coerceAtMost(18) },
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

        // Floating Shopee-Style Circular "My Location" GPS Crosshair Button bottom-right
        if (onRequestGps != null) {
            Box(
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .padding(10.dp)
                    .size(40.dp)
                    .shadow(8.dp, CircleShape, ambientColor = ForestTeal)
                    .clip(CircleShape)
                    .background(PureWhite)
                    .border(1.dp, Color(0x28156156), CircleShape)
                    .clickable(enabled = !locatingGps) { onRequestGps() },
                contentAlignment = Alignment.Center
            ) {
                if (locatingGps) {
                    CircularProgressIndicator(modifier = Modifier.size(18.dp), color = ForestTeal, strokeWidth = 2.dp)
                } else {
                    Icon(Icons.Default.MyLocation, "Lokasi Saat Ini", tint = ForestTeal, modifier = Modifier.size(20.dp))
                }
            }
        }

        // Bottom coordinates badge
        Box(
            modifier = Modifier
                .align(Alignment.BottomStart)
                .padding(10.dp)
                .clip(RoundedCornerShape(99.dp))
                .background(Color(0xE0FFFFFF))
                .padding(horizontal = 10.dp, vertical = 4.dp)
        ) {
            Text(
                text = "Geser / ketuk peta · ${String.format(java.util.Locale.US, "%.4f", lat)}, ${String.format(java.util.Locale.US, "%.4f", lng)}",
                fontSize = 10.5.sp,
                fontWeight = FontWeight.Bold,
                color = InkPrimary
            )
        }
    }
}

/* Complete Shopee-Style Location Picker: 1-Tap Current GPS + Live Search + Drag-to-AutoFill Address */
@Composable
fun ShopeeLocationPicker(
    lat: Double,
    lng: Double,
    mapHeight: Dp = 205.dp,
    onLocationResolved: (lat: Double, lng: Double, address: String, district: String) -> Unit
) {
    val context = LocalContext.current
    val haptic = LocalHapticFeedback.current
    val scope = rememberCoroutineScope()

    var locating by remember { mutableStateOf(false) }
    var resolving by remember { mutableStateOf(false) }
    var resolvedPreview by remember { mutableStateOf("") }
    var gpsError by remember { mutableStateOf<String?>(null) }

    var searchQuery by remember { mutableStateOf("") }
    var searching by remember { mutableStateOf(false) }
    var suggestions by remember { mutableStateOf<List<PlaceSuggestion>>(emptyList()) }
    var pendingPinRev by remember { mutableStateOf<Pair<Double, Double>?>(null) }

    val latestCallback by rememberUpdatedState(onLocationResolved)

    fun triggerGpsFetch() {
        scope.launch {
            locating = true
            gpsError = null
            val coords = LocationHelper.getCurrentDeviceLocation(context)
            if (coords == null) {
                locating = false
                gpsError = "GPS belum aktif atau sinyal lokasi tidak ditemukan. Aktifkan GPS perangkat atau geser pin di peta."
                Toast.makeText(context, "Aktifkan GPS perangkat atau geser pin di peta.", Toast.LENGTH_SHORT).show()
                return@launch
            }
            val (gLat, gLng) = coords
            resolving = true
            val resolved = LocationHelper.reverseGeocodeIndonesian(context, gLat, gLng)
            resolving = false
            locating = false
            resolvedPreview = resolved.address
            latestCallback(resolved.lat, resolved.lng, resolved.address, resolved.district)
            Toast.makeText(context, "Lokasi saat ini berhasil dipasang!", Toast.LENGTH_SHORT).show()
        }
    }

    val permLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions()
    ) { grants ->
        val ok = grants[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
            grants[Manifest.permission.ACCESS_COARSE_LOCATION] == true
        if (ok) {
            triggerGpsFetch()
        } else {
            gpsError = "Izin lokasi ditolak. Aktifkan izin lokasi di Pengaturan HP atau pilih titik di peta."
            Toast.makeText(context, "Izin lokasi diperlukan untuk mendeteksi posisi saat ini.", Toast.LENGTH_SHORT).show()
        }
    }

    fun requestCurrentGps() {
        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
        if (LocationHelper.hasLocationPermission(context)) {
            triggerGpsFetch()
        } else {
            permLauncher.launch(
                arrayOf(
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION
                )
            )
        }
    }

    // Debounced reverse-geocoding when user drags/taps pin on map
    LaunchedEffect(pendingPinRev) {
        val pair = pendingPinRev ?: return@LaunchedEffect
        delay(450)
        resolving = true
        val resolved = LocationHelper.reverseGeocodeIndonesian(context, pair.first, pair.second)
        resolving = false
        resolvedPreview = resolved.address
        latestCallback(resolved.lat, resolved.lng, resolved.address, resolved.district)
    }

    // Debounced live address search
    LaunchedEffect(searchQuery) {
        val q = searchQuery.trim()
        if (q.length < 3) {
            suggestions = emptyList()
            searching = false
            return@LaunchedEffect
        }
        delay(450)
        searching = true
        suggestions = LocationHelper.searchAddressIndonesia(q)
        searching = false
    }

    val km = haversineKmFromOutlet(lat, lng)

    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        // 1. Shopee-Style Prominent "Gunakan Lokasi Saat Ini" Card Button
        Surface(
            shape = RoundedCornerShape(16.dp),
            color = ForestTealTint,
            border = BorderStroke(1.2.dp, Color(0x45156156)),
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .clickable(enabled = !locating) { requestCurrentGps() }
        ) {
            Row(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 13.dp, vertical = 11.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(11.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(38.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(Brush.linearGradient(listOf(ForestTealBright, ForestTeal))),
                    contentAlignment = Alignment.Center
                ) {
                    if (locating) {
                        CircularProgressIndicator(modifier = Modifier.size(18.dp), color = PureWhite, strokeWidth = 2.dp)
                    } else {
                        Icon(Icons.Default.MyLocation, null, tint = PureWhite, modifier = Modifier.size(20.dp))
                    }
                }
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(1.dp)) {
                    Text(
                        if (locating) "Mendeteksi Lokasi Saat Ini..." else "Gunakan Lokasi Saat Ini",
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 13.5.sp,
                        color = ForestTealDark
                    )
                    Text(
                        "Otomatis deteksi GPS & isi alamat lengkap",
                        fontSize = 11.5.sp,
                        color = InkSecondary
                    )
                }
                Icon(Icons.Default.NearMe, null, tint = ForestTeal, modifier = Modifier.size(18.dp))
            }
        }

        gpsError?.let { err ->
            Text(err, fontSize = 11.5.sp, color = Terracotta, fontWeight = FontWeight.SemiBold)
        }

        // 2. Live Search Box ("Cari nama jalan, gedung, atau perumahan...")
        OutlinedTextField(
            value = searchQuery,
            onValueChange = { searchQuery = it },
            placeholder = { Text("Cari jalan, gedung, atau perumahan...", fontSize = 13.sp, color = InkMuted) },
            leadingIcon = { Icon(Icons.Default.Search, null, tint = ForestTeal, modifier = Modifier.size(19.dp)) },
            trailingIcon = {
                when {
                    searching -> CircularProgressIndicator(modifier = Modifier.size(16.dp), color = ForestTeal, strokeWidth = 2.dp)
                    searchQuery.isNotEmpty() -> IconButton(onClick = { searchQuery = ""; suggestions = emptyList() }) {
                        Icon(Icons.Default.Close, "Hapus", tint = InkMuted, modifier = Modifier.size(18.dp))
                    }
                }
            },
            singleLine = true,
            shape = RoundedCornerShape(14.dp),
            colors = OutlinedTextFieldDefaults.colors(
                focusedBorderColor = ForestTeal,
                unfocusedBorderColor = HairlineBorder,
                focusedContainerColor = PureWhite,
                unfocusedContainerColor = Color(0xFFF6F5F1)
            ),
            modifier = Modifier.fillMaxWidth()
        )

        AnimatedVisibility(visible = suggestions.isNotEmpty()) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(PureWhite)
                    .border(1.dp, HairlineBorder, RoundedCornerShape(16.dp))
                    .padding(6.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                suggestions.forEach { s ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .clickable {
                                resolvedPreview = s.address
                                latestCallback(s.lat, s.lng, s.address, s.district)
                                searchQuery = ""
                                suggestions = emptyList()
                            }
                            .padding(horizontal = 10.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.spacedBy(9.dp),
                        verticalAlignment = Alignment.Top
                    ) {
                        Icon(Icons.Default.LocationOn, null, tint = ForestTeal, modifier = Modifier.size(17.dp).padding(top = 2.dp))
                        Column(Modifier.weight(1f)) {
                            Text(s.title, fontWeight = FontWeight.Bold, fontSize = 13.sp, color = InkPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text(s.address, fontSize = 11.5.sp, color = InkMuted, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        }
                    }
                }
            }
        }

        // 3. Quick Cirebon Area Chips
        LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            items(CIREBON_LANDMARKS) { lm ->
                SuggestionChip(
                    onClick = {
                        resolvedPreview = lm.address
                        latestCallback(lm.lat, lm.lng, lm.address, "Cirebon")
                    },
                    label = { Text(lm.label, fontSize = 11.sp, fontWeight = FontWeight.SemiBold) }
                )
            }
        }

        // 4. Interactive Retina Map + Floating GPS Crosshair
        InteractiveCirebonMap(
            lat = lat,
            lng = lng,
            height = mapHeight,
            locatingGps = locating,
            onRequestGps = { requestCurrentGps() },
            onPinMoved = { newLat, newLng ->
                latestCallback(newLat, newLng, "", "")
                pendingPinRev = newLat to newLng
            }
        )

        // 5. Live Resolved Address Preview Strip
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(14.dp))
                .background(Color(0xFFF6F5F1))
                .border(1.dp, HairlineBorder, RoundedCornerShape(14.dp))
                .padding(horizontal = 12.dp, vertical = 9.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            if (resolving) {
                CircularProgressIndicator(modifier = Modifier.size(15.dp), color = ForestTeal, strokeWidth = 2.dp)
            } else {
                Icon(Icons.Default.LocationOn, null, tint = ForestTeal, modifier = Modifier.size(16.dp))
            }
            Text(
                text = when {
                    resolving -> "Mengambil nama jalan otomatis..."
                    resolvedPreview.isNotBlank() -> resolvedPreview
                    else -> "Geser pin atau ketuk Gunakan Lokasi Saat Ini"
                },
                fontSize = 12.sp,
                fontWeight = FontWeight.SemiBold,
                color = InkPrimary,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.weight(1f)
            )
            Text(
                text = "$km km",
                fontSize = 11.5.sp,
                fontWeight = FontWeight.ExtraBold,
                color = ForestTeal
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
   REFINED FLOATING LIQUID-GLASS BOTTOM BAR (Balanced Proportions, Clean Shadow)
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

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .navigationBarsPadding()
            .padding(horizontal = 14.dp, vertical = 8.dp)
    ) {
        Surface(
            modifier = Modifier
                .fillMaxWidth()
                .height(62.dp)
                .shadow(
                    elevation = 10.dp,
                    shape = RoundedCornerShape(28.dp),
                    ambientColor = Color(0x1A11181C),
                    spotColor = Color(0x1E11181C)
                ),
            shape = RoundedCornerShape(28.dp),
            color = Color(0xFCFFFFFF),
            border = BorderStroke(1.dp, Color(0x1411181C))
        ) {
            BoxWithConstraints(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 5.dp, vertical = 5.dp)
            ) {
                val slotWidth = maxWidth / items.size
                val indicatorOffset by animateDpAsState(
                    targetValue = slotWidth * selectedIndex,
                    animationSpec = spring(
                        dampingRatio = 0.72f,
                        stiffness = 340f
                    ),
                    label = "bottombar-slide"
                )

                // Sleek Centered Gliding Active Pill (balanced vertical margins, subtle depth)
                Box(
                    modifier = Modifier
                        .offset(x = indicatorOffset)
                        .width(slotWidth)
                        .fillMaxHeight()
                        .padding(horizontal = 2.dp, vertical = 1.dp)
                        .shadow(3.dp, RoundedCornerShape(22.dp), ambientColor = ForestTeal, spotColor = ForestTeal)
                        .clip(RoundedCornerShape(22.dp))
                        .background(
                            Brush.linearGradient(
                                listOf(ForestTealBright, ForestTeal)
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
                            targetValue = if (isSelected) 1.08f else 0.96f,
                            animationSpec = spring(
                                dampingRatio = 0.62f,
                                stiffness = Spring.StiffnessMedium
                            ),
                            label = "icon-scale-${item.key}"
                        )
                        val haloAnim = remember { Animatable(0f) }
                        LaunchedEffect(isSelected) {
                            if (isSelected) {
                                haloAnim.snapTo(0f)
                                haloAnim.animateTo(1f, tween(380, easing = FastOutSlowInEasing))
                            }
                        }
                        val tint by animateColorAsState(
                            targetValue = if (isSelected) PureWhite else InkMuted,
                            animationSpec = tween(200),
                            label = "icon-tint-${item.key}"
                        )
                        val interaction = remember { MutableInteractionSource() }

                        Column(
                            modifier = Modifier
                                .weight(1f)
                                .fillMaxHeight()
                                .clip(RoundedCornerShape(22.dp))
                                .clickable(interactionSource = interaction, indication = null) {
                                    if (!isSelected) {
                                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                        onSelect(item.key)
                                    }
                                },
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(2.dp, Alignment.CenterVertically)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                if (isSelected && haloAnim.value < 0.99f) {
                                    Box(
                                        modifier = Modifier
                                            .size(24.dp)
                                            .graphicsLayer {
                                                val s = 0.7f + (haloAnim.value * 0.95f)
                                                scaleX = s
                                                scaleY = s
                                                alpha = (1f - haloAnim.value) * 0.35f
                                            }
                                            .clip(CircleShape)
                                            .background(MintGlow)
                                    )
                                }
                                Box(contentAlignment = Alignment.TopEnd) {
                                    Icon(
                                        imageVector = item.icon,
                                        contentDescription = item.label,
                                        tint = tint,
                                        modifier = Modifier
                                            .size(20.dp)
                                            .graphicsLayer {
                                                scaleX = iconScale
                                                scaleY = iconScale
                                            }
                                    )
                                    if (item.badgeCount > 0) {
                                        Box(
                                            modifier = Modifier
                                                .offset(x = 7.dp, y = (-4).dp)
                                                .defaultMinSize(minWidth = 15.dp, minHeight = 15.dp)
                                                .clip(RoundedCornerShape(99.dp))
                                                .background(Terracotta)
                                                .border(1.3.dp, if (isSelected) ForestTeal else PureWhite, RoundedCornerShape(99.dp))
                                                .padding(horizontal = 3.5.dp),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Text(
                                                text = if (item.badgeCount > 9) "9+" else item.badgeCount.toString(),
                                                fontSize = 8.5.sp,
                                                lineHeight = 9.sp,
                                                fontWeight = FontWeight.ExtraBold,
                                                color = PureWhite
                                            )
                                        }
                                    }
                                }
                            }
                            Text(
                                text = item.label,
                                fontSize = 10.sp,
                                lineHeight = 11.sp,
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
   SHARED MODERN CHAT BUBBLE & FLOATING PILL COMPOSER (Member + Admin/Staf)
   ========================================================================== */
fun formatChatTimestamp(iso: String): String {
    if (iso.isBlank()) return ""
    return runCatching {
        val parser = java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", java.util.Locale.US).apply {
            timeZone = java.util.TimeZone.getTimeZone("UTC")
        }
        val clean = iso.substringBefore(".").substringBefore("Z")
        val date = parser.parse(clean) ?: return ""
        java.text.SimpleDateFormat("HH:mm", java.util.Locale("id", "ID")).format(date)
    }.getOrDefault("")
}

@Composable
fun ModernChatBubble(
    body: String,
    senderName: String,
    createdAt: String,
    isMine: Boolean,
    showSender: Boolean = !isMine
) {
    val timeLabel = remember(createdAt) { formatChatTimestamp(createdAt) }
    val shape = RoundedCornerShape(
        topStart = 20.dp,
        topEnd = 20.dp,
        bottomStart = if (isMine) 20.dp else 6.dp,
        bottomEnd = if (isMine) 6.dp else 20.dp
    )
    Column(
        modifier = Modifier.fillMaxWidth(),
        horizontalAlignment = if (isMine) Alignment.End else Alignment.Start
    ) {
        Box(
            modifier = Modifier
                .widthIn(min = 72.dp, max = 285.dp)
                .shadow(
                    elevation = if (isMine) 4.dp else 2.dp,
                    shape = shape,
                    ambientColor = Color(0x18156156),
                    spotColor = Color(0x1A11181C)
                )
                .clip(shape)
                .background(
                    if (isMine) Brush.linearGradient(listOf(ForestTealBright, ForestTeal))
                    else Brush.linearGradient(listOf(PureWhite, PureWhite))
                )
                .border(
                    width = 1.dp,
                    color = if (isMine) Color(0x22FFFFFF) else HairlineBorder,
                    shape = shape
                )
                .padding(horizontal = 14.dp, vertical = 10.dp)
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                if (showSender && senderName.isNotBlank()) {
                    Text(
                        text = senderName,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.ExtraBold,
                        color = if (isMine) MintGlow else ForestTeal
                    )
                }
                Text(
                    text = body,
                    color = if (isMine) PureWhite else InkPrimary,
                    fontSize = 14.sp,
                    lineHeight = 19.5.sp
                )
                Row(
                    modifier = Modifier.align(Alignment.End),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    if (timeLabel.isNotBlank()) {
                        Text(
                            text = timeLabel,
                            fontSize = 10.sp,
                            color = if (isMine) Color(0xB8FFFFFF) else InkMuted,
                            fontWeight = FontWeight.Medium
                        )
                    }
                    if (isMine) {
                        Icon(
                            imageVector = Icons.Default.DoneAll,
                            contentDescription = "Terkirim",
                            tint = MintGlow,
                            modifier = Modifier.size(13.dp)
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun ModernChatComposer(
    draft: String,
    onDraftChange: (String) -> Unit,
    onSend: () -> Unit,
    placeholder: String = "Tulis pesan ke outlet...",
    modifier: Modifier = Modifier
) {
    val haptic = LocalHapticFeedback.current
    val canSend = draft.isNotBlank()
    val sendScale by animateFloatAsState(
        targetValue = if (canSend) 1f else 0.9f,
        animationSpec = spring(dampingRatio = 0.62f, stiffness = Spring.StiffnessMedium),
        label = "chat-send-scale"
    )
    val sendBg by animateColorAsState(
        targetValue = if (canSend) ForestTeal else SoftTray,
        animationSpec = tween(200),
        label = "chat-send-bg"
    )

    Box(
        modifier = modifier
            .fillMaxWidth()
            .padding(horizontal = 14.dp, vertical = 6.dp)
    ) {
        Surface(
            modifier = Modifier
                .fillMaxWidth()
                .shadow(
                    elevation = 6.dp,
                    shape = RoundedCornerShape(28.dp),
                    ambientColor = Color(0x1611181C),
                    spotColor = Color(0x1811181C)
                ),
            shape = RoundedCornerShape(28.dp),
            color = PureWhite,
            border = BorderStroke(1.dp, Color(0x1811181C))
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(start = 16.dp, end = 6.dp, top = 6.dp, bottom = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .defaultMinSize(minHeight = 36.dp),
                    contentAlignment = Alignment.CenterStart
                ) {
                    if (draft.isEmpty()) {
                        Text(
                            text = placeholder,
                            color = InkMuted,
                            fontSize = 14.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                    BasicTextField(
                        value = draft,
                        onValueChange = onDraftChange,
                        textStyle = TextStyle(
                            color = InkPrimary,
                            fontSize = 14.sp,
                            lineHeight = 19.sp
                        ),
                        cursorBrush = SolidColor(ForestTeal),
                        maxLines = 4,
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                Box(
                    modifier = Modifier
                        .size(40.dp)
                        .graphicsLayer {
                            scaleX = sendScale
                            scaleY = sendScale
                        }
                        .clip(CircleShape)
                        .background(sendBg)
                        .clickable(enabled = canSend) {
                            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                            onSend()
                        },
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.Send,
                        contentDescription = "Kirim pesan",
                        tint = if (canSend) PureWhite else InkMuted,
                        modifier = Modifier.size(18.dp)
                    )
                }
            }
        }
    }
}

/* ==========================================================================
   LOCAL PIN APP LOCK OVERLAY (4-Digit Security Lock with Spring + Error Shake)
   ========================================================================== */
@Composable
fun AppPinLockScreen(
    userName: String,
    onVerifyPin: (String) -> Boolean,
    onUnlocked: () -> Unit,
    onLogoutInstead: () -> Unit
) {
    val haptic = LocalHapticFeedback.current
    val scope = rememberCoroutineScope()
    var pin by remember { mutableStateOf("") }
    var errorMsg by remember { mutableStateOf<String?>(null) }
    val shakeOffset = remember { Animatable(0f) }

    fun pushDigit(d: String) {
        if (pin.length >= 4) return
        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
        val next = pin + d
        pin = next
        errorMsg = null
        if (next.length == 4) {
            if (onVerifyPin(next)) {
                onUnlocked()
            } else {
                haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                errorMsg = "PIN salah. Coba lagi."
                pin = ""
                scope.launch {
                    listOf(-18f, 18f, -12f, 12f, -6f, 0f).forEach { target ->
                        shakeOffset.animateTo(target, tween(45))
                    }
                }
            }
        }
    }

    AmbientMeshContainer {
        Column(
            modifier = Modifier.fillMaxSize().padding(28.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            MotionReveal(index = 0) {
                Box(
                    modifier = Modifier
                        .size(72.dp)
                        .shadow(10.dp, CircleShape, ambientColor = ForestTeal.copy(alpha = 0.3f))
                        .clip(CircleShape)
                        .background(Brush.linearGradient(listOf(ForestTealBright, ForestTeal))),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(Icons.Default.Lock, null, tint = PureWhite, modifier = Modifier.size(32.dp))
                }
            }
            Spacer(Modifier.height(18.dp))
            Text("Kunci Keamanan LaundryKu", fontSize = 21.sp, fontWeight = FontWeight.ExtraBold, color = InkPrimary)
            Text("Masukkan PIN 4 digit untuk akun $userName", fontSize = 13.sp, color = InkSecondary)
            Spacer(Modifier.height(24.dp))

            Row(
                horizontalArrangement = Arrangement.spacedBy(16.dp),
                modifier = Modifier.graphicsLayer { translationX = shakeOffset.value }
            ) {
                repeat(4) { idx ->
                    val filled = idx < pin.length
                    val dotScale by animateFloatAsState(
                        targetValue = if (filled) 1.25f else 1f,
                        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy),
                        label = "pin-dot-$idx"
                    )
                    val dotColor by animateColorAsState(
                        targetValue = when {
                            errorMsg != null -> StatusDanger
                            filled -> ForestTeal
                            else -> SoftTray
                        },
                        animationSpec = tween(180),
                        label = "pin-col-$idx"
                    )
                    Box(
                        modifier = Modifier
                            .size(16.dp)
                            .graphicsLayer {
                                scaleX = dotScale
                                scaleY = dotScale
                            }
                            .clip(CircleShape)
                            .background(dotColor)
                            .border(1.5.dp, if (filled) ForestTeal else HairlineBorder, CircleShape)
                    )
                }
            }

            AnimatedVisibility(visible = errorMsg != null, enter = fadeIn() + scaleIn(), exit = fadeOut()) {
                Text(
                    errorMsg.orEmpty(),
                    color = StatusDanger,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(top = 12.dp)
                )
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
                                val interaction = remember { MutableInteractionSource() }
                                val pressed by interaction.collectIsPressedAsState()
                                val keyScale by animateFloatAsState(
                                    targetValue = if (pressed) 0.90f else 1f,
                                    animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessHigh),
                                    label = "key-$key"
                                )
                                Surface(
                                    modifier = Modifier
                                        .size(68.dp)
                                        .graphicsLayer {
                                            scaleX = keyScale
                                            scaleY = keyScale
                                        }
                                        .clip(CircleShape)
                                        .clickable(interactionSource = interaction, indication = null) {
                                            if (key == "DEL") {
                                                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                                if (pin.isNotEmpty()) pin = pin.dropLast(1)
                                            } else pushDigit(key)
                                        },
                                    shape = CircleShape,
                                    color = if (pressed) ForestTealTint else PureWhite,
                                    border = BorderStroke(1.dp, HairlineBorder),
                                    shadowElevation = if (pressed) 0.dp else 4.dp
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
