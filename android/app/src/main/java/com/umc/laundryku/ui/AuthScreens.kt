package com.umc.laundryku.ui

import android.content.ClipboardManager
import android.content.Context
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
import com.umc.laundryku.R
import com.umc.laundryku.ui.theme.*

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
                Text("100% Sinkron Web, Android & 14 Kanal Midtrans", fontSize = 12.sp, color = Color(0xE0FFFFFF))
            }
        }
    }
}

@Composable
fun LoginScreen(
    isLoading: Boolean,
    onLogin: (String, String) -> Unit,
    onGoRegister: () -> Unit,
    onGoForgot: () -> Unit
) {
    var identifier by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }

    AmbientMeshContainer {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(22.dp),
            verticalArrangement = Arrangement.spacedBy(18.dp, Alignment.CenterVertically)
        ) {
            BrandHeader("Cirebon · Multi-Platform Laundry")
            AuthHeroBanner()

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

                    TextButton(onClick = onGoRegister, modifier = Modifier.align(Alignment.CenterHorizontally)) {
                        Text("Belum punya akun? Daftar Member", color = ForestTeal, fontWeight = FontWeight.Bold)
                    }
                }
            }

            // Official PNG Payment Partners Strip
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    "DIDUKUNG 14 KANAL MIDTRANS + COD TUNAI",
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
                    Text("Akun Anda otomatis aktif di Aplikasi Android & Website.", fontSize = 13.sp, color = InkSecondary)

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
                        label = { Text("Kata Sandi (min. 8 karakter)") },
                        singleLine = true,
                        visualTransformation = PasswordVisualTransformation(),
                        shape = RoundedCornerShape(15.dp),
                        modifier = Modifier.fillMaxWidth()
                    )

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
