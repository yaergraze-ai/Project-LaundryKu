package com.umc.laundryku.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.google.gson.Gson
import com.umc.laundryku.data.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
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

    private val _state = MutableStateFlow(UiState(user = session.getUser()))
    val state: StateFlow<UiState> = _state.asStateFlow()

    init {
        if (session.getToken() != null) {
            refreshAll()
        }
    }

    fun clearMessage() {
        _state.update { it.copy(message = null, isError = false) }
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

    private fun extractErrorEmail(resp: Response<*>): String? {
        val obj = parseErrorJson(resp) ?: return null
        val dataObj = obj.getAsJsonObject("data") ?: return null
        return dataObj.get("email")?.takeIf { !it.isJsonNull }?.asString
    }

    /* ================= AUTH ================= */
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

    fun forgotPassword(email: String, onSent: () -> Unit) {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true)
            runCatching { api.forgotPassword(ForgotPasswordRequest(email.trim())) }
                .onSuccess { resp ->
                    _state.value = _state.value.copy(isLoading = false)
                    if (resp.isSuccessful) {
                        showNotice(resp.body()?.pesan ?: "Kode reset telah dikirim ke email Anda.")
                        onSent()
                    } else {
                        showNotice(parseError(resp)?.pesan ?: "Gagal mengirim kode reset.", true)
                    }
                }
                .onFailure {
                    _state.value = _state.value.copy(isLoading = false)
                    showNotice("Koneksi gagal.", true)
                }
        }
    }

    fun resetPassword(email: String, code: String, newPassword: String, onDone: () -> Unit) {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true)
            runCatching { api.resetPassword(ResetPasswordRequest(email.trim(), code.trim(), newPassword)) }
                .onSuccess { resp ->
                    _state.value = _state.value.copy(isLoading = false)
                    if (resp.isSuccessful) {
                        showNotice(resp.body()?.pesan ?: "Kata sandi berhasil diperbarui! Silakan masuk.")
                        onDone()
                    } else {
                        showNotice(parseError(resp)?.pesan ?: "Kode reset tidak valid.", true)
                    }
                }
                .onFailure {
                    _state.value = _state.value.copy(isLoading = false)
                    showNotice("Koneksi gagal.", true)
                }
        }
    }

    fun updateProfile(name: String, phone: String, currentPw: String?, newPw: String?, onDone: () -> Unit) {
        viewModelScope.launch {
            runCatching {
                api.updateProfile(
                    UpdateProfileRequest(
                        name = name.trim(),
                        phone = phone.trim(),
                        currentPassword = currentPw?.takeIf { it.isNotBlank() },
                        newPassword = newPw?.takeIf { it.isNotBlank() }
                    )
                )
            }.onSuccess { resp ->
                if (resp.isSuccessful) {
                    showNotice("Profil berhasil diperbarui!")
                    refreshAll()
                    onDone()
                } else {
                    showNotice(parseError(resp)?.pesan ?: "Gagal memperbarui profil.", true)
                }
            }.onFailure { showNotice("Koneksi gagal saat memperbarui profil.", true) }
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
        _state.value = UiState()
    }

    /* ================= SYNC ALL ================= */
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
                    _state.update { it.copy(user = u) }
                }
            }

            val role = _state.value.user?.role ?: "member"
            val isOutlet = role == "admin" || role == "staf"

            runCatching { api.getServices(if (isOutlet) "true" else null) }
                .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(services = list) } } }
            runCatching { api.getVouchers(if (isOutlet) "true" else null) }
                .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(vouchers = list) } } }
            runCatching { api.getPaymentChannels() }
                .onSuccess { r ->
                    r.body()?.data?.let { data ->
                        _state.update { it.copy(channels = data.channels, codChannel = data.cod) }
                    }
                }
            runCatching { api.getOrders() }
                .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(orders = list) } } }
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
            if (role == "member" || isOutlet) {
                runCatching { api.getComplaints() }
                    .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(complaints = list) } } }
            }
            if (role == "member") {
                loadChat()
            }
            if (isOutlet || role == "kurir") {
                runCatching { api.getDashboardStats() }
                    .onSuccess { r -> r.body()?.data?.let { st -> _state.update { it.copy(stats = st) } } }
            }
            if (isOutlet) {
                loadInventory()
                loadExpenses()
                loadReviews()
                loadActivityLogs()
                loadOutletChatThreads()
                if (role == "admin") {
                    loadManagedUsers()
                }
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
                    showNotice("Walk-in ${resp.body()?.data?.ticketCode ?: ""} berhasil dicatat!")
                    refreshAll()
                    onDone()
                } else showNotice(parseError(resp)?.pesan ?: "Gagal mencatat Walk-in.", true)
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
                    showNotice(if (editingId == null) "Layanan ditambahkan & sinkron ke Web!" else "Layanan diperbarui!")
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
                        showNotice("Layanan dihapus & tersinkron ke Web!")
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
            runCatching { api.getChatMessages("member:$uid") }
                .onSuccess { r -> r.body()?.data?.let { list -> _state.update { it.copy(chatMessages = list) } } }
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
}
