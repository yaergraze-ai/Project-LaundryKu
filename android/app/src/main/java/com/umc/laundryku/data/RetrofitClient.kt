package com.umc.laundryku.data

import com.umc.laundryku.BuildConfig
import okhttp3.Interceptor
import okhttp3.OkHttpClient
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

    @POST("api/auth/register")
    suspend fun register(@Body req: RegisterRequest): Response<ApiEnvelope<UserDto>>

    @POST("api/auth/verify-otp")
    suspend fun verifyOtp(@Body req: VerifyOtpRequest): Response<ApiEnvelope<AuthResponseData>>

    @POST("api/auth/resend-otp")
    suspend fun resendOtp(@Body req: ResendOtpRequest): Response<ApiEnvelope<Any>>

    @GET("api/auth/me")
    suspend fun me(): Response<ApiEnvelope<UserDto>>

    @GET("api/services")
    suspend fun getServices(@Query("all") all: String? = null): Response<ApiEnvelope<List<ServiceDto>>>

    @POST("api/services")
    suspend fun createService(@Body payload: ServicePayload): Response<ApiEnvelope<ServiceDto>>

    @PUT("api/services/{id}")
    suspend fun updateService(@Path("id") id: String, @Body payload: ServicePayload): Response<ApiEnvelope<ServiceDto>>

    @DELETE("api/services/{id}")
    suspend fun deleteService(@Path("id") id: String): Response<ApiEnvelope<Any>>

    @GET("api/vouchers")
    suspend fun getVouchers(): Response<ApiEnvelope<List<VoucherDto>>>

    @POST("api/vouchers/validate")
    suspend fun validateVoucher(@Body req: ValidateVoucherRequest): Response<ApiEnvelope<ValidateVoucherData>>

    @GET("api/orders")
    suspend fun getOrders(): Response<ApiEnvelope<List<OrderDto>>>

    @GET("api/orders/{id}")
    suspend fun getOrder(@Path("id") id: String): Response<ApiEnvelope<OrderDto>>

    @POST("api/orders")
    suspend fun createOrder(@Body req: CreateOrderRequest): Response<ApiEnvelope<OrderDto>>

    @PUT("api/orders/{id}/status")
    suspend fun updateOrderStatus(@Path("id") id: String, @Body req: UpdateStatusRequest): Response<ApiEnvelope<OrderDto>>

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

    @POST("api/reviews/{orderId}")
    suspend fun submitReview(@Path("orderId") orderId: String, @Body req: ReviewRequest): Response<ApiEnvelope<Any>>

    @GET("api/chat/messages")
    suspend fun getChatMessages(@Query("threadKey") threadKey: String): Response<ApiEnvelope<List<ChatMessageDto>>>

    @POST("api/chat/messages")
    suspend fun sendChatMessage(@Body req: SendChatRequest): Response<ApiEnvelope<ChatMessageDto>>
}

object RetrofitClient {
    fun create(sessionManager: SessionManager): ApiService {
        val logging = HttpLoggingInterceptor().apply {
            level = if (BuildConfig.DEBUG) HttpLoggingInterceptor.Level.BODY else HttpLoggingInterceptor.Level.NONE
        }
        val authInterceptor = Interceptor { chain ->
            val token = sessionManager.getToken()
            val req = if (!token.isNullOrBlank()) {
                chain.request().newBuilder()
                    .header("Authorization", "Bearer $token")
                    .header("Accept", "application/json")
                    .build()
            } else {
                chain.request().newBuilder()
                    .header("Accept", "application/json")
                    .build()
            }
            chain.proceed(req)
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
