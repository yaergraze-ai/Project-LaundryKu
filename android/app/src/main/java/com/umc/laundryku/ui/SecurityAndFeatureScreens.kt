package com.umc.laundryku.ui

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.umc.laundryku.data.*
import com.umc.laundryku.ui.theme.*

/* ==========================================================================
   1. MEMBER POINTS & VOUCHER REDEMPTION SCREEN
   ========================================================================== */
@Composable
fun MemberPointsScreen(
    state: UiState,
    onBack: () -> Unit,
    onRedeem: (String, (VoucherDto?) -> Unit) -> Unit
) {
    val context = LocalContext.current
    val summary = state.pointsSummary
    val points = summary.points
    val target = if (points >= 500) 1000 else if (points >= 100) 500 else 100
    val pct = (points.toFloat() / target.toFloat()).coerceIn(0.05f, 1f)
    var latestVoucher by remember { mutableStateOf<VoucherDto?>(null) }

    AmbientMeshContainer {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            item { SubPageTopBar("Poin & Tukar Hadiah", onBack) }

            item {
                MetallicWalletPass(variant = PassVariant.OBSIDIAN) {
                    StatusPill("LEVEL ${summary.tier.uppercase()}", Color(0x26FFFFFF), PureWhite)
                    Spacer(Modifier.height(8.dp))
                    Text("$points Poin", fontSize = 32.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                    Spacer(Modifier.height(10.dp))
                    Box(Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(99.dp)).background(Color(0x29FFFFFF))) {
                        Box(Modifier.fillMaxWidth(pct).fillMaxHeight().clip(RoundedCornerShape(99.dp)).background(MintGlow))
                    }
                    Spacer(Modifier.height(6.dp))
                    Text("+1 poin setiap transaksi lunas Rp 1.000", fontSize = 12.sp, color = Color(0xCCFFFFFF))
                }
            }

            latestVoucher?.let { v ->
                item {
                    BouncyGlowCard(cornerRadius = 20.dp) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text("VOUCHER BARU SIAP DIPAKAI", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = ForestTeal)
                            Text(v.code, fontSize = 22.sp, fontWeight = FontWeight.ExtraBold, color = InkPrimary)
                            Text("Potongan ${formatRupiah(v.discountValue)} · Min. ${formatRupiah(v.minOrder)}", fontSize = 12.5.sp, color = InkSecondary)
                            Button(
                                onClick = {
                                    val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                    cm.setPrimaryClip(ClipData.newPlainText("voucher", v.code))
                                },
                                shape = RoundedCornerShape(99.dp)
                            ) { Text("Salin Kode Voucher") }
                        }
                    }
                }
            }

            item { Text("TUKAR POIN JADI VOUCHER", fontSize = 11.5.sp, fontWeight = FontWeight.ExtraBold, color = InkMuted) }

            items(summary.rewards) { r ->
                val enough = points >= r.pointsCost
                BouncyGlowCard(cornerRadius = 20.dp) {
                    Row(
                        Modifier.fillMaxWidth().padding(16.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                            Text(r.title, fontWeight = FontWeight.ExtraBold, fontSize = 15.5.sp)
                            Text(r.description, fontSize = 12.sp, color = InkSecondary)
                            StatusPill("${r.pointsCost} Poin", ForestTealTint, ForestTeal)
                        }
                        Spacer(Modifier.width(10.dp))
                        Button(
                            onClick = { onRedeem(r.id) { latestVoucher = it } },
                            enabled = enough,
                            shape = RoundedCornerShape(99.dp)
                        ) { Text(if (enough) "Tukar" else "Kurang") }
                    }
                }
            }

            item { Text("RIWAYAT POIN", fontSize = 11.5.sp, fontWeight = FontWeight.ExtraBold, color = InkMuted) }

            if (summary.history.isEmpty()) {
                item {
                    BouncyGlowCard(cornerRadius = 18.dp) {
                        Text(
                            "Belum ada riwayat mutasi poin.",
                            modifier = Modifier.padding(16.dp),
                            color = InkMuted,
                            fontSize = 13.sp
                        )
                    }
                }
            } else {
                items(summary.history) { log ->
                    val isEarn = log.delta > 0
                    BouncyGlowCard(cornerRadius = 16.dp) {
                        Row(
                            Modifier.fillMaxWidth().padding(14.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text(log.description, fontWeight = FontWeight.Bold, fontSize = 13.5.sp)
                                Text("Saldo ${log.balanceAfter} poin", fontSize = 11.5.sp, color = InkMuted)
                            }
                            Text(
                                if (isEarn) "+${log.delta}" else "${log.delta}",
                                fontWeight = FontWeight.ExtraBold,
                                color = if (isEarn) ForestTeal else Terracotta,
                                fontSize = 15.sp
                            )
                        }
                    }
                }
            }
        }
    }
}

/* ==========================================================================
   2. PRODUCTION SECURITY CENTER SCREEN (2FA, PIN Lock, Sessions, Email, Prefs)
   ========================================================================== */
@Composable
fun SecurityCenterScreen(
    state: UiState,
    vm: LaundryViewModel,
    onBack: () -> Unit
) {
    val user = state.user
    var activeDialog by remember { mutableStateOf<String?>(null) }

    // 2FA TOTP state
    var totpData by remember { mutableStateOf<TotpSetupData?>(null) }
    var totpCode by remember { mutableStateOf("") }
    var disablePw by remember { mutableStateOf("") }
    var disable2faCode by remember { mutableStateOf("") }

    // PIN state
    var newPin by remember { mutableStateOf("") }

    // Password state
    var curPw by remember { mutableStateOf("") }
    var newPw by remember { mutableStateOf("") }
    var setPwOtp by remember { mutableStateOf("") }

    // Email state
    var newEmail by remember { mutableStateOf("") }
    var emailOtpSent by remember { mutableStateOf(false) }
    var emailOtp by remember { mutableStateOf("") }

    // Preferences state
    val scents = listOf("Sakura Lembut", "Lavender Segar", "Ocean Breeze", "Lily Putih", "Tanpa Pewangi")
    var selectedScent by remember(user) { mutableStateOf(user?.preferences?.scent ?: "Sakura Lembut") }
    var orderNotif by remember(user) { mutableStateOf(user?.preferences?.orderNotif != false) }
    var promoNotif by remember(user) { mutableStateOf(user?.preferences?.promoNotif != false) }

    // Deactivate state
    var deactPw by remember { mutableStateOf("") }
    var deactConfirm by remember { mutableStateOf("") }

    LaunchedEffect(Unit) { vm.loadSessions() }

    AmbientMeshContainer {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            item { SubPageTopBar("Pusat Keamanan & Preferensi", onBack) }

            item {
                BouncyGlowCard(cornerRadius = 22.dp) {
                    GroupedRowItem(
                        icon = Icons.Default.VerifiedUser,
                        iconBg = if (user?.twoFactor?.enabled == true) ForestTealTint else SoftTray,
                        iconFg = if (user?.twoFactor?.enabled == true) ForestTeal else InkPrimary,
                        title = "Verifikasi 2 Langkah (2FA)",
                        subtitle = if (user?.twoFactor?.enabled == true)
                            "Aktif via ${if (user.twoFactor.method == "totp") "Authenticator" else "OTP Email"}"
                        else "Lindungi proses masuk dengan kode 6 digit",
                        onClick = { activeDialog = "2fa" }
                    )
                    HorizontalDivider(color = HairlineBorder)
                    GroupedRowItem(
                        icon = Icons.Default.Lock,
                        iconBg = if (state.hasAppPin) ForestTealTint else SoftTray,
                        iconFg = if (state.hasAppPin) ForestTeal else InkPrimary,
                        title = "Kunci PIN Aplikasi",
                        subtitle = if (state.hasAppPin) "Aktif (PIN 4 digit melindungi aplikasi)" else "Pasang PIN 4 digit saat membuka aplikasi",
                        onClick = { activeDialog = "pin" }
                    )
                    HorizontalDivider(color = HairlineBorder)
                    GroupedRowItem(
                        icon = Icons.Default.Key,
                        iconBg = SoftTray,
                        iconFg = InkPrimary,
                        title = if (user?.hasPassword == true) "Ubah Kata Sandi" else "Buat Kata Sandi Akun",
                        subtitle = "Otomatis keluarkan perangkat lain setelah diubah",
                        onClick = { activeDialog = "password" }
                    )
                    HorizontalDivider(color = HairlineBorder)
                    GroupedRowItem(
                        icon = Icons.Default.Email,
                        iconBg = SoftTray,
                        iconFg = InkPrimary,
                        title = "Ganti Alamat Email",
                        subtitle = "${user?.email ?: "-"} · Verifikasi OTP",
                        onClick = {
                            emailOtpSent = false; newEmail = ""; emailOtp = ""
                            activeDialog = "email"
                        }
                    )
                    HorizontalDivider(color = HairlineBorder)
                    GroupedRowItem(
                        icon = Icons.Default.Tune,
                        iconBg = ForestTealTint,
                        iconFg = ForestTeal,
                        title = "Preferensi Parfum & Notifikasi",
                        subtitle = "Parfum: ${user?.preferences?.scent ?: "Sakura Lembut"}",
                        onClick = { activeDialog = "prefs" }
                    )
                }
            }

            item {
                BouncyGlowCard(cornerRadius = 22.dp) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Text("Perangkat & Riwayat Login", fontWeight = FontWeight.ExtraBold, fontSize = 15.5.sp)
                            TextButton(onClick = { vm.logoutAllOtherDevices() }) {
                                Text("Keluar Semua Lain", color = Terracotta, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            }
                        }
                        if (state.loginSessions.isEmpty()) {
                            Text("Belum ada riwayat perangkat.", fontSize = 12.5.sp, color = InkMuted)
                        } else {
                            state.loginSessions.take(6).forEach { s ->
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Column(Modifier.weight(1f)) {
                                        Text("${s.deviceName} (${s.platform})", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                        Text("IP ${s.ipAddress.ifBlank { "-" }}", fontSize = 11.5.sp, color = InkMuted)
                                    }
                                    StatusPill(
                                        if (s.isCurrentVersion) "Aktif" else "Keluar",
                                        if (s.isCurrentVersion) StatusSuccessBg else SoftTray,
                                        if (s.isCurrentVersion) StatusSuccess else InkMuted
                                    )
                                }
                            }
                        }
                    }
                }
            }

            item {
                BouncyGlowCard(cornerRadius = 20.dp) {
                    GroupedRowItem(
                        icon = Icons.Default.Warning,
                        iconBg = StatusDangerBg,
                        iconFg = StatusDanger,
                        title = "Nonaktifkan Akun",
                        subtitle = "Tutup akses akun Anda secara mandiri",
                        titleColor = StatusDanger,
                        onClick = { activeDialog = "deactivate" }
                    )
                }
            }
        }
    }

    when (activeDialog) {
        "2fa" -> AlertDialog(
            onDismissRequest = { activeDialog = null; totpData = null },
            title = { Text("Verifikasi 2 Langkah", fontWeight = FontWeight.ExtraBold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    if (user?.twoFactor?.enabled == true) {
                        Text("2FA sedang aktif (${user.twoFactor.method.uppercase()}).", fontWeight = FontWeight.Bold, color = ForestTeal)
                        if (user.hasPassword) {
                            OutlinedTextField(
                                value = disablePw,
                                onValueChange = { disablePw = it },
                                label = { Text("Konfirmasi Kata Sandi") },
                                visualTransformation = PasswordVisualTransformation(),
                                singleLine = true
                            )
                        } else {
                            OutlinedTextField(
                                value = disable2faCode,
                                onValueChange = { disable2faCode = it.filter(Char::isDigit).take(6) },
                                label = {
                                    Text(
                                        if (user.twoFactor.method == "totp") "Kode 6 Digit Authenticator"
                                        else "Kode OTP Email"
                                    )
                                },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                singleLine = true
                            )
                            if (user.twoFactor.method != "totp") {
                                TextButton(onClick = { vm.requestDisable2FaOtp() }) {
                                    Text("Kirim Kode OTP ke Email")
                                }
                            }
                        }
                        Button(
                            onClick = {
                                vm.disable2Fa(disablePw, disable2faCode) {
                                    disablePw = ""
                                    disable2faCode = ""
                                    activeDialog = null
                                }
                            },
                            enabled = if (user.hasPassword) disablePw.isNotBlank() else disable2faCode.length == 6,
                            colors = ButtonDefaults.buttonColors(containerColor = StatusDanger),
                            modifier = Modifier.fillMaxWidth()
                        ) { Text("Nonaktifkan 2FA") }
                    } else if (totpData != null) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            QrTicketImage(content = totpData!!.otpauthUrl, size = 150.dp)
                            Text("Kode Rahasia: ${totpData!!.secret}", fontSize = 11.5.sp, fontWeight = FontWeight.Bold)
                            OutlinedTextField(
                                value = totpCode,
                                onValueChange = { totpCode = it.filter(Char::isDigit).take(6) },
                                label = { Text("Kode 6 Digit Authenticator") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                singleLine = true
                            )
                            Button(
                                onClick = { vm.enableTotp(totpCode) { totpData = null; totpCode = ""; activeDialog = null } },
                                enabled = totpCode.length == 6,
                                modifier = Modifier.fillMaxWidth()
                            ) { Text("Aktifkan Authenticator") }
                        }
                    } else {
                        Text("Pilih cara verifikasi tambahan saat masuk akun:", fontSize = 13.sp, color = InkSecondary)
                        Button(
                            onClick = { vm.setupTotp { totpData = it } },
                            modifier = Modifier.fillMaxWidth()
                        ) { Text("Authenticator App (QR TOTP)") }
                        OutlinedButton(
                            onClick = { vm.enableEmail2Fa(); activeDialog = null },
                            modifier = Modifier.fillMaxWidth()
                        ) { Text("OTP Email Setiap Masuk") }
                    }
                }
            },
            confirmButton = {},
            dismissButton = { TextButton(onClick = { activeDialog = null; totpData = null }) { Text("Tutup") } }
        )

        "pin" -> AlertDialog(
            onDismissRequest = { activeDialog = null },
            title = { Text("Kunci PIN Aplikasi", fontWeight = FontWeight.ExtraBold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = newPin,
                        onValueChange = { newPin = it.filter(Char::isDigit).take(4) },
                        label = { Text("PIN Baru (4 angka)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                        visualTransformation = PasswordVisualTransformation(),
                        singleLine = true
                    )
                    if (state.hasAppPin) {
                        TextButton(onClick = { vm.setAppPin(null); newPin = ""; activeDialog = null }) {
                            Text("Matikan Kunci PIN", color = StatusDanger, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            },
            confirmButton = {
                Button(
                    onClick = { vm.setAppPin(newPin); newPin = ""; activeDialog = null },
                    enabled = newPin.length == 4
                ) { Text("Simpan PIN") }
            },
            dismissButton = { TextButton(onClick = { activeDialog = null }) { Text("Batal") } }
        )

        "password" -> AlertDialog(
            onDismissRequest = { activeDialog = null },
            title = { Text(if (user?.hasPassword == true) "Ubah Kata Sandi" else "Buat Kata Sandi", fontWeight = FontWeight.ExtraBold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (user?.hasPassword == true) {
                        OutlinedTextField(
                            value = curPw, onValueChange = { curPw = it },
                            label = { Text("Kata Sandi Saat Ini") },
                            visualTransformation = PasswordVisualTransformation(), singleLine = true
                        )
                    } else {
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                            OutlinedTextField(
                                value = setPwOtp,
                                onValueChange = { setPwOtp = it.filter(Char::isDigit).take(6) },
                                label = { Text("Kode OTP Email") },
                                singleLine = true,
                                modifier = Modifier.weight(1f)
                            )
                            TextButton(onClick = { vm.requestSetPasswordOtp() }) { Text("Kirim") }
                        }
                    }
                    OutlinedTextField(
                        value = newPw, onValueChange = { newPw = it },
                        label = { Text("Sandi Baru (min 8, A-z & 0-9)") },
                        visualTransformation = PasswordVisualTransformation(), singleLine = true
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        vm.updateProfile(
                            currentPw = curPw.takeIf { user?.hasPassword == true },
                            newPw = newPw,
                            setPasswordOtp = setPwOtp.takeIf { user?.hasPassword != true }
                        ) { curPw = ""; newPw = ""; setPwOtp = ""; activeDialog = null }
                    },
                    enabled = newPw.length >= 8
                ) { Text("Simpan") }
            },
            dismissButton = { TextButton(onClick = { activeDialog = null }) { Text("Batal") } }
        )

        "email" -> AlertDialog(
            onDismissRequest = { activeDialog = null },
            title = { Text("Ganti Alamat Email", fontWeight = FontWeight.ExtraBold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = newEmail, onValueChange = { newEmail = it },
                        label = { Text("Email Baru") }, singleLine = true
                    )
                    if (emailOtpSent) {
                        OutlinedTextField(
                            value = emailOtp, onValueChange = { emailOtp = it.filter(Char::isDigit).take(6) },
                            label = { Text("Kode OTP 6 Digit") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), singleLine = true
                        )
                    }
                }
            },
            confirmButton = {
                if (!emailOtpSent) {
                    Button(onClick = { vm.requestChangeEmail(newEmail) { emailOtpSent = true } }, enabled = newEmail.contains("@")) {
                        Text("Kirim OTP")
                    }
                } else {
                    Button(onClick = { vm.confirmChangeEmail(newEmail, emailOtp) { activeDialog = null } }, enabled = emailOtp.length == 6) {
                        Text("Konfirmasi")
                    }
                }
            },
            dismissButton = { TextButton(onClick = { activeDialog = null }) { Text("Batal") } }
        )

        "prefs" -> AlertDialog(
            onDismissRequest = { activeDialog = null },
            title = { Text("Preferensi Parfum & Notifikasi", fontWeight = FontWeight.ExtraBold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Aroma Parfum Favorit", fontSize = 12.5.sp, fontWeight = FontWeight.Bold)
                    scents.forEach { sc ->
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            RadioButton(selected = selectedScent == sc, onClick = { selectedScent = sc })
                            Text(sc, fontSize = 13.5.sp)
                        }
                    }
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text("Notifikasi pesanan", fontSize = 13.sp)
                        Switch(checked = orderNotif, onCheckedChange = { orderNotif = it })
                    }
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text("Info promo & voucher", fontSize = 13.sp)
                        Switch(checked = promoNotif, onCheckedChange = { promoNotif = it })
                    }
                }
            },
            confirmButton = {
                Button(onClick = {
                    vm.updateProfile(preferences = UserPreferencesDto(selectedScent, orderNotif, promoNotif)) { activeDialog = null }
                }) { Text("Simpan") }
            },
            dismissButton = { TextButton(onClick = { activeDialog = null }) { Text("Batal") } }
        )

        "deactivate" -> AlertDialog(
            onDismissRequest = { activeDialog = null },
            title = { Text("Nonaktifkan Akun", fontWeight = FontWeight.ExtraBold, color = StatusDanger) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Akun akan langsung keluar dari semua perangkat.", fontSize = 13.sp, color = InkSecondary)
                    if (user?.hasPassword == true) {
                        OutlinedTextField(
                            value = deactPw, onValueChange = { deactPw = it },
                            label = { Text("Masukkan Kata Sandi") },
                            visualTransformation = PasswordVisualTransformation(), singleLine = true
                        )
                    } else {
                        OutlinedTextField(
                            value = deactConfirm, onValueChange = { deactConfirm = it },
                            label = { Text("Ketik NONAKTIFKAN") }, singleLine = true
                        )
                    }
                }
            },
            confirmButton = {
                Button(
                    onClick = { vm.deactivateAccount(deactPw.takeIf { user?.hasPassword == true }, deactConfirm) { activeDialog = null } },
                    colors = ButtonDefaults.buttonColors(containerColor = StatusDanger)
                ) { Text("Nonaktifkan") }
            },
            dismissButton = { TextButton(onClick = { activeDialog = null }) { Text("Batal") } }
        )
    }
}

/* ==========================================================================
   3. MULTI-OUTLET MANAGEMENT SCREEN (ADMIN / SUPERADMIN)
   ========================================================================== */
@Composable
fun OutletsAdminScreen(
    state: UiState,
    onBack: () -> Unit,
    onCreateOutlet: (OutletPayload, () -> Unit) -> Unit,
    onToggleActive: (OutletDto) -> Unit
) {
    var open by remember { mutableStateOf(false) }
    var code by remember { mutableStateOf("") }
    var name by remember { mutableStateOf("") }
    var address by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("081122000001") }

    AmbientMeshContainer {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                SubPageTopBar("Cabang Outlet", onBack) {
                    Button(onClick = { open = true }, shape = RoundedCornerShape(99.dp)) { Text("+ Cabang") }
                }
            }
            items(state.outlets) { out ->
                BouncyGlowCard(cornerRadius = 18.dp) {
                    Row(Modifier.fillMaxWidth().padding(15.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                Text(out.name, fontWeight = FontWeight.ExtraBold, fontSize = 15.sp)
                                StatusPill(out.code, SoftTray, InkPrimary)
                                if (out.isMain) StatusPill("Pusat", ForestTealTint, ForestTeal)
                            }
                            Text(out.address, fontSize = 12.5.sp, color = InkSecondary)
                            Text("${out.phone} · ${out.openHours}", fontSize = 11.5.sp, color = InkMuted)
                        }
                        Switch(checked = out.isActive, onCheckedChange = { onToggleActive(out) })
                    }
                }
            }
        }
    }

    if (open) {
        AlertDialog(
            onDismissRequest = { open = false },
            title = { Text("Tambah Cabang Baru", fontWeight = FontWeight.ExtraBold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = code, onValueChange = { code = it.uppercase() }, label = { Text("Kode (mis. CPT-03)") }, singleLine = true)
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Nama Cabang") }, singleLine = true)
                    OutlinedTextField(value = address, onValueChange = { address = it }, label = { Text("Alamat Lengkap") }, maxLines = 2)
                    OutlinedTextField(value = phone, onValueChange = { phone = it }, label = { Text("No. Telepon") }, singleLine = true)
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        onCreateOutlet(OutletPayload(code.trim(), name.trim(), address.trim(), phone.trim())) {
                            open = false; code = ""; name = ""; address = ""
                        }
                    },
                    enabled = code.isNotBlank() && name.isNotBlank() && address.isNotBlank()
                ) { Text("Simpan") }
            },
            dismissButton = { TextButton(onClick = { open = false }) { Text("Batal") } }
        )
    }
}
