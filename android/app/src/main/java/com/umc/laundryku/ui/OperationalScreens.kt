package com.umc.laundryku.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.umc.laundryku.data.*
import com.umc.laundryku.ui.theme.*

@Composable
fun CourierTasksScreen(
    state: UiState,
    onRefresh: () -> Unit,
    onUpdateStatus: (String, String) -> Unit,
    onConfirmCash: (String) -> Unit
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize().background(WarmAlabaster),
        contentPadding = PaddingValues(18.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Column {
                    Text("Tugas Kurir", fontSize = 22.sp, fontWeight = FontWeight.ExtraBold)
                    Text("Jemput, serahkan ke outlet, antar & terima COD", fontSize = 12.5.sp, color = InkSecondary)
                }
                IconButton(onClick = onRefresh) { Icon(Icons.Default.Refresh, null, tint = ForestTeal) }
            }
        }
        items(state.orders) { o ->
            Card(shape = RoundedCornerShape(18.dp), colors = CardDefaults.cardColors(containerColor = PureWhite)) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(o.ticketCode, fontWeight = FontWeight.ExtraBold)
                        Text(formatRupiah(if (o.grandTotal > 0) o.grandTotal else o.totalAmount), fontWeight = FontWeight.ExtraBold, color = ForestTeal)
                    }
                    Text("${o.customerName} · ${o.customerPhone}", fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                    val shownAddress = if (o.status == "siap_antar" || o.status == "diantar_kurir") {
                        o.deliveryAddress.ifBlank { o.pickupAddress }.ifBlank { "Outlet LaundryKu" }
                    } else {
                        o.pickupAddress.ifBlank { o.deliveryAddress }.ifBlank { "Outlet LaundryKu" }
                    }
                    Text(shownAddress, fontSize = 12.5.sp, color = InkSecondary)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        StatusPill(statusLabel(o.status), ForestTealTint, ForestTeal)
                        StatusPill(paymentStatusLabel(o.paymentStatus), if (o.paymentStatus == "lunas") StatusSuccessBg else StatusWarnBg, if (o.paymentStatus == "lunas") StatusSuccess else StatusWarn)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        when (o.status) {
                            "menunggu_jemput" -> Button(onClick = { onUpdateStatus(o.id, "dijemput_kurir") }, shape = RoundedCornerShape(99.dp)) { Text("Klaim & Jemput") }
                            "dijemput_kurir" -> Button(onClick = { onUpdateStatus(o.id, "antrean_cuci") }, shape = RoundedCornerShape(99.dp)) { Text("Tiba di Outlet") }
                            "siap_antar" -> Button(onClick = { onUpdateStatus(o.id, "diantar_kurir") }, shape = RoundedCornerShape(99.dp)) { Text("Mulai Antar") }
                            "diantar_kurir" -> {
                                if (o.paymentStatus != "lunas") {
                                    Button(
                                        onClick = { onConfirmCash(o.id) },
                                        colors = ButtonDefaults.buttonColors(containerColor = Terracotta),
                                        shape = RoundedCornerShape(99.dp)
                                    ) { Text("Terima COD Lunas") }
                                }
                                Button(
                                    onClick = { onUpdateStatus(o.id, "selesai") },
                                    enabled = o.paymentStatus == "lunas",
                                    shape = RoundedCornerShape(99.dp)
                                ) { Text("Selesai") }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun OrdersQueueScreen(
    state: UiState,
    onRefresh: () -> Unit,
    onUpdateStatus: (String, String) -> Unit,
    onConfirmCash: (String) -> Unit,
    onDeleteOrder: (String) -> Unit
) {
    val isAdmin = state.user?.role == "admin"

    LazyColumn(
        modifier = Modifier.fillMaxSize().background(WarmAlabaster),
        contentPadding = PaddingValues(18.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Column {
                    Text("Antrean Pesanan (${state.orders.size})", fontSize = 22.sp, fontWeight = FontWeight.ExtraBold)
                    Text("Proses cuci, konfirmasi tunai, sinkron ke Web", fontSize = 12.5.sp, color = InkSecondary)
                }
                IconButton(onClick = onRefresh) { Icon(Icons.Default.Refresh, null, tint = ForestTeal) }
            }
        }

        items(state.orders) { o ->
            val nextPair = when (o.status) {
                "menunggu_jemput" -> "antrean_cuci" to "Terima Outlet"
                "antrean_cuci" -> "sedang_dicuci" to "Mulai Cuci"
                "sedang_dicuci" -> "setrika_packing" to "Setrika"
                "setrika_packing" -> "siap_antar" to "Siap Antar"
                "siap_antar" -> if (isAdmin || o.deliveryType == "self_pickup") ("selesai" to "Selesai") else null
                else -> null
            }

            Card(shape = RoundedCornerShape(18.dp), colors = CardDefaults.cardColors(containerColor = PureWhite)) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(o.ticketCode, fontWeight = FontWeight.ExtraBold)
                        Text(formatRupiah(if (o.grandTotal > 0) o.grandTotal else o.totalAmount), fontWeight = FontWeight.ExtraBold, color = ForestTeal)
                    }
                    Text("${o.customerName} · ${o.customerPhone}", fontSize = 13.5.sp, color = InkSecondary)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        StatusPill(statusLabel(o.status), ForestTealTint, ForestTeal)
                        StatusPill(paymentStatusLabel(o.paymentStatus), if (o.paymentStatus == "lunas") StatusSuccessBg else StatusWarnBg, if (o.paymentStatus == "lunas") StatusSuccess else StatusWarn)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        if (o.paymentStatus != "lunas" && o.status != "dibatalkan") {
                            FilledTonalButton(onClick = { onConfirmCash(o.id) }, shape = RoundedCornerShape(99.dp)) {
                                Text("Lunas Tunai", fontSize = 12.sp)
                            }
                        }
                        nextPair?.let { (st, lbl) ->
                            Button(onClick = { onUpdateStatus(o.id, st) }, shape = RoundedCornerShape(99.dp)) {
                                Text(lbl, fontSize = 12.sp)
                            }
                        }
                        if (isAdmin) {
                            IconButton(onClick = { onDeleteOrder(o.id) }) {
                                Icon(Icons.Default.Delete, null, tint = StatusDanger)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun ManageServicesScreen(
    state: UiState,
    onRefresh: () -> Unit,
    onSaveService: (String?, ServicePayload, () -> Unit) -> Unit,
    onDeleteService: (String) -> Unit
) {
    var showDialog by remember { mutableStateOf(false) }
    var editing by remember { mutableStateOf<ServiceDto?>(null) }
    var name by remember { mutableStateOf("") }
    var price by remember { mutableStateOf("10000") }
    var unit by remember { mutableStateOf("kg") }
    var etaHours by remember { mutableStateOf("24") }
    var desc by remember { mutableStateOf("") }

    fun openModal(svc: ServiceDto?) {
        editing = svc
        name = svc?.name ?: ""
        price = (svc?.price ?: 12000).toString()
        unit = svc?.unit ?: "kg"
        etaHours = (svc?.etaHours ?: 24).toString()
        desc = svc?.description ?: ""
        showDialog = true
    }

    Box(Modifier.fillMaxSize().background(WarmAlabaster)) {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(18.dp, 18.dp, 18.dp, 88.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Column {
                        Text("Kelola Layanan (CRUD)", fontSize = 22.sp, fontWeight = FontWeight.ExtraBold)
                        Text("Tambah/ubah di Android langsung sinkron ke Web!", fontSize = 12.5.sp, color = InkSecondary)
                    }
                    IconButton(onClick = onRefresh) { Icon(Icons.Default.Refresh, null, tint = ForestTeal) }
                }
            }
            items(state.services) { svc ->
                Card(shape = RoundedCornerShape(18.dp), colors = CardDefaults.cardColors(containerColor = PureWhite)) {
                    Row(Modifier.fillMaxWidth().padding(16.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(svc.name, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                            Text("${formatRupiah(svc.price)} / ${svc.unit} · ${svc.etaHours} jam", color = ForestTeal, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                            if (svc.description.isNotBlank()) {
                                Text(svc.description, fontSize = 12.sp, color = InkMuted, maxLines = 2)
                            }
                        }
                        Row {
                            IconButton(onClick = { openModal(svc) }) { Icon(Icons.Default.Edit, "Ubah", tint = ForestTeal) }
                            if (state.user?.role == "admin") {
                                IconButton(onClick = { onDeleteService(svc.id) }) { Icon(Icons.Default.Delete, "Hapus", tint = StatusDanger) }
                            }
                        }
                    }
                }
            }
        }

        FloatingActionButton(
            onClick = { openModal(null) },
            containerColor = ForestTeal,
            contentColor = PureWhite,
            modifier = Modifier.align(Alignment.BottomEnd).padding(20.dp)
        ) {
            Icon(Icons.Default.Add, "Tambah Layanan")
        }
    }

    if (showDialog) {
        AlertDialog(
            onDismissRequest = { showDialog = false },
            title = { Text(if (editing == null) "Tambah Layanan Baru" else "Ubah Layanan") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Nama Layanan") }, singleLine = true)
                    OutlinedTextField(value = price, onValueChange = { price = it.filter(Char::isDigit) }, label = { Text("Harga (Rp)") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), singleLine = true)
                    OutlinedTextField(value = unit, onValueChange = { unit = it }, label = { Text("Satuan (kg / pcs / pasang)") }, singleLine = true)
                    OutlinedTextField(value = etaHours, onValueChange = { etaHours = it.filter(Char::isDigit) }, label = { Text("Estimasi Jam") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), singleLine = true)
                    OutlinedTextField(value = desc, onValueChange = { desc = it }, label = { Text("Deskripsi") })
                }
            },
            confirmButton = {
                Button(onClick = {
                    val payload = ServicePayload(
                        name = name.trim(),
                        category = editing?.category ?: "kiloan",
                        unit = unit.trim().ifBlank { "kg" },
                        price = price.toIntOrNull() ?: 10000,
                        etaHours = etaHours.toIntOrNull() ?: 24,
                        description = desc.trim(),
                        isPopular = editing?.isPopular ?: false,
                        isActive = editing?.isActive ?: true
                    )
                    onSaveService(editing?.id, payload) { showDialog = false }
                }) { Text("Simpan") }
            },
            dismissButton = {
                TextButton(onClick = { showDialog = false }) { Text("Batal") }
            }
        )
    }
}

@Composable
fun StatsScreen(state: UiState, onRefresh: () -> Unit) {
    val stats = state.stats
    LazyColumn(
        modifier = Modifier.fillMaxSize().background(WarmAlabaster),
        contentPadding = PaddingValues(18.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Ringkasan & Omzet", fontSize = 22.sp, fontWeight = FontWeight.ExtraBold)
                IconButton(onClick = onRefresh) { Icon(Icons.Default.Refresh, null, tint = ForestTeal) }
            }
        }
        if (stats != null) {
            item {
                Card(shape = RoundedCornerShape(22.dp), colors = CardDefaults.cardColors(containerColor = ForestTeal)) {
                    Column(Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text("TOTAL OMZET LUNAS", fontSize = 11.5.sp, color = Color(0xFFB7EAE0), fontWeight = FontWeight.Bold)
                        Text(formatRupiah(stats.omzetLunas), fontSize = 30.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                        Text("${stats.completedOrders} selesai · ${stats.activeOrders} aktif · ★ ${stats.averageRating}", fontSize = 13.sp, color = Color(0xFFDFF6F0))
                    }
                }
            }
            item {
                Card(shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = PureWhite)) {
                    Column(Modifier.fillMaxWidth().padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("Omzet 7 Hari Terakhir", fontWeight = FontWeight.Bold, fontSize = 16.sp)
                        val maxVal = maxOf(1, stats.dailyRevenue.maxOfOrNull { it.omzet } ?: 1)
                        stats.dailyRevenue.forEach { d ->
                            val ratio = (d.omzet.toFloat() / maxVal.toFloat()).coerceIn(0.05f, 1f)
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                Text(d.label, modifier = Modifier.width(34.dp), fontWeight = FontWeight.Bold, fontSize = 12.5.sp)
                                Box(Modifier.weight(1f).height(14.dp).clip(RoundedCornerShape(99.dp)).background(SoftTray)) {
                                    Box(Modifier.fillMaxWidth(ratio).fillMaxHeight().clip(RoundedCornerShape(99.dp)).background(ForestTeal))
                                }
                                Text(formatRupiah(d.omzet), fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }
                }
            }
        }
    }
}
