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
                        Text("${addr.recipientName} Â· ${addr.phone}", fontWeight = FontWeight.SemiBold, fontSize = 13.5.sp)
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
   8. PROFILE SCREEN â€” Obsidian Charcoal Metallic Pass + Apple Settings List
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
                            modifier = Modifier.size(54.dp).clip(CircleShape).background(ForestTeal),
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
                        Column(Modifier.weight(1f)) {
                            Text(user?.name ?: "-", fontSize = 19.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                            Text("${user?.email ?: "-"} Â· ${user?.role?.uppercase()}", fontSize = 12.5.sp, color = Color(0xCCFFFFFF))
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
                            append(" Â· ")
                            append(if (hasAppPin) "PIN Aktif" else "PIN Off")
                            append(" Â· Sesi & Email")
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
