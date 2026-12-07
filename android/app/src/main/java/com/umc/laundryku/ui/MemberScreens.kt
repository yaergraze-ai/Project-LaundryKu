package com.umc.laundryku.ui

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.umc.laundryku.data.*
import com.umc.laundryku.ui.theme.*

@Composable
fun StatusPill(text: String, bg: Color, fg: Color) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(99.dp))
            .background(bg)
            .padding(horizontal = 10.dp, vertical = 4.dp)
    ) {
        Text(text, fontSize = 11.5.sp, fontWeight = FontWeight.Bold, color = fg)
    }
}

@Composable
fun MemberHomeScreen(
    state: UiState,
    onRefresh: () -> Unit,
    onOpenOrderCreate: () -> Unit,
    onOpenOrderDetail: (String) -> Unit
) {
    val user = state.user
    val activeOrders = state.orders.filter { it.status != "selesai" && it.status != "dibatalkan" }

    LazyColumn(
        modifier = Modifier.fillMaxSize().background(WarmAlabaster),
        contentPadding = PaddingValues(18.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text("Halo, ${user?.name?.split(" ")?.firstOrNull() ?: "Member"}!", fontSize = 22.sp, fontWeight = FontWeight.ExtraBold)
                    Text("Pakaian bersih & wangi dijemput ke rumah", fontSize = 13.sp, color = InkSecondary)
                }
                IconButton(onClick = onRefresh) {
                    Icon(Icons.Default.Refresh, contentDescription = "Muat ulang", tint = ForestTeal)
                }
            }
        }

        // Apple Wallet Emerald Loyalty Pass
        item {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(24.dp))
                    .background(Brush.linearGradient(listOf(Color(0xFF1A7A6B), ForestTealDark)))
                    .padding(20.dp)
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("LAUNDRYKU REWARDS", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = Color(0xFFB7EAE0))
                        StatusPill("Tier ${user?.tier ?: "Bronze"}", Color(0x33FFFFFF), PureWhite)
                    }
                    Text("${user?.points ?: 0} Poin", fontSize = 30.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                    Text("${activeOrders.size} pesanan aktif · Gratis ongkir mulai Rp 50.000", fontSize = 12.5.sp, color = Color(0xFFD9F3ED))
                    Button(
                        onClick = onOpenOrderCreate,
                        colors = ButtonDefaults.buttonColors(containerColor = PureWhite, contentColor = ForestTeal),
                        shape = RoundedCornerShape(99.dp)
                    ) {
                        Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Pesan Laundry Baru", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        // Active Order Live Card
        activeOrders.firstOrNull()?.let { active ->
            item {
                Card(
                    onClick = { onOpenOrderDetail(active.id) },
                    shape = RoundedCornerShape(20.dp),
                    colors = CardDefaults.cardColors(containerColor = PureWhite)
                ) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Pesanan Aktif: ${active.ticketCode}", fontWeight = FontWeight.Bold, fontSize = 15.sp)
                            StatusPill(statusLabel(active.status), ForestTealTint, ForestTeal)
                        }
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            StatusPill(
                                paymentStatusLabel(active.paymentStatus),
                                if (active.paymentStatus == "lunas") StatusSuccessBg else StatusWarnBg,
                                if (active.paymentStatus == "lunas") StatusSuccess else StatusWarn
                            )
                            Text(
                                formatRupiah(if (active.grandTotal > 0) active.grandTotal else active.totalAmount),
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 16.sp,
                                color = ForestTeal
                            )
                        }
                    }
                }
            }
        }

        // Services Catalog Preview
        item {
            Text("Katalog Layanan Tersedia (${state.services.size})", fontSize = 17.sp, fontWeight = FontWeight.Bold)
        }

        items(state.services) { svc ->
            Card(
                shape = RoundedCornerShape(18.dp),
                colors = CardDefaults.cardColors(containerColor = PureWhite)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(svc.name, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                        Text("${svc.etaHours} jam · per ${svc.unit}", fontSize = 12.sp, color = InkMuted)
                        Spacer(Modifier.height(4.dp))
                        Text("${formatRupiah(svc.price)} / ${svc.unit}", fontWeight = FontWeight.ExtraBold, color = ForestTeal)
                    }
                    FilledTonalButton(onClick = onOpenOrderCreate, shape = RoundedCornerShape(99.dp)) {
                        Text("Pesan")
                    }
                }
            }
        }
    }
}

@Composable
fun CreateOrderScreen(
    state: UiState,
    onValidateVoucher: (String, Int, (ValidateVoucherData?) -> Unit) -> Unit,
    onSubmitOrder: (CreateOrderRequest, String, (OrderDto) -> Unit) -> Unit,
    onOrderCreated: (String) -> Unit
) {
    val defaultAddr = state.user?.addresses?.firstOrNull { it.isDefault }?.fullAddress
        ?: state.user?.addresses?.firstOrNull()?.fullAddress
        ?: "Jl. Kesambi No. 18, Cirebon"

    val cart = remember { mutableStateMapOf<String, Int>() }
    var pickupCourier by remember { mutableStateOf(true) }
    var deliverCourier by remember { mutableStateOf(true) }
    var address by remember { mutableStateOf(defaultAddr) }
    var notes by remember { mutableStateOf("") }
    var voucherCode by remember { mutableStateOf("") }
    var appliedVoucher by remember { mutableStateOf<ValidateVoucherData?>(null) }
    var selectedChannel by remember { mutableStateOf("qris") }

    val subtotal = cart.entries.sumOf { (id, qty) ->
        val svc = state.services.find { it.id == id }
        (svc?.price ?: 0) * qty
    }
    LaunchedEffect(subtotal) {
        appliedVoucher = null
    }
    val deliveryFee = if (subtotal >= 50000) 0 else (if (pickupCourier) 5000 else 0) + (if (deliverCourier) 5000 else 0)
    val discount = appliedVoucher?.discountAmount ?: 0
    val totalAmount = maxOf(0, subtotal + deliveryFee - discount)
    val paymentFee = clientPaymentFee(selectedChannel, totalAmount)
    val grandTotal = totalAmount + paymentFee

    val allChannels = remember(state.channels, state.codChannel) {
        buildList {
            addAll(state.channels)
            state.codChannel?.let { add(it) }
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize().background(WarmAlabaster),
        contentPadding = PaddingValues(18.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Text("Pesan Laundry Baru", fontSize = 22.sp, fontWeight = FontWeight.ExtraBold)
            Text("Pilih layanan, alamat jemput, voucher, dan kanal pembayaran transparan.", fontSize = 13.sp, color = InkSecondary)
        }

        // 1. Service picker
        items(state.services) { svc ->
            val qty = cart[svc.id] ?: 0
            Card(
                shape = RoundedCornerShape(18.dp),
                colors = CardDefaults.cardColors(containerColor = if (qty > 0) Color(0xFFF3FAF8) else PureWhite)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column(Modifier.weight(1f)) {
                        Text(svc.name, fontWeight = FontWeight.Bold, fontSize = 14.5.sp)
                        Text("${formatRupiah(svc.price)} / ${svc.unit}", color = ForestTeal, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        if (qty > 0) {
                            IconButton(
                                onClick = { if (qty <= 1) cart.remove(svc.id) else cart[svc.id] = qty - 1 },
                                modifier = Modifier.size(32.dp).clip(CircleShape).background(SoftTray)
                            ) { Icon(Icons.Default.Remove, null, modifier = Modifier.size(16.dp)) }
                            Text("$qty", fontWeight = FontWeight.Bold)
                        }
                        IconButton(
                            onClick = { cart[svc.id] = qty + 1 },
                            modifier = Modifier.size(32.dp).clip(CircleShape).background(ForestTeal)
                        ) { Icon(Icons.Default.Add, null, tint = PureWhite, modifier = Modifier.size(16.dp)) }
                    }
                }
            }
        }

        // 2. Pickup & Address
        item {
            Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = PureWhite)) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Jemput & Antar", fontWeight = FontWeight.Bold, fontSize = 16.sp)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(selected = pickupCourier, onClick = { pickupCourier = !pickupCourier }, label = { Text("Jemput Kurir") })
                        FilterChip(selected = deliverCourier, onClick = { deliverCourier = !deliverCourier }, label = { Text("Antar Kurir") })
                    }
                    if (pickupCourier || deliverCourier) {
                        OutlinedTextField(
                            value = address,
                            onValueChange = { address = it },
                            label = { Text("Alamat Penjemputan / Pengantaran") },
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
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

        // 3. Voucher
        item {
            Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = PureWhite)) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Kode Voucher Promo", fontWeight = FontWeight.Bold, fontSize = 16.sp)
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
                        Text("✓ Voucher ${it.code} aktif — Hemat ${formatRupiah(it.discountAmount)}", color = StatusSuccess, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    }
                }
            }
        }

        // 4. Fintech Payment Channel Selector (14 Midtrans + COD)
        item {
            Text("Pilih Metode Pembayaran", fontWeight = FontWeight.Bold, fontSize = 16.sp)
        }

        items(allChannels) { ch ->
            val selected = selectedChannel == ch.id
            val fee = clientPaymentFee(ch.id, totalAmount)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(if (selected) ForestTealTint else PureWhite)
                    .border(if (selected) 2.dp else 1.dp, if (selected) ForestTeal else SoftTray, RoundedCornerShape(16.dp))
                    .clickable { selectedChannel = ch.id }
                    .padding(14.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(Modifier.weight(1f)) {
                    Text(ch.label, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                    Text(ch.badge, fontSize = 11.5.sp, color = InkMuted)
                }
                Column(horizontalAlignment = Alignment.End) {
                    Text(
                        if (fee == 0) "Gratis" else "+${formatRupiah(fee)}",
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp,
                        color = if (fee == 0) StatusSuccess else InkPrimary
                    )
                    Text("Admin", fontSize = 10.5.sp, color = InkMuted)
                }
            }
        }

        // Checkout Summary
        item {
            Card(shape = RoundedCornerShape(22.dp), colors = CardDefaults.cardColors(containerColor = PureWhite)) {
                Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Subtotal", color = InkSecondary)
                        Text(formatRupiah(subtotal), fontWeight = FontWeight.SemiBold)
                    }
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Ongkir Kurir", color = InkSecondary)
                        Text(if (deliveryFee == 0) "GRATIS" else formatRupiah(deliveryFee), color = if (deliveryFee == 0) StatusSuccess else InkPrimary, fontWeight = FontWeight.Bold)
                    }
                    if (discount > 0) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Diskon Voucher", color = StatusSuccess)
                            Text("-${formatRupiah(discount)}", color = StatusSuccess, fontWeight = FontWeight.Bold)
                        }
                    }
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Biaya Layanan", color = InkSecondary)
                        Text(if (paymentFee == 0) "Gratis" else formatRupiah(paymentFee), fontWeight = FontWeight.SemiBold)
                    }
                    HorizontalDivider(Modifier.padding(vertical = 6.dp))
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Total Akhir", fontWeight = FontWeight.ExtraBold, fontSize = 16.sp)
                        Text(formatRupiah(grandTotal), fontWeight = FontWeight.ExtraBold, fontSize = 20.sp, color = ForestTeal)
                    }
                    Spacer(Modifier.height(8.dp))
                    Button(
                        onClick = {
                            val req = CreateOrderRequest(
                                items = cart.map { CreateOrderItemInput(it.key, it.value.toDouble()) },
                                pickupType = if (pickupCourier) "pickup_courier" else "dropoff",
                                deliveryType = if (deliverCourier) "deliver_courier" else "self_pickup",
                                pickupAddress = address,
                                deliveryAddress = address,
                                notes = notes,
                                voucherCode = appliedVoucher?.code
                            )
                            onSubmitOrder(req, selectedChannel) { created -> onOrderCreated(created.id) }
                        },
                        enabled = !state.isLoading && cart.isNotEmpty(),
                        shape = RoundedCornerShape(99.dp),
                        modifier = Modifier.fillMaxWidth().height(52.dp)
                    ) {
                        Text(
                            if (state.isLoading) "Membuat Tagihan..." else "Buat & Bayar Pesanan",
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun MemberOrdersScreen(
    state: UiState,
    onRefresh: () -> Unit,
    onOpenOrderDetail: (String) -> Unit
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize().background(WarmAlabaster),
        contentPadding = PaddingValues(18.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Pesanan Saya (${state.orders.size})", fontSize = 22.sp, fontWeight = FontWeight.ExtraBold)
                IconButton(onClick = onRefresh) { Icon(Icons.Default.Refresh, null, tint = ForestTeal) }
            }
        }
        items(state.orders) { o ->
            Card(
                onClick = { onOpenOrderDetail(o.id) },
                shape = RoundedCornerShape(18.dp),
                colors = CardDefaults.cardColors(containerColor = PureWhite)
            ) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(o.ticketCode, fontWeight = FontWeight.ExtraBold, fontSize = 15.5.sp)
                        Text(formatRupiah(if (o.grandTotal > 0) o.grandTotal else o.totalAmount), fontWeight = FontWeight.ExtraBold, color = ForestTeal)
                    }
                    Text(o.items.joinToString(" · ") { "${it.serviceName} ×${if (it.qty % 1.0 == 0.0) it.qty.toInt() else it.qty}" }, fontSize = 13.sp, color = InkSecondary)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        StatusPill(statusLabel(o.status), ForestTealTint, ForestTeal)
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

@Composable
fun OrderDetailScreen(
    order: OrderDto?,
    isLoading: Boolean,
    onBack: () -> Unit,
    onSync: (String) -> Unit,
    onSwitchChannel: (String, String) -> Unit,
    onDelete: (String) -> Unit,
    onSubmitReview: (String, Int, String) -> Unit
) {
    val context = LocalContext.current
    if (order == null) {
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator()
        }
        return
    }

    val pay = order.payment
    var reviewStars by remember { mutableStateOf(5) }
    var reviewComment by remember { mutableStateOf("") }

    fun copyToClipboard(label: String, text: String) {
        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        cm.setPrimaryClip(ClipData.newPlainText(label, text))
        Toast.makeText(context, "$label disalin!", Toast.LENGTH_SHORT).show()
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize().background(WarmAlabaster),
        contentPadding = PaddingValues(18.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                IconButton(onClick = onBack) { Icon(Icons.Default.ArrowBack, "Kembali") }
                Column {
                    Text(order.ticketCode, fontSize = 20.sp, fontWeight = FontWeight.ExtraBold)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        StatusPill(statusLabel(order.status), ForestTealTint, ForestTeal)
                        StatusPill(
                            paymentStatusLabel(order.paymentStatus),
                            if (order.paymentStatus == "lunas") StatusSuccessBg else StatusWarnBg,
                            if (order.paymentStatus == "lunas") StatusSuccess else StatusWarn
                        )
                    }
                }
            }
        }

        // Apple Wallet Payment Pass when Unpaid
        if (order.paymentStatus != "lunas" && order.status != "dibatalkan") {
            item {
                val isQris = pay?.channel == "qris" || pay?.channel == "gopay"
                val gradient = if (isQris) {
                    Brush.linearGradient(listOf(Color(0xFF176D60), ForestTealDark))
                } else {
                    Brush.linearGradient(listOf(SapphireBlue, SapphireDark))
                }

                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(24.dp))
                        .background(gradient)
                        .padding(20.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("LAUNDRYKU PAYMENT PASS", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = Color(0xCCFFFFFF))
                        Text(pay?.channelLabel ?: "Pilih Metode Bayar", fontSize = 17.sp, fontWeight = FontWeight.Bold, color = PureWhite)
                        Text(formatRupiah(if (order.grandTotal > 0) order.grandTotal else order.totalAmount), fontSize = 30.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)

                        pay?.vaNumber?.let { va ->
                            Column(
                                Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(Color(0x22FFFFFF)).padding(14.dp)
                            ) {
                                Text("Nomor Virtual Account", fontSize = 11.sp, color = Color(0xDDFFFFFF))
                                Text(va, fontSize = 20.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                                Spacer(Modifier.height(8.dp))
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
                                Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(Color(0x22FFFFFF)).padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Text("Mandiri Bill Payment", fontSize = 11.sp, color = Color(0xDDFFFFFF))
                                Text("Kode Perusahaan: ${pay!!.billerCode} · Bill Key: ${pay.billKey}", fontSize = 16.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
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
                                Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(Color(0x22FFFFFF)).padding(14.dp)
                            ) {
                                Text("Kode Pembayaran Gerai", fontSize = 11.sp, color = Color(0xDDFFFFFF))
                                Text(code, fontSize = 22.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                                Spacer(Modifier.height(6.dp))
                                Button(onClick = { copyToClipboard("Kode Bayar", code) }, colors = ButtonDefaults.buttonColors(containerColor = PureWhite, contentColor = InkPrimary)) {
                                    Text("Salin Kode", fontWeight = FontWeight.Bold)
                                }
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
                            ) {
                                Text("Lanjutkan ke Aplikasi Pembayaran", fontWeight = FontWeight.Bold)
                            }
                        }

                        pay?.qrUrl?.let { qrUrl ->
                            Column(
                                Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(PureWhite).padding(16.dp),
                                horizontalAlignment = Alignment.CenterHorizontally
                            ) {
                                AsyncImage(model = qrUrl, contentDescription = "QRIS LaundryKu", modifier = Modifier.size(200.dp))
                                Spacer(Modifier.height(8.dp))
                                Text("Pindai via DANA · GoPay · OVO · ShopeePay · M-Banking", fontSize = 11.5.sp, color = InkSecondary, fontWeight = FontWeight.SemiBold)
                            }
                        }

                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            if (pay?.midtransOrderId != null) {
                                Button(
                                    onClick = { onSync(order.id) },
                                    enabled = !isLoading,
                                    colors = ButtonDefaults.buttonColors(containerColor = PureWhite, contentColor = ForestTeal),
                                    shape = RoundedCornerShape(99.dp),
                                    modifier = Modifier.weight(1f)
                                ) { Text("Cek Status", fontWeight = FontWeight.Bold) }
                            }
                            pay?.simulatorUrl?.let { sim ->
                                OutlinedButton(
                                    onClick = { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(sim))) },
                                    colors = ButtonDefaults.outlinedButtonColors(contentColor = PureWhite),
                                    shape = RoundedCornerShape(99.dp),
                                    modifier = Modifier.weight(1f)
                                ) { Text("Simulator", fontWeight = FontWeight.Bold) }
                            }
                        }

                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            TextButton(onClick = { onSwitchChannel(order.id, "qris") }) {
                                Text("Ganti QRIS", color = Color(0xFFE0FFF6))
                            }
                            TextButton(onClick = { onSwitchChannel(order.id, "va_bca") }) {
                                Text("Ganti BCA VA", color = Color(0xFFE0FFF6))
                            }
                        }
                    }
                }
            }
        }

        // Order items & pricing summary
        item {
            Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = PureWhite)) {
                Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Rincian Layanan", fontWeight = FontWeight.Bold, fontSize = 15.5.sp)
                    order.items.forEach { i ->
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("${i.serviceName} (${i.qty} ${i.unit})", fontSize = 13.5.sp)
                            Text(formatRupiah(i.subtotal), fontWeight = FontWeight.SemiBold)
                        }
                    }
                    HorizontalDivider()
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Ongkir Kurir", color = InkSecondary, fontSize = 13.sp)
                        Text(if (order.deliveryFee == 0) "GRATIS" else formatRupiah(order.deliveryFee))
                    }
                    if (order.discountAmount > 0) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Diskon Voucher", color = StatusSuccess, fontSize = 13.sp)
                            Text("-${formatRupiah(order.discountAmount)}", color = StatusSuccess, fontWeight = FontWeight.SemiBold)
                        }
                    }
                    if (order.paymentFee > 0) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Biaya Layanan", color = InkSecondary, fontSize = 13.sp)
                            Text(formatRupiah(order.paymentFee))
                        }
                    }
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Total", fontWeight = FontWeight.ExtraBold)
                        Text(formatRupiah(if (order.grandTotal > 0) order.grandTotal else order.totalAmount), fontWeight = FontWeight.ExtraBold, color = ForestTeal)
                    }
                }
            }
        }

        // Review box when completed
        if (order.status == "selesai" && !order.hasReview) {
            item {
                Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = PureWhite)) {
                    Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("Beri Ulasan Layanan", fontWeight = FontWeight.Bold, fontSize = 15.5.sp)
                        Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            (1..5).forEach { n ->
                                IconButton(onClick = { reviewStars = n }) {
                                    Icon(
                                        Icons.Default.Star,
                                        contentDescription = "$n bintang",
                                        tint = if (n <= reviewStars) Color(0xFFD99B26) else SoftTray
                                    )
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
                            Text("Kirim Ulasan")
                        }
                    }
                }
            }
        }

        // Delete unpaid initial order (supports live UAS CRUD demo!)
        if (order.paymentStatus != "lunas" && order.status in listOf("menunggu_jemput", "antrean_cuci", "dibatalkan")) {
            item {
                OutlinedButton(
                    onClick = { onDelete(order.id) },
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = StatusDanger),
                    shape = RoundedCornerShape(99.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(Icons.Default.Delete, null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Hapus Pesanan Ini")
                }
            }
        }
    }
}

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
                Text("Chat Outlet LaundryKu", fontWeight = FontWeight.Bold, fontSize = 17.sp)
                Text("Tersinkron langsung ke Panel Staf Web", fontSize = 12.sp, color = InkMuted)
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
                            .clip(RoundedCornerShape(16.dp))
                            .background(if (mine) ForestTeal else PureWhite)
                            .padding(horizontal = 14.dp, vertical = 10.dp)
                    ) {
                        Column {
                            if (!mine) {
                                Text(m.senderName, fontSize = 11.sp, fontWeight = FontWeight.Bold, color = ForestTeal)
                            }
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
            ) { Icon(Icons.Default.Send, null, tint = PureWhite) }
        }
    }
}

@Composable
fun ProfileScreen(user: UserDto?, onLogout: () -> Unit) {
    Column(
        modifier = Modifier.fillMaxSize().background(WarmAlabaster).padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("Profil Akun", fontSize = 22.sp, fontWeight = FontWeight.ExtraBold)
        Card(shape = RoundedCornerShape(22.dp), colors = CardDefaults.cardColors(containerColor = PureWhite)) {
            Column(Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(user?.name ?: "-", fontSize = 20.sp, fontWeight = FontWeight.ExtraBold)
                Text(user?.email ?: "-", color = InkSecondary)
                Text("No. HP: ${user?.phone?.ifBlank { "-" } ?: "-"}", color = InkSecondary)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    StatusPill("Peran: ${user?.role?.uppercase()}", ForestTealTint, ForestTeal)
                    StatusPill("Tier ${user?.tier ?: "Bronze"} · ${user?.points ?: 0} Poin", TerracottaTint, Terracotta)
                }
            }
        }
        Button(
            onClick = onLogout,
            colors = ButtonDefaults.buttonColors(containerColor = StatusDanger),
            shape = RoundedCornerShape(99.dp),
            modifier = Modifier.fillMaxWidth().height(50.dp)
        ) {
            Icon(Icons.Default.Logout, null)
            Spacer(Modifier.width(8.dp))
            Text("Keluar Akun", fontWeight = FontWeight.Bold)
        }
    }
}
