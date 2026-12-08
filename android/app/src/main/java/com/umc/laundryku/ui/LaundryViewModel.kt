package com.umc.laundryku.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.google.gson.Gson
import com.umc.laundryku.data.*
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import retrofit2.Response

data class UiState(
    val user: UserDto? = null,
    val isLoading: Boolean = false,
    val isSyncing: Boolean = false,
    val message: String? = null,
    val isError: Boolean = false,
    val pendingOtpEmail: String? = null,
    val twoFaChallenge: AuthResponseData? = null,
    val hasAppPin: Boolean = false,
    val appUnlocked: Boolean = true,
    val services: List<ServiceDto> = emptyList(),
    val addons: List<AddonDto> = emptyList(),
    val outlets: List<OutletDto> = emptyList(),
    val vouchers: List<VoucherDto> = emptyList(),
    val pointsSummary: PointsSummaryDto = PointsSummaryDto(),
    val loginSessions: List<LoginSessionDto> = emptyList(),
    val codSummary: CourierCodSummaryDto? = null,
    val trackedOrder: OrderDto? = null,
    val channels: List<ChannelMetaDto> = emptyList(),
    val codChannel: ChannelMetaDto? = null,
    val orders: List<OrderDto> = emptyList(),
    val selectedOrder: OrderDto? = null,
    val stats: DashboardStatsDto? = null,
    val chatMessages: List<ChatMessageDto> = emptyList(),
    val chatThreads: List<ChatThreadDto> = emptyList(),
    val activeThreadKey: String? = null,
    val outletChatMessages: List<ChatMessageDto> = emptyList(),
    val notifications: List<NotificationDto> = emptyList(),
    val unreadNotifications: Int = 0,
    val complaints: List<ComplaintDto> = emptyList(),
    val inventory: List<InventoryItemDto> = emptyList(),
    val lowStockCount: Int = 0,
    val expenses: List<ExpenseDto> = emptyList(),
    val financeSummary: FinanceSummaryDto = FinanceSummaryDto(),
    val reviews: List<ReviewDto> = emptyList(),
    val managedUsers: List<UserDto> = emptyList(),
    val activityLogs: List<ActivityLogDto> = emptyList()
)

class LaundryViewModel(application: Application) : AndroidViewModel(application) {
    private val session = SessionManager(application)
    private val api = RetrofitClient.create(session)
    private val gson = Gson()
    private var activeSyncs = 0

    private fun beginSync() {
        activeSyncs++
        _state.update { it.copy(isSyncing = true) }
    }

    private fun endSync() {
        activeSyncs = (activeSyncs - 1).coerceAtLeast(0)
        if (activeSyncs == 0) _state.update { it.copy(isSyncing = false) }
    }

    private val _state = MutableStateFlow(
        UiState(
            user = session.getUser(),
            hasAppPin = session.hasAppPin(),
            appUnlocked = !session.hasAppPin() || session.getUser() == null
        )
    )
    val state: StateFlow<UiState> = _state.asStateFlow()

    init {
        loadPublicCatalog()
        if (session.getToken() != null) {
            refreshAll()
        }
    }

    fun loadPublicCatalog() {
        viewModelScope.launch {
            runCatching { api.getServices(null) }
                .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(services = list) } } }
            runCatching { api.getOrderAddons() }
                .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(addons = list) } } }
            runCatching { api.getOutlets() }
                .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(outlets = list) } } }
        }
    }

    fun verifyAppPin(pin: String): Boolean = session.verifyAppPin(pin)

    fun unlockApp() {
        _state.update { it.copy(appUnlocked = true) }
    }

    fun setAppPin(pin: String?) {
        session.setAppPin(pin)
        _state.update { it.copy(hasAppPin = session.hasAppPin()) }
        showNotice(if (pin.isNullOrBlank()) "Kunci PIN aplikasi dinonaktifkan." else "Kunci PIN 4 digit berhasil diaktifkan.")
    }

    fun clearMessage() {
        _state.update { it.copy(message = null, isError = false) }
    }

    fun reportAuthError(msg: String) {
        showNotice(msg, true)
    }

    private fun showNotice(msg: String, error: Boolean = false) {
        _state.update { it.copy(message = msg, isError = error) }
    }

    private fun parseErrorJson(resp: Response<*>): com.google.gson.JsonObject? {
        return runCatching {
            val raw = resp.errorBody()?.string() ?: return null
            gson.fromJson(raw, com.google.gson.JsonObject::class.java)
        }.getOrNull()
    }

    private fun <T> parseError(resp: Response<ApiEnvelope<T>>): ApiEnvelope<T>? {
        val obj = parseErrorJson(resp) ?: return null
        return ApiEnvelope(
            sukses = false,
            pesan = obj.get("pesan")?.takeIf { !it.isJsonNull }?.asString,
            needsVerification = obj.get("needsVerification")?.takeIf { !it.isJsonNull }?.asBoolean
        )
    }

    /* ================= AUTH ================= */
    fun login(identifier: String, password: String, onNeedOtp: (String) -> Unit) {
        viewModelScope.launch {
            _state.update { it.copy(isLoading = true) }
            runCatching { api.login(LoginRequest(identifier.trim(), password)) }
                .onSuccess { resp ->
                    val body = resp.body()
                    if (resp.isSuccessful && body?.data != null) {
                        val auth = body.data
                        if (body.requires2FA == true || auth.requires2FA) {
                            _state.update { it.copy(isLoading = false, twoFaChallenge = auth) }
                            showNotice(body.pesan ?: "Masukkan kode verifikasi 2 langkah.")
                            return@onSuccess
                        }
                        session.saveSession(auth.token, auth.user)
                        _state.update { it.copy(user = auth.user, isLoading = false, twoFaChallenge = null, appUnlocked = true) }
                        showNotice("Selamat datang, ${auth.user.name}!")
                        refreshAll()
                    } else {
                        // Read errorBody stream exactly once so data.email is never lost
                        val errJson = parseErrorJson(resp)
                        val errMsg = errJson?.get("pesan")?.takeIf { !it.isJsonNull }?.asString
                        val needsVerify = errJson?.get("needsVerification")?.takeIf { !it.isJsonNull }?.asBoolean == true
                        val errEmail = errJson?.getAsJsonObject("data")?.get("email")?.takeIf { !it.isJsonNull }?.asString
                        _state.update { it.copy(isLoading = false) }
                        if (resp.code() == 403 && needsVerify) {
                            val email = errEmail ?: identifier.trim()
                            _state.update { it.copy(pendingOtpEmail = email) }
                            showNotice("Email belum diverifikasi. Masukkan kode OTP Anda.")
                            onNeedOtp(email)
                        } else {
                            showNotice(errMsg ?: "Masuk gagal. Periksa email & kata sandi.", true)
                        }
                    }
                }
                .onFailure {
                    _state.update { it.copy(isLoading = false) }
                    showNotice("Gagal terhubung ke server: ${it.localizedMessage}", true)
                }
        }
    }

    fun verify2Fa(code: String) {
        val ch = _state.value.twoFaChallenge ?: return
        val tokenStr = ch.challengeToken ?: return
        viewModelScope.launch {
            _state.update { it.copy(isLoading = true) }
            runCatching { api.verify2Fa(Verify2FaRequest(tokenStr, code.trim())) }
                .onSuccess { resp ->
                    if (resp.isSuccessful && resp.body()?.data != null) {
                        val auth = resp.body()!!.data!!
                        session.saveSession(auth.token, auth.user)
                        _state.update { it.copy(user = auth.user, isLoading = false, twoFaChallenge = null, appUnlocked = true) }
                        showNotice("Verifikasi 2 langkah berhasil!")
                        refreshAll()
                    } else {
                        _state.update { it.copy(isLoading = false) }
                        showNotice(parseError(resp)?.pesan ?: "Kode 2FA salah.", true)
                    }
                }
                .onFailure {
                    _state.update { it.copy(isLoading = false) }
                    showNotice("Koneksi gagal.", true)
                }
        }
    }

    fun cancel2Fa() {
        _state.update { it.copy(twoFaChallenge = null) }
    }

    fun loginWithGoogleIdToken(idToken: String) {
        viewModelScope.launch {
            _state.update { it.copy(isLoading = true) }
            runCatching { api.loginGoogle(GoogleLoginRequest(idToken)) }
                .onSuccess { resp ->
                    val body = resp.body()
                    val auth = body?.data
                    if (resp.isSuccessful && auth != null) {
                        if (body.requires2FA == true || auth.requires2FA) {
                            _state.update { it.copy(isLoading = false, twoFaChallenge = auth) }
                            showNotice(body.pesan ?: "Masukkan kode verifikasi 2 langkah.")
                            return@onSuccess
                        }
                        if (auth.token.isNotBlank()) {
                            session.saveSession(auth.token, auth.user)
                            _state.update { it.copy(user = auth.user, isLoading = false, twoFaChallenge = null, appUnlocked = true) }
                            showNotice("Berhasil masuk dengan Google sebagai ${auth.user.name}!")
                            refreshAll()
                            return@onSuccess
                        }
                    }
                    _state.update { it.copy(isLoading = false) }
                    showNotice(parseError(resp)?.pesan ?: "Masuk dengan Google gagal.", true)
                }
                .onFailure {
                    _state.update { it.copy(isLoading = false) }
                    showNotice("Gagal menghubungkan akun Google: ${it.localizedMessage}", true)
                }
        }
    }

    fun trackPublicOrder(code: String, onDone: (OrderDto?) -> Unit) {
        viewModelScope.launch {
            runCatching { api.trackOrder(code.trim().uppercase()) }
                .onSuccess { resp ->
                    if (resp.isSuccessful && resp.body()?.data != null) {
                        val ord = resp.body()!!.data!!
                        _state.update { it.copy(trackedOrder = ord) }
                        onDone(ord)
                    } else {
                        _state.update { it.copy(trackedOrder = null) }
                        showNotice(parseError(resp)?.pesan ?: "Nomor resi tidak ditemukan.", true)
                        onDone(null)
                    }
                }
                .onFailure {
                    showNotice("Gagal memeriksa nomor resi.", true)
                    onDone(null)
                }
        }
    }

    fun estimatePublicPrice(serviceId: String, qty: Double, addons: List<String>, pickup: Boolean, deliver: Boolean, onResult: (EstimateOrderData?) -> Unit) {
        viewModelScope.launch {
            runCatching {
                api.estimateOrder(
                    EstimateOrderRequest(
                        items = listOf(CreateOrderItemInput(serviceId, qty)),
                        addons = addons,
                        pickupType = if (pickup) "pickup_courier" else "dropoff",
                        deliveryType = if (deliver) "deliver_courier" else "self_pickup"
                    )
                )
            }.onSuccess { r -> onResult(r.body()?.data) }
                .onFailure { onResult(null) }
        }
    }

    fun register(name: String, email: String, phone: String, password: String, onSuccess: (String) -> Unit) {
        viewModelScope.launch {
            _state.update { it.copy(isLoading = true) }
            runCatching { api.register(RegisterRequest(name.trim(), email.trim(), phone.trim(), password)) }
                .onSuccess { resp ->
                    _state.update { it.copy(isLoading = false) }
                    if (resp.isSuccessful) {
                        _state.update { it.copy(pendingOtpEmail = email.trim()) }
                        showNotice(resp.body()?.pesan ?: "Kode OTP telah dikirim ke email Anda.")
                        onSuccess(email.trim())
                    } else {
                        showNotice(parseError(resp)?.pesan ?: "Pendaftaran gagal.", true)
                    }
                }
                .onFailure {
                    _state.update { it.copy(isLoading = false) }
                    showNotice("Koneksi gagal: ${it.localizedMessage}", true)
                }
        }
    }

    fun verifyOtp(email: String, code: String, onVerified: () -> Unit) {
        viewModelScope.launch {
            _state.update { it.copy(isLoading = true) }
            runCatching { api.verifyOtp(VerifyOtpRequest(email.trim(), code.trim())) }
                .onSuccess { resp ->
                    if (resp.isSuccessful && resp.body()?.data != null) {
                        val auth = resp.body()!!.data!!
                        session.saveSession(auth.token, auth.user)
                        _state.update { it.copy(user = auth.user, isLoading = false, pendingOtpEmail = null) }
                        showNotice("Verifikasi berhasil!")
                        refreshAll()
                        onVerified()
                    } else {
                        _state.update { it.copy(isLoading = false) }
                        showNotice(parseError(resp)?.pesan ?: "Kode OTP tidak valid.", true)
                    }
                }
                .onFailure {
                    _state.update { it.copy(isLoading = false) }
                    showNotice("Gagal verifikasi OTP: ${it.localizedMessage}", true)
                }
        }
    }

    fun resendOtp(email: String) {
        viewModelScope.launch {
            runCatching { api.resendOtp(ResendOtpRequest(email.trim(), "register")) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) showNotice(resp.body()?.pesan ?: "Kode OTP baru telah dikirim.")
                    else showNotice(parseError(resp)?.pesan ?: "Gagal mengirim ulang OTP.", true)
                }
                .onFailure { showNotice("Gagal mengirim ulang OTP.", true) }
        }
    }

    fun forgotPassword(email: String, onSent: () -> Unit) {
        viewModelScope.launch {
            _state.update { it.copy(isLoading = true) }
            runCatching { api.forgotPassword(ForgotPasswordRequest(email.trim())) }
                .onSuccess { resp ->
                    _state.update { it.copy(isLoading = false) }
                    if (resp.isSuccessful) {
                        showNotice(resp.body()?.pesan ?: "Kode reset telah dikirim ke email Anda.")
                        onSent()
                    } else {
                        showNotice(parseError(resp)?.pesan ?: "Gagal mengirim kode reset.", true)
                    }
                }
                .onFailure {
                    _state.update { it.copy(isLoading = false) }
                    showNotice("Koneksi gagal.", true)
                }
        }
    }

    fun resetPassword(email: String, code: String, newPassword: String, onDone: () -> Unit) {
        viewModelScope.launch {
            _state.update { it.copy(isLoading = true) }
            runCatching { api.resetPassword(ResetPasswordRequest(email.trim(), code.trim(), newPassword)) }
                .onSuccess { resp ->
                    _state.update { it.copy(isLoading = false) }
                    if (resp.isSuccessful) {
                        showNotice(resp.body()?.pesan ?: "Kata sandi berhasil diperbarui! Silakan masuk.")
                        onDone()
                    } else {
                        showNotice(parseError(resp)?.pesan ?: "Kode reset tidak valid.", true)
                    }
                }
                .onFailure {
                    _state.update { it.copy(isLoading = false) }
                    showNotice("Koneksi gagal.", true)
                }
        }
    }

    fun updateProfile(
        name: String? = null,
        phone: String? = null,
        currentPw: String? = null,
        newPw: String? = null,
        setPasswordOtp: String? = null,
        preferences: UserPreferencesDto? = null,
        courierAvailable: Boolean? = null,
        onDone: () -> Unit = {}
    ) {
        viewModelScope.launch {
            runCatching {
                api.updateProfile(
                    UpdateProfileRequest(
                        name = name?.trim(),
                        phone = phone?.trim(),
                        preferences = preferences,
                        courierAvailable = courierAvailable,
                        currentPassword = currentPw?.takeIf { it.isNotBlank() },
                        newPassword = newPw?.takeIf { it.isNotBlank() },
                        setPasswordOtp = setPasswordOtp?.takeIf { it.isNotBlank() }
                    )
                )
            }.onSuccess { resp ->
                if (resp.isSuccessful) {
                    val body = resp.body()
                    body?.token?.takeIf { it.isNotBlank() }?.let { session.updateToken(it) }
                    showNotice(body?.pesan ?: "Profil berhasil diperbarui.")
                    refreshAll()
                    onDone()
                } else {
                    showNotice(parseError(resp)?.pesan ?: "Gagal memperbarui profil.", true)
                }
            }.onFailure { showNotice("Koneksi gagal saat memperbarui profil.", true) }
        }
    }

    fun requestSetPasswordOtp() {
        viewModelScope.launch {
            runCatching { api.requestSetPasswordOtp() }
                .onSuccess { r -> showNotice(r.body()?.pesan ?: parseError(r)?.pesan ?: "Kode OTP dikirim ke email Anda.", !r.isSuccessful) }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun loadSessions() {
        viewModelScope.launch {
            runCatching { api.getSessions() }
                .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(loginSessions = list) } } }
        }
    }

    fun logoutAllOtherDevices() {
        viewModelScope.launch {
            runCatching { api.logoutAll(LogoutAllRequest(keepCurrent = true)) }
                .onSuccess { r ->
                    if (r.isSuccessful) {
                        val d = r.body()?.data
                        if (d != null && d.token.isNotBlank()) {
                            session.saveSession(d.token, d.user)
                            _state.update { it.copy(user = d.user) }
                        }
                        showNotice(r.body()?.pesan ?: "Semua perangkat lain telah dikeluarkan.")
                        loadSessions()
                    } else showNotice(parseError(r)?.pesan ?: "Gagal mengeluarkan perangkat lain.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun setupTotp(onReady: (TotpSetupData) -> Unit) {
        viewModelScope.launch {
            runCatching { api.setupTotp() }
                .onSuccess { r ->
                    val data = r.body()?.data
                    if (r.isSuccessful && data != null) onReady(data)
                    else showNotice(parseError(r)?.pesan ?: "Gagal menyiapkan Authenticator.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun enableTotp(code: String, onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching { api.enableTotp(CodePayload(code.trim())) }
                .onSuccess { r ->
                    if (r.isSuccessful) {
                        showNotice(r.body()?.pesan ?: "Authenticator 2FA diaktifkan.")
                        refreshAll()
                        onDone()
                    } else showNotice(parseError(r)?.pesan ?: "Kode tidak cocok.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun enableEmail2Fa() {
        viewModelScope.launch {
            runCatching { api.enableEmail2Fa() }
                .onSuccess { r ->
                    if (r.isSuccessful) {
                        showNotice(r.body()?.pesan ?: "2FA OTP Email diaktifkan.")
                        refreshAll()
                    } else showNotice(parseError(r)?.pesan ?: "Gagal mengaktifkan 2FA.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun requestDisable2FaOtp() {
        viewModelScope.launch {
            runCatching { api.requestDisable2FaOtp() }
                .onSuccess { r ->
                    if (r.isSuccessful) showNotice(r.body()?.pesan ?: "Kode OTP konfirmasi 2FA dikirim ke email.")
                    else showNotice(parseError(r)?.pesan ?: "Gagal mengirim OTP.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun disable2Fa(password: String, code: String = "", onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching { api.disable2Fa(Disable2FaRequest(password, code.trim().ifBlank { null })) }
                .onSuccess { r ->
                    if (r.isSuccessful) {
                        showNotice(r.body()?.pesan ?: "2FA dinonaktifkan.")
                        refreshAll()
                        onDone()
                    } else showNotice(parseError(r)?.pesan ?: "Gagal menonaktifkan 2FA.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun requestChangeEmail(newEmail: String, onSent: () -> Unit) {
        viewModelScope.launch {
            runCatching { api.requestChangeEmail(ChangeEmailRequest(newEmail.trim())) }
                .onSuccess { r ->
                    if (r.isSuccessful) {
                        showNotice(r.body()?.pesan ?: "Kode OTP dikirim ke email baru.")
                        onSent()
                    } else showNotice(parseError(r)?.pesan ?: "Gagal mengirim OTP.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun confirmChangeEmail(newEmail: String, code: String, onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching { api.confirmChangeEmail(ConfirmEmailRequest(newEmail.trim(), code.trim())) }
                .onSuccess { r ->
                    if (r.isSuccessful) {
                        showNotice(r.body()?.pesan ?: "Email berhasil diperbarui.")
                        refreshAll()
                        onDone()
                    } else showNotice(parseError(r)?.pesan ?: "Kode OTP tidak cocok.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun deactivateAccount(password: String?, confirmText: String?, onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching { api.deactivateAccount(DeactivateAccountRequest(password, confirmText)) }
                .onSuccess { r ->
                    if (r.isSuccessful) {
                        showNotice(r.body()?.pesan ?: "Akun dinonaktifkan.")
                        logout()
                        onDone()
                    } else showNotice(parseError(r)?.pesan ?: "Gagal menonaktifkan akun.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun addAddress(payload: AddressPayload, onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching { api.addAddress(payload) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice("Alamat baru disimpan!")
                        refreshAll()
                        onDone()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal menambah alamat.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun setDefaultAddress(addressId: String) {
        viewModelScope.launch {
            runCatching { api.setDefaultAddress(addressId, UpdateAddressDefaultRequest(true)) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice("Alamat utama diperbarui.")
                        refreshAll()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal mengubah alamat utama.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun deleteAddress(addressId: String) {
        viewModelScope.launch {
            runCatching { api.deleteAddress(addressId) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice("Alamat dihapus.")
                        refreshAll()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal menghapus alamat.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun logout() {
        session.clear()
        _state.value = UiState(hasAppPin = session.hasAppPin(), appUnlocked = true)
        loadPublicCatalog()
    }

    /* ================= SYNC ALL ================= */
    fun refreshAll() {
        viewModelScope.launch {
            beginSync()
            try {
                runCatching { api.me() }.onSuccess { r ->
                    if (r.code() == 401 || r.code() == 403) {
                        logout()
                        showNotice("Sesi telah berakhir. Silakan masuk kembali.", true)
                        return@launch
                    }
                    val u = r.body()?.data
                    if (u != null) {
                        session.getToken()?.let { session.saveSession(it, u) }
                        _state.update { it.copy(user = u) }
                    }
                }

                val role = _state.value.user?.role ?: "member"
                val isAdmin = role == "admin" || role == "superadmin"
                val isOutlet = isAdmin || role == "staf"

                // Run independent fetches concurrently instead of sequential waterfall
                coroutineScope {
                    launch {
                        runCatching { api.getServices(if (isOutlet) "true" else null) }
                            .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(services = list) } } }
                    }
                    launch {
                        runCatching { api.getOrderAddons() }
                            .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(addons = list) } } }
                    }
                    launch {
                        runCatching { if (isOutlet) api.getAllOutlets() else api.getOutlets() }
                            .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(outlets = list) } } }
                    }
                    launch {
                        runCatching { api.getVouchers(if (isOutlet) "true" else null) }
                            .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(vouchers = list) } } }
                    }
                    launch {
                        runCatching { api.getPaymentChannels() }
                            .onSuccess { r ->
                                r.body()?.data?.let { data ->
                                    _state.update { it.copy(channels = data.channels, codChannel = data.cod) }
                                }
                            }
                    }
                    launch {
                        runCatching { api.getOrders() }
                            .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(orders = list) } } }
                    }
                    launch {
                        runCatching { api.getNotifications() }
                            .onSuccess { r ->
                                val body = r.body()
                                if (body?.data != null) {
                                    _state.update {
                                        it.copy(
                                            notifications = body.data,
                                            unreadNotifications = body.unreadCount ?: body.data.count { n -> !n.isRead }
                                        )
                                    }
                                }
                            }
                    }
                    if (role == "member" || isOutlet) {
                        launch {
                            runCatching { api.getComplaints() }
                                .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(complaints = list) } } }
                        }
                    }
                    if (role == "member") {
                        loadChat()
                        loadPoints()
                    }
                    if (isOutlet || role == "kurir") {
                        launch {
                            runCatching { api.getDashboardStats() }
                                .onSuccess { r -> r.body()?.data?.let { st -> _state.update { it.copy(stats = st) } } }
                        }
                        launch {
                            runCatching { api.getCourierCodSummary() }
                                .onSuccess { r -> r.body()?.data?.let { cod -> _state.update { it.copy(codSummary = cod) } } }
                        }
                    }
                    if (isOutlet) {
                        loadInventory()
                        loadExpenses()
                        loadReviews()
                        loadActivityLogs()
                        loadOutletChatThreads()
                        if (isAdmin) {
                            loadManagedUsers()
                        }
                    }
                }
            } finally {
                endSync()
            }
        }
    }

    fun markAllNotificationsRead() {
        viewModelScope.launch {
            runCatching { api.markAllNotificationsRead() }
                .onSuccess {
                    _state.value = _state.value.copy(
                        unreadNotifications = 0,
                        notifications = _state.value.notifications.map { it.copy(isRead = true) }
                    )
                }
        }
    }

    /* ================= ORDERS & PAYMENTS ================= */
    fun loadOrderDetail(orderId: String) {
        _state.value = _state.value.copy(selectedOrder = null)
        viewModelScope.launch {
            runCatching { api.getOrder(orderId) }
                .onSuccess { r ->
                    if (r.isSuccessful) r.body()?.data?.let { _state.value = _state.value.copy(selectedOrder = it) }
                    else showNotice(parseError(r)?.pesan ?: "Gagal memuat detail pesanan.", true)
                }
                .onFailure { showNotice("Koneksi gagal saat memuat pesanan.", true) }
        }
    }

    fun validateVoucher(code: String, subtotal: Int, onResult: (ValidateVoucherData?) -> Unit) {
        viewModelScope.launch {
            runCatching { api.validateVoucher(ValidateVoucherRequest(code.trim().uppercase(), subtotal)) }
                .onSuccess { resp ->
                    if (resp.isSuccessful && resp.body()?.data != null) {
                        showNotice(resp.body()?.pesan ?: "Voucher valid!")
                        onResult(resp.body()!!.data)
                    } else {
                        showNotice(parseError(resp)?.pesan ?: "Voucher tidak valid.", true)
                        onResult(null)
                    }
                }
                .onFailure {
                    showNotice("Gagal memeriksa voucher.", true)
                    onResult(null)
                }
        }
    }

    fun createOrderAndPay(req: CreateOrderRequest, channel: String, onCreated: (OrderDto) -> Unit) {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true)
            runCatching { api.createOrder(req) }
                .onSuccess { resp ->
                    val created = resp.body()?.data
                    if (resp.isSuccessful && created != null) {
                        val paidOrder = runCatching {
                            val payResp = api.chargePayment(created.id, PayChannelRequest(channel))
                            payResp.body()?.data ?: created
                        }.getOrDefault(created)
                        _state.value = _state.value.copy(isLoading = false, selectedOrder = paidOrder)
                        showNotice("Pesanan ${paidOrder.ticketCode} berhasil dibuat!")
                        refreshAll()
                        onCreated(paidOrder)
                    } else {
                        _state.value = _state.value.copy(isLoading = false)
                        showNotice(parseError(resp)?.pesan ?: "Gagal membuat pesanan.", true)
                    }
                }
                .onFailure {
                    _state.value = _state.value.copy(isLoading = false)
                    showNotice("Error koneksi: ${it.localizedMessage}", true)
                }
        }
    }

    fun createWalkInOrder(customerName: String, customerPhone: String, serviceId: String, qty: Double, notes: String, onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching {
                api.createOrder(
                    CreateOrderRequest(
                        items = listOf(CreateOrderItemInput(serviceId, qty)),
                        pickupType = "dropoff",
                        deliveryType = "self_pickup",
                        notes = notes,
                        isWalkIn = true,
                        customerName = customerName.trim(),
                        customerPhone = customerPhone.trim()
                    )
                )
            }.onSuccess { resp ->
                if (resp.isSuccessful) {
                    showNotice("Pesanan kasir ${resp.body()?.data?.ticketCode ?: ""} berhasil disimpan.")
                    refreshAll()
                    onDone()
                } else showNotice(parseError(resp)?.pesan ?: "Gagal mencatat pesanan kasir.", true)
            }.onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun chargeExistingOrder(orderId: String, channel: String) {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true)
            runCatching { api.chargePayment(orderId, PayChannelRequest(channel)) }
                .onSuccess { resp ->
                    _state.value = _state.value.copy(isLoading = false)
                    if (resp.isSuccessful && resp.body()?.data != null) {
                        _state.value = _state.value.copy(selectedOrder = resp.body()!!.data)
                        showNotice(resp.body()?.pesan ?: "Metode pembayaran diperbarui.")
                        refreshAll()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal membuat tagihan.", true)
                }
                .onFailure {
                    _state.value = _state.value.copy(isLoading = false)
                    showNotice("Gagal memproses pembayaran.", true)
                }
        }
    }

    fun syncOrderPayment(orderId: String) {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true)
            runCatching { api.syncPayment(orderId) }
                .onSuccess { resp ->
                    _state.value = _state.value.copy(isLoading = false)
                    if (resp.isSuccessful && resp.body()?.data != null) {
                        _state.value = _state.value.copy(selectedOrder = resp.body()!!.data)
                        showNotice(resp.body()?.pesan ?: "Status pembayaran diperbarui.")
                        refreshAll()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal menyinkronkan status.", true)
                }
                .onFailure {
                    _state.value = _state.value.copy(isLoading = false)
                    showNotice("Gagal memeriksa status pembayaran.", true)
                }
        }
    }

    fun updateOrderStatus(orderId: String, nextStatus: String, weightKg: Double? = null) {
        viewModelScope.launch {
            runCatching { api.updateOrderStatus(orderId, UpdateStatusRequest(nextStatus, weightKg)) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice(resp.body()?.pesan ?: "Status diperbarui.")
                        refreshAll()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal mengubah status.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun confirmCashPayment(orderId: String) {
        viewModelScope.launch {
            runCatching { api.confirmCashPayment(orderId) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice(resp.body()?.pesan ?: "Tunai/COD dikonfirmasi lunas!")
                        refreshAll()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal konfirmasi tunai.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun cancelOrder(orderId: String, onDone: () -> Unit = {}) {
        viewModelScope.launch {
            runCatching { api.cancelOrder(orderId) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        resp.body()?.data?.let { updated -> _state.update { it.copy(selectedOrder = updated) } }
                        showNotice(resp.body()?.pesan ?: "Pesanan berhasil dibatalkan.")
                        refreshAll()
                        onDone()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal membatalkan pesanan.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun deleteOrder(orderId: String, onDeleted: () -> Unit = {}) {
        viewModelScope.launch {
            runCatching { api.deleteOrder(orderId) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice("Pesanan berhasil dihapus.")
                        refreshAll()
                        onDeleted()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal menghapus pesanan.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    /* ================= SERVICES & VOUCHERS ================= */
    fun saveService(editingId: String?, payload: ServicePayload, onSaved: () -> Unit) {
        viewModelScope.launch {
            runCatching {
                if (editingId == null) api.createService(payload) else api.updateService(editingId, payload)
            }.onSuccess { resp ->
                if (resp.isSuccessful) {
                    showNotice(if (editingId == null) "Layanan baru berhasil disimpan." else "Layanan berhasil diperbarui.")
                    refreshAll()
                    onSaved()
                } else showNotice(parseError(resp)?.pesan ?: "Gagal menyimpan layanan.", true)
            }.onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun deleteService(id: String) {
        viewModelScope.launch {
            runCatching { api.deleteService(id) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice("Layanan berhasil dihapus.")
                        refreshAll()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal menghapus layanan.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun createVoucher(payload: VoucherPayload, onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching { api.createVoucher(payload) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice("Voucher ${payload.code} dibuat!")
                        refreshAll()
                        onDone()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal membuat voucher.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun deleteVoucher(id: String) {
        viewModelScope.launch {
            runCatching { api.deleteVoucher(id) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice("Voucher dihapus.")
                        refreshAll()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal menghapus voucher.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    /* ================= REVIEWS ================= */
    fun loadReviews() {
        viewModelScope.launch {
            runCatching { api.getReviews() }
                .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(reviews = list) } } }
        }
    }

    fun submitReview(orderId: String, rating: Int, comment: String) {
        viewModelScope.launch {
            runCatching { api.submitReview(orderId, ReviewRequest(rating, comment)) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice("Terima kasih atas ulasan bintang $rating Anda!")
                        loadOrderDetail(orderId)
                        refreshAll()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal mengirim ulasan.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun replyReview(reviewId: String, adminReply: String, onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching { api.replyReview(reviewId, ReplyReviewRequest(adminReply.trim())) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice("Balasan ulasan disimpan!")
                        loadReviews()
                        onDone()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal membalas ulasan.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun deleteReview(reviewId: String) {
        viewModelScope.launch {
            runCatching { api.deleteReview(reviewId) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice("Ulasan dihapus.")
                        loadReviews()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal menghapus ulasan.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    /* ================= COMPLAINTS & WARRANTY ================= */
    fun createComplaint(orderId: String?, ticketCode: String, subject: String, description: String, onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching {
                api.createComplaint(ComplaintPayload(orderId, ticketCode, subject.trim(), description.trim()))
            }.onSuccess { resp ->
                if (resp.isSuccessful) {
                    showNotice(resp.body()?.pesan ?: "Tiket komplain & garansi terkirim!")
                    refreshAll()
                    onDone()
                } else showNotice(parseError(resp)?.pesan ?: "Gagal mengirim komplain.", true)
            }.onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun resolveComplaint(id: String, status: String, resolution: String, onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching { api.resolveComplaint(id, ResolveComplaintRequest(status, resolution.trim())) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice("Komplain ditindaklanjuti & pelanggan dinotifikasi.")
                        refreshAll()
                        onDone()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal menyimpan solusi.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    /* ================= INVENTORY ================= */
    fun loadInventory() {
        viewModelScope.launch {
            runCatching { api.getInventory() }
                .onSuccess { r ->
                    val body = r.body()
                    if (body?.data != null) {
                        _state.update {
                            it.copy(
                                inventory = body.data,
                                lowStockCount = body.lowStockCount ?: body.data.count { item -> item.stock <= item.minStock }
                            )
                        }
                    }
                }
        }
    }

    fun adjustInventory(id: String, delta: Double) {
        viewModelScope.launch {
            runCatching { api.adjustInventory(id, InventoryDeltaRequest(delta)) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        val updated = resp.body()?.data
                        showNotice("Stok ${updated?.name ?: ""} kini ${updated?.stock ?: ""} ${updated?.unit ?: ""}")
                        loadInventory()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal mengubah stok.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun createInventory(payload: InventoryPayload, onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching { api.createInventory(payload) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice("Bahan baku berhasil ditambahkan!")
                        loadInventory()
                        onDone()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal menambah bahan baku.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun deleteInventory(id: String) {
        viewModelScope.launch {
            runCatching { api.deleteInventory(id) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice("Item stok dihapus.")
                        loadInventory()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal menghapus stok.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    /* ================= EXPENSES & NET PROFIT ================= */
    fun loadExpenses() {
        viewModelScope.launch {
            runCatching { api.getExpenses() }
                .onSuccess { r ->
                    val body = r.body()
                    if (body != null) {
                        _state.update {
                            it.copy(
                                expenses = body.data ?: emptyList(),
                                financeSummary = body.summary ?: FinanceSummaryDto()
                            )
                        }
                    }
                }
        }
    }

    fun createExpense(payload: ExpensePayload, onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching { api.createExpense(payload) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice("Pengeluaran dicatat!")
                        loadExpenses()
                        onDone()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal mencatat pengeluaran.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun deleteExpense(id: String) {
        viewModelScope.launch {
            runCatching { api.deleteExpense(id) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice("Pengeluaran dihapus.")
                        loadExpenses()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal menghapus pengeluaran.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun exportFinanceCsv(onReady: (String) -> Unit) {
        viewModelScope.launch {
            runCatching { api.downloadExpensesCsv() }
                .onSuccess { resp ->
                    val csv = resp.body()?.string()
                    if (resp.isSuccessful && !csv.isNullOrBlank()) {
                        showNotice("Laporan CSV siap dibagikan / disimpan!")
                        onReady(csv)
                    } else {
                        showNotice("Gagal mengunduh laporan CSV.", true)
                    }
                }
                .onFailure { showNotice("Koneksi gagal saat mengunduh CSV.", true) }
        }
    }

    /* ================= USERS & ACTIVITY LOGS ================= */
    fun loadManagedUsers() {
        viewModelScope.launch {
            runCatching { api.getUsers() }
                .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(managedUsers = list) } } }
        }
    }

    fun createManagedUser(req: CreateUserRequest, onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching { api.createUser(req) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice("Akun ${req.name} dibuat!")
                        loadManagedUsers()
                        onDone()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal membuat akun.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun toggleUserActive(user: UserDto) {
        viewModelScope.launch {
            runCatching { api.updateUser(user.id, UpdateUserActiveRequest(!user.isActive)) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice("Status ${user.name} diperbarui.")
                        loadManagedUsers()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal memperbarui akun.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun updateManagedUser(id: String, req: UpdateManagedUserRequest, onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching { api.editUser(id, req) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice(resp.body()?.pesan ?: "Data akun berhasil diperbarui.")
                        loadManagedUsers()
                        onDone()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal memperbarui akun.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun deleteManagedUser(id: String) {
        viewModelScope.launch {
            runCatching { api.deleteUser(id) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice(resp.body()?.pesan ?: "Akun berhasil dihapus.")
                        loadManagedUsers()
                    } else showNotice(parseError(resp)?.pesan ?: "Gagal menghapus akun.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun loadActivityLogs() {
        viewModelScope.launch {
            runCatching { api.getActivityLogs() }
                .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(activityLogs = list) } } }
        }
    }

    /* ================= CHAT (MEMBER & OUTLET INBOX) ================= */
    fun loadChat() {
        val uid = _state.value.user?.id ?: return
        viewModelScope.launch {
            beginSync()
            try {
                runCatching { api.getChatMessages("member:$uid") }
                    .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(chatMessages = list) } } }
            } finally {
                endSync()
            }
        }
    }

    fun sendChat(body: String) {
        val uid = _state.value.user?.id ?: return
        if (body.isBlank()) return
        viewModelScope.launch {
            runCatching { api.sendChatMessage(SendChatRequest("member:$uid", body.trim())) }
                .onSuccess { r ->
                    if (r.isSuccessful) loadChat()
                    else showNotice(parseError(r)?.pesan ?: "Pesan gagal dikirim.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun loadOutletChatThreads() {
        viewModelScope.launch {
            runCatching { api.getChatThreads() }
                .onSuccess { r ->
                    val list = r.body()?.data ?: emptyList()
                    val active = _state.value.activeThreadKey ?: list.firstOrNull()?.threadKey
                    _state.update { it.copy(chatThreads = list, activeThreadKey = active) }
                    if (active != null) loadOutletThreadMessages(active)
                }
        }
    }

    fun selectOutletChatThread(threadKey: String) {
        _state.update { it.copy(activeThreadKey = threadKey) }
        loadOutletThreadMessages(threadKey)
    }

    private fun loadOutletThreadMessages(threadKey: String) {
        viewModelScope.launch {
            runCatching { api.getChatMessages(threadKey) }
                .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(outletChatMessages = list) } } }
        }
    }

    fun sendOutletReply(body: String) {
        val key = _state.value.activeThreadKey ?: return
        if (body.isBlank()) return
        viewModelScope.launch {
            runCatching { api.sendChatMessage(SendChatRequest(key, body.trim())) }
                .onSuccess { r ->
                    if (r.isSuccessful) {
                        loadOutletThreadMessages(key)
                        loadOutletChatThreads()
                    } else showNotice(parseError(r)?.pesan ?: "Gagal membalas pesan.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    /* ================= POINTS, REORDER, WEIGHT, COURIER, OUTLETS, REPLIES ================= */
    fun loadPoints() {
        viewModelScope.launch {
            runCatching { api.getPoints() }
                .onSuccess { r -> r.body()?.data?.let { p -> _state.update { it.copy(pointsSummary = p) } } }
            runCatching { api.getVouchers(null) }
                .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(vouchers = list) } } }
        }
    }

    fun redeemPoints(rewardId: String, onVoucher: (VoucherDto?) -> Unit) {
        viewModelScope.launch {
            runCatching { api.redeemPoints(RedeemPointsRequest(rewardId)) }
                .onSuccess { r ->
                    if (r.isSuccessful) {
                        showNotice(r.body()?.pesan ?: "Penukaran poin berhasil!")
                        loadPoints()
                        refreshAll()
                        onVoucher(r.body()?.data?.voucher)
                    } else showNotice(parseError(r)?.pesan ?: "Gagal menukar poin.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun reorderOrder(orderId: String, onCreated: (String) -> Unit) {
        viewModelScope.launch {
            runCatching { api.reorderOrder(orderId) }
                .onSuccess { r ->
                    val created = r.body()?.data
                    if (r.isSuccessful && created != null) {
                        showNotice(r.body()?.pesan ?: "Pesanan ulang berhasil dibuat.")
                        refreshAll()
                        onCreated(created.id)
                    } else showNotice(parseError(r)?.pesan ?: "Gagal memesan ulang.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun confirmWeight(orderId: String, decision: String) {
        viewModelScope.launch {
            runCatching { api.confirmWeight(orderId, WeightConfirmRequest(decision)) }
                .onSuccess { r ->
                    if (r.isSuccessful && r.body()?.data != null) {
                        _state.update { it.copy(selectedOrder = r.body()!!.data) }
                        showNotice(r.body()?.pesan ?: "Konfirmasi berat disimpan.")
                        refreshAll()
                    } else showNotice(parseError(r)?.pesan ?: "Gagal menyimpan konfirmasi berat.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun releaseCourierTask(orderId: String, reason: String) {
        viewModelScope.launch {
            runCatching { api.releaseCourierTask(orderId, CourierReleaseRequest(reason.trim())) }
                .onSuccess { r ->
                    if (r.isSuccessful) {
                        showNotice(r.body()?.pesan ?: "Tugas dilepas ke antrean.")
                        refreshAll()
                    } else showNotice(parseError(r)?.pesan ?: "Gagal melepas tugas.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun settleAllCourierCod() {
        val ids = _state.value.codSummary?.orders?.filter { !it.courierCodSettled }?.map { it.id }.orEmpty()
        if (ids.isEmpty()) return
        viewModelScope.launch {
            runCatching { api.settleCourierCod(SettleCodRequest(ids)) }
                .onSuccess { r ->
                    if (r.isSuccessful) {
                        showNotice(r.body()?.pesan ?: "Setoran COD dicatat diterima.")
                        refreshAll()
                    } else showNotice(parseError(r)?.pesan ?: "Gagal mencatat setoran COD.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun replyComplaint(complaintId: String, body: String, onDone: () -> Unit = {}) {
        if (body.isBlank()) return
        viewModelScope.launch {
            runCatching { api.replyComplaint(complaintId, ComplaintReplyRequest(body.trim())) }
                .onSuccess { r ->
                    if (r.isSuccessful) {
                        showNotice("Balasan terkirim.")
                        refreshAll()
                        onDone()
                    } else showNotice(parseError(r)?.pesan ?: "Gagal mengirim balasan.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun unlockUser(userId: String) {
        viewModelScope.launch {
            runCatching { api.unlockUser(userId) }
                .onSuccess { r ->
                    if (r.isSuccessful) {
                        showNotice(r.body()?.pesan ?: "Akun berhasil dibuka.")
                        loadManagedUsers()
                    } else showNotice(parseError(r)?.pesan ?: "Gagal membuka kunci akun.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun createOutlet(payload: OutletPayload, onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching { api.createOutlet(payload) }
                .onSuccess { r ->
                    if (r.isSuccessful) {
                        showNotice("Cabang ${payload.name} ditambahkan.")
                        refreshAll()
                        onDone()
                    } else showNotice(parseError(r)?.pesan ?: "Gagal menambahkan cabang.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }

    fun toggleOutletActive(outlet: OutletDto) {
        viewModelScope.launch {
            runCatching { api.updateOutlet(outlet.id, UpdateUserActiveRequest(!outlet.isActive)) }
                .onSuccess { r ->
                    if (r.isSuccessful) {
                        showNotice("Status ${outlet.name} diperbarui.")
                        refreshAll()
                    } else showNotice(parseError(r)?.pesan ?: "Gagal memperbarui cabang.", true)
                }
                .onFailure { showNotice("Koneksi gagal.", true) }
        }
    }
}
