package com.umc.laundryku.data

import com.google.gson.annotations.SerializedName

data class ApiEnvelope<T>(
    val sukses: Boolean = false,
    val jumlah: Int? = null,
    val data: T? = null,
    val pesan: String? = null,
    val needsVerification: Boolean? = null
)

data class AddressDto(
    @SerializedName("_id") val id: String = "",
    val label: String = "",
    val recipientName: String = "",
    val phone: String = "",
    val fullAddress: String = "",
    val isDefault: Boolean = false
)

data class UserDto(
    @SerializedName("_id") val id: String = "",
    val name: String = "",
    val email: String = "",
    val phone: String = "",
    val role: String = "member",
    val points: Int = 0,
    val tier: String = "Bronze",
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

data class ServiceDto(
    @SerializedName("_id") val id: String = "",
    val code: String = "",
    val name: String = "",
    val category: String = "kiloan",
    val unit: String = "kg",
    val price: Int = 0,
    val etaHours: Int = 24,
    val description: String = "",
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
    val maxDiscount: Int = 0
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
    val vaNumber: String? = null,
    val billerCode: String? = null,
    val billKey: String? = null,
    val paymentCode: String? = null,
    val redirectUrl: String? = null,
    val simulatorUrl: String? = null,
    val grossAmount: Int = 0
)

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

data class SendChatRequest(val threadKey: String? = null, val body: String)
