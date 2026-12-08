package com.umc.laundryku.ui

import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.umc.laundryku.data.*
import com.umc.laundryku.ui.theme.*

/* ==========================================================================
   5. MEMBER CHAT SCREEN
   ========================================================================== */
@Composable
fun MemberChatScreen(state: UiState, onRefresh: () -> Unit, onSend: (String) -> Unit) {
    var draft by remember { mutableStateOf("") }
    val listState = rememberLazyListState()
    val quickReplies = remember {
        listOf(
            "Kapan kurir menjemput?",
            "Status cucian saya bagaimana?",
            "Minta pewangi Sakura ya",
            "Bisa diproses Express 6 jam?"
        )
    }

    LaunchedEffect(state.chatMessages.size) {
        if (state.chatMessages.isNotEmpty()) {
            listState.animateScrollToItem(state.chatMessages.size)
        }
    }

    AmbientMeshContainer {
        Column(Modifier.fillMaxSize().imePadding()) {
            // Blended Clean Header (zero harsh drop-shadow bar)
            Column(Modifier.fillMaxWidth().background(Color(0xF5FFFFFF))) {
                Row(
                    Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 13.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(11.dp)) {
                        Box(
                            modifier = Modifier
                                .size(42.dp)
                                .clip(RoundedCornerShape(14.dp))
                                .background(Brush.linearGradient(listOf(ForestTealBright, ForestTeal))),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Default.SupportAgent, null, tint = PureWhite, modifier = Modifier.size(22.dp))
                        }
                        Column(verticalArrangement = Arrangement.spacedBy(1.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text("Chat Outlet LaundryKu", fontWeight = FontWeight.ExtraBold, fontSize = 16.5.sp, color = InkPrimary)
                                PulsingLiveDot(color = StatusSuccess, size = 6.dp)
                            }
                            Text("Online · Admin & kasir biasanya membalas < 5 mnt", fontSize = 11.5.sp, color = InkMuted)
                        }
                    }
                }
                HorizontalDivider(color = HairlineBorder, thickness = 0.8.dp)
            }

            PullRefreshContainer(
                isSyncing = state.isSyncing,
                onRefresh = onRefresh,
                modifier = Modifier.weight(1f).fillMaxWidth()
            ) {
                LazyColumn(
                    state = listState,
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    if (state.chatMessages.isEmpty()) {
                        item {
                            MotionReveal(index = 0) {
                                BouncyGlowCard(cornerRadius = 22.dp) {
                                    Column(
                                        Modifier.fillMaxWidth().padding(24.dp),
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                        verticalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        Icon(Icons.Default.Forum, null, tint = ForestTeal, modifier = Modifier.size(34.dp))
                                        Text("Mulai Percakapan", fontWeight = FontWeight.ExtraBold, fontSize = 15.5.sp)
                                        Text("Tanyakan jadwal kurir, pilihan parfum, atau progres cucian Anda di sini.", fontSize = 12.5.sp, color = InkMuted, textAlign = TextAlign.Center)
                                    }
                                }
                            }
                        }
                    } else {
                        item {
                            Box(Modifier.fillMaxWidth().padding(bottom = 2.dp), contentAlignment = Alignment.Center) {
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(99.dp))
                                        .background(Color(0xD9FFFFFF))
                                        .border(1.dp, HairlineBorder, RoundedCornerShape(99.dp))
                                        .padding(horizontal = 12.dp, vertical = 4.dp)
                                ) {
                                    Text("Percakapan Outlet", fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = InkMuted)
                                }
                            }
                        }
                        itemsIndexed(state.chatMessages, key = { idx, m -> m.id.ifBlank { "msg-$idx" } }) { idx, m ->
                            val mine = m.senderRole == "member"
                            MotionReveal(index = idx.coerceAtMost(4), delayStepMs = 22) {
                                ModernChatBubble(
                                    body = m.body,
                                    senderName = m.senderName,
                                    createdAt = m.createdAt,
                                    isMine = mine
                                )
                            }
                        }
                    }
                }
            }

            // Quick Reply Suggestion Chips
            LazyRow(
                modifier = Modifier.fillMaxWidth(),
                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 2.dp),
                horizontalArrangement = Arrangement.spacedBy(7.dp)
            ) {
                items(quickReplies) { preset ->
                    Surface(
                        shape = RoundedCornerShape(99.dp),
                        color = Color(0xF5FFFFFF),
                        border = BorderStroke(1.dp, Color(0x22156156)),
                        modifier = Modifier
                            .clip(RoundedCornerShape(99.dp))
                            .clickable { draft = preset }
                    ) {
                        Text(
                            text = preset,
                            fontSize = 11.5.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = ForestTealDark,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                        )
                    }
                }
            }

            // Floating Pill Composer (harmonizes seamlessly above FloatingBottomBar)
            ModernChatComposer(
                draft = draft,
                onDraftChange = { draft = it },
                onSend = {
                    val clean = draft.trim()
                    if (clean.isNotBlank()) {
                        onSend(clean)
                        draft = ""
                    }
                },
                placeholder = "Tulis pesan ke outlet..."
            )
        }
    }
}

/* ==========================================================================
   6. MEMBER ADDRESSES CRUD SCREEN (with Cirebon Landmark GPS & Bottom Sheet)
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
    var district by remember { mutableStateOf("Cirebon") }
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
                SubPageTopBar("Buku Alamat", onBack) {
                    Button(onClick = { addOpen = true }, shape = RoundedCornerShape(99.dp)) {
                        Icon(Icons.Default.Add, null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Tambah", fontWeight = FontWeight.Bold)
                    }
                }
            }
            if (user?.addresses.isNullOrEmpty()) {
                item {
                    MotionReveal(index = 0) {
                        BouncyGlowCard(cornerRadius = 22.dp) {
                            Column(
                                Modifier.fillMaxWidth().padding(24.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Icon(Icons.Default.LocationOn, null, tint = ForestTeal, modifier = Modifier.size(34.dp))
                                Text("Belum ada alamat tersimpan", fontWeight = FontWeight.ExtraBold)
                                Text("Simpan titik jemput-antar di Cirebon agar pesan cukup 1 ketukan.", fontSize = 13.sp, color = InkMuted, textAlign = TextAlign.Center)
                            }
                        }
                    }
                }
            } else {
                itemsIndexed(user?.addresses ?: emptyList()) { idx, addr ->
                    MotionReveal(index = idx, delayStepMs = 40) {
                        BouncyGlowCard(cornerRadius = 22.dp, borderColor = if (addr.isDefault) ForestTeal else HairlineBorder) {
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
        }
    }

    if (addOpen) {
        PremiumBottomSheet(onDismissRequest = { addOpen = false }) {
            SecurityHeroBanner(
                icon = Icons.Default.AddLocationAlt,
                title = "Tambah Alamat Baru",
                subtitle = "Geser pin peta atau pilih landmark Cirebon untuk akurasi kurir",
                tone = HeroTone.EMERALD
            )
            ShopeeLocationPicker(
                lat = lat,
                lng = lng,
                mapHeight = 185.dp,
                onLocationResolved = { newLat, newLng, addr, dist ->
                    lat = newLat
                    lng = newLng
                    if (addr.isNotBlank()) fullAddress = addr
                    if (dist.isNotBlank()) district = dist
                }
            )
            OutlinedTextField(value = label, onValueChange = { label = it }, label = { Text("Label (Rumah / Kos / Kantor)") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = recipient, onValueChange = { recipient = it }, label = { Text("Nama Penerima") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = phone, onValueChange = { phone = it }, label = { Text("Nomor HP / WhatsApp") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone), shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = fullAddress, onValueChange = { fullAddress = it }, label = { Text("Alamat Lengkap (terisi otomatis dari peta)") }, shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = notes, onValueChange = { notes = it }, label = { Text("Patokan Rumah / No. Pagar (Opsional)") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            SpringPrimaryButton(
                text = "Simpan Alamat",
                onClick = {
                    onAddAddress(
                        AddressPayload(label, recipient, phone, fullAddress, district.ifBlank { "Cirebon" }, notes, lat, lng, user?.addresses.isNullOrEmpty())
                    ) {
                        addOpen = false; fullAddress = ""; notes = ""
                    }
                },
                enabled = label.isNotBlank() && fullAddress.isNotBlank(),
                height = 52.dp
            )
        }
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
                SubPageTopBar("Komplain & Garansi", onBack) {
                    Button(onClick = { open = true }, shape = RoundedCornerShape(99.dp)) {
                        Icon(Icons.Default.Add, null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Ajukan", fontWeight = FontWeight.Bold)
                    }
                }
            }
            if (state.complaints.isEmpty()) {
                item {
                    MotionReveal(index = 0) {
                        BouncyGlowCard(cornerRadius = 22.dp) {
                            Column(Modifier.fillMaxWidth().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Icon(Icons.Default.VerifiedUser, null, tint = ForestTeal, modifier = Modifier.size(34.dp))
                                Text("Belum ada komplain", fontWeight = FontWeight.ExtraBold)
                                Text("Nikmati jaminan garansi cuci ulang gratis jika ada kendala.", fontSize = 13.sp, color = InkMuted, textAlign = TextAlign.Center)
                            }
                        }
                    }
                }
            } else {
                itemsIndexed(state.complaints) { idx, c ->
                    MotionReveal(index = idx, delayStepMs = 40) {
                        BouncyGlowCard(cornerRadius = 22.dp) {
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
                                        Text("Balas Outlet", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                    }
                                }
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
                icon = Icons.Default.VerifiedUser,
                title = "Buat Tiket Garansi",
                subtitle = "Laporkan kendala pakaian untuk layanan cuci ulang gratis",
                tone = HeroTone.AMBER
            )
            if (state.orders.isNotEmpty()) {
                Text("PILIH RESI TERKAIT (OPSIONAL)", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = InkMuted)
                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(state.orders.take(5)) { o ->
                        FilterChip(
                            selected = selectedOrder?.id == o.id,
                            onClick = { selectedOrder = if (selectedOrder?.id == o.id) null else o },
                            label = { Text(o.ticketCode, fontSize = 11.5.sp) }
                        )
                    }
                }
            }
            OutlinedTextField(value = subject, onValueChange = { subject = it }, label = { Text("Judul Kendala") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = description, onValueChange = { description = it }, label = { Text("Penjelasan Detail") }, shape = RoundedCornerShape(16.dp), minLines = 3, modifier = Modifier.fillMaxWidth())
            Button(
                onClick = {
                    onCreateComplaint(selectedOrder?.id, selectedOrder?.ticketCode ?: "", subject, description) {
                        open = false; subject = ""; description = ""
                    }
                },
                enabled = subject.isNotBlank() && description.isNotBlank(),
                shape = RoundedCornerShape(99.dp),
                modifier = Modifier.fillMaxWidth().height(52.dp)
            ) { Text("Kirim Tiket Garansi", fontWeight = FontWeight.ExtraBold) }
        }
    }

    replyTarget?.let { target ->
        PremiumBottomSheet(onDismissRequest = { replyTarget = null }) {
            SecurityHeroBanner(
                icon = Icons.Default.Reply,
                title = "Balas Tanggapan Outlet",
                subtitle = target.subject,
                tone = HeroTone.EMERALD
            )
            OutlinedTextField(value = replyText, onValueChange = { replyText = it }, label = { Text("Tulis pesan balasan...") }, shape = RoundedCornerShape(16.dp), minLines = 3, modifier = Modifier.fillMaxWidth())
            Button(
                onClick = { onReplyComplaint(target.id, replyText) { replyTarget = null } },
                enabled = replyText.isNotBlank(),
                shape = RoundedCornerShape(99.dp),
                modifier = Modifier.fillMaxWidth().height(50.dp)
            ) { Text("Kirim Balasan", fontWeight = FontWeight.ExtraBold) }
        }
    }
}

/* ==========================================================================
   8. PROFILE SCREEN — Shimmering Obsidian Pass + Quick Security Dock + Sheet
   ========================================================================== */
@Composable
private fun ProfileQuickTile(
    icon: ImageVector,
    label: String,
    tint: Color,
    bg: Color,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    val haptic = LocalHapticFeedback.current
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.92f else 1f,
        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessHigh),
        label = "quick-tile-$label"
    )
    Column(
        modifier = modifier
            .graphicsLayer { scaleX = scale; scaleY = scale }
            .shadow(4.dp, RoundedCornerShape(20.dp), ambientColor = Color(0x18156156))
            .clip(RoundedCornerShape(20.dp))
            .background(PureWhite)
            .border(1.dp, HairlineBorder, RoundedCornerShape(20.dp))
            .clickable(interactionSource = interaction, indication = null) {
                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                onClick()
            }
            .padding(vertical = 12.dp, horizontal = 6.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(7.dp)
    ) {
        Box(
            modifier = Modifier
                .size(38.dp)
                .clip(RoundedCornerShape(13.dp))
                .background(bg),
            contentAlignment = Alignment.Center
        ) {
            Icon(icon, null, tint = tint, modifier = Modifier.size(20.dp))
        }
        Text(
            label,
            fontSize = 11.sp,
            fontWeight = FontWeight.ExtraBold,
            color = InkPrimary,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            textAlign = TextAlign.Center
        )
    }
}

@Composable
fun ProfileScreen(
    user: UserDto?,
    hasAppPin: Boolean = false,
    onUpdateProfile: (String, String, String?, String?, () -> Unit) -> Unit,
    onOpenPoints: () -> Unit = {},
    onOpenSecurity: () -> Unit = {},
    onOpenSecurityAction: (String) -> Unit = { onOpenSecurity() },
    onOpenAddresses: () -> Unit,
    onOpenComplaints: () -> Unit,
    onLogout: () -> Unit
) {
    var editOpen by remember { mutableStateOf(false) }
    var name by remember(user) { mutableStateOf(user?.name ?: "") }
    var phone by remember(user) { mutableStateOf(user?.phone ?: "") }

    val initials = (user?.name ?: "M").split(" ").mapNotNull { it.firstOrNull()?.uppercaseChar() }.take(2).joinToString("")
    val points = user?.points ?: 0
    val target = if (points >= 500) 1000 else 500
    val pct = (points.toFloat() / target.toFloat()).coerceIn(0.06f, 1f)
    val secScore = (if (!user?.email.isNullOrBlank()) 25 else 0) +
        (if (user?.hasPassword == true) 25 else 0) +
        (if (user?.twoFactor?.enabled == true) 30 else 0) +
        (if (hasAppPin) 20 else 0)

    AmbientMeshContainer {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            item {
                MotionReveal(index = 0) {
                    Row(
                        Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text("AKUN & KEAMANAN", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = ForestTeal)
                            Text("Profil Saya", fontSize = 28.sp, fontWeight = FontWeight.ExtraBold, color = InkPrimary)
                        }
                        StatusPill(
                            text = "Aman $secScore%",
                            bg = if (secScore >= 80) StatusSuccessBg else TerracottaTint,
                            fg = if (secScore >= 80) StatusSuccess else Terracotta
                        )
                    }
                }
            }

            // Obsidian Charcoal Metallic Membership Pass (with shimmering sheen + AnimatedProgressTrack)
            item {
                MotionReveal(index = 1) {
                    MetallicWalletPass(
                        variant = PassVariant.OBSIDIAN,
                        onClick = if (user?.role == "member") onOpenPoints else null
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                            Box(
                                modifier = Modifier
                                    .size(56.dp)
                                    .clip(CircleShape)
                                    .background(Brush.linearGradient(listOf(ForestTealBright, ForestTeal)))
                                    .border(2.dp, Color(0x558CF0DA), CircleShape),
                                contentAlignment = Alignment.Center
                            ) {
                                if (!user?.avatarUrl.isNullOrBlank()) {
                                    AsyncImage(
                                        model = user?.avatarUrl,
                                        contentDescription = "Foto profil ${user?.name ?: ""}",
                                        contentScale = ContentScale.Crop,
                                        modifier = Modifier.fillMaxSize().clip(CircleShape)
                                    )
                                } else {
                                    Text(initials, color = PureWhite, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
                                }
                            }
                            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Text(user?.name ?: "-", fontSize = 19.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                Text(user?.email ?: "-", fontSize = 12.sp, color = Color(0xCCFFFFFF), maxLines = 1, overflow = TextOverflow.Ellipsis)
                                if (!user?.phone.isNullOrBlank()) {
                                    Text("${user?.phone} · ${user?.role?.uppercase()}", fontSize = 11.5.sp, color = MintGlow, fontWeight = FontWeight.SemiBold)
                                }
                            }
                        }
                        Spacer(Modifier.height(16.dp))
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            StatusPill("${(user?.tier ?: "Bronze").uppercase()} MEMBER", Color(0x26FFFFFF), PureWhite)
                            Text("$points / $target Poin", fontSize = 12.5.sp, fontWeight = FontWeight.Bold, color = MintGlow)
                        }
                        Spacer(Modifier.height(10.dp))
                        AnimatedProgressTrack(
                            progress = pct,
                            trackColor = Color(0x29FFFFFF),
                            fillColors = listOf(MintGlow, ForestTealBright),
                            height = 7.dp
                        )
                        Spacer(Modifier.height(8.dp))
                        Text("+1 poin otomatis setiap Rp 1.000 pesanan lunas", fontSize = 11.5.sp, color = Color(0xB8FFFFFF))
                    }
                }
            }

            // 4-Action Quick Access Row (1-Tap jump to animated sheets!)
            item {
                MotionReveal(index = 2) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        ProfileQuickTile(
                            icon = Icons.Default.Edit,
                            label = "Edit Profil",
                            tint = ForestTeal,
                            bg = ForestTealTint,
                            modifier = Modifier.weight(1f),
                            onClick = { editOpen = true }
                        )
                        ProfileQuickTile(
                            icon = Icons.Default.Key,
                            label = "Ganti Sandi",
                            tint = Terracotta,
                            bg = TerracottaTint,
                            modifier = Modifier.weight(1f),
                            onClick = { onOpenSecurityAction("password") }
                        )
                        ProfileQuickTile(
                            icon = Icons.Default.MarkEmailRead,
                            label = "Ganti Email",
                            tint = SapphireBlue,
                            bg = Color(0xFFE6F0FC),
                            modifier = Modifier.weight(1f),
                            onClick = { onOpenSecurityAction("email") }
                        )
                        ProfileQuickTile(
                            icon = Icons.Default.VerifiedUser,
                            label = "2FA & PIN",
                            tint = StatusSuccess,
                            bg = StatusSuccessBg,
                            modifier = Modifier.weight(1f),
                            onClick = { onOpenSecurityAction("2fa") }
                        )
                    }
                }
            }

            // Apple Grouped Settings List with Status Badges
            item {
                MotionReveal(index = 3) {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("PENGATURAN AKUN", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = InkMuted)
                        BouncyGlowCard(cornerRadius = 24.dp) {
                            GroupedRowItem(
                                icon = Icons.Default.Person,
                                iconBg = ForestTealTint,
                                iconFg = ForestTeal,
                                title = "Edit Data Diri & Nomor HP",
                                subtitle = user?.phone?.ifBlank { "Tambahkan nomor WhatsApp aktif" } ?: "Ubah nama dan kontak aktif",
                                onClick = { editOpen = true }
                            )
                            HorizontalDivider(color = HairlineBorder)
                            GroupedRowItem(
                                icon = Icons.Default.Security,
                                iconBg = ForestTealTint,
                                iconFg = ForestTeal,
                                title = "Pusat Keamanan & Preferensi",
                                subtitle = buildString {
                                    append(if (user?.twoFactor?.enabled == true) "2FA Aktif" else "2FA Off")
                                    append(" · ")
                                    append(if (hasAppPin) "PIN Aktif" else "PIN Off")
                                    append(" · Sesi & Parfum")
                                },
                                badgeText = "$secScore%",
                                badgeBg = if (secScore >= 80) StatusSuccessBg else TerracottaTint,
                                badgeFg = if (secScore >= 80) StatusSuccess else Terracotta,
                                onClick = onOpenSecurity
                            )
                            if (user?.role == "member") {
                                HorizontalDivider(color = HairlineBorder)
                                GroupedRowItem(
                                    icon = Icons.Default.CardGiftcard,
                                    iconBg = StatusWarnBg,
                                    iconFg = StatusWarn,
                                    title = "Voucher & Poin Saya",
                                    subtitle = "Lihat voucher aktif, sisa kuota, expired & tukar poin",
                                    badgeText = "$points Poin",
                                    badgeBg = StatusWarnBg,
                                    badgeFg = StatusWarn,
                                    onClick = onOpenPoints
                                )
                                HorizontalDivider(color = HairlineBorder)
                                GroupedRowItem(
                                    icon = Icons.Default.LocationOn,
                                    iconBg = ForestTealTint,
                                    iconFg = ForestTeal,
                                    title = "Buku Alamat Cirebon",
                                    subtitle = "Kelola alamat penjemputan & pin lokasi GPS",
                                    badgeText = "${user.addresses.size}",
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
        }
    }

    if (editOpen) {
        PremiumBottomSheet(onDismissRequest = { editOpen = false }) {
            SecurityHeroBanner(
                icon = Icons.Default.Person,
                title = "Edit Data Diri",
                subtitle = "Perbarui nama tampilan dan nomor WhatsApp untuk koordinasi kurir",
                tone = HeroTone.EMERALD
            )
            OutlinedTextField(
                value = name,
                onValueChange = { name = it },
                label = { Text("Nama Lengkap") },
                leadingIcon = { Icon(Icons.Default.Person, null, tint = ForestTeal, modifier = Modifier.size(19.dp)) },
                shape = RoundedCornerShape(16.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = ForestTeal,
                    unfocusedBorderColor = HairlineBorder,
                    focusedContainerColor = Color(0xFFFAFBF9),
                    unfocusedContainerColor = Color(0xFFF6F5F1)
                ),
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )
            OutlinedTextField(
                value = phone,
                onValueChange = { phone = it },
                label = { Text("Nomor WhatsApp / HP") },
                leadingIcon = { Icon(Icons.Default.Phone, null, tint = ForestTeal, modifier = Modifier.size(19.dp)) },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                shape = RoundedCornerShape(16.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = ForestTeal,
                    unfocusedBorderColor = HairlineBorder,
                    focusedContainerColor = Color(0xFFFAFBF9),
                    unfocusedContainerColor = Color(0xFFF6F5F1)
                ),
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )

            // Quick link to dedicated animated Change Password / Email sheets
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = Color(0xFFF6F5F1),
                border = BorderStroke(1.dp, HairlineBorder),
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable {
                        editOpen = false
                        onOpenSecurityAction("password")
                    }
            ) {
                Row(
                    Modifier.padding(horizontal = 14.dp, vertical = 11.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Icon(Icons.Default.Key, null, tint = ForestTeal, modifier = Modifier.size(18.dp))
                    Column(Modifier.weight(1f)) {
                        Text("Ingin ubah kata sandi atau email?", fontWeight = FontWeight.Bold, fontSize = 12.5.sp, color = InkPrimary)
                        Text("Buka Pusat Keamanan dengan verifikasi OTP", fontSize = 11.sp, color = InkMuted)
                    }
                    Icon(Icons.Default.ChevronRight, null, tint = ForestTeal, modifier = Modifier.size(18.dp))
                }
            }

            SpringPrimaryButton(
                text = "Simpan Perubahan Profil",
                onClick = {
                    onUpdateProfile(name.trim(), phone.trim(), null, null) { editOpen = false }
                },
                enabled = name.isNotBlank(),
                height = 52.dp
            )
        }
    }
}
