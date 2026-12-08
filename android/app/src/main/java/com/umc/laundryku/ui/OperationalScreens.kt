package com.umc.laundryku.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Chat
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.umc.laundryku.data.*
import com.umc.laundryku.ui.theme.*

/* ==========================================================================
   1. COURIER TASKS SCREEN
   ========================================================================== */
@Composable
fun CourierTasksScreen(
    state: UiState,
    onRefresh: () -> Unit,
    onUpdateStatus: (String, String, Double?) -> Unit,
    onConfirmCash: (String) -> Unit,
    onReleaseTask: (String, String) -> Unit = { _, _ -> },
    onToggleAvailable: (Boolean) -> Unit = {},
    onSettleCod: () -> Unit = {}
) {
    val isOnline = state.user?.courierAvailable != false
    val isAdminOrStaf = state.user?.role in listOf("admin", "superadmin", "staf")
    var releaseTarget by remember { mutableStateOf<OrderDto?>(null) }
    var releaseReason by remember { mutableStateOf("Pelanggan belum dapat dihubungi") }

    AmbientMeshContainer {
        PullRefreshContainer(isSyncing = state.isSyncing, onRefresh = onRefresh) {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(18.dp, 18.dp, 18.dp, 100.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    Column(Modifier.fillMaxWidth()) {
                        Text("Tugas Kurir", fontSize = 24.sp, fontWeight = FontWeight.ExtraBold)
                        Text("Jemput, serahkan ke outlet, antar & terima COD", fontSize = 12.5.sp, color = InkSecondary)
                    }
                }
            if (state.user?.role == "kurir") {
                item {
                    BouncyGlowCard(cornerRadius = 18.dp) {
                        Row(
                            Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Text(if (isOnline) "Status: Aktif Menerima Tugas" else "Status: Sedang Istirahat", fontWeight = FontWeight.ExtraBold, fontSize = 14.sp, color = if (isOnline) ForestTeal else InkMuted)
                                Text("Atur ketersediaan antar-jemput Anda", fontSize = 12.sp, color = InkSecondary)
                            }
                            Switch(checked = isOnline, onCheckedChange = onToggleAvailable)
                        }
                    }
                }
            }
            state.codSummary?.let { cod ->
                item {
                    BouncyGlowCard(cornerRadius = 18.dp, containerColor = ForestTealTint) {
                        Column(Modifier.fillMaxWidth().padding(15.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text("REKAP TUNAI COD (${cod.unsettledCount} BELUM DISETOR)", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = ForestTeal)
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("Di Tangan: ${formatRupiah(cod.unsettledAmount)}", fontWeight = FontWeight.ExtraBold, fontSize = 13.5.sp)
                                Text("Disetor: ${formatRupiah(cod.settledAmount)}", fontWeight = FontWeight.SemiBold, fontSize = 13.sp, color = InkSecondary)
                            }
                            if (isAdminOrStaf && cod.unsettledCount > 0) {
                                Button(onClick = onSettleCod, shape = RoundedCornerShape(99.dp)) { Text("Catat Setoran Diterima") }
                            }
                        }
                    }
                }
            }
            itemsIndexed(state.orders, key = { _, o -> o.id }) { idx, o ->
                MotionReveal(index = idx.coerceAtMost(5), delayStepMs = 40, modifier = Modifier.animateItem()) {
                BouncyGlowCard(cornerRadius = 20.dp) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(o.ticketCode, fontWeight = FontWeight.ExtraBold)
                            Text(formatRupiah(if (o.grandTotal > 0) o.grandTotal else o.totalAmount), fontWeight = FontWeight.ExtraBold, color = ForestTeal)
                        }
                        Text("${o.customerName} · ${o.customerPhone}", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        val shownAddress = if (o.status == "siap_antar" || o.status == "diantar_kurir") {
                            o.deliveryAddress.ifBlank { o.pickupAddress }.ifBlank { "Outlet LaundryKu" }
                        } else {
                            o.pickupAddress.ifBlank { o.deliveryAddress }.ifBlank { "Outlet LaundryKu" }
                        }
                        Text(shownAddress, fontSize = 12.5.sp, color = InkSecondary)
                        if (o.pickupLat != null && o.pickupLng != null) {
                            Text("GPS: ${o.pickupLat}, ${o.pickupLng} (${haversineKmFromOutlet(o.pickupLat, o.pickupLng)} km)", fontSize = 11.5.sp, color = ForestTeal, fontWeight = FontWeight.Bold)
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            StatusPill(statusLabel(o.status), ForestTealTint, ForestTeal)
                            StatusPill(
                                paymentStatusLabel(o.paymentStatus),
                                if (o.paymentStatus == "lunas") StatusSuccessBg else StatusWarnBg,
                                if (o.paymentStatus == "lunas") StatusSuccess else StatusWarn
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            when (o.status) {
                                "menunggu_jemput" -> Button(onClick = { onUpdateStatus(o.id, "dijemput_kurir", null) }, shape = RoundedCornerShape(99.dp)) { Text("Ambil & Jemput") }
                                "dijemput_kurir" -> {
                                    Button(onClick = { onUpdateStatus(o.id, "antrean_cuci", null) }, shape = RoundedCornerShape(99.dp)) { Text("Tiba di Outlet") }
                                    OutlinedButton(onClick = { releaseTarget = o }, shape = RoundedCornerShape(99.dp)) { Text("Lepas") }
                                }
                                "siap_antar" -> Button(onClick = { onUpdateStatus(o.id, "diantar_kurir", null) }, shape = RoundedCornerShape(99.dp)) { Text("Mulai Antar") }
                                "diantar_kurir" -> {
                                    if (o.paymentStatus != "lunas") {
                                        Button(
                                            onClick = { onConfirmCash(o.id) },
                                            colors = ButtonDefaults.buttonColors(containerColor = Terracotta),
                                            shape = RoundedCornerShape(99.dp)
                                        ) { Text("Terima COD") }
                                    }
                                    Button(
                                        onClick = { onUpdateStatus(o.id, "selesai", null) },
                                        enabled = o.paymentStatus == "lunas",
                                        shape = RoundedCornerShape(99.dp)
                                    ) { Text("Selesai") }
                                    OutlinedButton(onClick = { releaseTarget = o }, shape = RoundedCornerShape(99.dp)) { Text("Lepas") }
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

    releaseTarget?.let { target ->
        PremiumBottomSheet(onDismissRequest = { releaseTarget = null }) {
            SecurityHeroBanner(
                icon = Icons.Default.LocalShipping,
                title = "Lepas Tugas ${target.ticketCode}",
                subtitle = "Kembalikan pesanan ini ke antrean kurir lain dengan alasan kendala",
                tone = HeroTone.AMBER
            )
            OutlinedTextField(
                value = releaseReason,
                onValueChange = { releaseReason = it },
                label = { Text("Alasan kendala di lapangan") },
                shape = RoundedCornerShape(16.dp),
                minLines = 2,
                modifier = Modifier.fillMaxWidth()
            )
            Button(
                onClick = { onReleaseTask(target.id, releaseReason); releaseTarget = null },
                shape = RoundedCornerShape(99.dp),
                modifier = Modifier.fillMaxWidth().height(50.dp)
            ) {
                Text("Kembalikan ke Antrean", fontWeight = FontWeight.ExtraBold)
            }
        }
    }
}

/* ==========================================================================
   2. ORDERS QUEUE & KANBAN STAGE BOARD + WALK-IN POS KASIR
   ========================================================================== */
@Composable
fun OrdersQueueScreen(
    state: UiState,
    initialStage: String? = null,
    onStageConsumed: () -> Unit = {},
    onRefresh: () -> Unit,
    onUpdateStatus: (String, String, Double?) -> Unit,
    onConfirmCash: (String) -> Unit,
    onDeleteOrder: (String) -> Unit,
    onCreateWalkIn: (String, String, String, Double, String, () -> Unit) -> Unit
) {
    val isAdmin = state.user?.role == "admin" || state.user?.role == "superadmin"
    var selectedStage by remember { mutableStateOf(initialStage ?: "all") }
    LaunchedEffect(initialStage) {
        if (!initialStage.isNullOrBlank()) {
            selectedStage = initialStage
            onStageConsumed()
        }
    }
    var searchCode by remember { mutableStateOf("") }
    var qrLookupOpen by remember { mutableStateOf(false) }
    var labelOrder by remember { mutableStateOf<OrderDto?>(null) }
    var walkInOpen by remember { mutableStateOf(false) }
    var guestName by remember { mutableStateOf("") }
    var guestPhone by remember { mutableStateOf("") }
    var selectedSvcId by remember(state.services) { mutableStateOf(state.services.firstOrNull()?.id ?: "") }
    var qtyText by remember { mutableStateOf("2") }
    var walkInNote by remember { mutableStateOf("") }
    val weightInputs = remember { mutableStateMapOf<String, String>() }

    val stages = listOf(
        Triple("all", "Semua", emptyList<String>()),
        Triple("jemput", "Jemput", listOf("menunggu_jemput", "dijemput_kurir")),
        Triple("antrean", "Antrean", listOf("antrean_cuci")),
        Triple("dicuci", "Dicuci", listOf("sedang_dicuci")),
        Triple("setrika", "Setrika", listOf("setrika_packing")),
        Triple("antar", "Siap/Antar", listOf("siap_antar", "diantar_kurir")),
        Triple("selesai", "Selesai", listOf("selesai"))
    )

    val visibleOrders = remember(state.orders, selectedStage, searchCode) {
        val match = stages.find { it.first == selectedStage }?.third.orEmpty()
        val byStage = if (match.isEmpty()) state.orders else state.orders.filter { it.status in match }
        val q = searchCode.trim().removePrefix("LAUNDRYKU:").trim()
        if (q.isBlank()) byStage
        else byStage.filter {
            it.ticketCode.contains(q, ignoreCase = true) ||
                it.customerName.contains(q, ignoreCase = true) ||
                it.customerPhone.contains(q, ignoreCase = true)
        }
    }

    AmbientMeshContainer {
        Box(Modifier.fillMaxSize()) {
            PullRefreshContainer(isSyncing = state.isSyncing, onRefresh = onRefresh) {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(18.dp, 18.dp, 18.dp, 90.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) {
                                Text("Antrean Cucian (${visibleOrders.size})", fontSize = 23.sp, fontWeight = FontWeight.ExtraBold)
                                Text("Kelola tahapan cucian, timbang aktual & kasir outlet", fontSize = 12.5.sp, color = InkSecondary)
                            }
                            IconButton(onClick = { qrLookupOpen = true }, modifier = Modifier.clip(CircleShape).background(PureWhite)) {
                                Icon(Icons.Default.QrCodeScanner, "Cari QR Tiket", tint = ForestTeal)
                            }
                        }
                    }

                // Swipeable Kanban Stage Pills with live order counts
                item {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(stages) { (key, lbl, statuses) ->
                            val count = if (statuses.isEmpty()) state.orders.size else state.orders.count { it.status in statuses }
                            FilterChip(
                                selected = selectedStage == key,
                                onClick = { selectedStage = key },
                                label = { Text("$lbl ($count)", fontWeight = FontWeight.Bold, fontSize = 12.sp) }
                            )
                        }
                    }
                }

                itemsIndexed(visibleOrders, key = { _, o -> o.id }) { idx, o ->
                    val nextPair = when (o.status) {
                        "menunggu_jemput" -> "antrean_cuci" to "Terima Outlet"
                        "antrean_cuci" -> "sedang_dicuci" to "Mulai Cuci"
                        "sedang_dicuci" -> "setrika_packing" to "Setrika"
                        "setrika_packing" -> "siap_antar" to "Siap Antar"
                        "siap_antar" -> if (isAdmin || o.deliveryType == "self_pickup") ("selesai" to "Selesai") else null
                        else -> null
                    }

                    MotionReveal(index = idx.coerceAtMost(5), delayStepMs = 35, modifier = Modifier.animateItem()) {
                    BouncyGlowCard(cornerRadius = 20.dp) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Text(o.ticketCode, fontWeight = FontWeight.ExtraBold)
                                    if (o.isWalkIn) StatusPill("Kasir Outlet", SoftTray, InkSecondary)
                                }
                                Text(formatRupiah(if (o.grandTotal > 0) o.grandTotal else o.totalAmount), fontWeight = FontWeight.ExtraBold, color = ForestTeal)
                            }
                            Text("${o.customerName} · ${o.customerPhone}", fontSize = 13.5.sp, fontWeight = FontWeight.SemiBold)
                            Text(o.items.joinToString(" · ") { "${it.serviceName} ×${if (it.qty % 1.0 == 0.0) it.qty.toInt() else it.qty} ${it.unit}" }, fontSize = 12.5.sp, color = InkSecondary)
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
                            if (o.status == "antrean_cuci") {
                                OutlinedTextField(
                                    value = weightInputs[o.id] ?: "",
                                    onValueChange = { weightInputs[o.id] = it },
                                    label = { Text("Berat Aktual Timbang (kg, opsional)") },
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                                    singleLine = true,
                                    shape = RoundedCornerShape(14.dp),
                                    modifier = Modifier.fillMaxWidth()
                                )
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                if (o.paymentStatus != "lunas" && o.status != "dibatalkan") {
                                    Button(
                                        onClick = { onConfirmCash(o.id) },
                                        colors = ButtonDefaults.buttonColors(containerColor = Terracotta),
                                        shape = RoundedCornerShape(99.dp)
                                    ) { Text("Lunas COD", fontSize = 12.sp, fontWeight = FontWeight.Bold) }
                                }
                                nextPair?.let { (st, lbl) ->
                                    Button(
                                        onClick = { onUpdateStatus(o.id, st, weightInputs[o.id]?.toDoubleOrNull()) },
                                        shape = RoundedCornerShape(99.dp)
                                    ) { Text(lbl, fontSize = 12.sp, fontWeight = FontWeight.Bold) }
                                }
                                IconButton(onClick = { labelOrder = o }) {
                                    Icon(Icons.Default.QrCode2, "Label Kantong", tint = ForestTeal)
                                }
                                if (isAdmin) {
                                    Spacer(Modifier.weight(1f))
                                    IconButton(onClick = { onDeleteOrder(o.id) }) {
                                        Icon(Icons.Default.Delete, "Hapus", tint = StatusDanger)
                                    }
                                }
                            }
                        }
                    }
                    }
                }
            }
            }

            ExtendedFloatingActionButton(
                onClick = { walkInOpen = true },
                containerColor = ForestTeal,
                contentColor = PureWhite,
                icon = { Icon(Icons.Default.PointOfSale, null) },
                text = { Text("Kasir Outlet", fontWeight = FontWeight.Bold) },
                modifier = Modifier.align(Alignment.BottomEnd).padding(start = 18.dp, end = 18.dp, bottom = 96.dp)
            )
        }
    }

    if (qrLookupOpen) {
        PremiumBottomSheet(onDismissRequest = { qrLookupOpen = false }) {
            SecurityHeroBanner(
                icon = Icons.Default.QrCodeScanner,
                title = "Cari / Pindai Kode Tiket",
                subtitle = "Filter antrean cepat berdasarkan kode resi, nama, atau nomor HP",
                tone = HeroTone.EMERALD
            )
            OutlinedTextField(
                value = searchCode,
                onValueChange = { searchCode = it },
                label = { Text("Kode Resi / Nama Pelanggan") },
                placeholder = { Text("LDR-...") },
                shape = RoundedCornerShape(16.dp),
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedButton(
                    onClick = { searchCode = ""; qrLookupOpen = false },
                    shape = RoundedCornerShape(99.dp),
                    modifier = Modifier.weight(1f).height(48.dp)
                ) { Text("Reset", fontWeight = FontWeight.Bold) }
                Button(
                    onClick = { qrLookupOpen = false },
                    shape = RoundedCornerShape(99.dp),
                    modifier = Modifier.weight(1f).height(48.dp)
                ) { Text("Terapkan", fontWeight = FontWeight.ExtraBold) }
            }
        }
    }

    labelOrder?.let { lblOrd ->
        PremiumBottomSheet(onDismissRequest = { labelOrder = null }) {
            SecurityHeroBanner(
                icon = Icons.Default.QrCode2,
                title = "Label Kantong Cucian",
                subtitle = "Tempel atau pindai QR tiket saat proses cuci & serah terima",
                tone = HeroTone.SAPPHIRE
            )
            Column(
                modifier = Modifier.fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                QrTicketImage(content = "LAUNDRYKU:${lblOrd.ticketCode}", size = 152.dp)
                Text(lblOrd.ticketCode, fontWeight = FontWeight.ExtraBold, fontSize = 19.sp)
                Text("${lblOrd.customerName} · ${lblOrd.customerPhone}", fontWeight = FontWeight.Bold, fontSize = 13.5.sp)
                Text(lblOrd.items.joinToString(", ") { "${it.serviceName} (${it.qty} ${it.unit})" }, fontSize = 12.5.sp, color = InkSecondary)
                lblOrd.actualWeightKg?.let { Text("Berat Aktual: $it kg", fontWeight = FontWeight.Bold, color = ForestTeal) }
            }
            Button(
                onClick = { labelOrder = null },
                shape = RoundedCornerShape(99.dp),
                modifier = Modifier.fillMaxWidth().height(48.dp)
            ) { Text("Tutup Label", fontWeight = FontWeight.ExtraBold) }
        }
    }

    if (walkInOpen) {
        PremiumBottomSheet(onDismissRequest = { walkInOpen = false }) {
            SecurityHeroBanner(
                icon = Icons.Default.PointOfSale,
                title = "Terima Cucian Langsung",
                subtitle = "Input cepat pesanan pelanggan walk-in di kasir outlet",
                tone = HeroTone.EMERALD
            )
            OutlinedTextField(value = guestName, onValueChange = { guestName = it }, label = { Text("Nama Pelanggan Tamu") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = guestPhone, onValueChange = { guestPhone = it }, label = { Text("No. WhatsApp / HP") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone), shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            Text("Pilih Layanan:", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = InkMuted)
            LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                items(state.services) { svc ->
                    FilterChip(selected = selectedSvcId == svc.id, onClick = { selectedSvcId = svc.id }, label = { Text(svc.name, fontSize = 11.5.sp) })
                }
            }
            OutlinedTextField(value = qtyText, onValueChange = { qtyText = it }, label = { Text("Jumlah (kg / pcs)") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = walkInNote, onValueChange = { walkInNote = it }, label = { Text("Catatan (Opsional)") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            Button(
                onClick = {
                    onCreateWalkIn(guestName, guestPhone, selectedSvcId, qtyText.toDoubleOrNull() ?: 2.0, walkInNote) {
                        walkInOpen = false; guestName = ""; guestPhone = ""; qtyText = "2"; walkInNote = ""
                    }
                },
                enabled = guestName.isNotBlank() && guestPhone.isNotBlank() && selectedSvcId.isNotBlank(),
                shape = RoundedCornerShape(99.dp),
                modifier = Modifier.fillMaxWidth().height(50.dp)
            ) { Text("Simpan Pesanan Kasir", fontWeight = FontWeight.ExtraBold) }
        }
    }
}

/* ==========================================================================
   3. MANAGE SERVICES CRUD SCREEN (With HD Service Photos)
   ========================================================================== */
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

    AmbientMeshContainer {
        Box(Modifier.fillMaxSize()) {
            PullRefreshContainer(isSyncing = state.isSyncing, onRefresh = onRefresh) {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(18.dp, 18.dp, 18.dp, 88.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        Column(Modifier.fillMaxWidth()) {
                            Text("Daftar Layanan", fontSize = 23.sp, fontWeight = FontWeight.ExtraBold)
                            Text("Atur paket, estimasi pengerjaan & harga outlet", fontSize = 12.5.sp, color = InkSecondary)
                        }
                    }
                itemsIndexed(state.services, key = { _, svc -> svc.id }) { idx, svc ->
                    MotionReveal(index = idx.coerceAtMost(5), delayStepMs = 40, modifier = Modifier.animateItem()) {
                    BouncyGlowCard(cornerRadius = 20.dp) {
                        Row(Modifier.fillMaxWidth().padding(14.dp), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                            Image(
                                painter = painterResource(servicePhotoDrawable(svc.imageKey, svc.category)),
                                contentDescription = svc.name,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.size(58.dp).clip(RoundedCornerShape(14.dp))
                            )
                            Column(Modifier.weight(1f)) {
                                Text(svc.name, fontWeight = FontWeight.ExtraBold, fontSize = 14.5.sp)
                                Text("${formatRupiah(svc.price)} / ${svc.unit} · ${svc.etaHours} jam", color = ForestTeal, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                if (svc.description.isNotBlank()) {
                                    Text(svc.description, fontSize = 11.5.sp, color = InkMuted, maxLines = 2)
                                }
                            }
                            Row {
                                IconButton(onClick = { openModal(svc) }) { Icon(Icons.Default.Edit, "Ubah", tint = ForestTeal) }
                                if (state.user?.role in listOf("admin", "superadmin")) {
                                    IconButton(onClick = { onDeleteService(svc.id) }) { Icon(Icons.Default.Delete, "Hapus", tint = StatusDanger) }
                                }
                            }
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
    }

    if (showDialog) {
        PremiumBottomSheet(onDismissRequest = { showDialog = false }) {
            SecurityHeroBanner(
                icon = Icons.Default.LocalLaundryService,
                title = if (editing == null) "Tambah Layanan Baru" else "Ubah Layanan",
                subtitle = "Perbarui nama paket, tarif per satuan, dan estimasi pengerjaan",
                tone = HeroTone.EMERALD
            )
            OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Nama Layanan") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = price, onValueChange = { price = it.filter(Char::isDigit) }, label = { Text("Harga (Rp)") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = unit, onValueChange = { unit = it }, label = { Text("Satuan (kg / pcs / pasang)") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = etaHours, onValueChange = { etaHours = it.filter(Char::isDigit) }, label = { Text("Estimasi Jam") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = desc, onValueChange = { desc = it }, label = { Text("Deskripsi") }, shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth())
            Button(
                onClick = {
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
                },
                enabled = name.isNotBlank(),
                shape = RoundedCornerShape(99.dp),
                modifier = Modifier.fillMaxWidth().height(50.dp)
            ) { Text("Simpan Layanan", fontWeight = FontWeight.ExtraBold) }
        }
    }
}

/* ==========================================================================
   4. STATS & ENTERPRISE HUB SCREEN (100% Web Panel Parity Launcher!)
   ========================================================================== */
private data class ModuleTile(
    val key: String,
    val title: String,
    val subtitle: String,
    val icon: ImageVector,
    val tintBg: Color,
    val tintFg: Color
)

@Composable
fun StatsScreen(
    state: UiState,
    onRefresh: () -> Unit,
    onOpenModule: (String) -> Unit,
    onOpenQueue: (String?) -> Unit = {}
) {
    val stats = state.stats
    val isAdmin = state.user?.role == "admin" || state.user?.role == "superadmin"

    val modules = buildList {
        add(ModuleTile("inventory", "Stok Bahan Baku", if (state.lowStockCount > 0) "${state.lowStockCount} stok menipis!" else "${state.inventory.size} item aman", Icons.Default.Inventory, ForestTealTint, ForestTeal))
        add(ModuleTile("finance", "Keuangan & Laba", "Laba ${formatRupiah(state.financeSummary.netProfit)}", Icons.Default.AccountBalanceWallet, StatusSuccessBg, StatusSuccess))
        add(ModuleTile("complaints", "Komplain & Garansi", "${state.complaints.count { it.status != "selesai" }} tiket aktif", Icons.Default.VerifiedUser, StatusWarnBg, StatusWarn))
        add(ModuleTile("chat_inbox", "Chat Pelanggan", "${state.chatThreads.size} percakapan", Icons.AutoMirrored.Filled.Chat, Color(0xFFE7F0FD), SapphireBlue))
        add(ModuleTile("reviews", "Ulasan & Balasan", "${state.reviews.size} ulasan terbit", Icons.Default.Star, StatusWarnBg, Color(0xFFB4690E)))
        if (isAdmin) {
            add(ModuleTile("outlets", "Cabang Outlet", "${state.outlets.size} cabang aktif", Icons.Default.Store, ForestTealTint, ForestTeal))
            add(ModuleTile("vouchers", "Voucher Promo", "${state.vouchers.size} kode promo", Icons.Default.ConfirmationNumber, TerracottaTint, Terracotta))
            add(ModuleTile("users", "Akun & Peran", "${state.managedUsers.size} akun terdaftar", Icons.Default.Group, ForestTealTint, ForestTeal))
        }
        add(ModuleTile("logs", "Riwayat Aktivitas", "Catatan kegiatan outlet", Icons.Default.Security, SoftTray, InkPrimary))
    }

    AmbientMeshContainer {
        PullRefreshContainer(isSyncing = state.isSyncing, onRefresh = onRefresh) {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(18.dp, 18.dp, 18.dp, 100.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                item {
                    Column(Modifier.fillMaxWidth()) {
                        Text("Panel Operasional", fontSize = 25.sp, fontWeight = FontWeight.ExtraBold)
                        Text("Ringkasan pemasukan & operasional outlet", fontSize = 12.5.sp, color = InkSecondary)
                    }
                }

            if (stats != null) {
                item {
                    MotionReveal(index = 0) {
                        MetallicWalletPass(variant = PassVariant.EMERALD, onClick = { onOpenModule("finance") }) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("TOTAL OMZET LUNAS", fontSize = 11.sp, color = MintGlow, fontWeight = FontWeight.ExtraBold, letterSpacing = 0.6.sp)
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(99.dp))
                                        .clickable { onOpenModule("reviews") }
                                ) {
                                    StatusPill("★ ${stats.averageRating}", Color(0x2BFFFFFF), PureWhite)
                                }
                            }
                            Spacer(Modifier.height(6.dp))
                            Text(formatRupiah(stats.omzetLunas), fontSize = 31.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                            Spacer(Modifier.height(14.dp))
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                listOf(
                                    Triple("Selesai", "${stats.completedOrders}") { onOpenQueue("selesai") },
                                    Triple("Aktif", "${stats.activeOrders}") { onOpenQueue("all") },
                                    Triple("Member", "${stats.totalMembers}") {
                                        if (isAdmin) onOpenModule("users") else onOpenModule("reviews")
                                    }
                                ).forEach { (label, value, onTileClick) ->
                                    Column(
                                        modifier = Modifier
                                            .weight(1f)
                                            .clip(RoundedCornerShape(14.dp))
                                            .background(Color(0x24FFFFFF))
                                            .clickable { onTileClick() }
                                            .padding(horizontal = 10.dp, vertical = 8.dp),
                                        verticalArrangement = Arrangement.spacedBy(1.dp)
                                    ) {
                                        Text(value, fontSize = 15.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                                        Text(label, fontSize = 10.5.sp, fontWeight = FontWeight.SemiBold, color = Color(0xCCFFFFFF))
                                    }
                                }
                            }
                        }
                    }
                }

                item {
                    MotionReveal(index = 1) {
                        BouncyGlowCard(cornerRadius = 22.dp, onClick = { onOpenModule("finance") }) {
                            Column(Modifier.fillMaxWidth().padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text("Omzet 7 Hari Terakhir", fontWeight = FontWeight.ExtraBold, fontSize = 16.sp)
                                    StatusPill("Laporan", ForestTealTint, ForestTeal)
                                }
                                val maxVal = maxOf(1, stats.dailyRevenue.maxOfOrNull { it.omzet } ?: 1)
                                stats.dailyRevenue.forEach { d ->
                                    val ratio = (d.omzet.toFloat() / maxVal.toFloat()).coerceIn(0.06f, 1f)
                                    val isPeak = d.omzet == maxVal && maxVal > 1
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                        Text(d.label, modifier = Modifier.width(34.dp), fontWeight = FontWeight.Bold, fontSize = 12.sp)
                                        AnimatedProgressTrack(
                                            progress = ratio,
                                            modifier = Modifier.weight(1f),
                                            trackColor = SoftTray,
                                            fillColors = if (isPeak) listOf(ForestTealBright, ForestTeal) else listOf(Color(0xFF8CCAC0), Color(0xFF5FA89C)),
                                            height = 13.dp
                                        )
                                        Text(formatRupiah(d.omzet), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                    }
                                }
                            }
                        }
                    }
                }
            }

            item {
                Text("MODUL MANAJEMEN OUTLET LENGKAP", fontSize = 11.5.sp, fontWeight = FontWeight.ExtraBold, color = InkMuted)
            }

            // 2-column grid of Enterprise Modules with staggered reveal
            itemsIndexed(modules.chunked(2)) { rowIdx, row ->
                MotionReveal(index = (rowIdx + 2).coerceAtMost(6), delayStepMs = 45) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        row.forEach { m ->
                            BouncyGlowCard(
                                modifier = Modifier.weight(1f),
                                cornerRadius = 20.dp,
                                onClick = { onOpenModule(m.key) }
                            ) {
                                Column(Modifier.padding(15.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Box(
                                        modifier = Modifier.size(40.dp).clip(RoundedCornerShape(13.dp)).background(m.tintBg),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Icon(m.icon, null, tint = m.tintFg, modifier = Modifier.size(21.dp))
                                    }
                                    Text(m.title, fontWeight = FontWeight.ExtraBold, fontSize = 14.5.sp)
                                    Text(m.subtitle, fontSize = 12.sp, color = InkMuted, maxLines = 1)
                                }
                            }
                        }
                        if (row.size == 1) Spacer(Modifier.weight(1f))
                    }
                }
            }
            }
        }
    }
}
