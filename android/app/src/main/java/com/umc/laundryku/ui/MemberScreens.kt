package com.umc.laundryku.ui

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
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
    onOpenAddresses: () -> Unit,
    onOpenComplaints: () -> Unit,
    onMarkAllNotifRead: () -> Unit
) {
    val user = state.user
    val activeOrders = state.orders.filter { it.status != "selesai" && it.status != "dibatalkan" }
    val featured = activeOrders.firstOrNull()
    val defaultAddr = user?.addresses?.firstOrNull { it.isDefault } ?: user?.addresses?.firstOrNull()
    var notifDialogOpen by remember { mutableStateOf(false) }

    AmbientMeshContainer {
        LazyColumn(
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
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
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
                        IconButton(
                            onClick = onRefresh,
                            modifier = Modifier.clip(CircleShape).background(PureWhite)
                        ) {
                            Icon(Icons.Default.Refresh, "Muat ulang", tint = ForestTeal)
                        }
                    }
                }
            }

            // Full-Width Forest Teal LIVE Activity Hero Card (or Rewards Pass)
            item {
                if (featured != null) {
                    MetallicWalletPass(variant = PassVariant.EMERALD, onClick = { onOpenOrderDetail(featured.id) }) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            StatusPill("LIVE · ${statusLabel(featured.status).uppercase()}", Color(0x2EFFFFFF), PureWhite)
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
                    MetallicWalletPass(variant = PassVariant.EMERALD) {
                        Text(
                            "LAUNDRYKU REWARDS · ${(user?.tier ?: "Bronze").uppercase()}",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = MintGlow
                        )
                        Spacer(Modifier.height(4.dp))
                        Text("${user?.points ?: 0} Poin", fontSize = 32.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                        Text("Gratis ongkir antar-jemput mulai Rp 50.000", fontSize = 13.sp, color = Color(0xDCFFFFFF))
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

            // Flagship Swipeable HorizontalPager Layanan Populer with Depth Scale Animation
            if (state.services.isNotEmpty()) {
                item {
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
                            val pageOffset = ((pagerState.currentPage - page) + pagerState.currentPageOffsetFraction).absoluteValue
                            val scale = 1f - (pageOffset.coerceIn(0f, 1f) * 0.06f)
                            val alpha = 1f - (pageOffset.coerceIn(0f, 1f) * 0.18f)

                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(210.dp)
                                    .graphicsLayer {
                                        scaleX = scale
                                        scaleY = scale
                                        this.alpha = alpha
                                    }
                                    .clip(RoundedCornerShape(24.dp))
                                    .clickable { onOpenOrderCreate(svc.id) }
                            ) {
                                Image(
                                    painter = painterResource(servicePhotoDrawable(svc.imageKey, svc.category)),
                                    contentDescription = svc.name,
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier.fillMaxSize()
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
                    }
                }
            }

            // Grouped iOS Inset Card: PROMO, ALAMAT & GARANSI
            item {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("PROMO, ALAMAT & GARANSI", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = InkMuted)
                    BouncyGlowCard(cornerRadius = 22.dp) {
                        state.vouchers.firstOrNull()?.let { v ->
                            GroupedRowItem(
                                icon = Icons.Default.LocalOffer,
                                iconBg = TerracottaTint,
                                iconFg = Terracotta,
                                title = "${v.code} · ${v.title}",
                                subtitle = "Min. transaksi ${formatRupiah(v.minOrder)}",
                                onClick = { onOpenOrderCreate(null) }
                            )
                            HorizontalDivider(color = HairlineBorder)
                        }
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

            // Official PNG Payment Partners Strip
            item {
                BouncyGlowCard(cornerRadius = 20.dp) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("14 KANAL MIDTRANS RESMI + COD", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = ForestTeal)
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(7.dp)) {
                            items(ALL_PAYMENT_LOGO_KEYS) { key ->
                                PaymentLogoPill(channel = key, width = 62.dp, height = 30.dp)
                            }
                        }
                    }
                }
            }

            // Recent Orders
            item {
                Text("Pesanan Terbaru", fontSize = 19.sp, fontWeight = FontWeight.ExtraBold)
            }

            if (state.orders.isEmpty()) {
                item {
                    BouncyGlowCard(cornerRadius = 20.dp) {
                        Column(Modifier.fillMaxWidth().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Icon(Icons.Default.LocalLaundryService, null, tint = ForestTeal, modifier = Modifier.size(34.dp))
                            Text("Belum ada pesanan", fontWeight = FontWeight.Bold, fontSize = 16.sp)
                            Text("Buat pesanan pertama Anda dan nikmati jemput-antar LaundryKu.", fontSize = 13.sp, color = InkMuted)
                        }
                    }
                }
            } else {
                items(state.orders.take(4)) { o ->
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

    if (notifDialogOpen) {
        AlertDialog(
            onDismissRequest = { notifDialogOpen = false },
            title = {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("Notifikasi (${state.notifications.size})", fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
                    if (state.unreadNotifications > 0) {
                        TextButton(onClick = onMarkAllNotifRead) { Text("Tandai Dibaca", fontSize = 12.sp) }
                    }
                }
            },
            text = {
                if (state.notifications.isEmpty()) {
                    Text("Belum ada notifikasi baru.", color = InkMuted)
                } else {
                    LazyColumn(modifier = Modifier.heightIn(max = 320.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(state.notifications) { n ->
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(if (n.isRead) WarmAlabaster else ForestTealTint)
                                    .clickable {
                                        notifDialogOpen = false
                                        n.orderId?.let { onOpenOrderDetail(it) }
                                    }
                                    .padding(12.dp)
                            ) {
                                Text(n.title, fontWeight = FontWeight.Bold, fontSize = 13.5.sp)
                                Text(n.message, fontSize = 12.5.sp, color = InkSecondary)
                            }
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { notifDialogOpen = false }) { Text("Tutup") }
            }
        )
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
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Box(
            modifier = Modifier.size(38.dp).clip(RoundedCornerShape(12.dp)).background(iconBg),
            contentAlignment = Alignment.Center
        ) {
            Icon(icon, null, tint = iconFg, modifier = Modifier.size(20.dp))
        }
        Column(Modifier.weight(1f)) {
            Text(title, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = titleColor, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(subtitle, fontSize = 12.sp, color = InkMuted, maxLines = 1, overflow = TextOverflow.Ellipsis)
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
            // Sticky Segmented Step Header
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(PureWhite)
                    .padding(horizontal = 18.dp, vertical = 14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("Buat Pesanan", fontSize = 21.sp, fontWeight = FontWeight.ExtraBold)
                    StatusPill("Langkah $step / 4", ForestTealTint, ForestTeal)
                }
                Row(
                    modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(99.dp)).background(SoftTray).padding(4.dp),
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    listOf(1 to "Layanan", 2 to "Alamat", 3 to "Voucher", 4 to "Bayar").forEach { (num, lbl) ->
                        val active = step == num
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(99.dp))
                                .background(if (active) PureWhite else Color.Transparent)
                                .clickable { if (num == 1 || cart.isNotEmpty()) step = num }
                                .padding(vertical = 8.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(lbl, fontSize = 12.sp, fontWeight = if (active) FontWeight.ExtraBold else FontWeight.SemiBold, color = if (active) InkPrimary else InkMuted)
                        }
                    }
                }
            }

            // Animated Step Body
            AnimatedContent(
                targetState = step,
                modifier = Modifier.weight(1f),
                transitionSpec = {
                    val dir = if (targetState > initialState) 1 else -1
                    (slideInHorizontally { dir * it / 3 } + fadeIn()) togetherWith (slideOutHorizontally { -dir * it / 3 } + fadeOut())
                },
                label = "wizard-step"
            ) { curStep ->
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(18.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    when (curStep) {
                        1 -> {
                            items(state.services) { svc ->
                                val qty = cart[svc.id] ?: 0
                                BouncyGlowCard(
                                    cornerRadius = 20.dp,
                                    containerColor = if (qty > 0) Color(0xFFF3FAF8) else PureWhite,
                                    borderColor = if (qty > 0) ForestTeal else HairlineBorder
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
                                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                            if (qty > 0) {
                                                Box(
                                                    modifier = Modifier
                                                        .size(32.dp)
                                                        .clip(CircleShape)
                                                        .background(SoftTray)
                                                        .clickable { if (qty <= 1) cart.remove(svc.id) else cart[svc.id] = qty - 1 },
                                                    contentAlignment = Alignment.Center
                                                ) { Icon(Icons.Default.Remove, "Kurangi", modifier = Modifier.size(16.dp), tint = InkPrimary) }
                                                Text("$qty", fontWeight = FontWeight.ExtraBold, fontSize = 14.5.sp)
                                            }
                                            Box(
                                                modifier = Modifier
                                                    .size(32.dp)
                                                    .clip(CircleShape)
                                                    .background(ForestTeal)
                                                    .clickable { cart[svc.id] = qty + 1 },
                                                contentAlignment = Alignment.Center
                                            ) { Icon(Icons.Default.Add, "Tambah", tint = PureWhite, modifier = Modifier.size(16.dp)) }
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
                                            val km = haversineKmFromOutlet(pickupLat, pickupLng)
                                            Row(
                                                modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(ForestTealTint).padding(11.dp),
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                                            ) {
                                                Icon(Icons.Default.LocationOn, null, tint = ForestTeal, modifier = Modifier.size(18.dp))
                                                Text("Titik Peta Cirebon · $km km dari Outlet Kesambi", fontSize = 12.5.sp, fontWeight = FontWeight.Bold, color = ForestTeal)
                                            }

                                            Text("Pilih Area Cepat Cirebon atau Geser Pin Peta:", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = InkMuted)
                                            LazyRow(horizontalArrangement = Arrangement.spacedBy(7.dp)) {
                                                items(CIREBON_LANDMARKS) { lm ->
                                                    SuggestionChip(
                                                        onClick = {
                                                            pickupLat = lm.lat
                                                            pickupLng = lm.lng
                                                            address = lm.address
                                                        },
                                                        label = { Text(lm.label, fontSize = 11.5.sp) }
                                                    )
                                                }
                                            }

                                            InteractiveCirebonMap(
                                                lat = pickupLat,
                                                lng = pickupLng,
                                                height = 195.dp,
                                                onPinMoved = { newLat, newLng ->
                                                    pickupLat = newLat
                                                    pickupLng = newLng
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
                                                label = { Text("Alamat Lengkap Penjemputan") },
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
                                BouncyGlowCard(cornerRadius = 18.dp, onClick = if (eligible) ({
                                    voucherCode = v.code
                                    onValidateVoucher(v.code, subtotal) { appliedVoucher = it }
                                }) else null) {
                                    Row(Modifier.fillMaxWidth().padding(15.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                        Column(Modifier.weight(1f)) {
                                            Text(v.code, fontWeight = FontWeight.ExtraBold, color = ForestTeal, fontSize = 15.5.sp)
                                            Text(v.title, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                                            Text("Min. order ${formatRupiah(v.minOrder)}", fontSize = 11.5.sp, color = InkMuted)
                                        }
                                        StatusPill(if (eligible) "Gunakan" else "Kurang", if (eligible) ForestTealTint else SoftTray, if (eligible) ForestTeal else InkMuted)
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
                                            Text(
                                                if (fee == 0) "Biaya Admin Gratis" else "Admin +${formatRupiah(fee)}",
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

            // Sticky Bottom CTA Bar
            Surface(color = PureWhite, shadowElevation = 10.dp) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(if (step == 4) "Total Bayar" else "Estimasi (${cart.size} item)", fontSize = 11.5.sp, color = InkMuted, fontWeight = FontWeight.SemiBold)
                        Text(formatRupiah(if (step == 4) grandTotal else totalAmount), fontSize = 18.sp, fontWeight = FontWeight.ExtraBold, color = ForestTeal)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        if (step > 1) {
                            OutlinedButton(onClick = { step -= 1 }, shape = RoundedCornerShape(99.dp)) {
                                Text("Kembali")
                            }
                        }
                        Button(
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
                            shape = RoundedCornerShape(99.dp)
                        ) {
                            Text(
                                when {
                                    state.isLoading -> "Memproses..."
                                    step < 4 -> "Lanjut"
                                    selectedChannel == "cod" -> "Buat COD"
                                    else -> "Bayar Sekarang"
                                },
                                fontWeight = FontWeight.ExtraBold
                            )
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
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("Pesanan Saya (${state.orders.size})", fontSize = 24.sp, fontWeight = FontWeight.ExtraBold)
                    IconButton(onClick = onRefresh, modifier = Modifier.clip(CircleShape).background(PureWhite)) {
                        Icon(Icons.Default.Refresh, null, tint = ForestTeal)
                    }
                }
            }
            items(state.orders) { o ->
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

/* ==========================================================================
   4. ORDER DETAIL + PAYMENT PASS (Official PNG Logos) + COMPLAINT + REVIEW
   ========================================================================== */
@Composable
fun OrderDetailScreen(
    order: OrderDto?,
    channels: List<ChannelMetaDto>,
    codChannel: ChannelMetaDto?,
    isLoading: Boolean,
    onBack: () -> Unit,
    onSync: (String) -> Unit,
    onSwitchChannel: (String, String) -> Unit,
    onDelete: (String) -> Unit,
    onSubmitReview: (String, Int, String) -> Unit,
    onSubmitComplaint: (String, String, String, String, () -> Unit) -> Unit,
    onReorder: (String) -> Unit = {},
    onConfirmWeight: (String, String) -> Unit = { _, _ -> }
) {
    val context = LocalContext.current
    if (order == null) {
        Box(Modifier.fillMaxSize().background(WarmAlabaster), contentAlignment = Alignment.Center) {
            CircularProgressIndicator(color = ForestTeal)
        }
        return
    }

    val pay = order.payment
    var reviewStars by remember { mutableStateOf(5) }
    var reviewComment by remember { mutableStateOf("") }
    var switchDialogOpen by remember { mutableStateOf(false) }
    var complaintDialogOpen by remember { mutableStateOf(false) }
    var complaintSubject by remember { mutableStateOf("Garansi cuci ulang / kendala hasil") }
    var complaintDesc by remember { mutableStateOf("") }

    val allChannels = remember(channels, codChannel) {
        buildList {
            addAll(channels)
            codChannel?.let { add(it) }
        }
    }

    fun copyToClipboard(label: String, text: String) {
        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        cm.setPrimaryClip(ClipData.newPlainText(label, text))
        Toast.makeText(context, "$label disalin!", Toast.LENGTH_SHORT).show()
    }

    AmbientMeshContainer {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    IconButton(onClick = onBack, modifier = Modifier.clip(CircleShape).background(PureWhite)) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, "Kembali")
                    }
                    Column(Modifier.weight(1f)) {
                        Text(order.ticketCode, fontSize = 19.sp, fontWeight = FontWeight.ExtraBold)
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            StatusPill(statusLabel(order.status), ForestTealTint, ForestTeal)
                            StatusPill(
                                paymentStatusLabel(order.paymentStatus),
                                if (order.paymentStatus == "lunas") StatusSuccessBg else StatusWarnBg,
                                if (order.paymentStatus == "lunas") StatusSuccess else StatusWarn
                            )
                        }
                    }
                    FilledTonalIconButton(onClick = { onReorder(order.id) }) {
                        Icon(Icons.Default.Replay, "Pesan Lagi", tint = ForestTeal)
                    }
                    FilledTonalIconButton(onClick = { complaintDialogOpen = true }) {
                        Icon(Icons.Default.VerifiedUser, "Komplain / Garansi", tint = Terracotta)
                    }
                }
            }

            if (order.weightAdjustment?.status == "pending") {
                item {
                    BouncyGlowCard(cornerRadius = 20.dp, containerColor = TerracottaTint, borderColor = Terracotta) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text("Konfirmasi Berat Timbangan", fontWeight = FontWeight.ExtraBold, color = Terracotta, fontSize = 15.sp)
                            Text(
                                "${order.weightAdjustment.note} Total berubah dari ${formatRupiah(order.weightAdjustment.originalTotal ?: order.totalAmount)} menjadi ${formatRupiah(order.weightAdjustment.revisedTotal ?: order.totalAmount)}.",
                                fontSize = 13.sp,
                                color = InkSecondary
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(onClick = { onConfirmWeight(order.id, "approve") }, shape = RoundedCornerShape(99.dp)) {
                                    Text("Setujui Total Baru")
                                }
                                OutlinedButton(onClick = { onConfirmWeight(order.id, "reject") }, shape = RoundedCornerShape(99.dp)) {
                                    Text("Cek Ulang")
                                }
                            }
                        }
                    }
                }
            }

            // Apple Wallet Payment Pass with REAL Official PNG Logo
            if (order.paymentStatus != "lunas" && order.status != "dibatalkan") {
                item {
                    val chId = pay?.channel ?: "qris"
                    val variant = when {
                        chId == "qris" || chId == "gopay" || chId == "cod" -> PassVariant.EMERALD
                        chId == "alfamart" || chId == "indomaret" -> PassVariant.RETAIL
                        else -> PassVariant.SAPPHIRE
                    }

                    MetallicWalletPass(variant = variant) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                PaymentLogoPill(channel = chId, width = 82.dp, height = 38.dp, onDark = true)
                                Column {
                                    Text(pay?.channelLabel ?: "Tagihan Pembayaran", fontSize = 15.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                                    Text("Biaya Admin ${formatRupiah(order.paymentFee)}", fontSize = 11.5.sp, color = Color(0xDCFFFFFF))
                                }
                            }
                            TextButton(onClick = { switchDialogOpen = true }) {
                                Text("Ganti", color = MintGlow, fontWeight = FontWeight.ExtraBold)
                            }
                        }

                        Spacer(Modifier.height(10.dp))
                        Text(formatRupiah(if (order.grandTotal > 0) order.grandTotal else order.totalAmount), fontSize = 30.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                        Spacer(Modifier.height(10.dp))

                        pay?.vaNumber?.let { va ->
                            Column(
                                Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(Color(0x24FFFFFF)).padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Text("NOMOR VIRTUAL ACCOUNT", fontSize = 10.5.sp, fontWeight = FontWeight.Bold, color = Color(0xDDFFFFFF))
                                Text(va, fontSize = 20.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                                Button(
                                    onClick = { copyToClipboard("Nomor VA", va) },
                                    colors = ButtonDefaults.buttonColors(containerColor = PureWhite, contentColor = SapphireDark),
                                    shape = RoundedCornerShape(99.dp)
                                ) {
                                    Icon(Icons.Default.ContentCopy, null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text("Salin Nomor VA", fontWeight = FontWeight.Bold)
                                }
                            }
                        }

                        if (!pay?.billerCode.isNullOrBlank() && !pay?.billKey.isNullOrBlank()) {
                            Column(
                                Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(Color(0x24FFFFFF)).padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Text("MANDIRI BILL PAYMENT", fontSize = 10.5.sp, fontWeight = FontWeight.Bold, color = Color(0xDDFFFFFF))
                                Text("Biller: ${pay!!.billerCode} · Bill Key: ${pay.billKey}", fontSize = 16.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                                Button(
                                    onClick = { copyToClipboard("Mandiri Bill Key", pay.billKey!!) },
                                    colors = ButtonDefaults.buttonColors(containerColor = PureWhite, contentColor = SapphireDark),
                                    shape = RoundedCornerShape(99.dp)
                                ) {
                                    Icon(Icons.Default.ContentCopy, null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text("Salin Bill Key", fontWeight = FontWeight.Bold)
                                }
                            }
                        }

                        pay?.paymentCode?.let { code ->
                            Column(
                                Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(Color(0x24FFFFFF)).padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Text("KODE PEMBAYARAN GERAI", fontSize = 10.5.sp, fontWeight = FontWeight.Bold, color = Color(0xDDFFFFFF))
                                Text(code, fontSize = 22.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                                Button(
                                    onClick = { copyToClipboard("Kode Bayar", code) },
                                    colors = ButtonDefaults.buttonColors(containerColor = PureWhite, contentColor = InkPrimary),
                                    shape = RoundedCornerShape(99.dp)
                                ) { Text("Salin Kode", fontWeight = FontWeight.Bold) }
                            }
                        }

                        pay?.redirectUrl?.let { url ->
                            Button(
                                onClick = {
                                    runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
                                        .onFailure { Toast.makeText(context, "Tidak dapat membuka tautan pembayaran.", Toast.LENGTH_SHORT).show() }
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = PureWhite, contentColor = InkPrimary),
                                shape = RoundedCornerShape(99.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) { Text("Lanjutkan ke Aplikasi Pembayaran", fontWeight = FontWeight.Bold) }
                        }

                        pay?.qrUrl?.let { qrUrl ->
                            Column(
                                Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(PureWhite).padding(16.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                QrisEwalletLogoStrip(onDark = false)
                                AsyncImage(model = qrUrl, contentDescription = "QRIS LaundryKu", modifier = Modifier.size(200.dp))
                                Text("Pindai lewat DANA, GoPay, OVO, ShopeePay & M-Banking", fontSize = 11.5.sp, color = InkSecondary, fontWeight = FontWeight.SemiBold)
                            }
                        }

                        Spacer(Modifier.height(10.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            if (pay?.midtransOrderId != null) {
                                Button(
                                    onClick = { onSync(order.id) },
                                    enabled = !isLoading,
                                    colors = ButtonDefaults.buttonColors(containerColor = PureWhite, contentColor = ForestTeal),
                                    shape = RoundedCornerShape(99.dp),
                                    modifier = Modifier.weight(1f)
                                ) { Text("Cek Status", fontWeight = FontWeight.ExtraBold) }
                            }
                            pay?.simulatorUrl?.let { sim ->
                                OutlinedButton(
                                    onClick = { runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(sim))) } },
                                    colors = ButtonDefaults.outlinedButtonColors(contentColor = PureWhite),
                                    shape = RoundedCornerShape(99.dp),
                                    modifier = Modifier.weight(1f)
                                ) { Text("Simulator", fontWeight = FontWeight.Bold) }
                            }
                        }
                    }
                }
            }

            // Receipt Summary Card with Scannable Native QR Ticket Code (1:1 parity with Web!)
            item {
                BouncyGlowCard(cornerRadius = 22.dp) {
                    Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text("STRUK DIGITAL · ${order.outletName.uppercase()}", fontSize = 10.5.sp, fontWeight = FontWeight.ExtraBold, color = ForestTeal)
                                Text(order.ticketCode, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
                                Text("${order.customerName} · ${order.customerPhone}", fontSize = 12.5.sp, color = InkSecondary)
                                pay?.channel?.let {
                                    Spacer(Modifier.height(2.dp))
                                    PaymentLogoPill(channel = it, width = 62.dp, height = 28.dp)
                                }
                            }
                            QrTicketImage(content = "LAUNDRYKU:${order.ticketCode}", size = 78.dp)
                        }
                        HorizontalDivider()
                        order.items.forEach { i ->
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("${i.serviceName} (${if (i.qty % 1.0 == 0.0) i.qty.toInt() else i.qty} ${i.unit})", fontSize = 13.5.sp)
                                Text(formatRupiah(i.subtotal), fontWeight = FontWeight.Bold)
                            }
                        }
                        if (order.addons.isNotEmpty()) {
                            order.addons.forEach { a ->
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Text("Tambahan: ${a.name}", fontSize = 12.5.sp, color = InkSecondary)
                                    Text("+${formatRupiah(a.price)}", fontWeight = FontWeight.SemiBold)
                                }
                            }
                        }
                        HorizontalDivider()
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Ongkir Kurir", color = InkSecondary, fontSize = 13.sp)
                            Text(if (order.deliveryFee == 0) "GRATIS" else formatRupiah(order.deliveryFee), fontWeight = FontWeight.SemiBold)
                        }
                        if (order.discountAmount > 0) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("Diskon Voucher", color = StatusSuccess, fontSize = 13.sp)
                                Text("-${formatRupiah(order.discountAmount)}", color = StatusSuccess, fontWeight = FontWeight.Bold)
                            }
                        }
                        if (order.paymentFee > 0) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("Biaya Layanan", color = InkSecondary, fontSize = 13.sp)
                                Text(formatRupiah(order.paymentFee))
                            }
                        }
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Total Akhir", fontWeight = FontWeight.ExtraBold, fontSize = 15.5.sp)
                            Text(formatRupiah(if (order.grandTotal > 0) order.grandTotal else order.totalAmount), fontWeight = FontWeight.ExtraBold, fontSize = 18.sp, color = ForestTeal)
                        }
                        if (order.pickupAddress.isNotBlank()) {
                            HorizontalDivider()
                            Text("Alamat: ${order.pickupAddress}", fontSize = 12.5.sp, color = InkSecondary)
                            if (order.pickupLat != null && order.pickupLng != null) {
                                Text("Pin GPS: ${order.pickupLat}, ${order.pickupLng}", fontSize = 11.5.sp, color = ForestTeal, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }
                }
            }

            // Timeline
            if (order.statusHistory.isNotEmpty()) {
                item {
                    BouncyGlowCard(cornerRadius = 22.dp) {
                        Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Text("Riwayat Proses Cucian", fontWeight = FontWeight.ExtraBold, fontSize = 15.5.sp)
                            order.statusHistory.reversed().forEachIndexed { idx, h ->
                                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.Top) {
                                    Icon(Icons.Default.CheckCircle, null, tint = if (idx == 0) ForestTeal else InkMuted, modifier = Modifier.size(18.dp))
                                    Column {
                                        Text(h.label, fontWeight = FontWeight.Bold, fontSize = 13.5.sp)
                                        if (h.note.isNotBlank()) Text(h.note, fontSize = 12.5.sp, color = InkSecondary)
                                        Text(h.actorName, fontSize = 11.5.sp, color = InkMuted)
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // Review widget (show existing + adminReply OR submit form)
            if (order.status == "selesai") {
                item {
                    BouncyGlowCard(cornerRadius = 22.dp) {
                        Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Text("Ulasan Layanan", fontWeight = FontWeight.ExtraBold, fontSize = 15.5.sp)
                            if (order.review != null) {
                                Row(horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                                    repeat(order.review.rating) {
                                        Icon(Icons.Default.Star, null, tint = Color(0xFFD99B26), modifier = Modifier.size(18.dp))
                                    }
                                }
                                Text("“${order.review.comment}”", fontSize = 14.sp, color = InkSecondary)
                                if (!order.review.adminReply.isNullOrBlank()) {
                                    Column(
                                        Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(ForestTealTint).padding(12.dp)
                                    ) {
                                        Text("Balasan Outlet LaundryKu", fontSize = 11.5.sp, fontWeight = FontWeight.ExtraBold, color = ForestTeal)
                                        Text(order.review.adminReply, fontSize = 13.sp, color = InkPrimary)
                                    }
                                }
                            } else if (!order.hasReview) {
                                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                    (1..5).forEach { n ->
                                        IconButton(onClick = { reviewStars = n }) {
                                            Icon(Icons.Default.Star, "$n bintang", tint = if (n <= reviewStars) Color(0xFFD99B26) else SoftTray)
                                        }
                                    }
                                }
                                OutlinedTextField(
                                    value = reviewComment,
                                    onValueChange = { reviewComment = it },
                                    label = { Text("Komentar Anda") },
                                    shape = RoundedCornerShape(14.dp),
                                    modifier = Modifier.fillMaxWidth()
                                )
                                Button(onClick = { onSubmitReview(order.id, reviewStars, reviewComment) }, shape = RoundedCornerShape(99.dp)) {
                                    Text("Kirim Ulasan", fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }
            }

            // Action Buttons: Komplain & Delete Unpaid
            item {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilledTonalButton(
                        onClick = { complaintDialogOpen = true },
                        shape = RoundedCornerShape(99.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(Icons.Default.VerifiedUser, null, modifier = Modifier.size(17.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Ajukan Komplain / Garansi Cuci Ulang", fontWeight = FontWeight.Bold)
                    }
                    if (order.paymentStatus != "lunas" && order.status in listOf("menunggu_jemput", "antrean_cuci", "dibatalkan")) {
                        OutlinedButton(
                            onClick = { onDelete(order.id) },
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = StatusDanger),
                            shape = RoundedCornerShape(99.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(Icons.Default.Delete, null, modifier = Modifier.size(17.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Hapus Pesanan Ini")
                        }
                    }
                }
            }
        }
    }

    // Switch Payment Channel Dialog with Official PNG Logos
    if (switchDialogOpen) {
        AlertDialog(
            onDismissRequest = { switchDialogOpen = false },
            title = { Text("Ganti Kanal Pembayaran", fontWeight = FontWeight.ExtraBold) },
            text = {
                LazyColumn(modifier = Modifier.heightIn(max = 360.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(allChannels) { ch ->
                        val fee = computeFeeFromChannel(ch, order.totalAmount)
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(14.dp))
                                .background(WarmAlabaster)
                                .clickable {
                                    switchDialogOpen = false
                                    onSwitchChannel(order.id, ch.id)
                                }
                                .padding(10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            PaymentLogoPill(channel = ch.id, width = 58.dp, height = 28.dp)
                            Column(Modifier.weight(1f)) {
                                Text(ch.shortLabel.ifBlank { ch.label }, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                Text(if (fee == 0) "Gratis" else "+${formatRupiah(fee)}", fontSize = 11.5.sp, color = InkMuted)
                            }
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { switchDialogOpen = false }) { Text("Tutup") } }
        )
    }

    // Complaint / Warranty Dialog
    if (complaintDialogOpen) {
        AlertDialog(
            onDismissRequest = { complaintDialogOpen = false },
            title = { Text("Komplain & Garansi", fontWeight = FontWeight.ExtraBold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Pesanan ${order.ticketCode}", fontSize = 12.5.sp, color = ForestTeal, fontWeight = FontWeight.Bold)
                    OutlinedTextField(value = complaintSubject, onValueChange = { complaintSubject = it }, label = { Text("Judul Kendala") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = complaintDesc, onValueChange = { complaintDesc = it }, label = { Text("Uraian Detail") }, minLines = 3, modifier = Modifier.fillMaxWidth())
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onSubmitComplaint(order.id, order.ticketCode, complaintSubject, complaintDesc) {
                            complaintDialogOpen = false
                            complaintDesc = ""
                        }
                    },
                    enabled = complaintSubject.isNotBlank() && complaintDesc.isNotBlank()
                ) { Text("Kirim Tiket") }
            },
            dismissButton = { TextButton(onClick = { complaintDialogOpen = false }) { Text("Batal") } }
        )
    }
}

/* ==========================================================================
   5. MEMBER CHAT SCREEN
   ========================================================================== */
@Composable
fun MemberChatScreen(state: UiState, onRefresh: () -> Unit, onSend: (String) -> Unit) {
    var draft by remember { mutableStateOf("") }
    Column(Modifier.fillMaxSize().background(WarmAlabaster)) {
        Row(
            Modifier.fillMaxWidth().background(PureWhite).padding(horizontal = 18.dp, vertical = 14.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text("Chat Outlet LaundryKu", fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
                Text("Pesan langsung diteruskan ke petugas outlet", fontSize = 12.sp, color = InkMuted)
            }
            IconButton(onClick = onRefresh) { Icon(Icons.Default.Refresh, null, tint = ForestTeal) }
        }
        LazyColumn(
            modifier = Modifier.weight(1f).fillMaxWidth(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            items(state.chatMessages) { m ->
                val mine = m.senderRole == "member"
                Column(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalAlignment = if (mine) Alignment.End else Alignment.Start
                ) {
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(18.dp))
                            .background(if (mine) ForestTeal else PureWhite)
                            .padding(horizontal = 14.dp, vertical = 10.dp)
                    ) {
                        Column {
                            if (!mine) Text(m.senderName, fontSize = 11.sp, fontWeight = FontWeight.Bold, color = ForestTeal)
                            Text(m.body, color = if (mine) PureWhite else InkPrimary, fontSize = 14.sp)
                        }
                    }
                }
            }
        }
        Row(
            Modifier.fillMaxWidth().background(PureWhite).padding(12.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            OutlinedTextField(
                value = draft,
                onValueChange = { draft = it },
                placeholder = { Text("Tulis pesan ke outlet...") },
                shape = RoundedCornerShape(99.dp),
                modifier = Modifier.weight(1f),
                singleLine = true
            )
            IconButton(
                onClick = {
                    if (draft.isNotBlank()) {
                        onSend(draft)
                        draft = ""
                    }
                },
                modifier = Modifier.clip(CircleShape).background(ForestTeal)
            ) { Icon(Icons.AutoMirrored.Filled.Send, null, tint = PureWhite) }
        }
    }
}

/* ==========================================================================
   6. MEMBER ADDRESSES CRUD SCREEN (with Cirebon Landmark GPS)
   ========================================================================== */
@Composable
fun MemberAddressesScreen(
    user: UserDto?,
    onBack: () -> Unit,
    onAddAddress: (AddressPayload, () -> Unit) -> Unit,
    onSetDefault: (String) -> Unit,
    onDeleteAddress: (String) -> Unit
) {
    var addOpen by remember { mutableStateOf(false) }
    var label by remember { mutableStateOf("Rumah") }
    var recipient by remember { mutableStateOf(user?.name ?: "") }
    var phone by remember { mutableStateOf(user?.phone ?: "") }
    var fullAddress by remember { mutableStateOf("") }
    var notes by remember { mutableStateOf("") }
    var lat by remember { mutableStateOf(-6.732023) }
    var lng by remember { mutableStateOf(108.552316) }

    AmbientMeshContainer {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        IconButton(onClick = onBack, modifier = Modifier.clip(CircleShape).background(PureWhite)) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, "Kembali")
                        }
                        Text("Buku Alamat", fontSize = 22.sp, fontWeight = FontWeight.ExtraBold)
                    }
                    Button(onClick = { addOpen = true }, shape = RoundedCornerShape(99.dp)) {
                        Icon(Icons.Default.Add, null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Tambah")
                    }
                }
            }
            items(user?.addresses ?: emptyList()) { addr ->
                BouncyGlowCard(cornerRadius = 20.dp, borderColor = if (addr.isDefault) ForestTeal else HairlineBorder) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Text(addr.label, fontWeight = FontWeight.ExtraBold, fontSize = 15.5.sp)
                            if (addr.isDefault) StatusPill("UTAMA", ForestTealTint, ForestTeal)
                        }
                        Text("${addr.recipientName} · ${addr.phone}", fontWeight = FontWeight.SemiBold, fontSize = 13.5.sp)
                        Text(addr.fullAddress, fontSize = 13.sp, color = InkSecondary)
                        if (addr.lat != null && addr.lng != null) {
                            Text("Pin GPS: ${addr.lat}, ${addr.lng} (${haversineKmFromOutlet(addr.lat, addr.lng)} km)", fontSize = 11.5.sp, color = ForestTeal, fontWeight = FontWeight.Bold)
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            if (!addr.isDefault) {
                                FilledTonalButton(onClick = { onSetDefault(addr.id) }, shape = RoundedCornerShape(99.dp)) { Text("Jadikan Utama", fontSize = 12.sp) }
                            }
                            OutlinedButton(
                                onClick = { onDeleteAddress(addr.id) },
                                colors = ButtonDefaults.outlinedButtonColors(contentColor = StatusDanger),
                                shape = RoundedCornerShape(99.dp)
                            ) { Text("Hapus", fontSize = 12.sp) }
                        }
                    }
                }
            }
        }
    }

    if (addOpen) {
        AlertDialog(
            onDismissRequest = { addOpen = false },
            title = { Text("Tambah Alamat Baru", fontWeight = FontWeight.ExtraBold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(CIREBON_LANDMARKS) { lm ->
                            SuggestionChip(
                                onClick = {
                                    lat = lm.lat; lng = lm.lng; fullAddress = lm.address
                                },
                                label = { Text(lm.label, fontSize = 11.sp) }
                            )
                        }
                    }
                    InteractiveCirebonMap(
                        lat = lat,
                        lng = lng,
                        height = 150.dp,
                        onPinMoved = { newLat, newLng -> lat = newLat; lng = newLng }
                    )
                    OutlinedTextField(value = label, onValueChange = { label = it }, label = { Text("Label (Rumah/Kos)") }, singleLine = true)
                    OutlinedTextField(value = recipient, onValueChange = { recipient = it }, label = { Text("Penerima") }, singleLine = true)
                    OutlinedTextField(value = phone, onValueChange = { phone = it }, label = { Text("No. HP") }, singleLine = true)
                    OutlinedTextField(value = fullAddress, onValueChange = { fullAddress = it }, label = { Text("Alamat Lengkap") })
                    OutlinedTextField(value = notes, onValueChange = { notes = it }, label = { Text("Patokan (Opsional)") }, singleLine = true)
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onAddAddress(
                            AddressPayload(label, recipient, phone, fullAddress, "Cirebon", notes, lat, lng, user?.addresses.isNullOrEmpty())
                        ) {
                            addOpen = false
                            fullAddress = ""
                            notes = ""
                        }
                    },
                    enabled = label.isNotBlank() && fullAddress.isNotBlank()
                ) { Text("Simpan") }
            },
            dismissButton = { TextButton(onClick = { addOpen = false }) { Text("Batal") } }
        )
    }
}

/* ==========================================================================
   7. MEMBER COMPLAINTS & WARRANTY SCREEN
   ========================================================================== */
@Composable
fun MemberComplaintsScreen(
    state: UiState,
    onBack: () -> Unit,
    onCreateComplaint: (String?, String, String, String, () -> Unit) -> Unit,
    onReplyComplaint: (String, String, () -> Unit) -> Unit = { _, _, _ -> }
) {
    var open by remember { mutableStateOf(false) }
    var subject by remember { mutableStateOf("") }
    var description by remember { mutableStateOf("") }
    var selectedOrder by remember { mutableStateOf<OrderDto?>(null) }
    var replyTarget by remember { mutableStateOf<ComplaintDto?>(null) }
    var replyText by remember { mutableStateOf("") }

    AmbientMeshContainer {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        IconButton(onClick = onBack, modifier = Modifier.clip(CircleShape).background(PureWhite)) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, "Kembali")
                        }
                        Text("Komplain & Garansi", fontSize = 21.sp, fontWeight = FontWeight.ExtraBold)
                    }
                    Button(onClick = { open = true }, shape = RoundedCornerShape(99.dp)) {
                        Icon(Icons.Default.Add, null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Ajukan")
                    }
                }
            }
            if (state.complaints.isEmpty()) {
                item {
                    BouncyGlowCard(cornerRadius = 20.dp) {
                        Column(Modifier.fillMaxWidth().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Icon(Icons.Default.VerifiedUser, null, tint = ForestTeal, modifier = Modifier.size(34.dp))
                            Text("Belum ada komplain", fontWeight = FontWeight.Bold)
                            Text("Nikmati jaminan garansi cuci ulang gratis jika ada kendala.", fontSize = 13.sp, color = InkMuted)
                        }
                    }
                }
            } else {
                items(state.complaints) { c ->
                    BouncyGlowCard(cornerRadius = 20.dp) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                StatusPill(
                                    when (c.status) {
                                        "selesai" -> "Selesai"
                                        "diproses" -> "Diproses"
                                        else -> "Menunggu Outlet"
                                    },
                                    if (c.status == "selesai") StatusSuccessBg else TerracottaTint,
                                    if (c.status == "selesai") StatusSuccess else Terracotta
                                )
                                if (c.ticketCode.isNotBlank()) Text(c.ticketCode, fontWeight = FontWeight.Bold, fontSize = 12.sp, color = InkMuted)
                            }
                            Text(c.subject, fontWeight = FontWeight.ExtraBold, fontSize = 15.sp)
                            Text(c.description, fontSize = 13.sp, color = InkSecondary)
                            if (c.resolution.isNotBlank()) {
                                Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(ForestTealTint).padding(12.dp)) {
                                    Text("Tindak Lanjut Outlet (${c.resolvedBy})", fontWeight = FontWeight.ExtraBold, fontSize = 11.5.sp, color = ForestTeal)
                                    Text(c.resolution, fontSize = 13.sp)
                                }
                            }
                            if (c.replies.isNotEmpty()) {
                                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    c.replies.forEach { r ->
                                        Text("${r.senderName}: ${r.body}", fontSize = 12.sp, color = if (r.senderRole == "member") InkSecondary else ForestTeal)
                                    }
                                }
                            }
                            if (c.status != "selesai") {
                                FilledTonalButton(onClick = { replyTarget = c; replyText = "" }, shape = RoundedCornerShape(99.dp)) {
                                    Text("Balas Outlet", fontSize = 12.sp)
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (open) {
        AlertDialog(
            onDismissRequest = { open = false },
            title = { Text("Buat Tiket Garansi", fontWeight = FontWeight.ExtraBold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    if (state.orders.isNotEmpty()) {
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            items(state.orders.take(5)) { o ->
                                FilterChip(
                                    selected = selectedOrder?.id == o.id,
                                    onClick = { selectedOrder = if (selectedOrder?.id == o.id) null else o },
                                    label = { Text(o.ticketCode, fontSize = 11.sp) }
                                )
                            }
                        }
                    }
                    OutlinedTextField(value = subject, onValueChange = { subject = it }, label = { Text("Judul Kendala") }, singleLine = true)
                    OutlinedTextField(value = description, onValueChange = { description = it }, label = { Text("Penjelasan Detail") }, minLines = 3)
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onCreateComplaint(selectedOrder?.id, selectedOrder?.ticketCode ?: "", subject, description) {
                            open = false; subject = ""; description = ""
                        }
                    },
                    enabled = subject.isNotBlank() && description.isNotBlank()
                ) { Text("Kirim") }
            },
            dismissButton = { TextButton(onClick = { open = false }) { Text("Batal") } }
        )
    }

    replyTarget?.let { target ->
        AlertDialog(
            onDismissRequest = { replyTarget = null },
            title = { Text("Balas Komplain", fontWeight = FontWeight.ExtraBold) },
            text = { OutlinedTextField(value = replyText, onValueChange = { replyText = it }, label = { Text("Pesan untuk outlet") }, minLines = 2) },
            confirmButton = {
                Button(onClick = { onReplyComplaint(target.id, replyText) { replyTarget = null } }, enabled = replyText.isNotBlank()) { Text("Kirim") }
            },
            dismissButton = { TextButton(onClick = { replyTarget = null }) { Text("Batal") } }
        )
    }
}

/* ==========================================================================
   8. PROFILE SCREEN — Obsidian Charcoal Metallic Pass + Apple Settings List
   ========================================================================== */
@Composable
fun ProfileScreen(
    user: UserDto?,
    hasAppPin: Boolean = false,
    onUpdateProfile: (String, String, String?, String?, () -> Unit) -> Unit,
    onOpenPoints: () -> Unit = {},
    onOpenSecurity: () -> Unit = {},
    onOpenAddresses: () -> Unit,
    onOpenComplaints: () -> Unit,
    onLogout: () -> Unit
) {
    var editOpen by remember { mutableStateOf(false) }
    var name by remember(user) { mutableStateOf(user?.name ?: "") }
    var phone by remember(user) { mutableStateOf(user?.phone ?: "") }
    var currentPw by remember { mutableStateOf("") }
    var newPw by remember { mutableStateOf("") }

    val initials = (user?.name ?: "M").split(" ").mapNotNull { it.firstOrNull()?.uppercaseChar() }.take(2).joinToString("")
    val points = user?.points ?: 0
    val target = if (points >= 500) 1000 else 500
    val pct = (points.toFloat() / target.toFloat()).coerceIn(0.05f, 1f)

    AmbientMeshContainer {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(20.dp),
            verticalArrangement = Arrangement.spacedBy(18.dp)
        ) {
            item { Text("Profil & Keamanan", fontSize = 28.sp, fontWeight = FontWeight.ExtraBold) }

            // Obsidian Charcoal Metallic Membership Pass (1:1 parity with Web ProfilePage)
            item {
                MetallicWalletPass(variant = PassVariant.OBSIDIAN) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                        Box(
                            modifier = Modifier.size(52.dp).clip(CircleShape).background(ForestTeal),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(initials, color = PureWhite, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
                        }
                        Column(Modifier.weight(1f)) {
                            Text(user?.name ?: "-", fontSize = 19.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                            Text("${user?.email ?: "-"} · ${user?.role?.uppercase()}", fontSize = 12.5.sp, color = Color(0xCCFFFFFF))
                        }
                    }
                    Spacer(Modifier.height(16.dp))
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        StatusPill("${(user?.tier ?: "Bronze").uppercase()} MEMBER", Color(0x26FFFFFF), PureWhite)
                        Text("$points / $target Poin", fontSize = 12.5.sp, fontWeight = FontWeight.Bold, color = MintGlow)
                    }
                    Spacer(Modifier.height(10.dp))
                    Box(Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(99.dp)).background(Color(0x29FFFFFF))) {
                        Box(Modifier.fillMaxWidth(pct).fillMaxHeight().clip(RoundedCornerShape(99.dp)).background(MintGlow))
                    }
                    Spacer(Modifier.height(8.dp))
                    Text("+1 poin otomatis setiap Rp 1.000 pesanan lunas", fontSize = 11.5.sp, color = Color(0xB8FFFFFF))
                }
            }

            // Apple Grouped Settings List
            item {
                BouncyGlowCard(cornerRadius = 22.dp) {
                    GroupedRowItem(
                        icon = Icons.Default.Person,
                        iconBg = ForestTealTint,
                        iconFg = ForestTeal,
                        title = "Edit Data Diri & Nomor HP",
                        subtitle = "Ubah nama dan kontak aktif Anda",
                        onClick = { editOpen = true }
                    )
                    HorizontalDivider(color = HairlineBorder)
                    GroupedRowItem(
                        icon = Icons.Default.Security,
                        iconBg = ForestTealTint,
                        iconFg = ForestTeal,
                        title = "Pusat Keamanan & Preferensi",
                        subtitle = buildString {
                            append(if (user?.twoFactor?.enabled == true) "2FA Aktif" else "2FA Belum Aktif")
                            append(" · ")
                            append(if (hasAppPin) "PIN Aktif" else "PIN Off")
                            append(" · Sesi & Email")
                        },
                        onClick = onOpenSecurity
                    )
                    if (user?.role == "member") {
                        HorizontalDivider(color = HairlineBorder)
                        GroupedRowItem(
                            icon = Icons.Default.CardGiftcard,
                            iconBg = StatusWarnBg,
                            iconFg = StatusWarn,
                            title = "Poin & Tukar Hadiah ($points Poin)",
                            subtitle = "Tukar poin menjadi voucher potongan cucian",
                            onClick = onOpenPoints
                        )
                        HorizontalDivider(color = HairlineBorder)
                        GroupedRowItem(
                            icon = Icons.Default.LocationOn,
                            iconBg = ForestTealTint,
                            iconFg = ForestTeal,
                            title = "Buku Alamat (${user.addresses.size})",
                            subtitle = "Kelola alamat penjemputan & pin lokasi Cirebon",
                            onClick = onOpenAddresses
                        )
                        HorizontalDivider(color = HairlineBorder)
                        GroupedRowItem(
                            icon = Icons.Default.VerifiedUser,
                            iconBg = StatusWarnBg,
                            iconFg = StatusWarn,
                            title = "Komplain & Garansi",
                            subtitle = "Klaim garansi cuci ulang & diskusi langsung",
                            onClick = onOpenComplaints
                        )
                    }
                    HorizontalDivider(color = HairlineBorder)
                    GroupedRowItem(
                        icon = Icons.AutoMirrored.Filled.Logout,
                        iconBg = StatusDangerBg,
                        iconFg = StatusDanger,
                        title = "Keluar dari Akun",
                        subtitle = "Akhiri sesi di perangkat ini",
                        titleColor = StatusDanger,
                        onClick = onLogout
                    )
                }
            }
        }
    }

    if (editOpen) {
        AlertDialog(
            onDismissRequest = { editOpen = false },
            title = { Text("Edit Profil & Sandi", fontWeight = FontWeight.ExtraBold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Nama Lengkap") }, singleLine = true)
                    OutlinedTextField(value = phone, onValueChange = { phone = it }, label = { Text("Nomor HP / WA") }, singleLine = true)
                    OutlinedTextField(value = currentPw, onValueChange = { currentPw = it }, label = { Text("Sandi Lama (Opsional)") }, visualTransformation = PasswordVisualTransformation(), singleLine = true)
                    OutlinedTextField(value = newPw, onValueChange = { newPw = it }, label = { Text("Sandi Baru (min. 8)") }, visualTransformation = PasswordVisualTransformation(), singleLine = true)
                }
            },
            confirmButton = {
                Button(onClick = {
                    onUpdateProfile(name, phone, currentPw, newPw) {
                        editOpen = false; currentPw = ""; newPw = ""
                    }
                }) { Text("Simpan") }
            },
            dismissButton = { TextButton(onClick = { editOpen = false }) { Text("Batal") } }
        )
    }
}
