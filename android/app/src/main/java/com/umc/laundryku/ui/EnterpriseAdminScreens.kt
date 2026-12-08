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
            items(state.inventory) { item ->
                val isLow = item.stock <= item.minStock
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

    if (addOpen) {
        AlertDialog(
            onDismissRequest = { addOpen = false },
            title = { Text("Tambah Bahan Baku", fontWeight = FontWeight.ExtraBold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Nama Bahan") }, singleLine = true)
                    OutlinedTextField(value = unit, onValueChange = { unit = it }, label = { Text("Satuan (liter/kg/pack)") }, singleLine = true)
                    OutlinedTextField(value = stock, onValueChange = { stock = it }, label = { Text("Stok Awal") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true)
                    OutlinedTextField(value = minStock, onValueChange = { minStock = it }, label = { Text("Batas Minimal") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), singleLine = true)
                    OutlinedTextField(value = cost, onValueChange = { cost = it.filter(Char::isDigit) }, label = { Text("Harga Satuan (Rp)") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), singleLine = true)
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onCreate(InventoryPayload(name.trim(), "deterjen", stock.toDoubleOrNull() ?: 10.0, minStock.toDoubleOrNull() ?: 5.0, unit.trim().ifBlank { "liter" }, cost.toIntOrNull() ?: 0)) {
                            addOpen = false; name = ""
                        }
                    },
                    enabled = name.isNotBlank()
                ) { Text("Simpan") }
            },
            dismissButton = { TextButton(onClick = { addOpen = false }) { Text("Batal") } }
        )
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
            items(state.expenses) { e ->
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

    if (addOpen) {
        AlertDialog(
            onDismissRequest = { addOpen = false },
            title = { Text("Catat Pengeluaran Outlet", fontWeight = FontWeight.ExtraBold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Keterangan") }, singleLine = true)
                    OutlinedTextField(value = amount, onValueChange = { amount = it.filter(Char::isDigit) }, label = { Text("Nominal (Rp)") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), singleLine = true)
                    OutlinedTextField(value = note, onValueChange = { note = it }, label = { Text("Catatan (Opsional)") }, singleLine = true)
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onCreateExpense(ExpensePayload(title.trim(), "operasional", amount.toIntOrNull() ?: 0, note.trim())) {
                            addOpen = false; title = ""; amount = "50000"; note = ""
                        }
                    },
                    enabled = title.isNotBlank() && (amount.toIntOrNull() ?: 0) > 0
                ) { Text("Simpan") }
            },
            dismissButton = { TextButton(onClick = { addOpen = false }) { Text("Batal") } }
        )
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
            items(state.complaints) { c ->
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

    active?.let { target ->
        AlertDialog(
            onDismissRequest = { active = null },
            title = { Text("Selesaikan Komplain", fontWeight = FontWeight.ExtraBold) },
            text = {
                OutlinedTextField(value = resolution, onValueChange = { resolution = it }, label = { Text("Solusi untuk Pelanggan") }, minLines = 3)
            },
            confirmButton = {
                Button(onClick = { onResolve(target.id, "selesai", resolution) { active = null } }, enabled = resolution.isNotBlank()) {
                    Text("Simpan & Notifikasi")
                }
            },
            dismissButton = { TextButton(onClick = { active = null }) { Text("Batal") } }
        )
    }

    replyTarget?.let { target ->
        AlertDialog(
            onDismissRequest = { replyTarget = null },
            title = { Text("Balas Komplain ${target.customerName}", fontWeight = FontWeight.ExtraBold) },
            text = {
                OutlinedTextField(value = replyBody, onValueChange = { replyBody = it }, label = { Text("Pesan balasan") }, minLines = 2)
            },
            confirmButton = {
                Button(onClick = { onReply(target.id, replyBody) { replyTarget = null } }, enabled = replyBody.isNotBlank()) { Text("Kirim") }
            },
            dismissButton = { TextButton(onClick = { replyTarget = null }) { Text("Batal") } }
        )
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
            items(state.vouchers) { v ->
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

    if (open) {
        AlertDialog(
            onDismissRequest = { open = false },
            title = { Text("Buat Voucher Promo", fontWeight = FontWeight.ExtraBold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = code, onValueChange = { code = it.uppercase() }, label = { Text("Kode (misal PROMO15)") }, singleLine = true)
                    OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Judul Promo") }, singleLine = true)
                    OutlinedTextField(value = value, onValueChange = { value = it.filter(Char::isDigit) }, label = { Text("Diskon (%)") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), singleLine = true)
                    OutlinedTextField(value = minOrder, onValueChange = { minOrder = it.filter(Char::isDigit) }, label = { Text("Min. Transaksi (Rp)") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), singleLine = true)
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onCreate(VoucherPayload(code.trim(), title.trim(), "percent", value.toIntOrNull() ?: 15, minOrder.toIntOrNull() ?: 25000, 20000, 100)) {
                            open = false; code = ""; title = ""
                        }
                    },
                    enabled = code.isNotBlank() && title.isNotBlank()
                ) { Text("Simpan") }
            },
            dismissButton = { TextButton(onClick = { open = false }) { Text("Batal") } }
        )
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
    Column(Modifier.fillMaxSize().background(WarmAlabaster)) {
        Box(Modifier.fillMaxWidth().background(PureWhite).padding(14.dp)) {
            SubPageTopBar("Chat Pelanggan Outlet", onBack)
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
            modifier = Modifier.weight(1f).fillMaxWidth(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            items(state.outletChatMessages) { m ->
                val outletSide = m.senderRole != "member"
                Column(Modifier.fillMaxWidth(), horizontalAlignment = if (outletSide) Alignment.End else Alignment.Start) {
                    Box(
                        Modifier
                            .clip(RoundedCornerShape(16.dp))
                            .background(if (outletSide) ForestTeal else PureWhite)
                            .padding(horizontal = 14.dp, vertical = 10.dp)
                    ) {
                        Column {
                            Text(m.senderName, fontSize = 10.5.sp, fontWeight = FontWeight.Bold, color = if (outletSide) MintGlow else ForestTeal)
                            Text(m.body, color = if (outletSide) PureWhite else InkPrimary, fontSize = 14.sp)
                        }
                    }
                }
            }
        }
        Row(Modifier.fillMaxWidth().background(PureWhite).padding(12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(value = draft, onValueChange = { draft = it }, placeholder = { Text("Balas pesan pelanggan...") }, shape = RoundedCornerShape(99.dp), modifier = Modifier.weight(1f), singleLine = true)
            IconButton(
                onClick = { if (draft.isNotBlank()) { onSendReply(draft); draft = "" } },
                modifier = Modifier.clip(CircleShape).background(ForestTeal)
            ) { Icon(Icons.AutoMirrored.Filled.Send, null, tint = PureWhite) }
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
    onToggleActive: (UserDto) -> Unit,
    onUnlockUser: (String) -> Unit = {}
) {
    var open by remember { mutableStateOf(false) }
    var name by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var role by remember { mutableStateOf("staf") }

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
            items(state.managedUsers) { u ->
                BouncyGlowCard(cornerRadius = 18.dp) {
                    Row(Modifier.fillMaxWidth().padding(15.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                Text(u.name, fontWeight = FontWeight.ExtraBold, fontSize = 14.5.sp)
                                StatusPill(u.role.uppercase(), ForestTealTint, ForestTeal)
                                if (u.isLocked) StatusPill("Terkunci", StatusWarnBg, StatusWarn)
                            }
                            Text(u.email, fontSize = 12.5.sp, color = InkSecondary)
                            Text("${u.phone.ifBlank { "-" }} · ${u.points} poin", fontSize = 11.5.sp, color = InkMuted)
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            if (u.isLocked) {
                                Button(onClick = { onUnlockUser(u.id) }, shape = RoundedCornerShape(99.dp)) {
                                    Text("Buka", fontSize = 11.sp)
                                }
                            }
                            FilledTonalButton(onClick = { onToggleActive(u) }, shape = RoundedCornerShape(99.dp)) {
                                Text(if (u.isActive) "Aktif" else "Nonaktif", fontSize = 12.sp)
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
            title = { Text("Tambah Akun Petugas", fontWeight = FontWeight.ExtraBold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Nama") }, singleLine = true)
                    OutlinedTextField(value = email, onValueChange = { email = it }, label = { Text("Email") }, singleLine = true)
                    OutlinedTextField(value = phone, onValueChange = { phone = it }, label = { Text("No. HP") }, singleLine = true)
                    OutlinedTextField(value = password, onValueChange = { password = it }, label = { Text("Kata Sandi (min 8)") }, visualTransformation = PasswordVisualTransformation(), singleLine = true)
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf("staf", "kurir", "admin").forEach { r ->
                            FilterChip(selected = role == r, onClick = { role = r }, label = { Text(r.uppercase()) })
                        }
                    }
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onCreateUser(CreateUserRequest(name.trim(), email.trim(), phone.trim(), password, role)) {
                            open = false; name = ""; email = ""; phone = ""; password = ""
                        }
                    },
                    enabled = name.isNotBlank() && email.isNotBlank() && password.length >= 8
                ) { Text("Buat") }
            },
            dismissButton = { TextButton(onClick = { open = false }) { Text("Batal") } }
        )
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
            items(state.reviews) { r ->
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

    target?.let { rev ->
        AlertDialog(
            onDismissRequest = { target = null },
            title = { Text("Balas Ulasan ${rev.customerName}", fontWeight = FontWeight.ExtraBold) },
            text = { OutlinedTextField(value = replyText, onValueChange = { replyText = it }, label = { Text("Balasan Resmi Outlet") }, minLines = 3) },
            confirmButton = {
                Button(onClick = { onReply(rev.id, replyText) { target = null } }, enabled = replyText.isNotBlank()) { Text("Publikasikan") }
            },
            dismissButton = { TextButton(onClick = { target = null }) { Text("Batal") } }
        )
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
            items(state.activityLogs) { l ->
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
