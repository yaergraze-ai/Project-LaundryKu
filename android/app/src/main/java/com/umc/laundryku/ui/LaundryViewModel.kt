package com.umc.laundryku.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.google.gson.Gson
import com.umc.laundryku.data.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import retrofit2.Response

data class UiState(
    val user: UserDto? = null,
    val isLoading: Boolean = false,
    val message: String? = null,
    val isError: Boolean = false,
    val pendingOtpEmail: String? = null,
    val services: List<ServiceDto> = emptyList(),
    val vouchers: List<VoucherDto> = emptyList(),
    val channels: List<ChannelMetaDto> = emptyList(),
    val codChannel: ChannelMetaDto? = null,
    val orders: List<OrderDto> = emptyList(),
    val selectedOrder: OrderDto? = null,
    val stats: DashboardStatsDto? = null,
    val chatMessages: List<ChatMessageDto> = emptyList()
)

class LaundryViewModel(application: Application) : AndroidViewModel(application) {
    private val session = SessionManager(application)
    private val api = RetrofitClient.create(session)
    private val gson = Gson()

    private val _state = MutableStateFlow(UiState(user = session.getUser()))
    val state: StateFlow<UiState> = _state.asStateFlow()

    init {
        if (session.getToken() != null) {
            refreshAll()
        }
    }

    fun clearMessage() {
        _state.value = _state.value.copy(message = null, isError = false)
    }

    private fun showNotice(msg: String, error: Boolean = false) {
        _state.value = _state.value.copy(message = msg, isError = error)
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

    private fun extractErrorEmail(resp: Response<*>): String? {
        val obj = parseErrorJson(resp) ?: return null
        val dataObj = obj.getAsJsonObject("data") ?: return null
        return dataObj.get("email")?.takeIf { !it.isJsonNull }?.asString
    }

    fun login(identifier: String, password: String, onNeedOtp: (String) -> Unit) {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true)
            runCatching { api.login(LoginRequest(identifier.trim(), password)) }
                .onSuccess { resp ->
                    if (resp.isSuccessful && resp.body()?.data != null) {
                        val auth = resp.body()!!.data!!
                        session.saveSession(auth.token, auth.user)
                        _state.value = _state.value.copy(user = auth.user, isLoading = false)
                        showNotice("Selamat datang, ${auth.user.name}!")
                        refreshAll()
                    } else {
                        val errBody = parseError(resp)
                        _state.value = _state.value.copy(isLoading = false)
                        if (resp.code() == 403 && errBody?.needsVerification == true) {
                            val email = extractErrorEmail(resp) ?: identifier.trim()
                            _state.value = _state.value.copy(pendingOtpEmail = email)
                            showNotice("Email belum diverifikasi. Masukkan kode OTP Anda.")
                            onNeedOtp(email)
                        } else {
                            showNotice(errBody?.pesan ?: "Login gagal. Periksa email & kata sandi.", true)
                        }
                    }
                }
                .onFailure {
                    _state.value = _state.value.copy(isLoading = false)
                    showNotice("Gagal terhubung ke server: ${it.localizedMessage}", true)
                }
        }
    }

    fun register(name: String, email: String, phone: String, password: String, onSuccess: (String) -> Unit) {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true)
            runCatching { api.register(RegisterRequest(name.trim(), email.trim(), phone.trim(), password)) }
                .onSuccess { resp ->
                    _state.value = _state.value.copy(isLoading = false)
                    if (resp.isSuccessful) {
                        _state.value = _state.value.copy(pendingOtpEmail = email.trim())
                        showNotice(resp.body()?.pesan ?: "Kode OTP telah dikirim ke email Anda.")
                        onSuccess(email.trim())
                    } else {
                        showNotice(parseError(resp)?.pesan ?: "Pendaftaran gagal.", true)
                    }
                }
                .onFailure {
                    _state.value = _state.value.copy(isLoading = false)
                    showNotice("Koneksi gagal: ${it.localizedMessage}", true)
                }
        }
    }

    fun verifyOtp(email: String, code: String, onVerified: () -> Unit) {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true)
            runCatching { api.verifyOtp(VerifyOtpRequest(email.trim(), code.trim())) }
                .onSuccess { resp ->
                    if (resp.isSuccessful && resp.body()?.data != null) {
                        val auth = resp.body()!!.data!!
                        session.saveSession(auth.token, auth.user)
                        _state.value = _state.value.copy(user = auth.user, isLoading = false, pendingOtpEmail = null)
                        showNotice("Verifikasi berhasil!")
                        refreshAll()
                        onVerified()
                    } else {
                        _state.value = _state.value.copy(isLoading = false)
                        showNotice(parseError(resp)?.pesan ?: "Kode OTP tidak valid.", true)
                    }
                }
                .onFailure {
                    _state.value = _state.value.copy(isLoading = false)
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

    fun logout() {
        session.clear()
        _state.value = UiState()
    }

    fun refreshAll() {
        viewModelScope.launch {
            runCatching { api.me() }.onSuccess { r ->
                if (r.code() == 401 || r.code() == 403) {
                    logout()
                    showNotice("Sesi telah berakhir. Silakan masuk kembali.", true)
                    return@launch
                }
                val u = r.body()?.data
                if (u != null) {
                    session.getToken()?.let { session.saveSession(it, u) }
                    _state.value = _state.value.copy(user = u)
                }
            }
            val role = _state.value.user?.role ?: "member"
            runCatching { api.getServices(if (role == "admin" || role == "staf") "true" else null) }
                .onSuccess { r -> r.body()?.data?.let { _state.value = _state.value.copy(services = it) } }
            runCatching { api.getVouchers() }
                .onSuccess { r -> r.body()?.data?.let { _state.value = _state.value.copy(vouchers = it) } }
            runCatching { api.getPaymentChannels() }
                .onSuccess { r ->
                    r.body()?.data?.let {
                        _state.value = _state.value.copy(channels = it.channels, codChannel = it.cod)
                    }
                }
            runCatching { api.getOrders() }
                .onSuccess { r -> r.body()?.data?.let { _state.value = _state.value.copy(orders = it) } }

            if (role == "admin" || role == "staf" || role == "kurir") {
                runCatching { api.getDashboardStats() }
                    .onSuccess { r -> r.body()?.data?.let { _state.value = _state.value.copy(stats = it) } }
            }
            if (role == "member") {
                loadChat()
            }
        }
    }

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

    fun createOrderAndPay(
        req: CreateOrderRequest,
        channel: String,
        onCreated: (OrderDto) -> Unit
    ) {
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
                    } else {
                        showNotice(parseError(resp)?.pesan ?: "Gagal membuat tagihan.", true)
                    }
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
                    } else {
                        showNotice(parseError(resp)?.pesan ?: "Gagal menyinkronkan status pembayaran.", true)
                    }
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
                    } else {
                        showNotice(parseError(resp)?.pesan ?: "Gagal mengubah status.", true)
                    }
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
                    } else {
                        showNotice(parseError(resp)?.pesan ?: "Gagal konfirmasi tunai.", true)
                    }
                }
                .onFailure { showNotice("Koneksi gagal saat konfirmasi tunai.", true) }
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
                    } else {
                        showNotice(parseError(resp)?.pesan ?: "Gagal menghapus pesanan.", true)
                    }
                }
                .onFailure { showNotice("Koneksi gagal saat menghapus pesanan.", true) }
        }
    }

    fun saveService(editingId: String?, payload: ServicePayload, onSaved: () -> Unit) {
        viewModelScope.launch {
            runCatching {
                if (editingId == null) api.createService(payload) else api.updateService(editingId, payload)
            }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice(if (editingId == null) "Layanan ditambahkan & sinkron ke Web!" else "Layanan diperbarui!")
                        refreshAll()
                        onSaved()
                    } else {
                        showNotice(parseError(resp)?.pesan ?: "Gagal menyimpan layanan.", true)
                    }
                }
                .onFailure { showNotice("Koneksi gagal saat menyimpan layanan.", true) }
        }
    }

    fun deleteService(id: String) {
        viewModelScope.launch {
            runCatching { api.deleteService(id) }
                .onSuccess { resp ->
                    if (resp.isSuccessful) {
                        showNotice("Layanan dihapus & tersinkron ke Web!")
                        refreshAll()
                    } else {
                        showNotice(parseError(resp)?.pesan ?: "Gagal menghapus layanan.", true)
                    }
                }
                .onFailure { showNotice("Koneksi gagal saat menghapus layanan.", true) }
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
                    } else {
                        showNotice(parseError(resp)?.pesan ?: "Gagal mengirim ulasan.", true)
                    }
                }
                .onFailure { showNotice("Koneksi gagal saat mengirim ulasan.", true) }
        }
    }

    fun loadChat() {
        val uid = _state.value.user?.id ?: return
        viewModelScope.launch {
            runCatching { api.getChatMessages("member:$uid") }
                .onSuccess { r -> r.body()?.data?.let { _state.value = _state.value.copy(chatMessages = it) } }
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
                .onFailure { showNotice("Koneksi gagal saat mengirim pesan.", true) }
        }
    }
}
