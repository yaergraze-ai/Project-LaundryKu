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
import kotlinx.coroutines.delay
import kotlin.math.absoluteValue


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
    onReload: (String) -> Unit = {},
    onSwitchChannel: (String, String) -> Unit,
    onCancel: (String) -> Unit = {},
    onDelete: (String) -> Unit,
    onSubmitReview: (String, Int, String) -> Unit,
    onSubmitComplaint: (String, String, String, String, () -> Unit) -> Unit,
    onReorder: (String) -> Unit = {},
    onConfirmWeight: (String, String) -> Unit = { _, _ -> }
) {
    val context = LocalContext.current
    if (order == null) {
        OrderDetailSkeleton()
        return
    }

    val pay = order.payment
    var nowMs by remember { mutableStateOf(System.currentTimeMillis()) }
    var autoExpiredReloaded by remember(order.id, pay?.expiredAt) { mutableStateOf(false) }
    LaunchedEffect(order.id, order.paymentStatus, pay?.expiredAt) {
        if (order.paymentStatus == "menunggu_pembayaran" && !pay?.expiredAt.isNullOrBlank()) {
            while (true) {
                nowMs = System.currentTimeMillis()
                val info = formatCountdownLabel(pay?.expiredAt, nowMs)
                if (info.expired) {
                    if (!autoExpiredReloaded) {
                        autoExpiredReloaded = true
                        onReload(order.id)
                    }
                    break
                }
                delay(1000L)
            }
        }
    }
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
                            val payBg = when (order.paymentStatus) {
                                "lunas" -> StatusSuccessBg
                                "kadaluarsa", "gagal" -> StatusDangerBg
                                else -> StatusWarnBg
                            }
                            val payFg = when (order.paymentStatus) {
                                "lunas" -> StatusSuccess
                                "kadaluarsa", "gagal" -> StatusDanger
                                else -> StatusWarn
                            }
                            StatusPill(paymentStatusLabel(order.paymentStatus), payBg, payFg)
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
                    MotionReveal(index = 0) {
                    val chId = pay?.channel.orEmpty()
                    val isCod = chId == "cod" || chId == "cash"
                    val countdown = formatCountdownLabel(pay?.expiredAt, nowMs)
                    val isExpired = !isCod && (order.paymentStatus == "kadaluarsa" || (order.paymentStatus == "menunggu_pembayaran" && !pay?.expiredAt.isNullOrBlank() && countdown.expired))
                    val hasActiveDigital = !pay?.midtransOrderId.isNullOrBlank() ||
                        !pay?.qrUrl.isNullOrBlank() ||
                        !pay?.vaNumber.isNullOrBlank() ||
                        !pay?.billKey.isNullOrBlank() ||
                        !pay?.paymentCode.isNullOrBlank() ||
                        !pay?.redirectUrl.isNullOrBlank()
                    val variant = when {
                        isExpired -> PassVariant.RETAIL
                        chId.isBlank() || chId == "qris" || chId == "gopay" || isCod -> PassVariant.EMERALD
                        chId == "alfamart" || chId == "indomaret" -> PassVariant.RETAIL
                        else -> PassVariant.SAPPHIRE
                    }

                    MetallicWalletPass(variant = variant) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                PaymentLogoPill(channel = chId.ifBlank { "qris" }, width = 82.dp, height = 38.dp, onDark = true)
                                Column {
                                    Text(
                                        when {
                                            isExpired -> "Tagihan Kedaluwarsa"
                                            !hasActiveDigital && !isCod -> "Belum Ada Tagihan Aktif"
                                            isCod -> "Bayar di Tempat (COD)"
                                            else -> pay?.channelLabel ?: "Tagihan Pembayaran"
                                        },
                                        fontSize = 15.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                        color = PureWhite
                                    )
                                    Text("Biaya Admin ${formatRupiah(order.paymentFee)}", fontSize = 11.5.sp, color = Color(0xDCFFFFFF))
                                }
                            }
                            TextButton(onClick = { switchDialogOpen = true }) {
                                Text("Ganti", color = MintGlow, fontWeight = FontWeight.ExtraBold)
                            }
                        }

                        Spacer(Modifier.height(10.dp))
                        Text(formatRupiah(if (order.grandTotal > 0) order.grandTotal else order.totalAmount), fontSize = 30.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)

                        if (!isCod && hasActiveDigital && !isExpired && !pay?.expiredAt.isNullOrBlank()) {
                            Spacer(Modifier.height(8.dp))
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(if (countdown.urgent) Color(0x45DC2626) else Color(0x28FFFFFF))
                                    .padding(horizontal = 12.dp, vertical = 8.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(Modifier.weight(1f)) {
                                    Text("BATAS WAKTU BAYAR", fontSize = 9.5.sp, fontWeight = FontWeight.ExtraBold, color = Color(0xCCFFFFFF))
                                    Text(formatWibDateTime(pay?.expiredAt), fontSize = 11.5.sp, fontWeight = FontWeight.Bold, color = PureWhite)
                                }
                                StatusPill(
                                    "Sisa ${countdown.text}",
                                    if (countdown.urgent) StatusDanger else Color(0x38FFFFFF),
                                    PureWhite
                                )
                            }
                        }

                        Spacer(Modifier.height(10.dp))

                        if (isExpired) {
                            Column(
                                Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(Color(0x35DC2626)).padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Text("BATAS WAKTU PEMBAYARAN HABIS", fontSize = 10.5.sp, fontWeight = FontWeight.ExtraBold, color = Color(0xFFFFD6D6))
                                Text(
                                    "Kode pembayaran lama berakhir${if (!pay?.expiredAt.isNullOrBlank()) " pada ${formatWibDateTime(pay?.expiredAt)}" else ""}. Jangan transfer ke kode lama — buat tagihan baru atau pindah ke COD.",
                                    fontSize = 12.5.sp,
                                    color = PureWhite
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(
                                        onClick = { onSwitchChannel(order.id, chId.ifBlank { "qris" }) },
                                        enabled = !isLoading,
                                        colors = ButtonDefaults.buttonColors(containerColor = PureWhite, contentColor = StatusDanger),
                                        shape = RoundedCornerShape(99.dp),
                                        modifier = Modifier.weight(1f)
                                    ) { Text("Buat Tagihan Baru", fontWeight = FontWeight.ExtraBold, fontSize = 12.sp) }
                                    OutlinedButton(
                                        onClick = { switchDialogOpen = true },
                                        enabled = !isLoading,
                                        colors = ButtonDefaults.outlinedButtonColors(contentColor = PureWhite),
                                        shape = RoundedCornerShape(99.dp),
                                        modifier = Modifier.weight(1f)
                                    ) { Text("Metode Lain", fontWeight = FontWeight.Bold, fontSize = 12.sp) }
                                }
                            }
                        } else if (!hasActiveDigital && !isCod) {
                            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text(
                                    "Pilih metode pembayaran untuk membuat kode QRIS / Virtual Account atau pilih Bayar di Tempat (COD).",
                                    fontSize = 12.5.sp,
                                    color = Color(0xE6FFFFFF)
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(
                                        onClick = { onSwitchChannel(order.id, "qris") },
                                        enabled = !isLoading,
                                        colors = ButtonDefaults.buttonColors(containerColor = PureWhite, contentColor = ForestTeal),
                                        shape = RoundedCornerShape(99.dp),
                                        modifier = Modifier.weight(1f)
                                    ) { Text("Bayar QRIS", fontWeight = FontWeight.ExtraBold) }
                                    OutlinedButton(
                                        onClick = { switchDialogOpen = true },
                                        enabled = !isLoading,
                                        colors = ButtonDefaults.outlinedButtonColors(contentColor = PureWhite),
                                        shape = RoundedCornerShape(99.dp),
                                        modifier = Modifier.weight(1f)
                                    ) { Text("Pilih 14 Kanal", fontWeight = FontWeight.Bold) }
                                }
                            }
                        } else if (isCod) {
                            Column(
                                Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(Color(0x24FFFFFF)).padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Text("TUNAI / BAYAR DI TEMPAT", fontSize = 10.5.sp, fontWeight = FontWeight.Bold, color = Color(0xDDFFFFFF))
                                Text(
                                    "Siapkan uang pas saat kurir mengantar atau saat pengambilan di outlet. Petugas akan mengonfirmasi status Lunas.",
                                    fontSize = 12.5.sp,
                                    color = PureWhite
                                )
                                Button(
                                    onClick = { switchDialogOpen = true },
                                    colors = ButtonDefaults.buttonColors(containerColor = PureWhite, contentColor = ForestTeal),
                                    shape = RoundedCornerShape(99.dp)
                                ) { Text("Ubah ke QRIS / Transfer", fontWeight = FontWeight.Bold) }
                            }
                        }

                        if (!isExpired) {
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
                                if (!pay.simulatorUrl.isNullOrBlank()) {
                                    FilledTonalButton(
                                        onClick = { copyToClipboard("URL QR Simulator", qrUrl) },
                                        shape = RoundedCornerShape(99.dp),
                                        modifier = Modifier.fillMaxWidth()
                                    ) {
                                        Icon(Icons.Default.ContentCopy, null, modifier = Modifier.size(16.dp))
                                        Spacer(Modifier.width(6.dp))
                                        Text("Salin URL QR Simulator", fontWeight = FontWeight.Bold)
                                    }
                                    Text(
                                        "Mode Demo: Salin URL QR -> Buka Simulator -> Tempel di QR Code Image URL -> Pay -> Cek Status.",
                                        fontSize = 11.sp,
                                        color = ForestTeal,
                                        fontWeight = FontWeight.SemiBold
                                    )
                                } else {
                                    Text(
                                        "Pindai lewat DANA, GoPay, OVO, ShopeePay & M-Banking",
                                        fontSize = 11.5.sp,
                                        color = InkSecondary,
                                        fontWeight = FontWeight.SemiBold
                                    )
                                }
                            }
                        }

                        }
                        if (!isExpired) {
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
                }
            }

            // Receipt Summary Card with Scannable Native QR Ticket Code (1:1 parity with Web!)
            item {
                MotionReveal(index = 1) {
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
            }

            // Timeline with animated stage progress bar
            if (order.statusHistory.isNotEmpty()) {
                item {
                    MotionReveal(index = 2) {
                    BouncyGlowCard(cornerRadius = 22.dp) {
                        Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Text("Riwayat Proses Cucian", fontWeight = FontWeight.ExtraBold, fontSize = 15.5.sp)
                            AnimatedProgressTrack(
                                progress = statusProgressStep(order.status),
                                trackColor = SoftTray,
                                fillColors = listOf(ForestTealBright, ForestTeal),
                                height = 6.dp
                            )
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
            }

            // Review widget (show existing + adminReply OR submit form)
            if (order.status == "selesai") {
                item {
                    MotionReveal(index = 3) {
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
                    if (order.paymentStatus != "lunas" && order.status in listOf("menunggu_jemput", "antrean_cuci")) {
                        OutlinedButton(
                            onClick = { onCancel(order.id) },
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = StatusWarn),
                            shape = RoundedCornerShape(99.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(Icons.Default.Cancel, null, modifier = Modifier.size(17.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Batalkan Pesanan", fontWeight = FontWeight.Bold)
                        }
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

    // Switch Payment Channel Bottom Sheet with Official PNG Logos
    if (switchDialogOpen) {
        PremiumBottomSheet(onDismissRequest = { switchDialogOpen = false }) {
            SecurityHeroBanner(
                icon = Icons.Default.CreditCard,
                title = "Ganti Kanal Pembayaran",
                subtitle = "Pilih metode pembayaran baru untuk ${order.ticketCode}",
                tone = HeroTone.SAPPHIRE
            )
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                allChannels.forEach { ch ->
                    val fee = computeFeeFromChannel(ch, order.totalAmount)
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(Color(0xFFF6F5F1))
                            .border(1.dp, HairlineBorder, RoundedCornerShape(16.dp))
                            .clickable {
                                switchDialogOpen = false
                                onSwitchChannel(order.id, ch.id)
                            }
                            .padding(horizontal = 12.dp, vertical = 11.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        PaymentLogoPill(channel = ch.id, width = 60.dp, height = 30.dp)
                        Column(Modifier.weight(1f)) {
                            Text(ch.shortLabel.ifBlank { ch.label }, fontWeight = FontWeight.Bold, fontSize = 13.5.sp, color = InkPrimary)
                            Text(if (fee == 0) "Bebas biaya admin" else "Biaya admin +${formatRupiah(fee)}", fontSize = 11.5.sp, color = InkMuted)
                        }
                        Icon(Icons.Default.ChevronRight, null, tint = InkMuted, modifier = Modifier.size(18.dp))
                    }
                }
            }
        }
    }

    // Complaint / Warranty Bottom Sheet
    if (complaintDialogOpen) {
        PremiumBottomSheet(onDismissRequest = { complaintDialogOpen = false }) {
            SecurityHeroBanner(
                icon = Icons.Default.VerifiedUser,
                title = "Komplain & Garansi",
                subtitle = "Pesanan ${order.ticketCode} · Tim outlet segera menindaklanjuti",
                tone = HeroTone.AMBER
            )
            OutlinedTextField(
                value = complaintSubject,
                onValueChange = { complaintSubject = it },
                label = { Text("Judul Kendala") },
                shape = RoundedCornerShape(16.dp),
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )
            OutlinedTextField(
                value = complaintDesc,
                onValueChange = { complaintDesc = it },
                label = { Text("Uraian Detail") },
                shape = RoundedCornerShape(16.dp),
                minLines = 3,
                modifier = Modifier.fillMaxWidth()
            )
            Button(
                onClick = {
                    onSubmitComplaint(order.id, order.ticketCode, complaintSubject, complaintDesc) {
                        complaintDialogOpen = false
                        complaintDesc = ""
                    }
                },
                enabled = complaintSubject.isNotBlank() && complaintDesc.isNotBlank(),
                shape = RoundedCornerShape(99.dp),
                modifier = Modifier.fillMaxWidth().height(50.dp)
            ) {
                Text("Kirim Tiket Garansi", fontWeight = FontWeight.ExtraBold)
            }
        }
    }
}

