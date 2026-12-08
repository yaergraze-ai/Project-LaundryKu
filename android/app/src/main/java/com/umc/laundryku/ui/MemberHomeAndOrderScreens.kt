package com.umc.laundryku.ui

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.animateIntAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.umc.laundryku.data.*
import com.umc.laundryku.ui.theme.*
import kotlin.math.absoluteValue

@Composable
fun StatusPill(text: String, bg: Color, fg: Color) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(99.dp))
            .background(bg)
            .padding(horizontal = 10.dp, vertical = 4.dp)
    ) {
        Text(text, fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = fg, maxLines = 1)
    }
}

/* ==========================================================================
   1. MEMBER HOME SCREEN — 100% Parity with Web MemberDashboard.jsx
   (Live Activity Hero Pass + HorizontalPager Swipe Carousel + Grouped iOS List)
   ========================================================================== */
@Composable
fun MemberHomeScreen(
    state: UiState,
    onRefresh: () -> Unit,
    onOpenOrderCreate: (String?) -> Unit,
    onOpenOrderDetail: (String) -> Unit,
    onOpenAllOrders: () -> Unit = {},
    onOpenVouchers: () -> Unit = {},
    onOpenAddresses: () -> Unit,
    onOpenComplaints: () -> Unit,
    onMarkAllNotifRead: () -> Unit
) {
    val user = state.user
    val activeOrders = state.orders.filter { it.status != "selesai" && it.status != "dibatalkan" }
    val featured = activeOrders.firstOrNull()
    val defaultAddr = user?.addresses?.firstOrNull { it.isDefault } ?: user?.addresses?.firstOrNull()
    var notifDialogOpen by remember { mutableStateOf(false) }

    val listState = rememberLazyListState()
    val density = LocalDensity.current
    val heroScrollProgress by remember {
        derivedStateOf {
            when {
                listState.firstVisibleItemIndex == 0 -> (listState.firstVisibleItemScrollOffset / 420f).coerceIn(0f, 1f)
                listState.firstVisibleItemIndex == 1 -> ((listState.firstVisibleItemScrollOffset + 140f) / 420f).coerceIn(0f, 1f)
                else -> 1f
            }
        }
    }

    AmbientMeshContainer {
        PullRefreshContainer(isSyncing = state.isSyncing, onRefresh = onRefresh) {
            LazyColumn(
                state = listState,
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(horizontal = 18.dp, vertical = 18.dp),
                verticalArrangement = Arrangement.spacedBy(18.dp)
            ) {
                // Apple Large Header + Notification Bell
                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(
                                "Selamat datang, ${user?.name?.split(" ")?.firstOrNull() ?: "Member"}",
                                fontSize = 13.5.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = InkMuted
                            )
                            Text("Beranda", fontSize = 28.sp, fontWeight = FontWeight.ExtraBold, color = InkPrimary)
                        }
                        Box {
                            IconButton(
                                onClick = { notifDialogOpen = true },
                                modifier = Modifier.clip(CircleShape).background(PureWhite)
                            ) {
                                Icon(Icons.Default.Notifications, "Notifikasi", tint = InkPrimary)
                            }
                            if (state.unreadNotifications > 0) {
                                Box(
                                    modifier = Modifier
                                        .size(10.dp)
                                        .align(Alignment.TopEnd)
                                        .offset(x = (-6).dp, y = 6.dp)
                                        .clip(CircleShape)
                                        .background(Terracotta)
                                )
                            }
                        }
                    }
                }

            // Full-Width Forest Teal LIVE Activity Hero Card (with scroll-linked parallax & depth scale!)
            item {
                val parallaxMaxPx = with(density) { 26.dp.toPx() }
                MotionReveal(index = 0) {
                    Box(
                        modifier = Modifier.graphicsLayer {
                            val p = heroScrollProgress
                            val s = 1f - (p * 0.065f)
                            scaleX = s
                            scaleY = s
                            translationY = p * parallaxMaxPx
                            alpha = 1f - (p * 0.24f)
                        }
                    ) {
                    if (featured != null) {
                        MetallicWalletPass(variant = PassVariant.EMERALD, onClick = { onOpenOrderDetail(featured.id) }) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Row(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(99.dp))
                                        .background(Color(0x2EFFFFFF))
                                        .padding(horizontal = 10.dp, vertical = 4.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(5.dp)
                                ) {
                                    PulsingLiveDot(color = MintGlow, size = 6.dp)
                                    Text("LIVE · ${statusLabel(featured.status).uppercase()}", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                                }
                                Text(
                                    formatRupiah(if (featured.grandTotal > 0) featured.grandTotal else featured.totalAmount),
                                    fontWeight = FontWeight.ExtraBold,
                                    color = PureWhite,
                                    fontSize = 14.sp
                                )
                            }
                            Spacer(Modifier.height(12.dp))
                            Text(
                                featured.items.joinToString(", ") { "${it.serviceName} · ${if (it.qty % 1.0 == 0.0) it.qty.toInt() else it.qty} ${it.unit}" },
                                fontSize = 19.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = PureWhite,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                "${featured.ticketCode} · ${if (featured.paymentStatus == "lunas") "Lunas Terverifikasi" else "Menunggu Pembayaran"}",
                                fontSize = 12.5.sp,
                                color = Color(0xD9FFFFFF)
                            )
                            Spacer(Modifier.height(16.dp))
                            LiveActivityStageTrack(featured.status)
                        }
                    } else {
                        MetallicWalletPass(variant = PassVariant.EMERALD, onClick = onOpenVouchers) {
                            Text(
                                "LAUNDRYKU REWARDS · ${(user?.tier ?: "Bronze").uppercase()}",
                                fontSize = 11.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = MintGlow
                            )
                            Spacer(Modifier.height(4.dp))
                            Text("${user?.points ?: 0} Poin", fontSize = 32.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                            Text("Ketuk lihat voucher & poin · Gratis ongkir mulai Rp 50.000", fontSize = 12.5.sp, color = Color(0xDCFFFFFF))
                            Spacer(Modifier.height(14.dp))
                            Button(
                                onClick = { onOpenOrderCreate(null) },
                                colors = ButtonDefaults.buttonColors(containerColor = PureWhite, contentColor = ForestTeal),
                                shape = RoundedCornerShape(99.dp)
                            ) {
                                Icon(Icons.Default.Add, null, modifier = Modifier.size(17.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Pesan Sekarang", fontWeight = FontWeight.ExtraBold)
                            }
                        }
                    }
                    }
                }
            }

            // Flagship Swipeable HorizontalPager Layanan Populer with Depth Scale + Animated Pill Indicator
            if (state.services.isNotEmpty()) {
                item {
                    MotionReveal(index = 1) {
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.Bottom) {
                                Column {
                                    Text("GESER UNTUK PILIH CEPAT", fontSize = 10.5.sp, fontWeight = FontWeight.ExtraBold, color = ForestTeal)
                                    Text("Layanan Populer", fontSize = 19.sp, fontWeight = FontWeight.ExtraBold)
                                }
                                TextButton(onClick = { onOpenOrderCreate(null) }) {
                                    Text("Semua", color = ForestTeal, fontWeight = FontWeight.Bold)
                                }
                            }

                            val pagerState = rememberPagerState(pageCount = { state.services.size })
                            HorizontalPager(
                                state = pagerState,
                                contentPadding = PaddingValues(end = 56.dp),
                                pageSpacing = 14.dp,
                                modifier = Modifier.fillMaxWidth()
                            ) { page ->
                                val svc = state.services[page]
                                val signedOffset = (pagerState.currentPage - page) + pagerState.currentPageOffsetFraction
                                val pageOffset = signedOffset.absoluteValue.coerceIn(0f, 1f)
                                val scale = 1f - (pageOffset * 0.095f)
                                val alpha = 1f - (pageOffset * 0.22f)
                                val dropPx = with(density) { 14.dp.toPx() }
                                val imgParallaxPx = with(density) { 46.dp.toPx() }

                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(216.dp)
                                        .graphicsLayer {
                                            scaleX = scale
                                            scaleY = scale
                                            translationY = pageOffset * dropPx
                                            this.alpha = alpha
                                        }
                                        .clip(RoundedCornerShape(24.dp))
                                        .clickable { onOpenOrderCreate(svc.id) }
                                ) {
                                    Image(
                                        painter = painterResource(servicePhotoDrawable(svc.imageKey, svc.category)),
                                        contentDescription = svc.name,
                                        contentScale = ContentScale.Crop,
                                        modifier = Modifier
                                            .fillMaxSize()
                                            .graphicsLayer {
                                                val imgScale = 1.14f - (pageOffset * 0.06f)
                                                scaleX = imgScale
                                                scaleY = imgScale
                                                translationX = signedOffset.coerceIn(-1f, 1f) * imgParallaxPx
                                            }
                                    )
                                    Box(
                                        modifier = Modifier
                                            .fillMaxSize()
                                            .background(Brush.verticalGradient(listOf(Color(0x1411181C), Color(0xDB11181C))))
                                            .padding(16.dp)
                                    ) {
                                        Box(
                                            modifier = Modifier
                                                .align(Alignment.TopStart)
                                                .clip(RoundedCornerShape(99.dp))
                                                .background(Color(0x5211181C))
                                                .padding(horizontal = 10.dp, vertical = 5.dp)
                                        ) {
                                            Text("${svc.etaHours} Jam · ${svc.category}", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = PureWhite)
                                        }
                                        Row(
                                            modifier = Modifier.align(Alignment.BottomStart).fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.Bottom
                                        ) {
                                            Column(Modifier.weight(1f)) {
                                                Text(svc.name, fontSize = 17.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                                Text("${formatRupiah(svc.price)} / ${svc.unit}", fontSize = 13.5.sp, fontWeight = FontWeight.Bold, color = MintGlow)
                                            }
                                            Box(
                                                modifier = Modifier
                                                    .size(38.dp)
                                                    .clip(CircleShape)
                                                    .background(PureWhite),
                                                contentAlignment = Alignment.Center
                                            ) {
                                                Icon(Icons.Default.Add, "Pesan", tint = ForestTeal, modifier = Modifier.size(20.dp))
                                            }
                                        }
                                    }
                                }
                            }

                            // Spring-morphing Pager Dot Indicators
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterHorizontally),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                repeat(state.services.size.coerceAtMost(8)) { idx ->
                                    val active = pagerState.currentPage == idx
                                    val dotW by animateDpAsState(
                                        targetValue = if (active) 22.dp else 7.dp,
                                        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy),
                                        label = "pager-dot-$idx"
                                    )
                                    Box(
                                        modifier = Modifier
                                            .height(6.dp)
                                            .width(dotW)
                                            .clip(RoundedCornerShape(99.dp))
                                            .background(if (active) ForestTeal else Color(0x2811181C))
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Grouped iOS Inset Card: PROMO, ALAMAT & GARANSI
            item {
                MotionReveal(index = 2) {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("PROMO, ALAMAT & GARANSI", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = InkMuted)
                        BouncyGlowCard(cornerRadius = 22.dp) {
                            val topV = state.vouchers.firstOrNull()
                            val vSubtitle = if (topV != null) {
                                val rem = topV.remainingQuota ?: (topV.quota - topV.usedCount).coerceAtLeast(0)
                                val exp = formatVoucherExpiryLabel(topV.expiresAt)
                                "${topV.code} · Sisa $rem · ${exp.label}"
                            } else {
                                "Lihat semua voucher aktif, sisa kuota, masa berlaku & tukar poin"
                            }
                            GroupedRowItem(
                                icon = Icons.Default.LocalOffer,
                                iconBg = TerracottaTint,
                                iconFg = Terracotta,
                                title = "Voucher & Promo Aktif",
                                subtitle = vSubtitle,
                                badgeText = "${state.vouchers.size} Aktif",
                                badgeBg = TerracottaTint,
                                badgeFg = Terracotta,
                                onClick = onOpenVouchers
                            )
                            HorizontalDivider(color = HairlineBorder)
                            GroupedRowItem(
                                icon = Icons.Default.LocationOn,
                                iconBg = ForestTealTint,
                                iconFg = ForestTeal,
                                title = defaultAddr?.let { "${it.label} · ${it.recipientName}" } ?: "Tambah Alamat Penjemputan",
                                subtitle = defaultAddr?.fullAddress ?: "Simpan titik alamat Cirebon untuk pesan 1 klik",
                                onClick = onOpenAddresses
                            )
                            HorizontalDivider(color = HairlineBorder)
                            GroupedRowItem(
                                icon = Icons.Default.VerifiedUser,
                                iconBg = StatusWarnBg,
                                iconFg = StatusWarn,
                                title = "Komplain & Garansi Cuci Ulang",
                                subtitle = "Laporkan kendala pakaian & pantau tindak lanjut outlet",
                                onClick = onOpenComplaints
                            )
                        }
                    }
                }
            }

            // Recent Orders
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Pesanan Terbaru", fontSize = 19.sp, fontWeight = FontWeight.ExtraBold)
                    TextButton(onClick = onOpenAllOrders) {
                        Text("Lihat Semua", color = ForestTeal, fontWeight = FontWeight.Bold)
                    }
                }
            }

            if (state.orders.isEmpty()) {
                item {
                    BouncyGlowCard(cornerRadius = 20.dp, onClick = { onOpenOrderCreate(null) }) {
                        Column(Modifier.fillMaxWidth().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Icon(Icons.Default.LocalLaundryService, null, tint = ForestTeal, modifier = Modifier.size(34.dp))
                            Text("Belum ada pesanan", fontWeight = FontWeight.Bold, fontSize = 16.sp)
                            Text("Buat pesanan pertama Anda dan nikmati jemput-antar LaundryKu.", fontSize = 13.sp, color = InkMuted)
                            Spacer(Modifier.height(4.dp))
                            Button(
                                onClick = { onOpenOrderCreate(null) },
                                shape = RoundedCornerShape(99.dp)
                            ) {
                                Icon(Icons.Default.Add, null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Pesan Laundry", fontWeight = FontWeight.ExtraBold)
                            }
                        }
                    }
                }
            } else {
                itemsIndexed(state.orders.take(4), key = { _, o -> o.id }) { idx, o ->
                    MotionReveal(index = (idx % 4) + 2, delayStepMs = 45, modifier = Modifier.animateItem()) {
                        BouncyGlowCard(cornerRadius = 20.dp, onClick = { onOpenOrderDetail(o.id) }) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Text(o.ticketCode, fontWeight = FontWeight.ExtraBold, fontSize = 13.5.sp, color = InkMuted)
                                StatusPill(statusLabel(o.status), ForestTealTint, ForestTeal)
                            }
                            Text(
                                o.items.joinToString(", ") { "${it.serviceName} · ${if (it.qty % 1.0 == 0.0) it.qty.toInt() else it.qty} ${it.unit}" },
                                fontWeight = FontWeight.Bold,
                                fontSize = 15.sp
                            )
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Text(formatRupiah(if (o.grandTotal > 0) o.grandTotal else o.totalAmount), fontWeight = FontWeight.ExtraBold, fontSize = 16.5.sp, color = InkPrimary)
                                StatusPill(
                                    paymentStatusLabel(o.paymentStatus),
                                    if (o.paymentStatus == "lunas") StatusSuccessBg else StatusWarnBg,
                                    if (o.paymentStatus == "lunas") StatusSuccess else StatusWarn
                                )
                            }
                        }
                    }
                    }
                }
            }
            }
        }
    }

    if (notifDialogOpen) {
        PremiumBottomSheet(onDismissRequest = { notifDialogOpen = false }) {
            SecurityHeroBanner(
                icon = Icons.Default.Notifications,
                title = "Notifikasi (${state.notifications.size})",
                subtitle = "Pembaruan status penjemputan, pencucian, dan pembayaran Anda",
                tone = HeroTone.EMERALD
            )
            if (state.unreadNotifications > 0) {
                FilledTonalButton(
                    onClick = onMarkAllNotifRead,
                    shape = RoundedCornerShape(99.dp),
                    modifier = Modifier.align(Alignment.End)
                ) { Text("Tandai Semua Dibaca", fontSize = 12.sp, fontWeight = FontWeight.Bold) }
            }
            if (state.notifications.isEmpty()) {
                Text("Belum ada notifikasi baru.", color = InkMuted, modifier = Modifier.padding(vertical = 12.dp))
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    state.notifications.take(15).forEach { n ->
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(16.dp))
                                .background(if (n.isRead) Color(0xFFF6F5F1) else ForestTealTint)
                                .clickable {
                                    notifDialogOpen = false
                                    n.orderId?.let { onOpenOrderDetail(it) }
                                }
                                .padding(13.dp),
                            verticalArrangement = Arrangement.spacedBy(3.dp)
                        ) {
                            Text(n.title, fontWeight = FontWeight.ExtraBold, fontSize = 13.5.sp, color = InkPrimary)
                            Text(n.message, fontSize = 12.5.sp, color = InkSecondary)
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun GroupedRowItem(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    iconBg: Color,
    iconFg: Color,
    title: String,
    subtitle: String,
    titleColor: Color = InkPrimary,
    badgeText: String? = null,
    badgeBg: Color = ForestTealTint,
    badgeFg: Color = ForestTeal,
    onClick: () -> Unit
) {
    val haptic = LocalHapticFeedback.current
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.985f else 1f,
        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessHigh),
        label = "row-press"
    )
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .background(if (pressed) Color(0x0A156156) else Color.Transparent)
            .clickable(interactionSource = interaction, indication = null) {
                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                onClick()
            }
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Box(
            modifier = Modifier.size(40.dp).clip(RoundedCornerShape(13.dp)).background(iconBg),
            contentAlignment = Alignment.Center
        ) {
            Icon(icon, null, tint = iconFg, modifier = Modifier.size(20.dp))
        }
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(1.dp)) {
            Text(title, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = titleColor, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(subtitle, fontSize = 12.sp, color = InkMuted, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        if (!badgeText.isNullOrBlank()) {
            StatusPill(badgeText, badgeBg, badgeFg)
        }
        Icon(Icons.Default.ChevronRight, null, tint = InkMuted, modifier = Modifier.size(18.dp))
    }
}

/* ==========================================================================
   2. CREATE ORDER 4-STEP ANIMATED WIZARD — 100% Parity with Web OrderWizardPage
   (Real PNG Payment Logos + Cirebon Landmark GPS + Voucher + Live Wallet Pass)
   ========================================================================== */
@Composable
fun CreateOrderScreen(
    state: UiState,
    preselectedServiceId: String? = null,
    onValidateVoucher: (String, Int, (ValidateVoucherData?) -> Unit) -> Unit,
    onSubmitOrder: (CreateOrderRequest, String, (OrderDto) -> Unit) -> Unit,
    onOrderCreated: (String) -> Unit
) {
    val defaultAddrObj = state.user?.addresses?.firstOrNull { it.isDefault } ?: state.user?.addresses?.firstOrNull()
    val cart = remember { mutableStateMapOf<String, Int>() }
    LaunchedEffect(preselectedServiceId) {
        if (!preselectedServiceId.isNullOrBlank() && (cart[preselectedServiceId] ?: 0) == 0) {
            cart[preselectedServiceId] = 2
        }
    }

    var step by remember { mutableStateOf(1) }
    val selectedAddons = remember { mutableStateListOf<String>() }
    var selectedOutletId by remember(state.outlets) { mutableStateOf(state.outlets.firstOrNull()?.id?.takeIf { it != "default-kesambi" }) }
    var pickupCourier by remember { mutableStateOf(true) }
    var deliverCourier by remember { mutableStateOf(true) }
    var address by remember { mutableStateOf(defaultAddrObj?.fullAddress ?: "Jl. Kesambi No. 18, Cirebon") }
    var pickupLat by remember { mutableStateOf(defaultAddrObj?.lat ?: -6.732023) }
    var pickupLng by remember { mutableStateOf(defaultAddrObj?.lng ?: 108.552316) }
    var pickupSlot by remember { mutableStateOf("Hari ini · 10:00 – 12:00 WIB") }
    var notes by remember { mutableStateOf("") }
    var voucherCode by remember { mutableStateOf("") }
    var appliedVoucher by remember { mutableStateOf<ValidateVoucherData?>(null) }
    var selectedChannel by remember { mutableStateOf("qris") }

    val addonsTotal = state.addons.filter { it.code in selectedAddons }.sumOf { it.price }
    val subtotal = cart.entries.sumOf { (id, qty) ->
        (state.services.find { it.id == id }?.price ?: 0) * qty
    } + addonsTotal
    LaunchedEffect(subtotal) { appliedVoucher = null }
    val deliveryFee = if (subtotal == 0 || subtotal >= 50000) 0 else (if (pickupCourier) 5000 else 0) + (if (deliverCourier) 5000 else 0)
    val discount = appliedVoucher?.discountAmount ?: 0
    val totalAmount = maxOf(0, subtotal + deliveryFee - discount)

    val allChannels = remember(state.channels, state.codChannel) {
        buildList {
            addAll(state.channels)
            state.codChannel?.let { add(it) }
        }
    }
    val activeCh = allChannels.find { it.id == selectedChannel }
    val paymentFee = computeFeeFromChannel(activeCh, totalAmount)
    val grandTotal = totalAmount + paymentFee

    AmbientMeshContainer {
        Column(Modifier.fillMaxSize()) {
            // Blended Segmented Step Header (soft translucent transition + hairline)
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xF5FFFFFF))
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 18.dp, vertical = 13.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text("Buat Pesanan", fontSize = 21.sp, fontWeight = FontWeight.ExtraBold, color = InkPrimary)
                        StatusPill("Langkah $step / 4", ForestTealTint, ForestTeal)
                    }
                    BoxWithConstraints(
                        modifier = Modifier.fillMaxWidth().height(40.dp).clip(RoundedCornerShape(99.dp)).background(SoftTray).padding(4.dp)
                    ) {
                        val slotW = maxWidth / 4
                        val pillOffset by animateDpAsState(
                            targetValue = slotW * (step - 1),
                            animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMediumLow),
                            label = "wizard-pill"
                        )
                        Box(
                            modifier = Modifier
                                .offset(x = pillOffset)
                                .width(slotW)
                                .fillMaxHeight()
                                .shadow(2.dp, RoundedCornerShape(99.dp), ambientColor = Color(0x1811181C))
                                .clip(RoundedCornerShape(99.dp))
                                .background(PureWhite)
                        )
                        Row(modifier = Modifier.fillMaxSize()) {
                            listOf(1 to "Layanan", 2 to "Alamat", 3 to "Voucher", 4 to "Bayar").forEach { (num, lbl) ->
                                val active = step == num
                                Box(
                                    modifier = Modifier
                                        .weight(1f)
                                        .fillMaxHeight()
                                        .clip(RoundedCornerShape(99.dp))
                                        .clickable { if (num == 1 || cart.isNotEmpty()) step = num },
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text(lbl, fontSize = 12.sp, fontWeight = if (active) FontWeight.ExtraBold else FontWeight.SemiBold, color = if (active) ForestTeal else InkMuted)
                                }
                            }
                        }
                    }
                }
                HorizontalDivider(color = HairlineBorder, thickness = 0.8.dp)
            }

            // Animated Step Body + Floating Checkout Capsule Overlay (ZERO double-bottom-bar slab!)
            Box(Modifier.weight(1f).fillMaxWidth()) {
            AnimatedContent(
                targetState = step,
                modifier = Modifier.fillMaxSize(),
                transitionSpec = {
                    val dir = if (targetState > initialState) 1 else -1
                    (slideInHorizontally(spring(dampingRatio = 0.80f, stiffness = 290f)) { dir * it / 2 } +
                        scaleIn(spring(dampingRatio = 0.84f, stiffness = 290f), initialScale = 0.94f) +
                        fadeIn(tween(240))) togetherWith
                        (slideOutHorizontally(spring(dampingRatio = 0.86f, stiffness = 310f)) { -dir * it / 3 } +
                            scaleOut(tween(200), targetScale = 0.95f) +
                            fadeOut(tween(180)))
                },
                label = "wizard-step"
            ) { curStep ->
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = 14.dp, bottom = 104.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    when (curStep) {
                        1 -> {
                            itemsIndexed(state.services, key = { _, s -> s.id }) { idx, svc ->
                                val qty = cart[svc.id] ?: 0
                                val haptic = LocalHapticFeedback.current
                                val cardBg by animateColorAsState(
                                    targetValue = if (qty > 0) Color(0xFFF0FAF6) else PureWhite,
                                    animationSpec = tween(220),
                                    label = "svc-bg-${svc.id}"
                                )
                                val cardBorder by animateColorAsState(
                                    targetValue = if (qty > 0) ForestTeal else HairlineBorder,
                                    animationSpec = tween(220),
                                    label = "svc-bd-${svc.id}"
                                )
                                MotionReveal(index = idx.coerceAtMost(5), delayStepMs = 40, modifier = Modifier.animateItem()) {
                                    BouncyGlowCard(
                                        cornerRadius = 20.dp,
                                        containerColor = cardBg,
                                        borderColor = cardBorder
                                    ) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth().padding(12.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                                        ) {
                                            Image(
                                                painter = painterResource(servicePhotoDrawable(svc.imageKey, svc.category)),
                                                contentDescription = svc.name,
                                                contentScale = ContentScale.Crop,
                                                modifier = Modifier.size(56.dp).clip(RoundedCornerShape(14.dp))
                                            )
                                            Column(Modifier.weight(1f)) {
                                                Text(svc.name, fontWeight = FontWeight.Bold, fontSize = 14.5.sp)
                                                Text("${svc.etaHours} Jam · ${formatRupiah(svc.price)}/${svc.unit}", color = ForestTeal, fontWeight = FontWeight.Bold, fontSize = 12.5.sp)
                                            }
                                            Row(
                                                modifier = Modifier
                                                    .clip(RoundedCornerShape(99.dp))
                                                    .background(if (qty > 0) SoftTray else Color.Transparent)
                                                    .padding(if (qty > 0) 3.dp else 0.dp),
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                                            ) {
                                                AnimatedVisibility(
                                                    visible = qty > 0,
                                                    enter = scaleIn(spring(dampingRatio = 0.62f)) + fadeIn(tween(180)),
                                                    exit = scaleOut(tween(150)) + fadeOut(tween(140))
                                                ) {
                                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                                        Box(
                                                            modifier = Modifier
                                                                .size(30.dp)
                                                                .clip(CircleShape)
                                                                .background(PureWhite)
                                                                .clickable {
                                                                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                                                    if (qty <= 1) cart.remove(svc.id) else cart[svc.id] = qty - 1
                                                                },
                                                            contentAlignment = Alignment.Center
                                                        ) { Icon(Icons.Default.Remove, "Kurangi", modifier = Modifier.size(15.dp), tint = InkPrimary) }
                                                        AnimatedContent(
                                                            targetState = qty,
                                                            transitionSpec = {
                                                                val up = targetState > initialState
                                                                (slideInVertically { if (up) it else -it } + fadeIn(tween(160))) togetherWith
                                                                    (slideOutVertically { if (up) -it else it } + fadeOut(tween(140)))
                                                            },
                                                            label = "qty-roll-${svc.id}"
                                                        ) { q ->
                                                            Text(
                                                                "$q",
                                                                fontWeight = FontWeight.ExtraBold,
                                                                fontSize = 14.5.sp,
                                                                color = ForestTealDark,
                                                                modifier = Modifier.widthIn(min = 20.dp),
                                                                textAlign = androidx.compose.ui.text.style.TextAlign.Center
                                                            )
                                                        }
                                                    }
                                                }
                                                Box(
                                                    modifier = Modifier
                                                        .size(if (qty > 0) 30.dp else 34.dp)
                                                        .clip(CircleShape)
                                                        .background(ForestTeal)
                                                        .clickable {
                                                            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                                            cart[svc.id] = qty + 1
                                                        },
                                                    contentAlignment = Alignment.Center
                                                ) { Icon(Icons.Default.Add, "Tambah", tint = PureWhite, modifier = Modifier.size(17.dp)) }
                                            }
                                        }
                                    }
                                }
                            }
                            if (state.addons.isNotEmpty()) {
                                item {
                                    BouncyGlowCard(cornerRadius = 20.dp) {
                                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                            Text("Tambahan Perawatan (Opsional)", fontWeight = FontWeight.ExtraBold, fontSize = 14.sp)
                                            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                                items(state.addons) { a ->
                                                    val active = a.code in selectedAddons
                                                    FilterChip(
                                                        selected = active,
                                                        onClick = {
                                                            if (active) selectedAddons.remove(a.code)
                                                            else selectedAddons.add(a.code)
                                                        },
                                                        label = { Text("${a.name} (+${formatRupiah(a.price)})", fontSize = 11.5.sp) }
                                                    )
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        2 -> {
                            if (state.outlets.isNotEmpty()) {
                                item {
                                    BouncyGlowCard(cornerRadius = 20.dp) {
                                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                            Text("Cabang Outlet Tujuan", fontWeight = FontWeight.ExtraBold, fontSize = 14.sp)
                                            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                                items(state.outlets) { out ->
                                                    val outId = out.id.takeIf { it != "default-kesambi" }
                                                    FilterChip(
                                                        selected = selectedOutletId == outId,
                                                        onClick = { selectedOutletId = outId },
                                                        label = { Text(out.name, fontSize = 12.sp) }
                                                    )
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                            item {
                                BouncyGlowCard(cornerRadius = 22.dp) {
                                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                        Text("Metode Antar-Jemput", fontWeight = FontWeight.ExtraBold, fontSize = 16.sp)
                                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                            FilterChip(selected = pickupCourier, onClick = { pickupCourier = !pickupCourier }, label = { Text("Kurir Jemput") })
                                            FilterChip(selected = deliverCourier, onClick = { deliverCourier = !deliverCourier }, label = { Text("Kurir Antar") })
                                        }

                                        if (pickupCourier || deliverCourier) {
                                            ShopeeLocationPicker(
                                                lat = pickupLat,
                                                lng = pickupLng,
                                                mapHeight = 200.dp,
                                                onLocationResolved = { newLat, newLng, resolvedAddr, _ ->
                                                    pickupLat = newLat
                                                    pickupLng = newLng
                                                    if (resolvedAddr.isNotBlank()) address = resolvedAddr
                                                }
                                            )

                                            if (!state.user?.addresses.isNullOrEmpty()) {
                                                Text("Alamat Tersimpan:", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = InkMuted)
                                                LazyRow(horizontalArrangement = Arrangement.spacedBy(7.dp)) {
                                                    items(state.user!!.addresses) { saved ->
                                                        FilterChip(
                                                            selected = address == saved.fullAddress,
                                                            onClick = {
                                                                address = saved.fullAddress
                                                                saved.lat?.let { pickupLat = it }
                                                                saved.lng?.let { pickupLng = it }
                                                            },
                                                            label = { Text(saved.label) }
                                                        )
                                                    }
                                                }
                                            }

                                            OutlinedTextField(
                                                value = address,
                                                onValueChange = { address = it },
                                                label = { Text("Alamat Lengkap Penjemputan (otomatis dari peta)") },
                                                shape = RoundedCornerShape(14.dp),
                                                modifier = Modifier.fillMaxWidth()
                                            )

                                            Text("Slot Waktu Kurir:", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = InkMuted)
                                            LazyRow(horizontalArrangement = Arrangement.spacedBy(7.dp)) {
                                                items(
                                                    listOf(
                                                        "Hari ini · 10:00 – 12:00 WIB",
                                                        "Hari ini · 13:00 – 15:00 WIB",
                                                        "Hari ini · 16:00 – 18:00 WIB",
                                                        "Besok · 08:00 – 10:00 WIB"
                                                    )
                                                ) { slot ->
                                                    FilterChip(selected = pickupSlot == slot, onClick = { pickupSlot = slot }, label = { Text(slot, fontSize = 11.5.sp) })
                                                }
                                            }
                                        }

                                        OutlinedTextField(
                                            value = notes,
                                            onValueChange = { notes = it },
                                            label = { Text("Catatan Khusus (Opsional)") },
                                            shape = RoundedCornerShape(14.dp),
                                            modifier = Modifier.fillMaxWidth()
                                        )
                                    }
                                }
                            }
                        }

                        3 -> {
                            item {
                                BouncyGlowCard(cornerRadius = 22.dp) {
                                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                        Text("Kode Voucher Promo", fontWeight = FontWeight.ExtraBold, fontSize = 16.sp)
                                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                            OutlinedTextField(
                                                value = voucherCode,
                                                onValueChange = { voucherCode = it.uppercase() },
                                                label = { Text("Contoh: HEMAT20") },
                                                singleLine = true,
                                                shape = RoundedCornerShape(14.dp),
                                                modifier = Modifier.weight(1f)
                                            )
                                            Button(
                                                onClick = { onValidateVoucher(voucherCode, subtotal) { appliedVoucher = it } },
                                                enabled = subtotal > 0 && voucherCode.isNotBlank(),
                                                shape = RoundedCornerShape(14.dp)
                                            ) { Text("Pakai") }
                                        }
                                        appliedVoucher?.let {
                                            StatusPill("✓ ${it.code} aktif · Hemat ${formatRupiah(it.discountAmount)}", StatusSuccessBg, StatusSuccess)
                                        }
                                    }
                                }
                            }
                            items(state.vouchers) { v ->
                                val eligible = subtotal >= v.minOrder
                                val rem = v.remainingQuota ?: (v.quota - v.usedCount).coerceAtLeast(0)
                                val exp = formatVoucherExpiryLabel(v.expiresAt)
                                val personal = v.isPersonal || !v.ownerId.isNullOrBlank()
                                val benefit = if (v.discountType == "percent") {
                                    "Diskon ${v.discountValue}%${if (v.maxDiscount > 0) " (maks ${formatRupiah(v.maxDiscount)})" else ""}"
                                } else {
                                    "Potongan ${formatRupiah(v.discountValue)}"
                                }
                                BouncyGlowCard(
                                    cornerRadius = 18.dp,
                                    containerColor = if (personal) Color(0xFFF5FBF9) else PureWhite,
                                    borderColor = if (personal) ForestTeal else HairlineBorder,
                                    onClick = if (eligible) ({
                                        voucherCode = v.code
                                        onValidateVoucher(v.code, subtotal) { appliedVoucher = it }
                                    }) else null
                                ) {
                                    Column(Modifier.fillMaxWidth().padding(15.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                                StatusPill(
                                                    if (personal) "Khusus Kamu" else "Promo",
                                                    if (personal) ForestTealTint else SoftTray,
                                                    if (personal) ForestTeal else InkSecondary
                                                )
                                                StatusPill(
                                                    if (personal) "Sisa ${rem}x" else "Sisa $rem/${v.quota}",
                                                    if (rem <= 5) TerracottaTint else SapphireTint,
                                                    if (rem <= 5) Terracotta else SapphireBlue
                                                )
                                            }
                                            StatusPill(
                                                if (eligible) "Gunakan" else "Kurang",
                                                if (eligible) ForestTealTint else SoftTray,
                                                if (eligible) ForestTeal else InkMuted
                                            )
                                        }
                                        Text(v.code, fontWeight = FontWeight.ExtraBold, color = ForestTeal, fontSize = 15.5.sp)
                                        Text("${v.title} · $benefit", fontWeight = FontWeight.SemiBold, fontSize = 12.5.sp, color = InkPrimary)
                                        Text(
                                            "Min. ${formatRupiah(v.minOrder)} · ${exp.label}",
                                            fontSize = 11.5.sp,
                                            fontWeight = FontWeight.SemiBold,
                                            color = if (exp.soon) StatusDanger else InkMuted
                                        )
                                    }
                                }
                            }
                        }

                        4 -> {
                            // Live Metallic Wallet Pass Preview matching selected method with REAL PNG logo!
                            item {
                                val variant = when {
                                    selectedChannel == "qris" || selectedChannel == "cod" -> PassVariant.EMERALD
                                    selectedChannel == "alfamart" || selectedChannel == "indomaret" -> PassVariant.RETAIL
                                    else -> PassVariant.SAPPHIRE
                                }
                                MetallicWalletPass(variant = variant) {
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                        PaymentLogoPill(channel = selectedChannel, width = 84.dp, height = 38.dp, onDark = true)
                                        Column {
                                            Text(activeCh?.shortLabel ?: selectedChannel.uppercase(), fontSize = 16.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                                            Text(
                                                "Biaya Admin ${if (paymentFee == 0) "Gratis" else formatRupiah(paymentFee)}",
                                                fontSize = 12.sp,
                                                color = Color(0xDCFFFFFF)
                                            )
                                        }
                                    }
                                    Spacer(Modifier.height(14.dp))
                                    Text("ESTIMASI TOTAL TAGIHAN", fontSize = 10.5.sp, fontWeight = FontWeight.Bold, color = Color(0xCCFFFFFF))
                                    Text(formatRupiah(grandTotal), fontSize = 30.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                                    if (selectedChannel == "qris") {
                                        Spacer(Modifier.height(10.dp))
                                        QrisEwalletLogoStrip(onDark = true)
                                    }
                                }
                            }

                            item {
                                Text("Pilih Metode Pembayaran (${allChannels.size})", fontWeight = FontWeight.ExtraBold, fontSize = 15.5.sp)
                            }

                            items(allChannels) { ch ->
                                val selected = selectedChannel == ch.id
                                val fee = computeFeeFromChannel(ch, totalAmount)
                                BouncyGlowCard(
                                    cornerRadius = 17.dp,
                                    containerColor = if (selected) Color(0xFFF3FAF8) else PureWhite,
                                    borderColor = if (selected) ForestTeal else HairlineBorder,
                                    onClick = { selectedChannel = ch.id }
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        PaymentLogoPill(channel = ch.id, width = 66.dp, height = 32.dp)
                                        Column(Modifier.weight(1f)) {
                                            Text(ch.shortLabel.ifBlank { ch.label }, fontWeight = FontWeight.Bold, fontSize = 13.5.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                            val expiryHint = ch.expiryLabel.ifBlank {
                                                when {
                                                    ch.id == "cod" -> "Bayar saat antar"
                                                    ch.id == "qris" || ch.id == "gopay" || ch.id == "shopeepay" -> "Batas 15 menit"
                                                    else -> "Batas 24 jam"
                                                }
                                            }
                                            Text(
                                                "${if (fee == 0) "Gratis Admin" else "Admin +${formatRupiah(fee)}"} · $expiryHint",
                                                fontSize = 11.5.sp,
                                                fontWeight = FontWeight.SemiBold,
                                                color = if (fee == 0) ForestTeal else InkMuted
                                            )
                                        }
                                        Box(
                                            modifier = Modifier
                                                .size(22.dp)
                                                .clip(CircleShape)
                                                .background(if (selected) ForestTeal else Color.Transparent)
                                                .border(1.5.dp, if (selected) ForestTeal else InkMuted, CircleShape),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            if (selected) Icon(Icons.Default.Check, null, tint = PureWhite, modifier = Modifier.size(14.dp))
                                        }
                                    }
                                }
                            }

                            // Transparent Fee Breakdown
                            item {
                                BouncyGlowCard(cornerRadius = 20.dp) {
                                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                        Text("Rincian Biaya", fontWeight = FontWeight.ExtraBold, fontSize = 14.5.sp)
                                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                            Text("Subtotal Layanan", color = InkSecondary, fontSize = 13.sp)
                                            Text(formatRupiah(subtotal), fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                        }
                                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                            Text("Ongkir Kurir (≥ Rp50rb Gratis)", color = InkSecondary, fontSize = 13.sp)
                                            Text(if (deliveryFee == 0) "Gratis" else formatRupiah(deliveryFee), color = if (deliveryFee == 0) ForestTeal else InkPrimary, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                        }
                                        if (discount > 0) {
                                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                                Text("Diskon Voucher", color = Terracotta, fontSize = 13.sp)
                                                Text("-${formatRupiah(discount)}", color = Terracotta, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                            }
                                        }
                                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                            Text("Biaya Layanan", color = InkSecondary, fontSize = 13.sp)
                                            Text(if (paymentFee == 0) "Gratis" else "+${formatRupiah(paymentFee)}", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                        }
                                        HorizontalDivider(Modifier.padding(vertical = 6.dp))
                                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                            Text("Total Pembayaran", fontWeight = FontWeight.ExtraBold, fontSize = 15.5.sp)
                                            Text(formatRupiah(grandTotal), fontWeight = FontWeight.ExtraBold, fontSize = 19.sp, color = ForestTeal)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // Floating Checkout Capsule (harmonizes cleanly above FloatingBottomBar, ZERO square slab!)
            val animatedTotal by animateIntAsState(
                targetValue = if (step == 4) grandTotal else totalAmount,
                animationSpec = tween(320, easing = FastOutSlowInEasing),
                label = "wizard-total"
            )
            val totalQtyUnits = cart.values.sum()
            Box(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .fillMaxWidth()
                    .padding(horizontal = 14.dp, vertical = 6.dp)
            ) {
                AnimatedContent(
                    targetState = cart.isNotEmpty(),
                    transitionSpec = {
                        (slideInVertically(spring(dampingRatio = 0.72f, stiffness = 320f)) { it / 2 } +
                            scaleIn(spring(dampingRatio = 0.74f), initialScale = 0.92f) +
                            fadeIn(tween(220))) togetherWith
                            (slideOutVertically(tween(180)) { it / 2 } + fadeOut(tween(160)))
                    },
                    label = "checkout-dock"
                ) { hasItems ->
                    if (!hasItems) {
                        Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                            Surface(
                                shape = RoundedCornerShape(99.dp),
                                color = Color(0xF5FFFFFF),
                                border = BorderStroke(1.dp, Color(0x18156156)),
                                modifier = Modifier.shadow(6.dp, RoundedCornerShape(99.dp), ambientColor = Color(0x1611181C))
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Icon(Icons.Default.LocalLaundryService, null, tint = ForestTeal, modifier = Modifier.size(16.dp))
                                    Text(
                                        "Ketuk + untuk memilih paket laundry",
                                        fontSize = 12.5.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        color = InkSecondary
                                    )
                                }
                            }
                        }
                    } else {
                        Surface(
                            modifier = Modifier
                                .fillMaxWidth()
                                .shadow(
                                    elevation = 10.dp,
                                    shape = RoundedCornerShape(24.dp),
                                    ambientColor = Color(0x22156156),
                                    spotColor = Color(0x2211181C)
                                ),
                            shape = RoundedCornerShape(24.dp),
                            color = PureWhite,
                            border = BorderStroke(1.1.dp, Color(0x30156156))
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 10.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(verticalArrangement = Arrangement.spacedBy(1.dp)) {
                                    Text(
                                        if (step == 4) "Total Pembayaran" else "Estimasi · $totalQtyUnits unit (${cart.size} paket)",
                                        fontSize = 11.sp,
                                        color = InkMuted,
                                        fontWeight = FontWeight.SemiBold
                                    )
                                    Text(
                                        formatRupiah(animatedTotal),
                                        fontSize = 18.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                        color = ForestTeal
                                    )
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                    AnimatedVisibility(
                                        visible = step > 1,
                                        enter = scaleIn(spring(dampingRatio = 0.72f)) + fadeIn(tween(180)),
                                        exit = scaleOut(tween(140)) + fadeOut(tween(140))
                                    ) {
                                        Box(
                                            modifier = Modifier
                                                .size(42.dp)
                                                .clip(CircleShape)
                                                .background(SoftTray)
                                                .clickable { step -= 1 },
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Icon(Icons.AutoMirrored.Filled.ArrowBack, "Kembali", tint = InkPrimary, modifier = Modifier.size(18.dp))
                                        }
                                    }
                                    SpringPrimaryButton(
                                        text = when {
                                            state.isLoading -> "Memproses..."
                                            step < 4 -> "Lanjut"
                                            selectedChannel == "cod" -> "Buat COD"
                                            else -> "Bayar Sekarang"
                                        },
                                        onClick = {
                                            if (step < 4) {
                                                step += 1
                                            } else {
                                                val req = CreateOrderRequest(
                                                    items = cart.map { CreateOrderItemInput(it.key, it.value.toDouble()) },
                                                    addons = selectedAddons.toList(),
                                                    outletId = selectedOutletId,
                                                    pickupType = if (pickupCourier) "pickup_courier" else "dropoff",
                                                    deliveryType = if (deliverCourier) "deliver_courier" else "self_pickup",
                                                    pickupAddress = address,
                                                    deliveryAddress = address,
                                                    pickupLat = pickupLat,
                                                    pickupLng = pickupLng,
                                                    pickupSlot = pickupSlot,
                                                    notes = notes,
                                                    voucherCode = appliedVoucher?.code
                                                )
                                                onSubmitOrder(req, selectedChannel) { created -> onOrderCreated(created.id) }
                                            }
                                        },
                                        enabled = !state.isLoading && cart.isNotEmpty(),
                                        isLoading = state.isLoading,
                                        height = 44.dp,
                                        modifier = Modifier.widthIn(min = 112.dp)
                                    )
                                }
                            }
                        }
                    }
                }
            }
            }
        }
    }
}

/* ==========================================================================
   3. MEMBER ORDERS LIST
   ========================================================================== */
@Composable
fun MemberOrdersScreen(
    state: UiState,
    onRefresh: () -> Unit,
    onOpenOrderDetail: (String) -> Unit
) {
    AmbientMeshContainer {
        PullRefreshContainer(isSyncing = state.isSyncing, onRefresh = onRefresh) {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text("Pesanan Saya (${state.orders.size})", fontSize = 24.sp, fontWeight = FontWeight.ExtraBold)
                        Text("Tarik ke bawah untuk memperbarui status terbaru", fontSize = 12.sp, color = InkMuted)
                    }
                }
                itemsIndexed(state.orders, key = { _, o -> o.id }) { idx, o ->
                    MotionReveal(index = idx.coerceAtMost(6), delayStepMs = 45, modifier = Modifier.animateItem()) {
                        BouncyGlowCard(cornerRadius = 20.dp, onClick = { onOpenOrderDetail(o.id) }) {
                            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Text(o.ticketCode, fontWeight = FontWeight.ExtraBold, fontSize = 15.sp)
                                    Text(formatRupiah(if (o.grandTotal > 0) o.grandTotal else o.totalAmount), fontWeight = FontWeight.ExtraBold, color = ForestTeal, fontSize = 16.sp)
                                }
                                Text(o.items.joinToString(" · ") { "${it.serviceName} ×${if (it.qty % 1.0 == 0.0) it.qty.toInt() else it.qty}" }, fontSize = 13.sp, color = InkSecondary)
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                    StatusPill(statusLabel(o.status), ForestTealTint, ForestTeal)
                                    StatusPill(
                                        paymentStatusLabel(o.paymentStatus),
                                        if (o.paymentStatus == "lunas") StatusSuccessBg else StatusWarnBg,
                                        if (o.paymentStatus == "lunas") StatusSuccess else StatusWarn
                                    )
                                    o.payment?.channel?.let { ch ->
                                        Spacer(Modifier.weight(1f))
                                        PaymentLogoPill(channel = ch, width = 52.dp, height = 24.dp)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

