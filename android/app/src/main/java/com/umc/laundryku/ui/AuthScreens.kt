package com.umc.laundryku.ui

import android.app.Activity
import android.content.ClipboardManager
import android.content.Context
import android.content.ContextWrapper
import android.content.Intent
import android.provider.Settings
import android.util.Log
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Calculate
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.umc.laundryku.BuildConfig
import com.umc.laundryku.R
import com.umc.laundryku.data.AuthResponseData
import com.umc.laundryku.data.EstimateOrderData
import com.umc.laundryku.data.OrderDto
import com.umc.laundryku.data.ServiceDto
import com.umc.laundryku.ui.theme.*
import kotlinx.coroutines.launch

private tailrec fun Context.findActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivity()
    else -> null
}

@Composable
fun BrandHeader(subtitle: String) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        Box(
            modifier = Modifier
                .size(46.dp)
                .clip(RoundedCornerShape(14.dp))
                .background(Brush.linearGradient(listOf(ForestTealBright, ForestTeal, ForestTealDark))),
            contentAlignment = Alignment.Center
        ) {
            Icon(Icons.Default.AutoAwesome, contentDescription = null, tint = PureWhite, modifier = Modifier.size(24.dp))
        }
        Column {
            Text("LaundryKu", fontSize = 22.sp, fontWeight = FontWeight.ExtraBold, color = InkPrimary)
            Text(subtitle, fontSize = 12.5.sp, color = InkMuted, fontWeight = FontWeight.Medium)
        }
    }
}

@Composable
private fun AuthHeroBanner() {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(148.dp)
            .clip(RoundedCornerShape(24.dp))
    ) {
        Image(
            painter = painterResource(R.drawable.img_hero_linen),
            contentDescription = "Linen rapi LaundryKu",
            contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxSize()
        )
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Brush.verticalGradient(listOf(Color(0x1811181C), Color(0xCC0C3A33))))
        )
        Column(
            modifier = Modifier.fillMaxSize().padding(16.dp),
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(99.dp))
                    .background(Color(0x38FFFFFF))
                    .padding(horizontal = 10.dp, vertical = 4.dp)
            ) {
                Text("EXPRESS 6 JAM · ANTAR-JEMPUT CIREBON", fontSize = 10.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
            }
            Column {
                Text("Cucian bersih, rapi, dijemput ke rumah.", fontSize = 17.sp, fontWeight = FontWeight.ExtraBold, color = PureWhite)
                Text("Bayar praktis lewat QRIS, transfer bank, atau tunai", fontSize = 12.sp, color = Color(0xE0FFFFFF))
            }
        }
    }
}

@Composable
fun LoginScreen(
    isLoading: Boolean,
    twoFaChallenge: AuthResponseData? = null,
    publicServices: List<ServiceDto> = emptyList(),
    trackedOrder: OrderDto? = null,
    onLogin: (String, String) -> Unit,
    onGoogleIdToken: (String) -> Unit = {},
    onGoogleError: (String) -> Unit = {},
    onVerify2Fa: (String) -> Unit = {},
    onCancel2Fa: () -> Unit = {},
    onTrackOrder: (String, (OrderDto?) -> Unit) -> Unit = { _, _ -> },
    onEstimatePrice: (String, Double, List<String>, Boolean, Boolean, (EstimateOrderData?) -> Unit) -> Unit = { _, _, _, _, _, _ -> },
    onGoRegister: () -> Unit,
    onGoForgot: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var identifier by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var twoFaCode by remember { mutableStateOf("") }
    var googleSigningIn by remember { mutableStateOf(false) }
    var noGoogleAccountOpen by remember { mutableStateOf(false) }
    var trackOpen by remember { mutableStateOf(false) }
    var trackInput by remember { mutableStateOf("") }
    var calcOpen by remember { mutableStateOf(false) }
    var calcSvcId by remember(publicServices) { mutableStateOf(publicServices.firstOrNull()?.id ?: "") }
    var calcQty by remember { mutableStateOf(3.0) }
    var calcEstimate by remember { mutableStateOf<EstimateOrderData?>(null) }

    AmbientMeshContainer {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(22.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp, Alignment.CenterVertically)
        ) {
            BrandHeader("Layanan Laundry Cirebon")
            AuthHeroBanner()

            // Quick public access chips before login: Track Resi & Price Estimator
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilledTonalButton(
                    onClick = { trackOpen = true },
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    Icon(Icons.Default.Search, null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Lacak Resi", fontWeight = FontWeight.Bold, fontSize = 12.5.sp)
                }
                FilledTonalButton(
                    onClick = {
                        calcOpen = true
                        if (calcSvcId.isNotBlank()) onEstimatePrice(calcSvcId, calcQty, emptyList(), true, true) { calcEstimate = it }
                    },
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    Icon(Icons.Default.Calculate, null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Cek Tarif", fontWeight = FontWeight.Bold, fontSize = 12.5.sp)
                }
            }

            if (twoFaChallenge != null) {
                BouncyGlowCard(cornerRadius = 26.dp) {
                    Column(modifier = Modifier.padding(22.dp), verticalArrangement = Arrangement.spacedBy(13.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Icon(Icons.Default.VerifiedUser, null, tint = ForestTeal)
                            Text("Verifikasi 2 Langkah", fontSize = 20.sp, fontWeight = FontWeight.ExtraBold)
                        }
                        Text(
                            if (twoFaChallenge.method == "totp") "Masukkan kode 6 digit dari aplikasi Authenticator Anda."
                            else "Masukkan kode 6 digit yang dikirim ke ${twoFaChallenge.email ?: "email Anda"}.",
                            fontSize = 13.sp, color = InkSecondary
                        )
                        OutlinedTextField(
                            value = twoFaCode,
                            onValueChange = { twoFaCode = it.filter(Char::isDigit).take(6) },
                            label = { Text("Kode 6 Digit") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            shape = RoundedCornerShape(15.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                        Button(
                            onClick = { onVerify2Fa(twoFaCode) },
                            enabled = !isLoading && twoFaCode.length == 6,
                            shape = RoundedCornerShape(99.dp),
                            modifier = Modifier.fillMaxWidth().height(50.dp)
                        ) { Text(if (isLoading) "Memeriksa..." else "Verifikasi & Masuk", fontWeight = FontWeight.Bold) }
                        TextButton(onClick = { twoFaCode = ""; onCancel2Fa() }, modifier = Modifier.align(Alignment.CenterHorizontally)) {
                            Text("Kembali", color = InkMuted)
                        }
                    }
                }
            } else {
                BouncyGlowCard(cornerRadius = 26.dp) {
                    Column(modifier = Modifier.padding(22.dp), verticalArrangement = Arrangement.spacedBy(13.dp)) {
                        Text("Masuk Akun", fontSize = 22.sp, fontWeight = FontWeight.ExtraBold, color = InkPrimary)
                        Text("Gunakan email atau nomor WhatsApp Anda.", fontSize = 13.5.sp, color = InkSecondary)

                        OutlinedTextField(
                            value = identifier,
                            onValueChange = { identifier = it },
                            label = { Text("Email atau Nomor HP") },
                            singleLine = true,
                            shape = RoundedCornerShape(15.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                        OutlinedTextField(
                            value = password,
                            onValueChange = { password = it },
                            label = { Text("Kata Sandi") },
                            singleLine = true,
                            visualTransformation = PasswordVisualTransformation(),
                            shape = RoundedCornerShape(15.dp),
                            modifier = Modifier.fillMaxWidth()
                        )

                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                            TextButton(onClick = onGoForgot, contentPadding = PaddingValues(horizontal = 4.dp, vertical = 0.dp)) {
                                Text("Lupa Kata Sandi?", color = Terracotta, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                            }
                        }

                        Button(
                            onClick = { onLogin(identifier, password) },
                            enabled = !isLoading && identifier.isNotBlank() && password.isNotBlank(),
                            shape = RoundedCornerShape(99.dp),
                            modifier = Modifier.fillMaxWidth().height(52.dp)
                        ) {
                            if (isLoading) {
                                CircularProgressIndicator(modifier = Modifier.size(20.dp), color = PureWhite, strokeWidth = 2.dp)
                            } else {
                                Text("Masuk Sekarang", fontWeight = FontWeight.Bold, fontSize = 15.sp)
                            }
                        }

                        OutlinedButton(
                            onClick = {
                                val webClientId = BuildConfig.GOOGLE_WEB_CLIENT_ID
                                if (webClientId.isBlank()) {
                                    onGoogleError("Konfigurasi Login Google belum tersedia di aplikasi ini.")
                                    return@OutlinedButton
                                }
                                val activity = context.findActivity()
                                if (activity == null) {
                                    onGoogleError("Tidak dapat membuka dialog Google di layar ini.")
                                    return@OutlinedButton
                                }
                                googleSigningIn = true
                                scope.launch {
                                    try {
                                        val cm = CredentialManager.create(activity)
                                        val signInOpt = GetSignInWithGoogleOption.Builder(webClientId).build()
                                        val req = GetCredentialRequest.Builder()
                                            .addCredentialOption(signInOpt)
                                            .build()
                                        val res = cm.getCredential(activity, req)
                                        val cred = res.credential
                                        if (cred is CustomCredential && cred.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
                                            val idToken = GoogleIdTokenCredential.createFrom(cred.data).idToken
                                            onGoogleIdToken(idToken)
                                        } else {
                                            onGoogleError("Respons akun Google tidak dikenali. Silakan coba lagi.")
                                        }
                                    } catch (_: GetCredentialCancellationException) {
                                        // User dismissed the native Google Sign-In sheet.
                                    } catch (e: NoCredentialException) {
                                        Log.w("LaundryKuGoogleAuth", "NoCredentialException: ${e.message}")
                                        noGoogleAccountOpen = true
                                    } catch (e: GetCredentialException) {
                                        Log.w("LaundryKuGoogleAuth", "GetCredentialException: ${e.type} / ${e.message}")
                                        val msg = e.message.orEmpty()
                                        if (msg.contains("28433") || msg.contains("no account", ignoreCase = true)) {
                                            noGoogleAccountOpen = true
                                        } else {
                                            onGoogleError("Gagal masuk dengan Google. Pastikan Layanan Google Play aktif dan koneksi internet stabil.")
                                        }
                                    } catch (e: Throwable) {
                                        Log.w("LaundryKuGoogleAuth", "Google sign-in error: ${e.message}")
                                        onGoogleError("Masuk dengan Google gagal. Silakan coba lagi.")
                                    } finally {
                                        googleSigningIn = false
                                    }
                                }
                            },
                            enabled = !isLoading && !googleSigningIn,
                            shape = RoundedCornerShape(99.dp),
                            modifier = Modifier.fillMaxWidth().height(46.dp)
                        ) {
                            if (googleSigningIn) {
                                CircularProgressIndicator(modifier = Modifier.size(18.dp), color = ForestTeal, strokeWidth = 2.dp)
                                Spacer(Modifier.width(8.dp))
                                Text("Membuka Akun Google...", fontWeight = FontWeight.Bold, color = InkPrimary, fontSize = 13.5.sp)
                            } else {
                                Text("G", fontWeight = FontWeight.Black, color = Color(0xFF4285F4), fontSize = 16.sp)
                                Spacer(Modifier.width(8.dp))
                                Text("Masuk dengan Google", fontWeight = FontWeight.Bold, color = InkPrimary, fontSize = 13.5.sp)
                            }
                        }

                        TextButton(onClick = onGoRegister, modifier = Modifier.align(Alignment.CenterHorizontally)) {
                            Text("Belum punya akun? Daftar Member", color = ForestTeal, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }

            // Official PNG Payment Partners Strip
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    "METODE PEMBAYARAN YANG DIDUKUNG",
                    fontSize = 10.5.sp,
                    fontWeight = FontWeight.ExtraBold,
                    color = InkMuted
                )
                LazyRow(horizontalArrangement = Arrangement.spacedBy(7.dp)) {
                    items(ALL_PAYMENT_LOGO_KEYS) { key ->
                        PaymentLogoPill(channel = key, width = 62.dp, height = 30.dp)
                    }
                }
            }
        }
    }

    if (noGoogleAccountOpen) {
        AlertDialog(
            onDismissRequest = { noGoogleAccountOpen = false },
            title = { Text("Belum Ada Akun Google di Perangkat", fontWeight = FontWeight.ExtraBold) },
            text = {
                Text(
                    "Untuk masuk dengan Google langsung di dalam aplikasi, tambahkan akun Google di pengaturan Android perangkat ini terlebih dahulu.",
                    fontSize = 13.5.sp,
                    color = InkSecondary
                )
            },
            confirmButton = {
                Button(onClick = {
                    noGoogleAccountOpen = false
                    val addIntent = Intent(Settings.ACTION_ADD_ACCOUNT).apply {
                        putExtra(Settings.EXTRA_ACCOUNT_TYPES, arrayOf("com.google"))
                    }
                    runCatching { context.startActivity(addIntent) }
                        .onFailure {
                            runCatching { context.startActivity(Intent(Settings.ACTION_SYNC_SETTINGS)) }
                        }
                }) { Text("Tambah Akun Google") }
            },
            dismissButton = { TextButton(onClick = { noGoogleAccountOpen = false }) { Text("Tutup") } }
        )
    }

    if (trackOpen) {
        AlertDialog(
            onDismissRequest = { trackOpen = false },
            title = { Text("Lacak Status Resi", fontWeight = FontWeight.ExtraBold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = trackInput,
                        onValueChange = { trackInput = it.uppercase() },
                        label = { Text("Nomor Resi (mis. LDR-...)") },
                        singleLine = true
                    )
                    trackedOrder?.let { ord ->
                        Column(
                            modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(ForestTealTint).padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Text(ord.ticketCode, fontWeight = FontWeight.ExtraBold, color = ForestTeal)
                            Text("Pelanggan: ${ord.customerName}", fontSize = 13.sp, fontWeight = FontWeight.Bold)
                            Text("Status: ${statusLabel(ord.status)} · ${paymentStatusLabel(ord.paymentStatus)}", fontSize = 12.5.sp)
                            Text("Total: ${formatRupiah(if (ord.grandTotal > 0) ord.grandTotal else ord.totalAmount)}", fontWeight = FontWeight.Bold, color = ForestTeal)
                        }
                    }
                }
            },
            confirmButton = {
                Button(onClick = { onTrackOrder(trackInput) {} }, enabled = trackInput.isNotBlank()) { Text("Lacak") }
            },
            dismissButton = { TextButton(onClick = { trackOpen = false }) { Text("Tutup") } }
        )
    }

    if (calcOpen) {
        AlertDialog(
            onDismissRequest = { calcOpen = false },
            title = { Text("Daftar Harga & Estimasi", fontWeight = FontWeight.ExtraBold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    publicServices.take(5).forEach { s ->
                        val active = calcSvcId == s.id
                        Row(
                            modifier = Modifier.fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(if (active) ForestTealTint else SoftTray)
                                .padding(horizontal = 10.dp, vertical = 8.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text(s.name, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                Text("${formatRupiah(s.price)} / ${s.unit} · ${s.etaHours} jam", fontSize = 11.5.sp, color = InkSecondary)
                            }
                            TextButton(onClick = {
                                calcSvcId = s.id
                                onEstimatePrice(s.id, calcQty, emptyList(), true, true) { calcEstimate = it }
                            }) { Text(if (active) "Dipilih" else "Pilih", fontSize = 12.sp) }
                        }
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("Berat/Qty:", fontSize = 12.5.sp, fontWeight = FontWeight.Bold)
                        OutlinedButton(onClick = {
                            calcQty = maxOf(1.0, calcQty - 1.0)
                            if (calcSvcId.isNotBlank()) onEstimatePrice(calcSvcId, calcQty, emptyList(), true, true) { calcEstimate = it }
                        }) { Text("-") }
                        Text("${calcQty.toInt()}", fontWeight = FontWeight.ExtraBold)
                        OutlinedButton(onClick = {
                            calcQty += 1.0
                            if (calcSvcId.isNotBlank()) onEstimatePrice(calcSvcId, calcQty, emptyList(), true, true) { calcEstimate = it }
                        }) { Text("+") }
                    }
                    calcEstimate?.let { est ->
                        Text(
                            "Perkiraan Total (+jemput-antar): ${formatRupiah(est.totalAmount)}",
                            fontWeight = FontWeight.ExtraBold,
                            color = ForestTeal,
                            fontSize = 14.sp
                        )
                    }
                }
            },
            confirmButton = { TextButton(onClick = { calcOpen = false }) { Text("Tutup") } }
        )
    }
}

@Composable
fun RegisterScreen(
    isLoading: Boolean,
    onRegister: (String, String, String, String) -> Unit,
    onGoLogin: () -> Unit
) {
    var name by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }

    AmbientMeshContainer {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(22.dp),
            verticalArrangement = Arrangement.spacedBy(18.dp, Alignment.CenterVertically)
        ) {
            BrandHeader("Daftar Akun Member Baru")

            BouncyGlowCard(cornerRadius = 26.dp) {
                Column(modifier = Modifier.padding(22.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text("Buat Akun", fontSize = 21.sp, fontWeight = FontWeight.ExtraBold)
                    Text("Daftar cepat untuk pesan antar-jemput dan kumpulkan poin.", fontSize = 13.sp, color = InkSecondary)

                    OutlinedTextField(
                        value = name,
                        onValueChange = { name = it },
                        label = { Text("Nama Lengkap") },
                        singleLine = true,
                        shape = RoundedCornerShape(15.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = email,
                        onValueChange = { email = it },
                        label = { Text("Email Aktif") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                        shape = RoundedCornerShape(15.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = phone,
                        onValueChange = { phone = it },
                        label = { Text("Nomor WhatsApp / HP (08...)") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                        shape = RoundedCornerShape(15.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = password,
                        onValueChange = { password = it },
                        label = { Text("Kata Sandi (min. 8, A-z & angka)") },
                        singleLine = true,
                        visualTransformation = PasswordVisualTransformation(),
                        shape = RoundedCornerShape(15.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    if (password.isNotEmpty()) {
                        val hasLen = password.length >= 8
                        val hasUp = password.any { it.isUpperCase() }
                        val hasLo = password.any { it.isLowerCase() }
                        val hasNum = password.any { it.isDigit() }
                        Text(
                            "${if (hasLen) "✓" else "·"} 8+ kar · ${if (hasUp) "✓" else "·"} Huruf besar · ${if (hasLo) "✓" else "·"} Huruf kecil · ${if (hasNum) "✓" else "·"} Angka",
                            fontSize = 11.5.sp,
                            color = if (hasLen && hasUp && hasLo && hasNum) ForestTeal else InkMuted,
                            fontWeight = FontWeight.SemiBold
                        )
                    }

                    Button(
                        onClick = { onRegister(name, email, phone, password) },
                        enabled = !isLoading && name.isNotBlank() && email.isNotBlank() && password.length >= 8,
                        shape = RoundedCornerShape(99.dp),
                        modifier = Modifier.fillMaxWidth().height(50.dp)
                    ) {
                        Text(if (isLoading) "Mendaftarkan..." else "Daftar & Kirim OTP", fontWeight = FontWeight.Bold)
                    }

                    TextButton(onClick = onGoLogin, modifier = Modifier.align(Alignment.CenterHorizontally)) {
                        Text("Sudah punya akun? Masuk", color = ForestTeal, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
fun VerifyOtpScreen(
    initialEmail: String,
    isLoading: Boolean,
    onVerify: (String, String) -> Unit,
    onResend: (String) -> Unit,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    var email by remember { mutableStateOf(initialEmail) }
    var code by remember { mutableStateOf("") }

    AmbientMeshContainer {
        Column(
            modifier = Modifier.fillMaxSize().padding(22.dp),
            verticalArrangement = Arrangement.spacedBy(18.dp, Alignment.CenterVertically)
        ) {
            BrandHeader("Verifikasi Email OTP")
            BouncyGlowCard(cornerRadius = 26.dp) {
                Column(modifier = Modifier.padding(22.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    Text("Masukkan Kode OTP 6 Digit", fontSize = 19.sp, fontWeight = FontWeight.ExtraBold)
                    OutlinedTextField(
                        value = email,
                        onValueChange = { email = it },
                        label = { Text("Email Terdaftar") },
                        singleLine = true,
                        shape = RoundedCornerShape(15.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                        OutlinedTextField(
                            value = code,
                            onValueChange = { code = it.filter(Char::isDigit).take(6) },
                            label = { Text("Kode OTP (6 angka)") },
                            singleLine = true,
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            shape = RoundedCornerShape(15.dp),
                            modifier = Modifier.weight(1f)
                        )
                        FilledTonalButton(
                            onClick = {
                                val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                val clip = cm.primaryClip?.getItemAt(0)?.coerceToText(context)?.toString().orEmpty()
                                val digits = clip.filter(Char::isDigit).take(6)
                                if (digits.isNotBlank()) code = digits
                            },
                            shape = RoundedCornerShape(14.dp)
                        ) { Text("Tempel") }
                    }
                    Button(
                        onClick = { onVerify(email, code) },
                        enabled = !isLoading && code.length == 6,
                        shape = RoundedCornerShape(99.dp),
                        modifier = Modifier.fillMaxWidth().height(50.dp)
                    ) {
                        Text(if (isLoading) "Memverifikasi..." else "Verifikasi & Masuk", fontWeight = FontWeight.Bold)
                    }
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        TextButton(onClick = { if (email.isNotBlank()) onResend(email) }) {
                            Text("Kirim Ulang OTP", color = ForestTeal, fontWeight = FontWeight.Bold)
                        }
                        TextButton(onClick = onBack) {
                            Text("Kembali", color = InkSecondary)
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun ForgotPasswordScreen(
    isLoading: Boolean,
    onRequestCode: (String, () -> Unit) -> Unit,
    onResetPassword: (String, String, String, () -> Unit) -> Unit,
    onBack: () -> Unit
) {
    var step by remember { mutableStateOf(1) }
    var email by remember { mutableStateOf("") }
    var code by remember { mutableStateOf("") }
    var newPassword by remember { mutableStateOf("") }

    AmbientMeshContainer {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(22.dp),
            verticalArrangement = Arrangement.spacedBy(18.dp, Alignment.CenterVertically)
        ) {
            BrandHeader("Atur Ulang Kata Sandi")
            BouncyGlowCard(cornerRadius = 26.dp) {
                Column(modifier = Modifier.padding(22.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    Text(
                        if (step == 1) "Lupa Kata Sandi?" else "Buat Kata Sandi Baru",
                        fontSize = 20.sp,
                        fontWeight = FontWeight.ExtraBold
                    )
                    Text(
                        if (step == 1) "Masukkan email terdaftar Anda untuk menerima kode OTP reset." else "Masukkan kode OTP 6 digit dari email serta sandi baru.",
                        fontSize = 13.sp,
                        color = InkSecondary
                    )
                    OutlinedTextField(
                        value = email,
                        onValueChange = { email = it },
                        label = { Text("Email Terdaftar") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                        shape = RoundedCornerShape(15.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    if (step == 2) {
                        OutlinedTextField(
                            value = code,
                            onValueChange = { code = it.filter(Char::isDigit).take(6) },
                            label = { Text("Kode OTP 6 Digit") },
                            singleLine = true,
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            shape = RoundedCornerShape(15.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                        OutlinedTextField(
                            value = newPassword,
                            onValueChange = { newPassword = it },
                            label = { Text("Kata Sandi Baru (min. 8 karakter)") },
                            singleLine = true,
                            visualTransformation = PasswordVisualTransformation(),
                            shape = RoundedCornerShape(15.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                    }

                    Button(
                        onClick = {
                            if (step == 1) onRequestCode(email) { step = 2 }
                            else onResetPassword(email, code, newPassword, onBack)
                        },
                        enabled = !isLoading && email.isNotBlank() && (step == 1 || (code.length == 6 && newPassword.length >= 8)),
                        shape = RoundedCornerShape(99.dp),
                        modifier = Modifier.fillMaxWidth().height(50.dp)
                    ) {
                        Text(
                            if (isLoading) "Memproses..." else if (step == 1) "Kirim Kode Reset" else "Simpan Kata Sandi Baru",
                            fontWeight = FontWeight.Bold
                        )
                    }

                    TextButton(onClick = onBack, modifier = Modifier.align(Alignment.CenterHorizontally)) {
                        Text("Kembali ke Halaman Masuk", color = InkSecondary)
                    }
                }
            }
        }
    }
}
