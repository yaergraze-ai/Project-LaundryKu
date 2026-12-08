package com.umc.laundryku.ui

import android.content.Intent
import androidx.core.content.FileProvider
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.umc.laundryku.data.*
import com.umc.laundryku.ui.theme.*
import java.io.File

@Composable
fun SubPageTopBar(title: String, onBack: () -> Unit, trailing: @Composable (() -> Unit)? = null) {
    val haptic = LocalHapticFeedback.current
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.9f else 1f,
        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy),
        label = "back-scale"
    )
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(10.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Surface(
            modifier = Modifier
                .size(42.dp)
                .graphicsLayer {
                    scaleX = scale
                    scaleY = scale
                }
                .shadow(4.dp, CircleShape, ambientColor = Color(0x1E156156))
                .clip(CircleShape)
                .clickable(interactionSource = interaction, indication = null) {
                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                    onBack()
                },
            shape = CircleShape,
            color = PureWhite,
            border = BorderStroke(1.dp, HairlineBorder)
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, "Kembali", tint = InkPrimary, modifier = Modifier.size(20.dp))
            }
        }
        Text(
            text = title,
            fontSize = 20.sp,
            fontWeight = FontWeight.ExtraBold,
            color = InkPrimary,
            maxLines = 1,
            modifier = Modifier.weight(1f)
        )
        trailing?.invoke()
    }
}

/* ==========================================================================
   1. STOK BAHAN BAKU (INVENTORY)
   ========================================================================== */
@Composable
fun InventoryAdminScreen(
    state: UiState,
    onBack: () -> Unit,
    onAdjust: (String, Double) -> Unit,
    onCreate: (InventoryPayload, () -> Unit) -> Unit,
    onDelete: (String) -> Unit
) {
    val isAdmin = state.user?.role == "admin" || state.user?.role == "superadmin"
    var addOpen by remember { mutableStateOf(false) }
    var name by remember { mutableStateOf("") }
    var unit by remember { mutableStateOf("liter") }
    var stock by remember { mutableStateOf("10") }
    var minStock by remember { mutableStateOf("5") }
    var cost by remember { mutableStateOf("18000") }

    AmbientMeshContainer {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                SubPageTopBar("Stok Bahan Baku", onBack) {
                    Button(onClick = { addOpen = true }, shape = RoundedCornerShape(99.dp)) {
                        Icon(Icons.Default.Add, null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Tambah")
                    }
                }
            }
            itemsIndexed(state.inventory, key = { _, it -> it.id }) { idx, item ->
                val isLow = item.stock <= item.minStock
                MotionReveal(index = idx.coerceAtMost(5), delayStepMs = 35, modifier = Modifier.animateItem()) {
                BouncyGlowCard(cornerRadius = 20.dp, borderColor = if (isLow) Terracotta else HairlineBorder) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Text(item.name, fontWeight = FontWeight.ExtraBold, fontSize = 15.5.sp)
                            StatusPill(
                                if (isLow) "Stok Menipis" else "Aman",
                                if (isLow) TerracottaTint else ForestTealTint,
                                if (isLow) Terracotta else ForestTeal
                            )
                        }
                        Text("${item.stock} ${item.unit} · Min: ${item.minStock} · ${formatRupiah(item.costPerUnit)}/${item.unit}", fontSize = 13.sp, color = InkSecondary, fontWeight = FontWeight.SemiBold)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                            OutlinedButton(onClick = { onAdjust(item.id, -1.0) }, shape = RoundedCornerShape(99.dp)) { Text("-1") }
                            FilledTonalButton(onClick = { onAdjust(item.id, 1.0) }, shape = RoundedCornerShape(99.dp)) { Text("+1") }
                            Button(onClick = { onAdjust(item.id, 5.0) }, shape = RoundedCornerShape(99.dp)) { Text("+5") }
                            if (isAdmin) {
                                Spacer(Modifier.weight(1f))
                                IconButton(onClick = { onDelete(item.id) }) { Icon(Icons.Default.Delete, "Hapus", tint = StatusDanger) }
                            }
                        }
                    }
                }
                }
            }
        }
    }

    if (addOpen) {
        PremiumBottomSheet(onDismissRequest = { addOpen = false }) {
            SecurityHeroBanner(
                icon = Icons.Default.Inventory,
                title = "Tambah Bahan Baku",
                subtitle = "Catat stok deterjen, pewangi, atau plastik kemasan outlet",
                tone = HeroTone.EMERALD
            )
            OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Nama Bahan") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = unit, onValueChange = { unit = it }, label = { Text("Satuan (liter/kg/pack)") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = stock, onValueChange = { stock = it }, label = { Text("Stok Awal") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = minStock, onValueChange = { minStock = it }, label = { Text("Batas Minimal") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = cost, onValueChange = { cost = it.filter(Char::isDigit) }, label = { Text("Harga Satuan (Rp)") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            SpringPrimaryButton(
                text = "Simpan Bahan Baku",
                onClick = {
                    onCreate(InventoryPayload(name.trim(), "deterjen", stock.toDoubleOrNull() ?: 10.0, minStock.toDoubleOrNull() ?: 5.0, unit.trim().ifBlank { "liter" }, cost.toIntOrNull() ?: 0)) {
                        addOpen = false; name = ""
                    }
                },
                enabled = name.isNotBlank()
            )
        }
    }
}

/* ==========================================================================
   2. KEUANGAN & LABA BERSIH (FINANCE REPORT + EXPENSES CRUD)
   ========================================================================== */
@Composable
fun FinanceAdminScreen(
    state: UiState,
    onBack: () -> Unit,
    onExportCsv: ((String) -> Unit) -> Unit,
    onCreateExpense: (ExpensePayload, () -> Unit) -> Unit,
    onDeleteExpense: (String) -> Unit
) {
    val context = LocalContext.current
    val isAdmin = state.user?.role == "admin" || state.user?.role == "superadmin"
    val sum = state.financeSummary
    var addOpen by remember { mutableStateOf(false) }
    var title by remember { mutableStateOf("") }
    var amount by remember { mutableStateOf("50000") }
    var note by remember { mutableStateOf("") }

    fun shareCsvContent(csv: String) {
        runCatching {
            val file = File(context.cacheDir, "laporan-laundryku.csv")
            file.writeText(csv, Charsets.UTF_8)
            val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
            val intent = Intent(Intent.ACTION_SEND).apply {
                type = "text/csv"
                putExtra(Intent.EXTRA_STREAM, uri)
                putExtra(Intent.EXTRA_SUBJECT, "Laporan Keuangan LaundryKu")
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            context.startActivity(Intent.createChooser(intent, "Simpan / Bagikan Laporan CSV"))
        }
    }

    AmbientMeshContainer {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                SubPageTopBar("Keuangan", onBack) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        FilledTonalButton(
                            onClick = { onExportCsv { shareCsvContent(it) } },
                            shape = RoundedCornerShape(99.dp),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                        ) {
                            Icon(Icons.Default.Download, null, modifier = Modifier.size(15.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("CSV", fontSize = 12.sp, maxLines = 1, softWrap = false)
                        }
                        Button(
                            onClick = { addOpen = true },
                            shape = RoundedCornerShape(99.dp),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                        ) {
                            Icon(Icons.Default.Add, null, modifier = Modifier.size(15.dp))
                            Spacer(Modifier.width(3.dp))
                            Text("Catat", fontSize = 12.sp, maxLines = 1, softWrap = false)
                        }
                    }
                }
            }
            item {
                MetallicWalletPass(variant = PassVariant.EMERALD) {
                    Text("LABA BERSIH (OMZET − PENGELUARAN)", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = MintGlow)
                    Spacer(Modifier.height(4.dp))
                    Text(formatRupiah(sum.netProfit), fontSize = 32.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                    Spacer(Modifier.height(10.dp))
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Column {
                            Text("Digital Midtrans", fontSize = 11.sp, color = Color(0xCCFFFFFF))
                            Text(formatRupiah(sum.digitalOmzet), fontWeight = FontWeight.ExtraBold, color = PureWhite)
                        }
                        Column {
                            Text("Tunai / COD", fontSize = 11.sp, color = Color(0xCCFFFFFF))
                            Text(formatRupiah(sum.cashOmzet), fontWeight = FontWeight.ExtraBold, color = PureWhite)
                        }
                        Column {
                            Text("Pengeluaran", fontSize = 11.sp, color = Color(0xCCFFFFFF))
                            Text(formatRupiah(sum.totalExpenses), fontWeight = FontWeight.ExtraBold, color = Color(0xFFFFC5AD))
                        }
                    }
                }
            }
            item { Text("Buku Pengeluaran (${state.expenses.size})", fontWeight = FontWeight.ExtraBold, fontSize = 16.sp) }
            itemsIndexed(state.expenses, key = { _, e -> e.id }) { idx, e ->
                MotionReveal(index = idx.coerceAtMost(5), delayStepMs = 35, modifier = Modifier.animateItem()) {
                BouncyGlowCard(cornerRadius = 18.dp) {
                    Row(Modifier.fillMaxWidth().padding(15.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(e.title, fontWeight = FontWeight.ExtraBold, fontSize = 14.5.sp)
                            Text("${e.category.replace("_", " ")} · ${e.actorName}", fontSize = 12.sp, color = InkMuted)
                            if (e.note.isNotBlank()) Text(e.note, fontSize = 12.sp, color = InkSecondary)
                        }
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("-${formatRupiah(e.amount)}", fontWeight = FontWeight.ExtraBold, color = Terracotta)
                            if (isAdmin) {
                                IconButton(onClick = { onDeleteExpense(e.id) }) { Icon(Icons.Default.Delete, "Hapus", tint = StatusDanger) }
                            }
                        }
                    }
                }
                }
            }
        }
    }

    if (addOpen) {
        PremiumBottomSheet(onDismissRequest = { addOpen = false }) {
            SecurityHeroBanner(
                icon = Icons.Default.AccountBalanceWallet,
                title = "Catat Pengeluaran Outlet",
                subtitle = "Masukkan biaya operasional harian untuk perhitungan laba bersih",
                tone = HeroTone.AMBER
            )
            OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Keterangan") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = amount, onValueChange = { amount = it.filter(Char::isDigit) }, label = { Text("Nominal (Rp)") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = note, onValueChange = { note = it }, label = { Text("Catatan (Opsional)") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            SpringPrimaryButton(
                text = "Simpan Pengeluaran",
                onClick = {
                    onCreateExpense(ExpensePayload(title.trim(), "operasional", amount.toIntOrNull() ?: 0, note.trim())) {
                        addOpen = false; title = ""; amount = "50000"; note = ""
                    }
                },
                enabled = title.isNotBlank() && (amount.toIntOrNull() ?: 0) > 0
            )
        }
    }
}

/* ==========================================================================
   3. KOMPLAIN & GARANSI PANEL
   ========================================================================== */
@Composable
fun ComplaintsAdminScreen(
    state: UiState,
    onBack: () -> Unit,
    onResolve: (String, String, String, () -> Unit) -> Unit,
    onReply: (String, String, () -> Unit) -> Unit = { _, _, _ -> }
) {
    var active by remember { mutableStateOf<ComplaintDto?>(null) }
    var resolution by remember { mutableStateOf("") }
    var replyTarget by remember { mutableStateOf<ComplaintDto?>(null) }
    var replyBody by remember { mutableStateOf("") }

    AmbientMeshContainer {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item { SubPageTopBar("Komplain & Garansi", onBack) }
            itemsIndexed(state.complaints, key = { _, c -> c.id }) { idx, c ->
                MotionReveal(index = idx.coerceAtMost(5), delayStepMs = 35, modifier = Modifier.animateItem()) {
                BouncyGlowCard(cornerRadius = 20.dp) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                            StatusPill(
                                if (c.status == "selesai") "Selesai" else if (c.status == "diproses") "Diproses" else "Terbuka",
                                if (c.status == "selesai") StatusSuccessBg else TerracottaTint,
                                if (c.status == "selesai") StatusSuccess else Terracotta
                            )
                            Text("${c.customerName} ${if (c.ticketCode.isNotBlank()) "· ${c.ticketCode}" else ""}", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        }
                        Text(c.subject, fontWeight = FontWeight.ExtraBold, fontSize = 15.sp)
                        Text(c.description, fontSize = 13.sp, color = InkSecondary)
                        if (c.resolution.isNotBlank()) {
                            Text("Solusi: ${c.resolution}", fontSize = 12.5.sp, color = ForestTeal, fontWeight = FontWeight.SemiBold)
                        }
                        if (c.replies.isNotEmpty()) {
                            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                c.replies.forEach { r ->
                                    Text("${r.senderName}: ${r.body}", fontSize = 12.sp, color = if (r.senderRole == "member") InkSecondary else ForestTeal)
                                }
                            }
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            FilledTonalButton(onClick = { replyTarget = c; replyBody = "" }, shape = RoundedCornerShape(99.dp)) {
                                Text("Balas")
                            }
                            Button(
                                onClick = {
                                    active = c
                                    resolution = c.resolution.ifBlank { "Pakaian sudah dicuci ulang gratis & dikirim kembali." }
                                },
                                shape = RoundedCornerShape(99.dp)
                            ) { Text(if (c.status == "selesai") "Ubah Solusi" else "Tindak Lanjuti") }
                        }
                    }
                }
                }
            }
        }
    }

    active?.let { target ->
        PremiumBottomSheet(onDismissRequest = { active = null }) {
            SecurityHeroBanner(
                icon = Icons.Default.VerifiedUser,
                title = "Selesaikan Komplain",
                subtitle = "Catat solusi resmi & kirim notifikasi otomatis ke pelanggan",
                tone = HeroTone.EMERALD
            )
            OutlinedTextField(value = resolution, onValueChange = { resolution = it }, label = { Text("Solusi untuk Pelanggan") }, shape = RoundedCornerShape(16.dp), minLines = 3, modifier = Modifier.fillMaxWidth())
            SpringPrimaryButton(
                text = "Simpan & Notifikasi",
                onClick = { onResolve(target.id, "selesai", resolution) { active = null } },
                enabled = resolution.isNotBlank()
            )
        }
    }

    replyTarget?.let { target ->
        PremiumBottomSheet(onDismissRequest = { replyTarget = null }) {
            SecurityHeroBanner(
                icon = Icons.Default.Forum,
                title = "Balas Komplain ${target.customerName}",
                subtitle = "Balasan tampil langsung di tiket garansi pelanggan",
                tone = HeroTone.SAPPHIRE
            )
            OutlinedTextField(value = replyBody, onValueChange = { replyBody = it }, label = { Text("Pesan balasan") }, shape = RoundedCornerShape(16.dp), minLines = 2, modifier = Modifier.fillMaxWidth())
            SpringPrimaryButton(
                text = "Kirim Balasan",
                onClick = { onReply(target.id, replyBody) { replyTarget = null } },
                enabled = replyBody.isNotBlank()
            )
        }
    }
}

/* ==========================================================================
   4. VOUCHERS PROMO ADMIN
   ========================================================================== */
@Composable
fun VouchersAdminScreen(
    state: UiState,
    onBack: () -> Unit,
    onCreate: (VoucherPayload, () -> Unit) -> Unit,
    onDelete: (String) -> Unit
) {
    var open by remember { mutableStateOf(false) }
    var code by remember { mutableStateOf("") }
    var title by remember { mutableStateOf("") }
    var value by remember { mutableStateOf("15") }
    var minOrder by remember { mutableStateOf("25000") }

    AmbientMeshContainer {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                SubPageTopBar("Voucher Promo", onBack) {
                    Button(onClick = { open = true }, shape = RoundedCornerShape(99.dp)) { Text("+ Buat") }
                }
            }
            itemsIndexed(state.vouchers, key = { _, v -> v.id }) { idx, v ->
                MotionReveal(index = idx.coerceAtMost(5), delayStepMs = 35, modifier = Modifier.animateItem()) {
                BouncyGlowCard(cornerRadius = 18.dp) {
                    Row(Modifier.fillMaxWidth().padding(16.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(v.code, fontWeight = FontWeight.ExtraBold, color = ForestTeal, fontSize = 17.sp)
                            Text(v.title, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                            Text("Min. ${formatRupiah(v.minOrder)} · Dipakai ${v.usedCount}/${v.quota}", fontSize = 12.sp, color = InkMuted)
                        }
                        IconButton(onClick = { onDelete(v.id) }) { Icon(Icons.Default.Delete, "Hapus", tint = StatusDanger) }
                    }
                }
                }
            }
        }
    }

    if (open) {
        PremiumBottomSheet(onDismissRequest = { open = false }) {
            SecurityHeroBanner(
                icon = Icons.Default.ConfirmationNumber,
                title = "Buat Voucher Promo",
                subtitle = "Kode promo baru langsung dapat dipakai pelanggan saat checkout",
                tone = HeroTone.AMBER
            )
            OutlinedTextField(value = code, onValueChange = { code = it.uppercase() }, label = { Text("Kode (misal PROMO15)") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Judul Promo") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = value, onValueChange = { value = it.filter(Char::isDigit) }, label = { Text("Diskon (%)") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = minOrder, onValueChange = { minOrder = it.filter(Char::isDigit) }, label = { Text("Min. Transaksi (Rp)") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            SpringPrimaryButton(
                text = "Simpan Voucher",
                onClick = {
                    onCreate(VoucherPayload(code.trim(), title.trim(), "percent", value.toIntOrNull() ?: 15, minOrder.toIntOrNull() ?: 25000, 20000, 100)) {
                        open = false; code = ""; title = ""
                    }
                },
                enabled = code.isNotBlank() && title.isNotBlank()
            )
        }
    }
}

/* ==========================================================================
   5. OUTLET CHAT INBOX (ADMIN / STAF)
   ========================================================================== */
@Composable
fun ChatInboxAdminScreen(
    state: UiState,
    onBack: () -> Unit,
    onSelectThread: (String) -> Unit,
    onSendReply: (String) -> Unit
) {
    var draft by remember { mutableStateOf("") }
    val listState = rememberLazyListState()

    LaunchedEffect(state.outletChatMessages.size) {
        if (state.outletChatMessages.isNotEmpty()) {
            listState.animateScrollToItem(state.outletChatMessages.size - 1)
        }
    }

    AmbientMeshContainer {
        Column(Modifier.fillMaxSize().imePadding()) {
            Column(Modifier.fillMaxWidth().background(Color(0xF5FFFFFF))) {
                Box(Modifier.fillMaxWidth().padding(14.dp)) {
                    SubPageTopBar("Chat Pelanggan Outlet", onBack)
                }
                HorizontalDivider(color = HairlineBorder, thickness = 0.8.dp)
            }
            LazyRow(
                modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(state.chatThreads) { t ->
                    FilterChip(
                        selected = state.activeThreadKey == t.threadKey,
                        onClick = { onSelectThread(t.threadKey) },
                        label = { Text("${t.memberName}${if (t.unreadCount > 0) " (${t.unreadCount})" else ""}") }
                    )
                }
            }
            LazyColumn(
                state = listState,
                modifier = Modifier.weight(1f).fillMaxWidth(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                itemsIndexed(state.outletChatMessages, key = { idx, m -> m.id.ifBlank { "out-$idx" } }) { idx, m ->
                    val outletSide = m.senderRole != "member"
                    MotionReveal(index = idx.coerceAtMost(4), delayStepMs = 20) {
                        ModernChatBubble(
                            body = m.body,
                            senderName = m.senderName,
                            createdAt = m.createdAt,
                            isMine = outletSide,
                            showSender = true
                        )
                    }
                }
            }
            ModernChatComposer(
                draft = draft,
                onDraftChange = { draft = it },
                onSend = {
                    val clean = draft.trim()
                    if (clean.isNotBlank()) {
                        onSendReply(clean)
                        draft = ""
                    }
                },
                placeholder = "Balas pesan pelanggan..."
            )
        }
    }
}

/* ==========================================================================
   6. USERS & ROLES ADMIN
   ========================================================================== */
@Composable
fun UsersAdminScreen(
    state: UiState,
    onBack: () -> Unit,
    onCreateUser: (CreateUserRequest, () -> Unit) -> Unit,
    onUpdateUser: (String, UpdateManagedUserRequest, () -> Unit) -> Unit = { _, _, _ -> },
    onDeleteUser: (String) -> Unit = {},
    onToggleActive: (UserDto) -> Unit,
    onUnlockUser: (String) -> Unit = {}
) {
    val isSuperadmin = state.user?.role == "superadmin"
    val currentUserId = state.user?.id.orEmpty()
    val allowedRoles = if (isSuperadmin) listOf("member", "kurir", "staf", "admin", "superadmin") else listOf("member", "kurir", "staf")
    fun canManage(u: UserDto) = isSuperadmin || u.role !in listOf("admin", "superadmin")

    var roleFilter by remember { mutableStateOf("all") }
    var search by remember { mutableStateOf("") }
    var open by remember { mutableStateOf(false) }
    var name by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var role by remember { mutableStateOf("staf") }

    var editing by remember { mutableStateOf<UserDto?>(null) }
    var editName by remember { mutableStateOf("") }
    var editEmail by remember { mutableStateOf("") }
    var editPhone by remember { mutableStateOf("") }
    var editRole by remember { mutableStateOf("member") }
    var editPoints by remember { mutableStateOf("0") }
    var editPassword by remember { mutableStateOf("") }
    var editReset2Fa by remember { mutableStateOf(false) }
    var deletingTarget by remember { mutableStateOf<UserDto?>(null) }

    val filteredUsers = remember(state.managedUsers, roleFilter, search) {
        val q = search.trim().lowercase()
        state.managedUsers.filter { u ->
            (roleFilter == "all" || u.role == roleFilter) &&
                (q.isBlank() || u.name.lowercase().contains(q) || u.email.lowercase().contains(q) || u.phone.lowercase().contains(q))
        }
    }

    AmbientMeshContainer {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                SubPageTopBar("Akun & Peran", onBack) {
                    Button(onClick = { open = true }, shape = RoundedCornerShape(99.dp)) { Text("+ Akun") }
                }
            }
            item {
                OutlinedTextField(
                    value = search,
                    onValueChange = { search = it },
                    placeholder = { Text("Cari nama, email, atau HP...") },
                    leadingIcon = { Icon(Icons.Default.Search, null) },
                    singleLine = true,
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.fillMaxWidth()
                )
            }
            item {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(listOf("all" to "Semua", "superadmin" to "Superadmin", "admin" to "Admin", "staf" to "Staf", "kurir" to "Kurir", "member" to "Member")) { (key, label) ->
                        FilterChip(
                            selected = roleFilter == key,
                            onClick = { roleFilter = key },
                            label = { Text(label, fontSize = 12.sp) }
                        )
                    }
                }
            }
            itemsIndexed(filteredUsers, key = { _, u -> u.id }) { idx, u ->
                val manageable = canManage(u)
                val isSelf = u.id == currentUserId
                MotionReveal(index = idx.coerceAtMost(5), delayStepMs = 35, modifier = Modifier.animateItem()) {
                    BouncyGlowCard(cornerRadius = 18.dp) {
                        Column(Modifier.fillMaxWidth().padding(15.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Text(u.name, fontWeight = FontWeight.ExtraBold, fontSize = 14.5.sp)
                                    StatusPill(u.role.uppercase(), ForestTealTint, ForestTeal)
                                    if (!u.isActive) StatusPill("Nonaktif", StatusDangerBg, StatusDanger)
                                    if (u.isLocked) StatusPill("Terkunci", StatusWarnBg, StatusWarn)
                                    if (u.twoFactor.enabled) StatusPill("2FA", SapphireTint, SapphireBlue)
                                }
                                Text(u.email, fontSize = 12.5.sp, color = InkSecondary)
                                Text("${u.phone.ifBlank { "-" }} · ${u.points} poin", fontSize = 11.5.sp, color = InkMuted)
                            }
                            if (manageable) {
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                    FilledTonalButton(
                                        onClick = {
                                            editing = u
                                            editName = u.name
                                            editEmail = u.email
                                            editPhone = u.phone
                                            editRole = u.role
                                            editPoints = u.points.toString()
                                            editPassword = ""
                                            editReset2Fa = false
                                        },
                                        shape = RoundedCornerShape(99.dp),
                                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                                    ) {
                                        Icon(Icons.Default.Edit, null, modifier = Modifier.size(14.dp))
                                        Spacer(Modifier.width(4.dp))
                                        Text("Edit / Sandi", fontSize = 11.5.sp, fontWeight = FontWeight.Bold)
                                    }
                                    if (u.isLocked) {
                                        Button(
                                            onClick = { onUnlockUser(u.id) },
                                            shape = RoundedCornerShape(99.dp),
                                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                                        ) { Text("Buka", fontSize = 11.5.sp) }
                                    }
                                    if (!isSelf) {
                                        OutlinedButton(
                                            onClick = { onToggleActive(u) },
                                            shape = RoundedCornerShape(99.dp),
                                            contentPadding = PaddingValues(horizontal = 11.dp, vertical = 6.dp)
                                        ) { Text(if (u.isActive) "Nonaktif" else "Aktifkan", fontSize = 11.5.sp) }
                                        IconButton(onClick = { deletingTarget = u }, modifier = Modifier.size(34.dp)) {
                                            Icon(Icons.Default.Delete, "Hapus Akun", tint = StatusDanger, modifier = Modifier.size(18.dp))
                                        }
                                    }
                                }
                            } else {
                                Text("Dilindungi khusus untuk Superadmin", fontSize = 11.5.sp, color = InkMuted)
                            }
                        }
                    }
                }
            }
        }
    }

    if (open) {
        PremiumBottomSheet(onDismissRequest = { open = false }) {
            SecurityHeroBanner(
                icon = Icons.Default.Group,
                title = "Tambah Akun Baru",
                subtitle = if (isSuperadmin) "Hak Superadmin: buat akun Member, Kurir, Staf, Admin, atau Superadmin" else "Buat akun Member, Staf kasir, atau Kurir jemput-antar",
                tone = HeroTone.SAPPHIRE
            )
            OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Nama") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = email, onValueChange = { email = it }, label = { Text("Email") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = phone, onValueChange = { phone = it }, label = { Text("No. HP") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            ModernPasswordField(label = "Kata Sandi (min 8, A-Z, a-z, 0-9)", value = password, onValueChange = { password = it })
            LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                items(allowedRoles) { r ->
                    FilterChip(selected = role == r, onClick = { role = r }, label = { Text(r.uppercase(), fontSize = 11.5.sp) })
                }
            }
            SpringPrimaryButton(
                text = "Buat Akun",
                onClick = {
                    onCreateUser(CreateUserRequest(name.trim(), email.trim(), phone.trim(), password, role)) {
                        open = false; name = ""; email = ""; phone = ""; password = ""
                    }
                },
                enabled = name.isNotBlank() && email.isNotBlank() && password.length >= 8
            )
        }
    }

    editing?.let { target ->
        PremiumBottomSheet(onDismissRequest = { editing = null }) {
            SecurityHeroBanner(
                icon = Icons.Default.AdminPanelSettings,
                title = "Edit · ${target.name}",
                subtitle = "Ubah data akun, peran, atau reset kata sandi jika lupa",
                tone = HeroTone.EMERALD
            )
            OutlinedTextField(value = editName, onValueChange = { editName = it }, label = { Text("Nama Lengkap") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = editEmail, onValueChange = { editEmail = it }, label = { Text("Email") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = editPhone, onValueChange = { editPhone = it }, label = { Text("No. HP") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            if (isSuperadmin) {
                OutlinedTextField(
                    value = editPoints,
                    onValueChange = { editPoints = it.filter { ch -> ch.isDigit() } },
                    label = { Text("Saldo Poin") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    shape = RoundedCornerShape(16.dp),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
            }
            if (!(target.id == currentUserId && isSuperadmin)) {
                Text("Peran Akun", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = InkSecondary)
                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(allowedRoles) { r ->
                        FilterChip(selected = editRole == r, onClick = { editRole = r }, label = { Text(r.uppercase(), fontSize = 11.5.sp) })
                    }
                }
            }
            ModernPasswordField(
                label = "Reset Kata Sandi Baru (opsional)",
                value = editPassword,
                onValueChange = { editPassword = it }
            )
            Text(
                "Kosongkan jika tidak ingin ganti sandi. Jika diisi, sesi lama langsung keluar & akun terbuka.",
                fontSize = 11.5.sp,
                color = InkMuted
            )
            if (isSuperadmin && target.twoFactor.enabled) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(StatusWarnBg)
                        .clickable { editReset2Fa = !editReset2Fa }
                        .padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Checkbox(checked = editReset2Fa, onCheckedChange = { editReset2Fa = it })
                    Text("Nonaktifkan / Reset 2FA akun ini", fontSize = 12.5.sp, fontWeight = FontWeight.Bold, color = StatusWarn)
                }
            }
            SpringPrimaryButton(
                text = "Simpan Perubahan",
                onClick = {
                    val req = UpdateManagedUserRequest(
                        name = editName.trim(),
                        email = editEmail.trim().lowercase(),
                        phone = editPhone.trim(),
                        role = editRole,
                        points = if (isSuperadmin) editPoints.toIntOrNull() else null,
                        password = editPassword.trim().ifBlank { null },
                        resetTwoFactor = if (isSuperadmin && editReset2Fa) true else null
                    )
                    onUpdateUser(target.id, req) { editing = null }
                },
                enabled = editName.isNotBlank() && editEmail.isNotBlank() && (editPassword.isBlank() || editPassword.length >= 8)
            )
        }
    }

    deletingTarget?.let { target ->
        PremiumBottomSheet(onDismissRequest = { deletingTarget = null }) {
            SecurityHeroBanner(
                icon = Icons.Default.Warning,
                title = "Hapus Akun ${target.name}?",
                subtitle = "${target.email} (${target.role.uppercase()}) akan dihapus permanen dan tidak bisa dikembalikan.",
                tone = HeroTone.DANGER
            )
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                OutlinedButton(
                    onClick = { deletingTarget = null },
                    shape = RoundedCornerShape(99.dp),
                    modifier = Modifier.weight(1f)
                ) { Text("Batal") }
                Button(
                    onClick = {
                        onDeleteUser(target.id)
                        deletingTarget = null
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = StatusDanger),
                    shape = RoundedCornerShape(99.dp),
                    modifier = Modifier.weight(1f)
                ) { Text("Ya, Hapus", fontWeight = FontWeight.Bold) }
            }
        }
    }
}

/* ==========================================================================
   7. REVIEWS & OUTLET REPLIES
   ========================================================================== */
@Composable
fun ReviewsAdminScreen(
    state: UiState,
    onBack: () -> Unit,
    onReply: (String, String, () -> Unit) -> Unit,
    onDelete: (String) -> Unit
) {
    val isAdmin = state.user?.role == "admin" || state.user?.role == "superadmin"
    var target by remember { mutableStateOf<ReviewDto?>(null) }
    var replyText by remember { mutableStateOf("") }

    AmbientMeshContainer {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item { SubPageTopBar("Ulasan & Balasan", onBack) }
            itemsIndexed(state.reviews, key = { _, r -> r.id }) { idx, r ->
                MotionReveal(index = idx.coerceAtMost(5), delayStepMs = 35, modifier = Modifier.animateItem()) {
                BouncyGlowCard(cornerRadius = 20.dp) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                            repeat(r.rating) { Icon(Icons.Default.Star, null, tint = Color(0xFFD99B26), modifier = Modifier.size(16.dp)) }
                        }
                        Text("“${r.comment}”", fontSize = 14.sp)
                        Text("${r.customerName} · ${r.serviceSummary}", fontSize = 12.sp, color = InkMuted, fontWeight = FontWeight.SemiBold)
                        if (!r.adminReply.isNullOrBlank()) {
                            Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(ForestTealTint).padding(10.dp)) {
                                Text("Balasan Outlet:", fontWeight = FontWeight.ExtraBold, fontSize = 11.sp, color = ForestTeal)
                                Text(r.adminReply, fontSize = 12.5.sp)
                            }
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            FilledTonalButton(
                                onClick = {
                                    target = r
                                    replyText = r.adminReply ?: "Terima kasih banyak telah mempercayakan cucian Anda kepada LaundryKu!"
                                },
                                shape = RoundedCornerShape(99.dp)
                            ) { Text(if (r.adminReply.isNullOrBlank()) "Balas" else "Ubah Balasan", fontSize = 12.sp) }
                            if (isAdmin) {
                                IconButton(onClick = { onDelete(r.id) }) { Icon(Icons.Default.Delete, "Hapus", tint = StatusDanger) }
                            }
                        }
                    }
                }
                }
            }
        }
    }

    target?.let { rev ->
        PremiumBottomSheet(onDismissRequest = { target = null }) {
            SecurityHeroBanner(
                icon = Icons.Default.Star,
                title = "Balas Ulasan ${rev.customerName}",
                subtitle = "Balasan resmi tampil di halaman utama & testimoni pelanggan",
                tone = HeroTone.EMERALD
            )
            OutlinedTextField(value = replyText, onValueChange = { replyText = it }, label = { Text("Balasan Resmi Outlet") }, shape = RoundedCornerShape(16.dp), minLines = 3, modifier = Modifier.fillMaxWidth())
            SpringPrimaryButton(
                text = "Publikasikan Balasan",
                onClick = { onReply(rev.id, replyText) { target = null } },
                enabled = replyText.isNotBlank()
            )
        }
    }
}

/* ==========================================================================
   8. ACTIVITY LOGS (AUDIT TRAIL)
   ========================================================================== */
@Composable
fun ActivityLogsAdminScreen(state: UiState, onBack: () -> Unit) {
    AmbientMeshContainer {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            item { SubPageTopBar("Riwayat Aktivitas Outlet", onBack) }
            itemsIndexed(state.activityLogs) { idx, l ->
                MotionReveal(index = idx.coerceAtMost(6), delayStepMs = 30) {
                BouncyGlowCard(cornerRadius = 16.dp) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(l.summary, fontWeight = FontWeight.Bold, fontSize = 13.5.sp)
                        Text("${l.actorName} (${l.actorRole})", fontSize = 12.sp, color = InkMuted)
                    }
                }
                }
            }
        }
    }
}
