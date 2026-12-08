package com.umc.laundryku.data

import com.umc.laundryku.BuildConfig
import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.ResponseBody
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.PUT
import retrofit2.http.Path
import retrofit2.http.Query
import java.util.concurrent.TimeUnit

interface ApiService {
    @POST("api/auth/login")
    suspend fun login(@Body req: LoginRequest): Response<ApiEnvelope<AuthResponseData>>

    @POST("api/auth/google")
    suspend fun loginGoogle(@Body req: GoogleLoginRequest): Response<ApiEnvelope<AuthResponseData>>

    @POST("api/auth/verify-2fa")
    suspend fun verify2Fa(@Body req: Verify2FaRequest): Response<ApiEnvelope<AuthResponseData>>

    @POST("api/auth/register")
    suspend fun register(@Body req: RegisterRequest): Response<ApiEnvelope<UserDto>>

    @POST("api/auth/verify-otp")
    suspend fun verifyOtp(@Body req: VerifyOtpRequest): Response<ApiEnvelope<AuthResponseData>>

    @POST("api/auth/resend-otp")
    suspend fun resendOtp(@Body req: ResendOtpRequest): Response<ApiEnvelope<Any>>

    @POST("api/auth/forgot-password")
    suspend fun forgotPassword(@Body req: ForgotPasswordRequest): Response<ApiEnvelope<Any>>

    @POST("api/auth/reset-password")
    suspend fun resetPassword(@Body req: ResetPasswordRequest): Response<ApiEnvelope<Any>>

    @GET("api/auth/me")
    suspend fun me(): Response<ApiEnvelope<UserDto>>

    @PUT("api/auth/profile")
    suspend fun updateProfile(@Body req: UpdateProfileRequest): Response<ApiEnvelope<UserDto>>

    @POST("api/auth/request-set-password-otp")
    suspend fun requestSetPasswordOtp(): Response<ApiEnvelope<Any>>

    @GET("api/auth/sessions")
    suspend fun getSessions(): Response<ApiEnvelope<List<LoginSessionDto>>>

    @POST("api/auth/logout-all")
    suspend fun logoutAll(@Body req: LogoutAllRequest): Response<ApiEnvelope<AuthResponseData>>

    @POST("api/auth/2fa/totp/setup")
    suspend fun setupTotp(): Response<ApiEnvelope<TotpSetupData>>

    @POST("api/auth/2fa/totp/enable")
    suspend fun enableTotp(@Body req: CodePayload): Response<ApiEnvelope<UserDto>>

    @POST("api/auth/2fa/email/enable")
    suspend fun enableEmail2Fa(): Response<ApiEnvelope<UserDto>>

    @POST("api/auth/2fa/disable/request-otp")
    suspend fun requestDisable2FaOtp(): Response<ApiEnvelope<Any>>

    @POST("api/auth/2fa/disable")
    suspend fun disable2Fa(@Body req: Disable2FaRequest): Response<ApiEnvelope<UserDto>>

    @POST("api/auth/change-email/request")
    suspend fun requestChangeEmail(@Body req: ChangeEmailRequest): Response<ApiEnvelope<Any>>

    @POST("api/auth/change-email/confirm")
    suspend fun confirmChangeEmail(@Body req: ConfirmEmailRequest): Response<ApiEnvelope<UserDto>>

    @POST("api/auth/deactivate")
    suspend fun deactivateAccount(@Body req: DeactivateAccountRequest): Response<ApiEnvelope<Any>>

    @POST("api/auth/addresses")
    suspend fun addAddress(@Body payload: AddressPayload): Response<ApiEnvelope<List<AddressDto>>>

    @PUT("api/auth/addresses/{id}")
    suspend fun setDefaultAddress(@Path("id") id: String, @Body req: UpdateAddressDefaultRequest): Response<ApiEnvelope<List<AddressDto>>>

    @DELETE("api/auth/addresses/{id}")
    suspend fun deleteAddress(@Path("id") id: String): Response<ApiEnvelope<List<AddressDto>>>

    @GET("api/services")
    suspend fun getServices(@Query("all") all: String? = null): Response<ApiEnvelope<List<ServiceDto>>>

    @POST("api/services")
    suspend fun createService(@Body payload: ServicePayload): Response<ApiEnvelope<ServiceDto>>

    @PUT("api/services/{id}")
    suspend fun updateService(@Path("id") id: String, @Body payload: ServicePayload): Response<ApiEnvelope<ServiceDto>>

    @DELETE("api/services/{id}")
    suspend fun deleteService(@Path("id") id: String): Response<ApiEnvelope<Any>>

    @GET("api/outlets")
    suspend fun getOutlets(): Response<ApiEnvelope<List<OutletDto>>>

    @GET("api/outlets/all")
    suspend fun getAllOutlets(): Response<ApiEnvelope<List<OutletDto>>>

    @POST("api/outlets")
    suspend fun createOutlet(@Body payload: OutletPayload): Response<ApiEnvelope<OutletDto>>

    @PUT("api/outlets/{id}")
    suspend fun updateOutlet(@Path("id") id: String, @Body req: UpdateUserActiveRequest): Response<ApiEnvelope<OutletDto>>

    @GET("api/vouchers")
    suspend fun getVouchers(@Query("all") all: String? = null): Response<ApiEnvelope<List<VoucherDto>>>

    @POST("api/vouchers")
    suspend fun createVoucher(@Body payload: VoucherPayload): Response<ApiEnvelope<VoucherDto>>

    @DELETE("api/vouchers/{id}")
    suspend fun deleteVoucher(@Path("id") id: String): Response<ApiEnvelope<Any>>

    @POST("api/vouchers/validate")
    suspend fun validateVoucher(@Body req: ValidateVoucherRequest): Response<ApiEnvelope<ValidateVoucherData>>

    @GET("api/points")
    suspend fun getPoints(): Response<ApiEnvelope<PointsSummaryDto>>

    @POST("api/points/redeem")
    suspend fun redeemPoints(@Body req: RedeemPointsRequest): Response<ApiEnvelope<RedeemPointsResult>>

    @GET("api/orders/addons")
    suspend fun getOrderAddons(): Response<ApiEnvelope<List<AddonDto>>>

    @POST("api/orders/estimate")
    suspend fun estimateOrder(@Body req: EstimateOrderRequest): Response<ApiEnvelope<EstimateOrderData>>

    @GET("api/orders/track/{code}")
    suspend fun trackOrder(@Path("code") code: String): Response<ApiEnvelope<OrderDto>>

    @GET("api/orders/courier/cod-summary")
    suspend fun getCourierCodSummary(): Response<ApiEnvelope<CourierCodSummaryDto>>

    @PUT("api/orders/courier/cod-settle")
    suspend fun settleCourierCod(@Body req: SettleCodRequest): Response<ApiEnvelope<Any>>

    @GET("api/orders")
    suspend fun getOrders(): Response<ApiEnvelope<List<OrderDto>>>

    @GET("api/orders/{id}")
    suspend fun getOrder(@Path("id") id: String): Response<ApiEnvelope<OrderDto>>

    @POST("api/orders")
    suspend fun createOrder(@Body req: CreateOrderRequest): Response<ApiEnvelope<OrderDto>>

    @POST("api/orders/{id}/reorder")
    suspend fun reorderOrder(@Path("id") id: String): Response<ApiEnvelope<OrderDto>>

    @PUT("api/orders/{id}/status")
    suspend fun updateOrderStatus(@Path("id") id: String, @Body req: UpdateStatusRequest): Response<ApiEnvelope<OrderDto>>

    @PUT("api/orders/{id}/weight-confirm")
    suspend fun confirmWeight(@Path("id") id: String, @Body req: WeightConfirmRequest): Response<ApiEnvelope<OrderDto>>

    @PUT("api/orders/{id}/courier-release")
    suspend fun releaseCourierTask(@Path("id") id: String, @Body req: CourierReleaseRequest): Response<ApiEnvelope<OrderDto>>

    @PUT("api/orders/{id}/pay/confirm")
    suspend fun confirmCashPayment(@Path("id") id: String): Response<ApiEnvelope<OrderDto>>

    @PUT("api/orders/{id}/cancel")
    suspend fun cancelOrder(@Path("id") id: String): Response<ApiEnvelope<OrderDto>>

    @DELETE("api/orders/{id}")
    suspend fun deleteOrder(@Path("id") id: String): Response<ApiEnvelope<Any>>

    @GET("api/payments/channels")
    suspend fun getPaymentChannels(): Response<ApiEnvelope<ChannelsResponseData>>

    @POST("api/payments/orders/{id}/pay")
    suspend fun chargePayment(@Path("id") id: String, @Body req: PayChannelRequest): Response<ApiEnvelope<OrderDto>>

    @POST("api/payments/orders/{id}/sync")
    suspend fun syncPayment(@Path("id") id: String): Response<ApiEnvelope<OrderDto>>

    @GET("api/dashboard/stats")
    suspend fun getDashboardStats(): Response<ApiEnvelope<DashboardStatsDto>>

    @GET("api/dashboard/logs")
    suspend fun getActivityLogs(): Response<ApiEnvelope<List<ActivityLogDto>>>

    @GET("api/reviews")
    suspend fun getReviews(): Response<ApiEnvelope<List<ReviewDto>>>

    @POST("api/reviews/{orderId}")
    suspend fun submitReview(@Path("orderId") orderId: String, @Body req: ReviewRequest): Response<ApiEnvelope<Any>>

    @PUT("api/reviews/{id}/reply")
    suspend fun replyReview(@Path("id") id: String, @Body req: ReplyReviewRequest): Response<ApiEnvelope<ReviewDto>>

    @DELETE("api/reviews/{id}")
    suspend fun deleteReview(@Path("id") id: String): Response<ApiEnvelope<Any>>

    @GET("api/chat/threads")
    suspend fun getChatThreads(): Response<ApiEnvelope<List<ChatThreadDto>>>

    @GET("api/chat/messages")
    suspend fun getChatMessages(@Query("threadKey") threadKey: String): Response<ApiEnvelope<List<ChatMessageDto>>>

    @POST("api/chat/messages")
    suspend fun sendChatMessage(@Body req: SendChatRequest): Response<ApiEnvelope<ChatMessageDto>>

    @GET("api/notifications")
    suspend fun getNotifications(): Response<ApiEnvelope<List<NotificationDto>>>

    @PUT("api/notifications/read-all")
    suspend fun markAllNotificationsRead(): Response<ApiEnvelope<Any>>

    @GET("api/users")
    suspend fun getUsers(): Response<ApiEnvelope<List<UserDto>>>

    @POST("api/users")
    suspend fun createUser(@Body req: CreateUserRequest): Response<ApiEnvelope<UserDto>>

    @PUT("api/users/{id}")
    suspend fun updateUser(@Path("id") id: String, @Body req: UpdateUserActiveRequest): Response<ApiEnvelope<UserDto>>

    @PUT("api/users/{id}")
    suspend fun editUser(@Path("id") id: String, @Body req: UpdateManagedUserRequest): Response<ApiEnvelope<UserDto>>

    @PUT("api/users/{id}/unlock")
    suspend fun unlockUser(@Path("id") id: String): Response<ApiEnvelope<UserDto>>

    @DELETE("api/users/{id}")
    suspend fun deleteUser(@Path("id") id: String): Response<ApiEnvelope<Any>>

    @GET("api/inventory")
    suspend fun getInventory(): Response<ApiEnvelope<List<InventoryItemDto>>>

    @POST("api/inventory")
    suspend fun createInventory(@Body payload: InventoryPayload): Response<ApiEnvelope<InventoryItemDto>>

    @PUT("api/inventory/{id}")
    suspend fun adjustInventory(@Path("id") id: String, @Body req: InventoryDeltaRequest): Response<ApiEnvelope<InventoryItemDto>>

    @DELETE("api/inventory/{id}")
    suspend fun deleteInventory(@Path("id") id: String): Response<ApiEnvelope<Any>>

    @GET("api/expenses")
    suspend fun getExpenses(): Response<ExpensesEnvelope>

    @GET("api/expenses/report.csv")
    suspend fun downloadExpensesCsv(): Response<ResponseBody>

    @POST("api/expenses")
    suspend fun createExpense(@Body payload: ExpensePayload): Response<ApiEnvelope<ExpenseDto>>

    @DELETE("api/expenses/{id}")
    suspend fun deleteExpense(@Path("id") id: String): Response<ApiEnvelope<Any>>

    @GET("api/complaints")
    suspend fun getComplaints(): Response<ApiEnvelope<List<ComplaintDto>>>

    @POST("api/complaints")
    suspend fun createComplaint(@Body payload: ComplaintPayload): Response<ApiEnvelope<ComplaintDto>>

    @POST("api/complaints/{id}/reply")
    suspend fun replyComplaint(@Path("id") id: String, @Body req: ComplaintReplyRequest): Response<ApiEnvelope<ComplaintDto>>

    @PUT("api/complaints/{id}/resolve")
    suspend fun resolveComplaint(@Path("id") id: String, @Body req: ResolveComplaintRequest): Response<ApiEnvelope<ComplaintDto>>
}

object RetrofitClient {
    fun create(sessionManager: SessionManager): ApiService {
        val logging = HttpLoggingInterceptor().apply {
            level = if (BuildConfig.DEBUG) HttpLoggingInterceptor.Level.BODY else HttpLoggingInterceptor.Level.NONE
        }
        val authInterceptor = Interceptor { chain ->
            val token = sessionManager.getToken()
            val builder = chain.request().newBuilder()
                .header("Accept", "application/json")
                .header("X-Client-Platform", "android")
            if (!token.isNullOrBlank()) {
                builder.header("Authorization", "Bearer $token")
            }
            chain.proceed(builder.build())
        }

        val client = OkHttpClient.Builder()
            .addInterceptor(authInterceptor)
            .addInterceptor(logging)
            .connectTimeout(25, TimeUnit.SECONDS)
            .readTimeout(25, TimeUnit.SECONDS)
            .build()

        val baseUrl = if (BuildConfig.API_BASE_URL.endsWith("/")) {
            BuildConfig.API_BASE_URL
        } else {
            "${BuildConfig.API_BASE_URL}/"
        }

        return Retrofit.Builder()
            .baseUrl(baseUrl)
            .client(client)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(ApiService::class.java)
    }
}
