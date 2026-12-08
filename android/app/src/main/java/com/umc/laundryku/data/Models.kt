package com.umc.laundryku.data

import com.google.gson.annotations.SerializedName

data class ApiEnvelope<T>(
    val sukses: Boolean = false,
    val jumlah: Int? = null,
    val data: T? = null,
    val pesan: String? = null,
    val token: String? = null,
    val needsVerification: Boolean? = null,
    val requires2FA: Boolean? = null,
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

data class UserPreferencesDto(
    val scent: String = "Sakura Lembut",
    val orderNotif: Boolean = true,
    val promoNotif: Boolean = true
)

data class TwoFactorStatusDto(
    val enabled: Boolean = false,
    val method: String = "none"
)

data class UserDto(
    @SerializedName("_id") val id: String = "",
    val name: String = "",
    val email: String = "",
    val phone: String = "",
    val role: String = "member",
    val points: Int = 0,
    val tier: String = "Bronze",
    val isActive: Boolean = true,
    val isLocked: Boolean = false,
    val hasGoogleLinked: Boolean = false,
    val hasPassword: Boolean = true,
    val avatarUrl: String = "",
    val courierAvailable: Boolean = true,
    val preferences: UserPreferencesDto = UserPreferencesDto(),
    val twoFactor: TwoFactorStatusDto = TwoFactorStatusDto(),
    val addresses: List<AddressDto> = emptyList()
)

data class AuthResponseData(
    val token: String = "",
    val user: UserDto = UserDto(),
    val requires2FA: Boolean = false,
    val method: String? = null,
    val email: String? = null,
    val challengeToken: String? = null
)

data class LoginRequest(val identifier: String, val password: String)
data class GoogleLoginRequest(val idToken: String)
data class Verify2FaRequest(val challengeToken: String, val code: String)
data class RegisterRequest(val name: String, val email: String, val phone: String, val password: String)
data class VerifyOtpRequest(val email: String, val code: String)
data class ResendOtpRequest(val email: String, val purpose: String = "register")
data class ForgotPasswordRequest(val email: String)
data class ResetPasswordRequest(val email: String, val code: String, val newPassword: String)
data class UpdateProfileRequest(
    val name: String? = null,
    val phone: String? = null,
    val preferences: UserPreferencesDto? = null,
    val courierAvailable: Boolean? = null,
    val currentPassword: String? = null,
    val newPassword: String? = null,
    val setPasswordOtp: String? = null
)

data class TotpSetupData(
    val secret: String = "",
    val otpauthUrl: String = ""
)

data class CodePayload(val code: String)
data class Disable2FaRequest(val currentPassword: String = "", val code: String? = null)
data class LogoutAllRequest(val keepCurrent: Boolean = true)
data class ChangeEmailRequest(val newEmail: String)
data class ConfirmEmailRequest(val newEmail: String, val code: String)
data class DeactivateAccountRequest(val password: String? = null, val confirmText: String? = null)

data class LoginSessionDto(
    @SerializedName("_id") val id: String = "",
    val deviceName: String = "",
    val platform: String = "web",
    val ipAddress: String = "",
    val isCurrentVersion: Boolean = false,
    val createdAt: String = ""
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

data class AddonDto(
    val code: String = "",
    val name: String = "",
    val price: Int = 0,
    val description: String = ""
)

data class OutletDto(
    @SerializedName("_id") val id: String = "",
    val code: String = "",
    val name: String = "",
    val address: String = "",
    val phone: String = "",
    val openHours: String = "07.00 – 21.00 WIB",
    val isMain: Boolean = false,
    val isActive: Boolean = true
)

data class OutletPayload(
    val code: String,
    val name: String,
    val address: String,
    val phone: String = "081122000001",
    val openHours: String = "07.00 – 21.00 WIB"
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
    val usedCount: Int = 0,
    val remainingQuota: Int? = null,
    val ownerId: String? = null,
    val isPersonal: Boolean = false,
    val expiresAt: String? = null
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

data class PointRewardDto(
    val id: String = "",
    val title: String = "",
    val pointsCost: Int = 100,
    val discountValue: Int = 5000,
    val minOrderAmount: Int = 15000,
    val description: String = ""
)

data class PointLogDto(
    @SerializedName("_id") val id: String = "",
    val type: String = "earn",
    val delta: Int = 0,
    val balanceAfter: Int = 0,
    val description: String = "",
    val voucherCode: String? = null,
    val createdAt: String = ""
)

data class PointsSummaryDto(
    val points: Int = 0,
    val tier: String = "Bronze",
    val rewards: List<PointRewardDto> = emptyList(),
    val history: List<PointLogDto> = emptyList()
)

data class RedeemPointsRequest(val rewardId: String)
data class RedeemPointsResult(
    val voucher: VoucherDto? = null,
    val points: Int = 0
)

data class OrderItemDto(
    val serviceId: String = "",
    val serviceName: String = "",
    val unit: String = "kg",
    val price: Int = 0,
    val qty: Double = 1.0,
    val subtotal: Int = 0
)

data class OrderAddonDto(
    val code: String = "",
    val name: String = "",
    val price: Int = 0
)

data class WeightAdjustmentDto(
    val originalTotal: Int? = null,
    val revisedTotal: Int? = null,
    val actualWeightKg: Double? = null,
    val status: String = "none",
    val note: String = ""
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
    val grossAmount: Int = 0,
    val paidAt: String? = null,
    val expiredAt: String? = null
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
    val outletName: String = "LaundryKu Kesambi",
    val isWalkIn: Boolean = false,
    val customerName: String = "",
    val customerPhone: String = "",
    val items: List<OrderItemDto> = emptyList(),
    val addons: List<OrderAddonDto> = emptyList(),
    val addonsTotal: Int = 0,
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
    val weightAdjustment: WeightAdjustmentDto? = null,
    val courierCodSettled: Boolean = false,
    val status: String = "menunggu_jemput",
    val statusLabel: String? = null,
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
    val addons: List<String> = emptyList(),
    val outletId: String? = null,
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

data class EstimateOrderRequest(
    val items: List<CreateOrderItemInput>,
    val addons: List<String> = emptyList(),
    val pickupType: String = "pickup_courier",
    val deliveryType: String = "deliver_courier"
)

data class EstimateOrderData(
    val subtotal: Int = 0,
    val addonsTotal: Int = 0,
    val deliveryFee: Int = 0,
    val totalAmount: Int = 0
)

data class WeightConfirmRequest(val decision: String, val note: String? = null)
data class CourierReleaseRequest(val reason: String)
data class CourierCodSummaryDto(
    val unsettledAmount: Int = 0,
    val settledAmount: Int = 0,
    val totalCollected: Int = 0,
    val unsettledCount: Int = 0,
    val orders: List<OrderDto> = emptyList()
)
data class SettleCodRequest(val orderIds: List<String>)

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
    val feeType: String = "flat",
    val feeRate: Double = 0.0,
    val feeMin: Int = 0,
    val feeFlat: Int = 0,
    val feeNote: String = "",
    val badge: String = "",
    val expiryMinutes: Int = 0,
    val expiryLabel: String = ""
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

data class ComplaintReplyDto(
    @SerializedName("_id") val id: String = "",
    val senderName: String = "",
    val senderRole: String = "",
    val body: String = "",
    val at: String = ""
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
    val replies: List<ComplaintReplyDto> = emptyList(),
    val createdAt: String = ""
)

data class ComplaintPayload(
    val orderId: String? = null,
    val ticketCode: String = "",
    val subject: String,
    val description: String
)

data class ComplaintReplyRequest(val body: String)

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

data class UpdateManagedUserRequest(
    val name: String? = null,
    val email: String? = null,
    val phone: String? = null,
    val role: String? = null,
    val isActive: Boolean? = null,
    val points: Int? = null,
    val password: String? = null,
    val resetTwoFactor: Boolean? = null
)

data class ActivityLogDto(
    @SerializedName("_id") val id: String = "",
    val actorName: String = "",
    val actorRole: String = "",
    val action: String = "",
    val summary: String = "",
    val createdAt: String = ""
)
