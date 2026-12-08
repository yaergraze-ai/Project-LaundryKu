package com.umc.laundryku.ui

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.widget.Toast
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.animateIntAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.umc.laundryku.data.*
import com.umc.laundryku.ui.theme.*
import kotlinx.coroutines.delay

/* ==========================================================================
   1. MEMBER POINTS & VOUCHER REDEMPTION SCREEN
   ========================================================================== */
@Composable
fun MemberPointsScreen(
    state: UiState,
    onBack: () -> Unit,
    onRedeem: (String, (VoucherDto?) -> Unit) -> Unit,
    onUseVoucher: () -> Unit = {}
) {
    val context = LocalContext.current
    val summary = state.pointsSummary
    val points = summary.points
    val animatedPoints by animateIntAsState(
        targetValue = points,
        animationSpec = tween(700, easing = FastOutSlowInEasing),
        label = "points-count"
    )
    val target = if (points >= 500) 1000 else if (points >= 100) 500 else 100
    val pct = (points.toFloat() / target.toFloat()).coerceIn(0.06f, 1f)
    var latestVoucher by remember { mutableStateOf<VoucherDto?>(null) }

    AmbientMeshContainer {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            item { SubPageTopBar("Voucher & Poin Saya", onBack) }

            item {
                MotionReveal(index = 0) {
                    MetallicWalletPass(variant = PassVariant.OBSIDIAN) {
                        StatusPill("LEVEL ${summary.tier.uppercase()}", Color(0x26FFFFFF), PureWhite)
                        Spacer(Modifier.height(8.dp))
                        Text("$animatedPoints Poin", fontSize = 34.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                        Spacer(Modifier.height(10.dp))
                        AnimatedProgressTrack(
                            progress = pct,
                            trackColor = Color(0x29FFFFFF),
                            fillColors = listOf(MintGlow, ForestTealBright),
                            height = 7.dp
                        )
                        Spacer(Modifier.height(8.dp))
                        Text("+1 poin setiap transaksi lunas Rp 1.000 · Target $target poin", fontSize = 12.sp, color = Color(0xCCFFFFFF))
                    }
                }
            }

            latestVoucher?.let { v ->
                item {
                    MotionReveal(index = 1) {
                        BouncyGlowCard(cornerRadius = 22.dp, borderColor = ForestTeal) {
                            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                StatusPill("VOUCHER BARU SIAP DIPAKAI", ForestTealTint, ForestTeal)
                                Text(v.code, fontSize = 24.sp, fontWeight = FontWeight.ExtraBold, color = InkPrimary)
                                Text("Potongan ${formatRupiah(v.discountValue)} · Min. ${formatRupiah(v.minOrder)}", fontSize = 12.5.sp, color = InkSecondary)
                                Button(
                                    onClick = {
                                        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                        cm.setPrimaryClip(ClipData.newPlainText("voucher", v.code))
                                        Toast.makeText(context, "Kode ${v.code} disalin!", Toast.LENGTH_SHORT).show()
                                    },
                                    shape = RoundedCornerShape(99.dp)
                                ) {
                                    Icon(Icons.Default.ContentCopy, null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text("Salin Kode Voucher", fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }
            }

            item { Text("VOUCHER TERSEDIA & MILIK SAYA (${state.vouchers.size})", fontSize = 11.5.sp, fontWeight = FontWeight.ExtraBold, color = InkMuted) }

            if (state.vouchers.isEmpty()) {
                item {
                    BouncyGlowCard(cornerRadius = 18.dp) {
                        Text(
                            "Belum ada voucher aktif saat ini. Tukarkan poin di bawah untuk mendapatkan potongan langsung.",
                            modifier = Modifier.padding(16.dp),
                            color = InkMuted,
                            fontSize = 13.sp
                        )
                    }
                }
            } else {
                itemsIndexed(state.vouchers, key = { _, v -> v.id }) { idx, v ->
                    val rem = v.remainingQuota ?: (v.quota - v.usedCount).coerceAtLeast(0)
                    val exp = formatVoucherExpiryLabel(v.expiresAt)
                    val personal = v.isPersonal || !v.ownerId.isNullOrBlank()
                    val benefit = if (v.discountType == "percent") {
                        "Diskon ${v.discountValue}%${if (v.maxDiscount > 0) " (maks ${formatRupiah(v.maxDiscount)})" else ""}"
                    } else {
                        "Potongan ${formatRupiah(v.discountValue)}"
                    }
                    MotionReveal(index = idx.coerceAtMost(5), delayStepMs = 30) {
                        BouncyGlowCard(
                            cornerRadius = 20.dp,
                            containerColor = if (personal) Color(0xFFF5FBF9) else PureWhite,
                            borderColor = if (personal) ForestTeal else HairlineBorder
                        ) {
                            Column(Modifier.fillMaxWidth().padding(15.dp), verticalArrangement = Arrangement.spacedBy(7.dp)) {
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    StatusPill(
                                        if (personal) "Khusus Kamu" else "Promo Umum",
                                        if (personal) ForestTealTint else SoftTray,
                                        if (personal) ForestTeal else InkSecondary
                                    )
                                    StatusPill(
                                        if (personal) "Sisa ${rem}x pakai" else "Sisa $rem/${v.quota} kuota",
                                        if (rem <= 5) TerracottaTint else SapphireTint,
                                        if (rem <= 5) Terracotta else SapphireBlue
                                    )
                                }
                                Text(v.code, fontSize = 18.sp, fontWeight = FontWeight.ExtraBold, color = ForestTeal)
                                Text(v.title, fontSize = 13.5.sp, fontWeight = FontWeight.Bold, color = InkPrimary)
                                Text("$benefit · Min. ${formatRupiah(v.minOrder)}", fontSize = 12.sp, color = InkSecondary)
                                Text(
                                    exp.label,
                                    fontSize = 11.5.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = if (exp.soon) StatusDanger else InkMuted
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                                    OutlinedButton(
                                        onClick = {
                                            val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                            cm.setPrimaryClip(ClipData.newPlainText("voucher", v.code))
                                            Toast.makeText(context, "Kode ${v.code} disalin!", Toast.LENGTH_SHORT).show()
                                        },
                                        shape = RoundedCornerShape(99.dp),
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Icon(Icons.Default.ContentCopy, null, modifier = Modifier.size(14.dp))
                                        Spacer(Modifier.width(5.dp))
                                        Text("Salin", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                    }
                                    Button(
                                        onClick = {
                                            val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                            cm.setPrimaryClip(ClipData.newPlainText("voucher", v.code))
                                            Toast.makeText(context, "Kode ${v.code} disalin — siap tempel di Langkah 3!", Toast.LENGTH_SHORT).show()
                                            onUseVoucher()
                                        },
                                        shape = RoundedCornerShape(99.dp),
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Text("Pakai", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                    }
                                }
                            }
                        }
                    }
                }
            }

            item { Text("TUKAR POIN JADI VOUCHER", fontSize = 11.5.sp, fontWeight = FontWeight.ExtraBold, color = InkMuted) }

            itemsIndexed(summary.rewards) { idx, r ->
                val enough = points >= r.pointsCost
                MotionReveal(index = idx + 1, delayStepMs = 35) {
                    BouncyGlowCard(cornerRadius = 20.dp) {
                        Row(
                            Modifier.fillMaxWidth().padding(16.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text(r.title, fontWeight = FontWeight.ExtraBold, fontSize = 15.5.sp)
                                Text(r.description, fontSize = 12.sp, color = InkSecondary)
                                StatusPill("${r.pointsCost} Poin", ForestTealTint, ForestTeal)
                            }
                            Spacer(Modifier.width(10.dp))
                            Button(
                                onClick = { onRedeem(r.id) { latestVoucher = it } },
                                enabled = enough,
                                shape = RoundedCornerShape(99.dp)
                            ) { Text(if (enough) "Tukar" else "Kurang", fontWeight = FontWeight.Bold) }
                        }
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
                itemsIndexed(summary.history) { idx, log ->
                    val isEarn = log.delta > 0
                    MotionReveal(index = (idx % 6) + 1, delayStepMs = 25) {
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
}

/* ==========================================================================
   2. PRODUCTION SECURITY CENTER SCREEN (Animated Health Card + Modern Sheets)
   ========================================================================== */
@Composable
fun SecurityCenterScreen(
    state: UiState,
    vm: LaundryViewModel,
    initialDialog: String? = null,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val haptic = LocalHapticFeedback.current
    val user = state.user
    var activeDialog by remember { mutableStateOf(initialDialog) }

    // 2FA TOTP state
    var totpData by remember { mutableStateOf<TotpSetupData?>(null) }
    var totpCode by remember { mutableStateOf("") }
    var disablePw by remember { mutableStateOf("") }
    var disable2faCode by remember { mutableStateOf("") }
    var disableOtpCooldown by remember { mutableStateOf(0) }

    // PIN state
    var newPin by remember { mutableStateOf("") }

    // Password state
    var curPw by remember { mutableStateOf("") }
    var newPw by remember { mutableStateOf("") }
    var confirmPw by remember { mutableStateOf("") }
    var setPwOtp by remember { mutableStateOf("") }
    var setPwCooldown by remember { mutableStateOf(0) }

    // Email state
    var newEmail by remember { mutableStateOf("") }
    var emailOtpSent by remember { mutableStateOf(false) }
    var emailOtp by remember { mutableStateOf("") }
    var emailCooldown by remember { mutableStateOf(0) }

    // Preferences state
    val scents = listOf(
        Triple("Sakura Lembut", "Bunga manis & segar", Color(0xFFF6DCE4)),
        Triple("Lavender Segar", "Relaksasi & bersih", Color(0xFFE7E0F6)),
        Triple("Ocean Breeze", "Dingin & menyegarkan", Color(0xFFDCF0FA)),
        Triple("Lily Putih", "Elegan & lembut", Color(0xFFEAF5EC)),
        Triple("Tanpa Pewangi", "Ramah kulit sensitif", Color(0xFFECEAE4))
    )
    var selectedScent by remember(user) { mutableStateOf(user?.preferences?.scent ?: "Sakura Lembut") }
    var orderNotif by remember(user) { mutableStateOf(user?.preferences?.orderNotif != false) }
    var promoNotif by remember(user) { mutableStateOf(user?.preferences?.promoNotif != false) }

    // Deactivate state
    var deactPw by remember { mutableStateOf("") }
    var deactConfirm by remember { mutableStateOf("") }

    LaunchedEffect(Unit) { vm.loadSessions() }
    LaunchedEffect(setPwCooldown) { if (setPwCooldown > 0) { delay(1000); setPwCooldown -= 1 } }
    LaunchedEffect(emailCooldown) { if (emailCooldown > 0) { delay(1000); emailCooldown -= 1 } }
    LaunchedEffect(disableOtpCooldown) { if (disableOtpCooldown > 0) { delay(1000); disableOtpCooldown -= 1 } }

    // Live Security Protection Score
    val hasEmail = !user?.email.isNullOrBlank()
    val hasPw = user?.hasPassword == true
    val has2fa = user?.twoFactor?.enabled == true
    val hasPin = state.hasAppPin
    val securityScore = (if (hasEmail) 25 else 0) + (if (hasPw) 25 else 0) + (if (has2fa) 30 else 0) + (if (hasPin) 20 else 0)
    val animatedScore by animateIntAsState(
        targetValue = securityScore,
        animationSpec = tween(750, easing = FastOutSlowInEasing),
        label = "sec-score"
    )
    val (scoreLabel, scoreFill) = when {
        securityScore >= 85 -> "Sangat Terlindungi" to listOf(MintGlow, ForestTealBright)
        securityScore >= 50 -> "Perlindungan Cukup" to listOf(Color(0xFF7CB8FF), SapphireBlue)
        else -> "Perlu Ditingkatkan" to listOf(Color(0xFFF6A979), Terracotta)
    }

    AmbientMeshContainer {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(18.dp),
            verticalArrangement = Arrangement.spacedBy(15.dp)
        ) {
            item { SubPageTopBar("Pusat Keamanan & Preferensi", onBack) }

            // Animated Security Health Protection Card
            item {
                MotionReveal(index = 0) {
                    MetallicWalletPass(variant = PassVariant.EMERALD) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                StatusPill("PERLINDUNGAN AKUN", Color(0x28FFFFFF), PureWhite)
                                Spacer(Modifier.height(4.dp))
                                Text(scoreLabel, fontSize = 19.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                            }
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(18.dp))
                                    .background(Color(0x24FFFFFF))
                                    .border(1.dp, Color(0x3DFFFFFF), RoundedCornerShape(18.dp))
                                    .padding(horizontal = 14.dp, vertical = 8.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text("$animatedScore%", fontSize = 22.sp, fontWeight = FontWeight.ExtraBold, color = MintGlow)
                            }
                        }

                        Spacer(Modifier.height(14.dp))
                        AnimatedProgressTrack(
                            progress = securityScore / 100f,
                            trackColor = Color(0x2EFFFFFF),
                            fillColors = scoreFill,
                            height = 8.dp
                        )
                        Spacer(Modifier.height(14.dp))

                        val pillars = listOf(
                            Triple("Email Aktif", hasEmail, "email"),
                            Triple("Kata Sandi", hasPw, "password"),
                            Triple("Verifikasi 2FA", has2fa, "2fa"),
                            Triple("Kunci PIN", hasPin, "pin")
                        )
                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            pillars.chunked(2).forEach { row ->
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    row.forEach { (lbl, active, targetKey) ->
                                        Row(
                                            modifier = Modifier
                                                .weight(1f)
                                                .clip(RoundedCornerShape(13.dp))
                                                .background(if (active) Color(0x28FFFFFF) else Color(0x16000000))
                                                .border(
                                                    1.dp,
                                                    if (active) Color(0x458CF0DA) else Color(0x22FFFFFF),
                                                    RoundedCornerShape(13.dp)
                                                )
                                                .clickable {
                                                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                                    if (targetKey == "email") { emailOtpSent = false; newEmail = ""; emailOtp = "" }
                                                    activeDialog = targetKey
                                                }
                                                .padding(horizontal = 10.dp, vertical = 8.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(7.dp)
                                        ) {
                                            Icon(
                                                imageVector = if (active) Icons.Default.CheckCircle else Icons.Default.RadioButtonUnchecked,
                                                contentDescription = null,
                                                tint = if (active) MintGlow else Color(0x99FFFFFF),
                                                modifier = Modifier.size(16.dp)
                                            )
                                            Text(
                                                lbl,
                                                fontSize = 12.sp,
                                                fontWeight = FontWeight.Bold,
                                                color = PureWhite,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                        }
                                    }
                                }
                            }
                        }

                        if (!has2fa) {
                            Spacer(Modifier.height(14.dp))
                            Button(
                                onClick = {
                                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                    activeDialog = "2fa"
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = PureWhite, contentColor = ForestTealDark),
                                shape = RoundedCornerShape(99.dp),
                                modifier = Modifier.fillMaxWidth().height(44.dp)
                            ) {
                                Icon(Icons.Default.VerifiedUser, null, modifier = Modifier.size(17.dp))
                                Spacer(Modifier.width(7.dp))
                                Text("Aktifkan Verifikasi 2 Langkah (2FA)", fontWeight = FontWeight.ExtraBold, fontSize = 13.sp)
                            }
                        }
                    }
                }
            }

            // Grouped Security & Account Controls
            item {
                MotionReveal(index = 1) {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("KREDENSIAL & PREFERENSI", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = InkMuted)
                        BouncyGlowCard(cornerRadius = 24.dp) {
                            GroupedRowItem(
                                icon = Icons.Default.Key,
                                iconBg = ForestTealTint,
                                iconFg = ForestTeal,
                                title = if (hasPw) "Ubah Kata Sandi" else "Buat Kata Sandi Akun",
                                subtitle = "Otomatis keluarkan perangkat lain setelah diubah",
                                badgeText = if (hasPw) "Terpasang" else "Google",
                                badgeBg = if (hasPw) ForestTealTint else Color(0xFFE6F0FC),
                                badgeFg = if (hasPw) ForestTeal else SapphireBlue,
                                onClick = {
                                    curPw = ""; newPw = ""; confirmPw = ""; setPwOtp = ""
                                    activeDialog = "password"
                                }
                            )
                            HorizontalDivider(color = HairlineBorder)
                            GroupedRowItem(
                                icon = Icons.Default.MarkEmailRead,
                                iconBg = Color(0xFFE6F0FC),
                                iconFg = SapphireBlue,
                                title = "Ganti Alamat Email",
                                subtitle = user?.email ?: "-",
                                badgeText = "OTP",
                                badgeBg = Color(0xFFE6F0FC),
                                badgeFg = SapphireBlue,
                                onClick = {
                                    emailOtpSent = false; newEmail = ""; emailOtp = ""
                                    activeDialog = "email"
                                }
                            )
                            HorizontalDivider(color = HairlineBorder)
                            GroupedRowItem(
                                icon = Icons.Default.VerifiedUser,
                                iconBg = if (has2fa) StatusSuccessBg else TerracottaTint,
                                iconFg = if (has2fa) StatusSuccess else Terracotta,
                                title = "Verifikasi 2 Langkah (2FA)",
                                subtitle = if (has2fa)
                                    "Aktif via ${if (user?.twoFactor?.method == "totp") "Authenticator" else "OTP Email"}"
                                else "Lindungi proses masuk dengan kode 6 digit",
                                badgeText = if (has2fa) "Aktif" else "Nonaktif",
                                badgeBg = if (has2fa) StatusSuccessBg else TerracottaTint,
                                badgeFg = if (has2fa) StatusSuccess else Terracotta,
                                onClick = {
                                    totpData = null; totpCode = ""; disablePw = ""; disable2faCode = ""
                                    activeDialog = "2fa"
                                }
                            )
                            HorizontalDivider(color = HairlineBorder)
                            GroupedRowItem(
                                icon = Icons.Default.Lock,
                                iconBg = if (hasPin) ForestTealTint else SoftTray,
                                iconFg = if (hasPin) ForestTeal else InkPrimary,
                                title = "Kunci PIN Aplikasi",
                                subtitle = if (hasPin) "PIN 4 digit melindungi akses aplikasi" else "Pasang PIN 4 digit saat membuka aplikasi",
                                badgeText = if (hasPin) "PIN On" else "Off",
                                badgeBg = if (hasPin) ForestTealTint else SoftTray,
                                badgeFg = if (hasPin) ForestTeal else InkMuted,
                                onClick = { newPin = ""; activeDialog = "pin" }
                            )
                            HorizontalDivider(color = HairlineBorder)
                            GroupedRowItem(
                                icon = Icons.Default.AutoAwesome,
                                iconBg = TerracottaTint,
                                iconFg = Terracotta,
                                title = "Preferensi Parfum & Notifikasi",
                                subtitle = "Parfum favorit: ${user?.preferences?.scent ?: "Sakura Lembut"}",
                                onClick = { activeDialog = "prefs" }
                            )
                        }
                    }
                }
            }

            // Active Devices & Sessions Card
            item {
                MotionReveal(index = 2) {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("PERANGKAT & SESI LOGIN", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = InkMuted)
                        BouncyGlowCard(cornerRadius = 24.dp) {
                            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                Row(
                                    Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text("Perangkat Terhubung", fontWeight = FontWeight.ExtraBold, fontSize = 15.5.sp)
                                    TextButton(
                                        onClick = { vm.logoutAllOtherDevices() },
                                        contentPadding = PaddingValues(horizontal = 8.dp, vertical = 0.dp)
                                    ) {
                                        Text("Keluar Semua Lain", color = Terracotta, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                                    }
                                }
                                if (state.loginSessions.isEmpty()) {
                                    Text("Belum ada riwayat perangkat.", fontSize = 12.5.sp, color = InkMuted)
                                } else {
                                    state.loginSessions.take(6).forEachIndexed { idx, s ->
                                        if (idx > 0) HorizontalDivider(color = HairlineBorder)
                                        val isMobile = s.platform.contains("android", true) || s.deviceName.contains("android", true) || s.deviceName.contains("phone", true)
                                        Row(
                                            Modifier.fillMaxWidth().padding(vertical = 2.dp),
                                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Box(
                                                modifier = Modifier
                                                    .size(38.dp)
                                                    .clip(RoundedCornerShape(12.dp))
                                                    .background(if (s.isCurrentVersion) ForestTealTint else SoftTray),
                                                contentAlignment = Alignment.Center
                                            ) {
                                                Icon(
                                                    imageVector = if (isMobile) Icons.Default.Smartphone else Icons.Default.Computer,
                                                    contentDescription = null,
                                                    tint = if (s.isCurrentVersion) ForestTeal else InkMuted,
                                                    modifier = Modifier.size(19.dp)
                                                )
                                            }
                                            Column(Modifier.weight(1f)) {
                                                Text("${s.deviceName} (${s.platform})", fontWeight = FontWeight.Bold, fontSize = 13.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                                Text("IP ${s.ipAddress.ifBlank { "-" }}", fontSize = 11.5.sp, color = InkMuted)
                                            }
                                            Row(
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.spacedBy(5.dp),
                                                modifier = Modifier
                                                    .clip(RoundedCornerShape(99.dp))
                                                    .background(if (s.isCurrentVersion) StatusSuccessBg else SoftTray)
                                                    .padding(horizontal = 9.dp, vertical = 4.dp)
                                            ) {
                                                if (s.isCurrentVersion) PulsingLiveDot(color = StatusSuccess, size = 6.dp)
                                                Text(
                                                    if (s.isCurrentVersion) "Aktif" else "Keluar",
                                                    fontSize = 11.sp,
                                                    fontWeight = FontWeight.ExtraBold,
                                                    color = if (s.isCurrentVersion) StatusSuccess else InkMuted
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // Danger Zone
            item {
                MotionReveal(index = 3) {
                    BouncyGlowCard(cornerRadius = 22.dp, borderColor = Color(0x2EC53030)) {
                        GroupedRowItem(
                            icon = Icons.Default.Warning,
                            iconBg = StatusDangerBg,
                            iconFg = StatusDanger,
                            title = "Nonaktifkan Akun",
                            subtitle = "Tutup akses akun Anda secara mandiri",
                            titleColor = StatusDanger,
                            onClick = { deactPw = ""; deactConfirm = ""; activeDialog = "deactivate" }
                        )
                    }
                }
            }
        }
    }

    /* ==================== MODERN ANIMATED BOTTOM SHEETS ==================== */
    when (activeDialog) {
        /* 1. UBAH / BUAT KATA SANDI SHEET */
        "password" -> {
            val pwStrong = newPw.length >= 8 && newPw.any { it.isUpperCase() } && newPw.any { it.isLowerCase() } && newPw.any { it.isDigit() }
            val pwMatches = confirmPw.isNotEmpty() && confirmPw == newPw
            val authReady = if (hasPw) curPw.isNotBlank() else setPwOtp.length == 6

            PremiumBottomSheet(onDismissRequest = { activeDialog = null }) {
                SecurityHeroBanner(
                    icon = Icons.Default.Key,
                    title = if (hasPw) "Ubah Kata Sandi" else "Buat Kata Sandi Akun",
                    subtitle = if (hasPw) "Perangkat lain otomatis keluar setelah kata sandi diperbarui"
                    else "Verifikasi OTP email lalu buat sandi agar bisa masuk tanpa Google",
                    tone = HeroTone.EMERALD
                )

                if (hasPw) {
                    ModernPasswordField(
                        label = "Kata Sandi Saat Ini",
                        value = curPw,
                        onValueChange = { curPw = it },
                        placeholder = "Masukkan sandi lama Anda",
                        leadingIcon = Icons.Default.Lock
                    )
                } else {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(ForestTealTint)
                            .padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(
                            Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Verifikasi OTP Email", fontWeight = FontWeight.ExtraBold, fontSize = 13.sp, color = ForestTealDark)
                            FilledTonalButton(
                                onClick = {
                                    vm.requestSetPasswordOtp()
                                    setPwCooldown = 60
                                },
                                enabled = setPwCooldown == 0,
                                shape = RoundedCornerShape(99.dp),
                                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp)
                            ) {
                                Text(
                                    if (setPwCooldown > 0) "Kirim Ulang (${setPwCooldown}d)" else "Kirim Kode OTP",
                                    fontSize = 11.5.sp,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }
                        Text("Kode 6 digit dikirim ke ${user?.email ?: "email Anda"}.", fontSize = 11.5.sp, color = ForestTeal)
                    }
                    OtpDigitBoxes(value = setPwOtp, onValueChange = { setPwOtp = it }, label = "Kode OTP Email")
                }

                ModernPasswordField(
                    label = "Kata Sandi Baru",
                    value = newPw,
                    onValueChange = { newPw = it },
                    placeholder = "Min. 8 karakter, huruf besar, kecil & angka",
                    leadingIcon = Icons.Default.Key
                )

                AnimatedPasswordStrengthMeter(password = newPw)

                ModernPasswordField(
                    label = "Konfirmasi Kata Sandi Baru",
                    value = confirmPw,
                    onValueChange = { confirmPw = it },
                    placeholder = "Ketik ulang kata sandi baru",
                    leadingIcon = Icons.Default.VerifiedUser,
                    isError = confirmPw.isNotEmpty() && !pwMatches
                )

                AnimatedVisibility(
                    visible = confirmPw.isNotEmpty(),
                    enter = fadeIn() + expandVertically(),
                    exit = fadeOut() + shrinkVertically()
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(if (pwMatches) StatusSuccessBg else StatusDangerBg)
                            .padding(horizontal = 12.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = if (pwMatches) Icons.Default.CheckCircle else Icons.Default.Cancel,
                            contentDescription = null,
                            tint = if (pwMatches) StatusSuccess else StatusDanger,
                            modifier = Modifier.size(17.dp)
                        )
                        Text(
                            if (pwMatches) "Kata sandi baru cocok dan siap disimpan." else "Konfirmasi kata sandi belum cocok.",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                            color = if (pwMatches) StatusSuccess else StatusDanger
                        )
                    }
                }

                Button(
                    onClick = {
                        vm.updateProfile(
                            currentPw = curPw.takeIf { hasPw },
                            newPw = newPw,
                            setPasswordOtp = setPwOtp.takeIf { !hasPw }
                        ) {
                            curPw = ""; newPw = ""; confirmPw = ""; setPwOtp = ""
                            activeDialog = null
                        }
                    },
                    enabled = !state.isLoading && authReady && pwStrong && pwMatches,
                    shape = RoundedCornerShape(99.dp),
                    modifier = Modifier.fillMaxWidth().height(52.dp)
                ) {
                    if (state.isLoading) {
                        CircularProgressIndicator(modifier = Modifier.size(19.dp), color = PureWhite, strokeWidth = 2.dp)
                    } else {
                        Icon(Icons.Default.Check, null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(7.dp))
                        Text("Simpan Kata Sandi Baru", fontWeight = FontWeight.ExtraBold, fontSize = 14.5.sp)
                    }
                }
            }
        }

        /* 2. GANTI ALAMAT EMAIL (2-STEP ANIMATED STEPPER + 6-BOX OTP) */
        "email" -> {
            val bounceTransition = rememberInfiniteTransition(label = "email-arrow")
            val arrowBob by bounceTransition.animateFloat(
                initialValue = -3f,
                targetValue = 4f,
                animationSpec = infiniteRepeatable(tween(800, easing = FastOutSlowInEasing), RepeatMode.Reverse),
                label = "arrow-bob"
            )
            val stepProgress by animateFloatAsState(
                targetValue = if (emailOtpSent) 1f else 0.15f,
                animationSpec = spring(dampingRatio = 0.8f, stiffness = Spring.StiffnessLow),
                label = "email-step-bar"
            )

            PremiumBottomSheet(onDismissRequest = { activeDialog = null }) {
                SecurityHeroBanner(
                    icon = Icons.Default.MarkEmailRead,
                    title = "Ganti Alamat Email",
                    subtitle = "Kami mengirim kode OTP 6 digit untuk memverifikasi email baru Anda",
                    tone = HeroTone.SAPPHIRE
                )

                // Animated 2-Step Horizontal Stepper
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(Color(0xFFF6F5F1))
                        .padding(horizontal = 14.dp, vertical = 11.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Box(
                            modifier = Modifier
                                .size(24.dp)
                                .clip(CircleShape)
                                .background(ForestTeal),
                            contentAlignment = Alignment.Center
                        ) {
                            if (emailOtpSent) {
                                Icon(Icons.Default.Check, null, tint = PureWhite, modifier = Modifier.size(14.dp))
                            } else {
                                Text("1", color = PureWhite, fontSize = 12.sp, fontWeight = FontWeight.ExtraBold)
                            }
                        }
                        Text("Email Baru", fontSize = 12.sp, fontWeight = FontWeight.ExtraBold, color = InkPrimary)
                    }
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .height(4.dp)
                            .clip(RoundedCornerShape(99.dp))
                            .background(Color(0x2011181C))
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth(stepProgress)
                                .fillMaxHeight()
                                .clip(RoundedCornerShape(99.dp))
                                .background(ForestTeal)
                        )
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Box(
                            modifier = Modifier
                                .size(24.dp)
                                .clip(CircleShape)
                                .background(if (emailOtpSent) ForestTeal else Color(0x2211181C)),
                            contentAlignment = Alignment.Center
                        ) {
                            Text("2", color = if (emailOtpSent) PureWhite else InkMuted, fontSize = 12.sp, fontWeight = FontWeight.ExtraBold)
                        }
                        Text(
                            "Verifikasi OTP",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = if (emailOtpSent) InkPrimary else InkMuted
                        )
                    }
                }

                AnimatedContent(
                    targetState = emailOtpSent,
                    transitionSpec = {
                        val dir = if (targetState) 1 else -1
                        (slideInHorizontally(tween(280, easing = FastOutSlowInEasing)) { dir * it / 3 } + fadeIn(tween(220))) togetherWith
                            (slideOutHorizontally(tween(200)) { -dir * it / 3 } + fadeOut(tween(160)))
                    },
                    label = "email-flow"
                ) { sent ->
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        if (!sent) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(16.dp))
                                    .background(Color(0xFFF6F5F1))
                                    .border(1.dp, HairlineBorder, RoundedCornerShape(16.dp))
                                    .padding(13.dp),
                                verticalArrangement = Arrangement.spacedBy(3.dp)
                            ) {
                                Text("EMAIL SAAT INI", fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, color = InkMuted)
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Text(user?.email ?: "-", fontWeight = FontWeight.Bold, fontSize = 14.sp, color = InkPrimary, modifier = Modifier.weight(1f))
                                    StatusPill("Aktif", ForestTealTint, ForestTeal)
                                }
                            }

                            Box(modifier = Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                                Box(
                                    modifier = Modifier
                                        .size(34.dp)
                                        .graphicsLayer { translationY = arrowBob }
                                        .clip(CircleShape)
                                        .background(ForestTealTint),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(Icons.Default.ArrowDownward, null, tint = ForestTeal, modifier = Modifier.size(18.dp))
                                }
                            }

                            OutlinedTextField(
                                value = newEmail,
                                onValueChange = { newEmail = it.trim() },
                                label = { Text("Alamat Email Baru") },
                                placeholder = { Text("nama.baru@email.com", color = InkMuted) },
                                leadingIcon = { Icon(Icons.Default.Email, null, tint = SapphireBlue, modifier = Modifier.size(19.dp)) },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                                singleLine = true,
                                shape = RoundedCornerShape(16.dp),
                                colors = OutlinedTextFieldDefaults.colors(
                                    focusedBorderColor = SapphireBlue,
                                    unfocusedBorderColor = HairlineBorder,
                                    focusedContainerColor = Color(0xFFFAFBF9),
                                    unfocusedContainerColor = Color(0xFFF6F5F1)
                                ),
                                modifier = Modifier.fillMaxWidth()
                            )

                            Button(
                                onClick = {
                                    vm.requestChangeEmail(newEmail) {
                                        emailOtpSent = true
                                        emailCooldown = 60
                                    }
                                },
                                enabled = !state.isLoading && newEmail.contains("@") && newEmail.contains(".") && !newEmail.equals(user?.email, true),
                                shape = RoundedCornerShape(99.dp),
                                modifier = Modifier.fillMaxWidth().height(52.dp)
                            ) {
                                Text(if (state.isLoading) "Mengirim OTP..." else "Kirim Kode OTP ke Email Baru", fontWeight = FontWeight.ExtraBold)
                            }
                        } else {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(16.dp))
                                    .background(StatusSuccessBg)
                                    .padding(13.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Icon(Icons.Default.CheckCircle, null, tint = StatusSuccess, modifier = Modifier.size(22.dp))
                                Column(Modifier.weight(1f)) {
                                    Text("Kode OTP Terkirim!", fontWeight = FontWeight.ExtraBold, fontSize = 13.5.sp, color = StatusSuccess)
                                    Text("Cek kotak masuk $newEmail lalu masukkan 6 digit kode di bawah.", fontSize = 12.sp, color = ForestTealDark)
                                }
                            }

                            OtpDigitBoxes(value = emailOtp, onValueChange = { emailOtp = it }, label = "Kode Verifikasi Email Baru")

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                TextButton(onClick = { emailOtpSent = false; emailOtp = "" }) {
                                    Text("← Ubah Email", color = InkSecondary, fontWeight = FontWeight.Bold)
                                }
                                TextButton(
                                    onClick = {
                                        vm.requestChangeEmail(newEmail) { emailCooldown = 60 }
                                    },
                                    enabled = emailCooldown == 0 && !state.isLoading
                                ) {
                                    Text(
                                        if (emailCooldown > 0) "Kirim Ulang (${emailCooldown}d)" else "Kirim Ulang OTP",
                                        color = if (emailCooldown == 0) ForestTeal else InkMuted,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }

                            Button(
                                onClick = {
                                    vm.confirmChangeEmail(newEmail, emailOtp) {
                                        emailOtpSent = false; emailOtp = ""; newEmail = ""
                                        activeDialog = null
                                    }
                                },
                                enabled = !state.isLoading && emailOtp.length == 6,
                                shape = RoundedCornerShape(99.dp),
                                modifier = Modifier.fillMaxWidth().height(52.dp)
                            ) {
                                Text(if (state.isLoading) "Memverifikasi..." else "Verifikasi & Ganti Email", fontWeight = FontWeight.ExtraBold)
                            }
                        }
                    }
                }
            }
        }

        /* 3. VERIFIKASI 2 LANGKAH (2FA) SHEET */
        "2fa" -> {
            val modeKey = when {
                has2fa -> "active"
                totpData != null -> "totp_setup"
                else -> "choose"
            }

            PremiumBottomSheet(onDismissRequest = { activeDialog = null; totpData = null }) {
                AnimatedContent(
                    targetState = modeKey,
                    transitionSpec = {
                        (slideInHorizontally(tween(260)) { it / 4 } + fadeIn(tween(220))) togetherWith
                            (slideOutHorizontally(tween(180)) { -it / 4 } + fadeOut(tween(160)))
                    },
                    label = "2fa-sheet"
                ) { mode ->
                    Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                        when (mode) {
                            "active" -> {
                                SecurityHeroBanner(
                                    icon = Icons.Default.VerifiedUser,
                                    title = "2FA Sedang Aktif",
                                    subtitle = "Metode: ${if (user?.twoFactor?.method == "totp") "Google / Authy Authenticator" else "OTP Email setiap login"}",
                                    tone = HeroTone.EMERALD
                                )
                                Text("Untuk menonaktifkan verifikasi 2 langkah, konfirmasi identitas Anda di bawah ini.", fontSize = 13.sp, color = InkSecondary)
                                if (hasPw) {
                                    ModernPasswordField(
                                        label = "Konfirmasi Kata Sandi",
                                        value = disablePw,
                                        onValueChange = { disablePw = it },
                                        placeholder = "Masukkan kata sandi akun"
                                    )
                                } else {
                                    OtpDigitBoxes(
                                        value = disable2faCode,
                                        onValueChange = { disable2faCode = it },
                                        label = if (user?.twoFactor?.method == "totp") "Kode 6 Digit Authenticator" else "Kode OTP Email"
                                    )
                                    if (user?.twoFactor?.method != "totp") {
                                        TextButton(
                                            onClick = { vm.requestDisable2FaOtp(); disableOtpCooldown = 60 },
                                            enabled = disableOtpCooldown == 0
                                        ) {
                                            Text(
                                                if (disableOtpCooldown > 0) "Kirim Ulang (${disableOtpCooldown}d)" else "Kirim Kode OTP ke Email",
                                                color = ForestTeal,
                                                fontWeight = FontWeight.Bold
                                            )
                                        }
                                    }
                                }
                                Button(
                                    onClick = {
                                        vm.disable2Fa(disablePw, disable2faCode) {
                                            disablePw = ""; disable2faCode = ""; activeDialog = null
                                        }
                                    },
                                    enabled = !state.isLoading && (if (hasPw) disablePw.isNotBlank() else disable2faCode.length == 6),
                                    colors = ButtonDefaults.buttonColors(containerColor = StatusDanger),
                                    shape = RoundedCornerShape(99.dp),
                                    modifier = Modifier.fillMaxWidth().height(50.dp)
                                ) { Text("Nonaktifkan Verifikasi 2FA", fontWeight = FontWeight.ExtraBold) }
                            }

                            "totp_setup" -> {
                                SecurityHeroBanner(
                                    icon = Icons.Default.QrCode,
                                    title = "Pindai QR Authenticator",
                                    subtitle = "Buka Google Authenticator atau Authy lalu pindai kode QR di bawah",
                                    tone = HeroTone.EMERALD
                                )
                                Column(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    QrTicketImage(content = totpData!!.otpauthUrl, size = 164.dp)
                                    Surface(
                                        shape = RoundedCornerShape(14.dp),
                                        color = Color(0xFFF6F5F1),
                                        border = BorderStroke(1.dp, HairlineBorder),
                                        modifier = Modifier.clickable {
                                            val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                            cm.setPrimaryClip(ClipData.newPlainText("totp-secret", totpData!!.secret))
                                            Toast.makeText(context, "Kode rahasia disalin!", Toast.LENGTH_SHORT).show()
                                        }
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                                        ) {
                                            Text(totpData!!.secret, fontSize = 12.sp, fontWeight = FontWeight.ExtraBold, color = InkPrimary)
                                            Icon(Icons.Default.ContentCopy, "Salin", tint = ForestTeal, modifier = Modifier.size(16.dp))
                                        }
                                    }
                                }
                                OtpDigitBoxes(value = totpCode, onValueChange = { totpCode = it }, label = "Kode 6 Digit Authenticator")
                                Button(
                                    onClick = {
                                        vm.enableTotp(totpCode) {
                                            totpData = null; totpCode = ""; activeDialog = null
                                        }
                                    },
                                    enabled = !state.isLoading && totpCode.length == 6,
                                    shape = RoundedCornerShape(99.dp),
                                    modifier = Modifier.fillMaxWidth().height(52.dp)
                                ) { Text("Verifikasi & Aktifkan Authenticator", fontWeight = FontWeight.ExtraBold) }
                                TextButton(
                                    onClick = { totpData = null; totpCode = "" },
                                    modifier = Modifier.align(Alignment.CenterHorizontally)
                                ) { Text("← Pilih Metode Lain", color = InkSecondary, fontWeight = FontWeight.Bold) }
                            }

                            else -> {
                                SecurityHeroBanner(
                                    icon = Icons.Default.Security,
                                    title = "Pilih Metode 2FA",
                                    subtitle = "Tambahkan lapisan verifikasi ekstra setiap kali akun Anda diakses",
                                    tone = HeroTone.SAPPHIRE
                                )
                                BouncyGlowCard(
                                    cornerRadius = 20.dp,
                                    borderColor = ForestTeal,
                                    containerColor = Color(0xFFF4FBF8),
                                    onClick = { vm.setupTotp { totpData = it } }
                                ) {
                                    Row(
                                        Modifier.fillMaxWidth().padding(16.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                                    ) {
                                        Box(
                                            Modifier.size(44.dp).clip(RoundedCornerShape(14.dp)).background(ForestTeal),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Icon(Icons.Default.QrCode, null, tint = PureWhite, modifier = Modifier.size(22.dp))
                                        }
                                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                                Text("Authenticator App", fontWeight = FontWeight.ExtraBold, fontSize = 14.5.sp)
                                                StatusPill("Direkomendasikan", ForestTealTint, ForestTeal)
                                            }
                                            Text("Google Authenticator / Authy · Kode offline 30 detik", fontSize = 12.sp, color = InkSecondary)
                                        }
                                        Icon(Icons.Default.ChevronRight, null, tint = ForestTeal)
                                    }
                                }
                                BouncyGlowCard(
                                    cornerRadius = 20.dp,
                                    onClick = { vm.enableEmail2Fa(); activeDialog = null }
                                ) {
                                    Row(
                                        Modifier.fillMaxWidth().padding(16.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                                    ) {
                                        Box(
                                            Modifier.size(44.dp).clip(RoundedCornerShape(14.dp)).background(Color(0xFFE6F0FC)),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Icon(Icons.Default.Email, null, tint = SapphireBlue, modifier = Modifier.size(22.dp))
                                        }
                                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                            Text("OTP Email Setiap Masuk", fontWeight = FontWeight.ExtraBold, fontSize = 14.5.sp)
                                            Text("Kirim kode 6 digit otomatis ke ${user?.email ?: "email Anda"}", fontSize = 12.sp, color = InkSecondary)
                                        }
                                        Icon(Icons.Default.ChevronRight, null, tint = InkMuted)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        /* 4. KUNCI PIN APLIKASI SHEET */
        "pin" -> {
            PremiumBottomSheet(onDismissRequest = { activeDialog = null }) {
                SecurityHeroBanner(
                    icon = Icons.Default.Lock,
                    title = "Kunci PIN Aplikasi",
                    subtitle = "Lindungi saldo poin & riwayat transaksi dengan PIN 4 digit lokal",
                    tone = HeroTone.EMERALD
                )

                // Live 4-Dot Animated Visual Preview
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(Color(0xFFF6F5F1))
                        .padding(vertical = 18.dp),
                    horizontalArrangement = Arrangement.spacedBy(18.dp, Alignment.CenterHorizontally),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    repeat(4) { idx ->
                        val filled = idx < newPin.length
                        val scale by animateFloatAsState(
                            targetValue = if (filled) 1.25f else 1f,
                            animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy),
                            label = "pin-sheet-dot-$idx"
                        )
                        val color by animateColorAsState(if (filled) ForestTeal else Color(0x2811181C), tween(180), label = "pin-c-$idx")
                        Box(
                            modifier = Modifier
                                .size(18.dp)
                                .graphicsLayer { scaleX = scale; scaleY = scale }
                                .clip(CircleShape)
                                .background(color)
                        )
                    }
                }

                ModernPasswordField(
                    label = "PIN Baru (4 Angka)",
                    value = newPin,
                    onValueChange = { newPin = it.filter(Char::isDigit).take(4) },
                    placeholder = "Contoh: 1234",
                    leadingIcon = Icons.Default.Pin
                )

                Button(
                    onClick = {
                        vm.setAppPin(newPin)
                        newPin = ""
                        activeDialog = null
                    },
                    enabled = newPin.length == 4,
                    shape = RoundedCornerShape(99.dp),
                    modifier = Modifier.fillMaxWidth().height(52.dp)
                ) { Text("Simpan Kunci PIN", fontWeight = FontWeight.ExtraBold) }

                if (hasPin) {
                    OutlinedButton(
                        onClick = { vm.setAppPin(null); newPin = ""; activeDialog = null },
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = StatusDanger),
                        border = BorderStroke(1.dp, Color(0x45C53030)),
                        shape = RoundedCornerShape(99.dp),
                        modifier = Modifier.fillMaxWidth().height(46.dp)
                    ) { Text("Matikan Kunci PIN", fontWeight = FontWeight.Bold) }
                }
            }
        }

        /* 5. PREFERENSI PARFUM & NOTIFIKASI SHEET (SELECTABLE SCENT CARDS) */
        "prefs" -> {
            PremiumBottomSheet(onDismissRequest = { activeDialog = null }) {
                SecurityHeroBanner(
                    icon = Icons.Default.AutoAwesome,
                    title = "Parfum & Notifikasi",
                    subtitle = "Pilihan aroma otomatis diterapkan pada pesanan cucian Anda",
                    tone = HeroTone.AMBER
                )

                Text("AROMA PARFUM FAVORIT", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = InkMuted)

                Column(verticalArrangement = Arrangement.spacedBy(9.dp)) {
                    scents.chunked(2).forEach { pair ->
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(9.dp)) {
                            pair.forEach { (scentName, scentDesc, scentSwatch) ->
                                val selected = selectedScent == scentName
                                val cardScale by animateFloatAsState(
                                    targetValue = if (selected) 1.015f else 1f,
                                    animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy),
                                    label = "scent-$scentName"
                                )
                                val borderCol by animateColorAsState(if (selected) ForestTeal else HairlineBorder, tween(200), label = "sc-b")
                                val bgCol by animateColorAsState(if (selected) ForestTealTint else Color(0xFFF8F7F3), tween(200), label = "sc-bg")

                                Box(
                                    modifier = Modifier
                                        .weight(1f)
                                        .graphicsLayer { scaleX = cardScale; scaleY = cardScale }
                                        .clip(RoundedCornerShape(18.dp))
                                        .background(bgCol)
                                        .border(if (selected) 1.8.dp else 1.dp, borderCol, RoundedCornerShape(18.dp))
                                        .clickable {
                                            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                            selectedScent = scentName
                                        }
                                        .padding(12.dp)
                                ) {
                                    Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
                                        Row(
                                            Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Box(
                                                Modifier
                                                    .size(24.dp)
                                                    .clip(CircleShape)
                                                    .background(scentSwatch)
                                                    .border(1.dp, Color(0x18000000), CircleShape)
                                            )
                                            AnimatedVisibility(visible = selected, enter = scaleIn() + fadeIn(), exit = fadeOut()) {
                                                Icon(Icons.Default.CheckCircle, null, tint = ForestTeal, modifier = Modifier.size(19.dp))
                                            }
                                        }
                                        Text(scentName, fontWeight = FontWeight.ExtraBold, fontSize = 13.sp, color = InkPrimary)
                                        Text(scentDesc, fontSize = 11.sp, color = InkSecondary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    }
                                }
                            }
                            if (pair.size == 1) Spacer(Modifier.weight(1f))
                        }
                    }
                }

                Text("NOTIFIKASI APLIKASI", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = InkMuted)

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(Color(0xFFF8F7F3))
                        .border(1.dp, HairlineBorder, RoundedCornerShape(18.dp))
                ) {
                    Row(
                        Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(Modifier.weight(1f)) {
                            Text("Pembaruan Status Cucian", fontWeight = FontWeight.Bold, fontSize = 13.5.sp)
                            Text("Info saat kurir menjemput, mencuci, hingga selesai", fontSize = 11.5.sp, color = InkMuted)
                        }
                        Switch(checked = orderNotif, onCheckedChange = { orderNotif = it })
                    }
                    HorizontalDivider(color = HairlineBorder)
                    Row(
                        Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(Modifier.weight(1f)) {
                            Text("Info Promo & Voucher Eksklusif", fontWeight = FontWeight.Bold, fontSize = 13.5.sp)
                            Text("Dapatkan kode diskon musiman & bonus poin", fontSize = 11.5.sp, color = InkMuted)
                        }
                        Switch(checked = promoNotif, onCheckedChange = { promoNotif = it })
                    }
                }

                Button(
                    onClick = {
                        vm.updateProfile(preferences = UserPreferencesDto(selectedScent, orderNotif, promoNotif)) {
                            activeDialog = null
                        }
                    },
                    enabled = !state.isLoading,
                    shape = RoundedCornerShape(99.dp),
                    modifier = Modifier.fillMaxWidth().height(52.dp)
                ) { Text("Simpan Preferensi", fontWeight = FontWeight.ExtraBold) }
            }
        }

        /* 6. NONAKTIFKAN AKUN SHEET */
        "deactivate" -> {
            PremiumBottomSheet(onDismissRequest = { activeDialog = null }) {
                SecurityHeroBanner(
                    icon = Icons.Default.Warning,
                    title = "Nonaktifkan Akun",
                    subtitle = "Akun akan langsung keluar dari seluruh perangkat aktif",
                    tone = HeroTone.DANGER
                )
                if (hasPw) {
                    ModernPasswordField(
                        label = "Konfirmasi Kata Sandi",
                        value = deactPw,
                        onValueChange = { deactPw = it },
                        placeholder = "Masukkan kata sandi Anda"
                    )
                } else {
                    OutlinedTextField(
                        value = deactConfirm,
                        onValueChange = { deactConfirm = it.uppercase() },
                        label = { Text("Ketik NONAKTIFKAN untuk konfirmasi") },
                        singleLine = true,
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                }
                Button(
                    onClick = {
                        vm.deactivateAccount(deactPw.takeIf { hasPw }, deactConfirm) { activeDialog = null }
                    },
                    enabled = !state.isLoading && (if (hasPw) deactPw.isNotBlank() else deactConfirm == "NONAKTIFKAN"),
                    colors = ButtonDefaults.buttonColors(containerColor = StatusDanger),
                    shape = RoundedCornerShape(99.dp),
                    modifier = Modifier.fillMaxWidth().height(52.dp)
                ) { Text("Ya, Nonaktifkan Akun Saya", fontWeight = FontWeight.ExtraBold) }
            }
        }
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
            itemsIndexed(state.outlets) { idx, out ->
                MotionReveal(index = idx, delayStepMs = 35) {
                    BouncyGlowCard(cornerRadius = 20.dp) {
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
    }

    if (open) {
        PremiumBottomSheet(onDismissRequest = { open = false }) {
            SecurityHeroBanner(
                icon = Icons.Default.Store,
                title = "Tambah Cabang Outlet",
                subtitle = "Daftarkan cabang baru ke ekosistem LaundryKu Cirebon",
                tone = HeroTone.EMERALD
            )
            OutlinedTextField(value = code, onValueChange = { code = it.uppercase() }, label = { Text("Kode Cabang (mis. CPT-03)") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Nama Cabang") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = address, onValueChange = { address = it }, label = { Text("Alamat Lengkap") }, shape = RoundedCornerShape(16.dp), maxLines = 2, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = phone, onValueChange = { phone = it }, label = { Text("No. Telepon") }, shape = RoundedCornerShape(16.dp), singleLine = true, modifier = Modifier.fillMaxWidth())
            Button(
                onClick = {
                    onCreateOutlet(OutletPayload(code.trim(), name.trim(), address.trim(), phone.trim())) {
                        open = false; code = ""; name = ""; address = ""
                    }
                },
                enabled = code.isNotBlank() && name.isNotBlank() && address.isNotBlank(),
                shape = RoundedCornerShape(99.dp),
                modifier = Modifier.fillMaxWidth().height(52.dp)
            ) { Text("Simpan Cabang", fontWeight = FontWeight.ExtraBold) }
        }
    }
}
