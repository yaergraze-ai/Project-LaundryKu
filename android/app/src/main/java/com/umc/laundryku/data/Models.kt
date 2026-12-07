package com.umc.laundryku.data

import com.google.gson.annotations.SerializedName

data class ApiEnvelope<T>(
    val sukses: Boolean = false,
    val jumlah: Int? = null,
    val data: T? = null,
    val pesan: String? = null,
    val needsVerification: Boolean? = null,
    val unreadCount: Int? = null,
    val lowStockCount: Int? = null
)

data class AddressDto(
    @SerializedName("_id") val id: String = "",
    val label: String = "",
    val recipientName: String = "",
    val phone: String = "",
    val fullAddress: String = "",
    val district: String = "Cirebon",
    val notes: String = "",
    val lat: Double? = null,
    val lng: Double? = null,
    val isDefault: Boolean = false
)

data class AddressPayload(
    val label: String,
    val recipientName: String,
    val phone: String,
    val fullAddress: String,
    val district: String = "Cirebon",
    val notes: String = "",
    val lat: Double? = null,
    val lng: Double? = null,
    val isDefault: Boolean = false
)

data class UpdateAddressDefaultRequest(val isDefault: Boolean = true)

data class UserDto(
    @SerializedName("_id") val id: String = "",
    val name: String = "",
    val email: String = "",
    val phone: String = "",
    val role: String = "member",
    val points: Int = 0,
    val tier: String = "Bronze",
    val isActive: Boolean = true,
    val hasGoogleLinked: Boolean = false,
    val addresses: List<AddressDto> = emptyList()
)

data class AuthResponseData(
    val token: String = "",
    val user: UserDto = UserDto()
)

data class LoginRequest(val identifier: String, val password: String)
data class RegisterRequest(val name: String, val email: String, val phone: String, val password: String)
data class VerifyOtpRequest(val email: String, val code: String)
data class ResendOtpRequest(val email: String, val purpose: String = "register")
data class ForgotPasswordRequest(val email: String)
data class ResetPasswordRequest(val email: String, val code: String, val newPassword: String)
data class UpdateProfileRequest(
    val name: String,
    val phone: String,
    val currentPassword: String? = null,
    val newPassword: String? = null
)

data class ServiceDto(
    @SerializedName("_id") val id: String = "",
    val code: String = "",
    val name: String = "",
    val category: String = "kiloan",
    val unit: String = "kg",
    val price: Int = 0,
    val etaHours: Int = 24,
    val description: String = "",
    val imageKey: String = "service-express-shirt.jpg",
    val isPopular: Boolean = false,
    val isActive: Boolean = true
)

data class ServicePayload(
    val name: String,
    val category: String,
    val unit: String,
    val price: Int,
    val etaHours: Int,
    val description: String,
    val isPopular: Boolean = false,
    val isActive: Boolean = true
)

data class VoucherDto(
    @SerializedName("_id") val id: String = "",
    val code: String = "",
    val title: String = "",
    val discountType: String = "percent",
    val discountValue: Int = 0,
    val minOrder: Int = 0,
    val maxDiscount: Int = 0,
    val quota: Int = 100,
    val usedCount: Int = 0
)

data class VoucherPayload(
    val code: String,
    val title: String,
    val discountType: String = "percent",
    val discountValue: Int = 15,
    val minOrder: Int = 25000,
    val maxDiscount: Int = 20000,
    val quota: Int = 100
)

data class ValidateVoucherRequest(val code: String, val subtotal: Int)
data class ValidateVoucherData(
    val code: String = "",
    val title: String = "",
    val discountAmount: Int = 0
)

data class OrderItemDto(
    val serviceId: String = "",
    val serviceName: String = "",
    val unit: String = "kg",
    val price: Int = 0,
    val qty: Double = 1.0,
    val subtotal: Int = 0
)

data class StatusHistoryDto(
    val status: String = "",
    val label: String = "",
    val actorName: String = "",
    val note: String = "",
    val at: String = ""
)

data class PaymentInfoDto(
    val method: String? = null,
    val channel: String? = null,
    val channelLabel: String? = null,
    val midtransOrderId: String? = null,
    val qrUrl: String? = null,
    val qrString: String? = null,
    val vaNumber: String? = null,
    val billerCode: String? = null,
    val billKey: String? = null,
    val paymentCode: String? = null,
    val redirectUrl: String? = null,
    val simulatorUrl: String? = null,
    val grossAmount: Int = 0
)

data class ReviewDto(
    @SerializedName("_id") val id: String = "",
    val orderId: String = "",
    val customerName: String = "",
    val serviceSummary: String = "",
    val rating: Int = 5,
    val comment: String = "",
    val adminReply: String? = null,
    val createdAt: String = ""
)

data class ReplyReviewRequest(val adminReply: String)

data class OrderDto(
    @SerializedName("_id") val id: String = "",
    val ticketCode: String = "",
    val isWalkIn: Boolean = false,
    val customerName: String = "",
    val customerPhone: String = "",
    val items: List<OrderItemDto> = emptyList(),
    val pickupType: String = "pickup_courier",
    val deliveryType: String = "deliver_courier",
    val pickupAddress: String = "",
    val deliveryAddress: String = "",
    val pickupLat: Double? = null,
    val pickupLng: Double? = null,
    val pickupSlot: String = "",
    val notes: String = "",
    val subtotal: Int = 0,
    val deliveryFee: Int = 0,
    val discountAmount: Int = 0,
    val voucherCode: String? = null,
    val totalAmount: Int = 0,
    val paymentFee: Int = 0,
    val grandTotal: Int = 0,
    val actualWeightKg: Double? = null,
    val status: String = "menunggu_jemput",
    val courierName: String? = null,
    val paymentStatus: String = "belum_bayar",
    val hasReview: Boolean = false,
    val review: ReviewDto? = null,
    val payment: PaymentInfoDto? = null,
    val statusHistory: List<StatusHistoryDto> = emptyList(),
    val createdAt: String = ""
)

data class CreateOrderItemInput(val serviceId: String, val qty: Double)

data class CreateOrderRequest(
    val items: List<CreateOrderItemInput>,
    val pickupType: String = "pickup_courier",
    val deliveryType: String = "deliver_courier",
    val pickupAddress: String = "",
    val deliveryAddress: String = "",
    val pickupLat: Double? = null,
    val pickupLng: Double? = null,
    val pickupSlot: String = "Hari ini · 10:00 – 12:00 WIB",
    val notes: String = "",
    val voucherCode: String? = null,
    val isWalkIn: Boolean = false,
    val customerName: String? = null,
    val customerPhone: String? = null
)

data class UpdateStatusRequest(
    val status: String,
    val actualWeightKg: Double? = null,
    val note: String? = null
)

data class PayChannelRequest(val channel: String)

data class ChannelMetaDto(
    val id: String = "",
    val category: String = "",
    val label: String = "",
    val shortLabel: String = "",
    val feeNote: String = "",
    val badge: String = ""
)

data class ChannelsResponseData(
    val channels: List<ChannelMetaDto> = emptyList(),
    val cod: ChannelMetaDto? = null
)

data class DailyRevenueDto(
    val date: String = "",
    val label: String = "",
    val omzet: Int = 0,
    val count: Int = 0
)

data class DashboardStatsDto(
    val totalOrders: Int = 0,
    val activeOrders: Int = 0,
    val completedOrders: Int = 0,
    val pendingPickup: Int = 0,
    val inProcess: Int = 0,
    val readyDelivery: Int = 0,
    val omzetLunas: Int = 0,
    val totalMembers: Int = 0,
    val totalServices: Int = 0,
    val averageRating: Double = 5.0,
    val dailyRevenue: List<DailyRevenueDto> = emptyList()
)

data class ReviewRequest(val rating: Int, val comment: String)

data class ChatMessageDto(
    @SerializedName("_id") val id: String = "",
    val threadKey: String = "",
    val senderName: String = "",
    val senderRole: String = "",
    val body: String = "",
    val createdAt: String = ""
)

data class ChatThreadDto(
    val threadKey: String = "",
    val memberName: String = "",
    val lastMessage: String = "",
    val unreadCount: Int = 0,
    val lastAt: String = ""
)

data class SendChatRequest(val threadKey: String? = null, val body: String)

data class NotificationDto(
    @SerializedName("_id") val id: String = "",
    val title: String = "",
    val message: String = "",
    val orderId: String? = null,
    val isRead: Boolean = false,
    val createdAt: String = ""
)

data class InventoryItemDto(
    @SerializedName("_id") val id: String = "",
    val name: String = "",
    val category: String = "deterjen",
    val stock: Double = 0.0,
    val minStock: Double = 5.0,
    val unit: String = "liter",
    val costPerUnit: Int = 0,
    val updatedBy: String = ""
)

data class InventoryPayload(
    val name: String,
    val category: String = "deterjen",
    val stock: Double = 10.0,
    val minStock: Double = 5.0,
    val unit: String = "liter",
    val costPerUnit: Int = 0
)

data class InventoryDeltaRequest(val delta: Double)

data class ExpenseDto(
    @SerializedName("_id") val id: String = "",
    val title: String = "",
    val category: String = "operasional",
    val amount: Int = 0,
    val date: String = "",
    val note: String = "",
    val actorName: String = "",
    val createdAt: String = ""
)

data class FinanceSummaryDto(
    val omzetLunas: Int = 0,
    val cashOmzet: Int = 0,
    val digitalOmzet: Int = 0,
    val totalExpenses: Int = 0,
    val netProfit: Int = 0
)

data class ExpensesEnvelope(
    val sukses: Boolean = false,
    val jumlah: Int? = null,
    val summary: FinanceSummaryDto? = null,
    val data: List<ExpenseDto>? = null,
    val pesan: String? = null
)

data class ExpensePayload(
    val title: String,
    val category: String = "operasional",
    val amount: Int,
    val note: String = ""
)

data class ComplaintDto(
    @SerializedName("_id") val id: String = "",
    val orderId: String? = null,
    val ticketCode: String = "",
    val customerName: String = "",
    val subject: String = "",
    val description: String = "",
    val status: String = "terbuka",
    val resolution: String = "",
    val resolvedBy: String = "",
    val createdAt: String = ""
)

data class ComplaintPayload(
    val orderId: String? = null,
    val ticketCode: String = "",
    val subject: String,
    val description: String
)

data class ResolveComplaintRequest(
    val status: String = "selesai",
    val resolution: String
)

data class CreateUserRequest(
    val name: String,
    val email: String,
    val phone: String = "",
    val password: String,
    val role: String = "staf"
)

data class UpdateUserActiveRequest(val isActive: Boolean)

data class ActivityLogDto(
    @SerializedName("_id") val id: String = "",
    val actorName: String = "",
    val actorRole: String = "",
    val action: String = "",
    val summary: String = "",
    val createdAt: String = ""
)
