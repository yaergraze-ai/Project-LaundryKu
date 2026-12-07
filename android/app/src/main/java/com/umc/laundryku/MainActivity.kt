package com.umc.laundryku

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Chat
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import com.umc.laundryku.ui.*
import com.umc.laundryku.ui.theme.LaundryKuTheme
import com.umc.laundryku.ui.theme.WarmAlabaster
import kotlinx.coroutines.flow.MutableStateFlow

class MainActivity : ComponentActivity() {
    private val pendingAuthToken = MutableStateFlow<String?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        extractAuthCallback(intent)
        setContent {
            LaundryKuTheme {
                LaundryKuApp(pendingAuthToken = pendingAuthToken)
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        extractAuthCallback(intent)
    }

    private fun extractAuthCallback(intent: Intent?) {
        val uri = intent?.data ?: return
        if (uri.scheme == "laundryku" && uri.host == "auth-callback") {
            uri.getQueryParameter("token")?.takeIf { it.isNotBlank() }?.let { tok ->
                pendingAuthToken.value = tok
            }
        }
    }
}

@Composable
fun LaundryKuApp(
    pendingAuthToken: MutableStateFlow<String?> = remember { MutableStateFlow(null) },
    vm: LaundryViewModel = viewModel()
) {
    val state by vm.state.collectAsState()
    val deepLinkToken by pendingAuthToken.collectAsState()
    val snackbarHostState = remember { SnackbarHostState() }

    LaunchedEffect(deepLinkToken) {
        deepLinkToken?.let { tok ->
            pendingAuthToken.value = null
            vm.completeExternalLogin(tok)
        }
    }

    LaunchedEffect(state.message) {
        state.message?.let { msg ->
            snackbarHostState.showSnackbar(msg)
            vm.clearMessage()
        }
    }

    var authRoute by remember { mutableStateOf("login") }

    Scaffold(
        containerColor = WarmAlabaster,
        snackbarHost = { SnackbarHost(snackbarHostState) }
    ) { innerPadding ->
        Box(Modifier.padding(innerPadding)) {
            when {
                state.user == null -> {
                    AnimatedContent(
                        targetState = authRoute,
                        transitionSpec = { fadeIn() togetherWith fadeOut() },
                        label = "auth-transition"
                    ) { screen ->
                        when (screen) {
                            "register" -> RegisterScreen(
                                isLoading = state.isLoading,
                                onRegister = { n, e, p, pw -> vm.register(n, e, p, pw) { authRoute = "otp" } },
                                onGoLogin = { authRoute = "login" }
                            )
                            "otp" -> VerifyOtpScreen(
                                initialEmail = state.pendingOtpEmail ?: "",
                                isLoading = state.isLoading,
                                onVerify = { e, c -> vm.verifyOtp(e, c) { authRoute = "login" } },
                                onResend = { e -> vm.resendOtp(e) },
                                onBack = { authRoute = "login" }
                            )
                            "forgot" -> ForgotPasswordScreen(
                                isLoading = state.isLoading,
                                onRequestCode = { e, cb -> vm.forgotPassword(e, cb) },
                                onResetPassword = { e, c, pw, cb -> vm.resetPassword(e, c, pw, cb) },
                                onBack = { authRoute = "login" }
                            )
                            else -> LoginScreen(
                                isLoading = state.isLoading,
                                twoFaChallenge = state.twoFaChallenge,
                                publicServices = state.services,
                                trackedOrder = state.trackedOrder,
                                onLogin = { id, pw -> vm.login(id, pw) { authRoute = "otp" } },
                                onGoogleIdToken = { idTok -> vm.loginWithGoogleIdToken(idTok) },
                                onGoogleError = { msg -> vm.reportAuthError(msg) },
                                onVerify2Fa = { code -> vm.verify2Fa(code) },
                                onCancel2Fa = { vm.cancel2Fa() },
                                onTrackOrder = { code, cb -> vm.trackPublicOrder(code, cb) },
                                onEstimatePrice = { sid, q, ad, pk, dl, cb -> vm.estimatePublicPrice(sid, q, ad, pk, dl, cb) },
                                onGoRegister = { authRoute = "register" },
                                onGoForgot = { authRoute = "forgot" }
                            )
                        }
                    }
                }

                state.hasAppPin && !state.appUnlocked -> {
                    AppPinLockScreen(
                        userName = state.user?.name ?: "Pengguna",
                        onVerifyPin = { vm.verifyAppPin(it) },
                        onUnlocked = { vm.unlockApp() },
                        onLogoutInstead = {
                            vm.setAppPin(null)
                            vm.logout()
                        }
                    )
                }

                else -> {
                    AuthenticatedShell(state = state, vm = vm)
                }
            }
        }
    }
}

@Composable
private fun AuthenticatedShell(state: UiState, vm: LaundryViewModel) {
    val role = state.user?.role ?: "member"
    val activeOrdersCount = state.orders.count { it.status !in listOf("selesai", "dibatalkan") }
    val tabs = remember(role, state.unreadNotifications, activeOrdersCount) {
        when (role) {
            "kurir" -> listOf(
                FloatingNavItem("tasks", "Tugas", Icons.Default.LocalShipping, activeOrdersCount),
                FloatingNavItem("profile", "Profil", Icons.Default.Person)
            )
            "staf", "admin", "superadmin" -> listOf(
                FloatingNavItem("queue", "Antrean", Icons.Default.ViewKanban, activeOrdersCount),
                FloatingNavItem("services", "Layanan", Icons.Default.AutoAwesome),
                FloatingNavItem("stats", "Panel", Icons.Default.Dashboard),
                FloatingNavItem("profile", "Profil", Icons.Default.Person)
            )
            else -> listOf(
                FloatingNavItem("home", "Beranda", Icons.Default.Home, state.unreadNotifications),
                FloatingNavItem("create", "Pesan", Icons.Default.AddCircle),
                FloatingNavItem("orders", "Pesanan", Icons.Default.Inventory2, activeOrdersCount),
                FloatingNavItem("chat", "Chat", Icons.AutoMirrored.Filled.Chat),
                FloatingNavItem("profile", "Profil", Icons.Default.Person)
            )
        }
    }

    var currentTab by remember(role) { mutableStateOf(tabs.first().key) }
    var preselectedServiceId by remember { mutableStateOf<String?>(null) }
    var detailOrderId by remember { mutableStateOf<String?>(null) }
    var subPage by remember { mutableStateOf<String?>(null) }

    BackHandler(enabled = detailOrderId != null || subPage != null) {
        if (detailOrderId != null) detailOrderId = null
        else subPage = null
    }

    Scaffold(
        containerColor = WarmAlabaster,
        bottomBar = {
            if (detailOrderId == null && subPage == null) {
                AnimatedFloatingBottomBar(
                    items = tabs,
                    selectedKey = currentTab,
                    onSelect = { currentTab = it }
                )
            }
        }
    ) { padding ->
        Box(Modifier.padding(padding)) {
            when {
                detailOrderId != null -> {
                    LaunchedEffect(detailOrderId) {
                        detailOrderId?.let { vm.loadOrderDetail(it) }
                    }
                    OrderDetailScreen(
                        order = state.selectedOrder,
                        channels = state.channels,
                        codChannel = state.codChannel,
                        isLoading = state.isLoading,
                        onBack = { detailOrderId = null },
                        onSync = { vm.syncOrderPayment(it) },
                        onSwitchChannel = { id, ch -> vm.chargeExistingOrder(id, ch) },
                        onDelete = { id -> vm.deleteOrder(id) { detailOrderId = null } },
                        onSubmitReview = { id, r, c -> vm.submitReview(id, r, c) },
                        onSubmitComplaint = { oid, tc, s, d, cb -> vm.createComplaint(oid, tc, s, d, cb) },
                        onReorder = { id -> vm.reorderOrder(id) { newId -> detailOrderId = newId } },
                        onConfirmWeight = { id, dec -> vm.confirmWeight(id, dec) }
                    )
                }

                subPage != null -> {
                    LaunchedEffect(subPage) {
                        when (subPage) {
                            "inventory" -> vm.loadInventory()
                            "finance" -> vm.loadExpenses()
                            "users" -> vm.loadManagedUsers()
                            "reviews" -> vm.loadReviews()
                            "logs" -> vm.loadActivityLogs()
                            "chat_inbox" -> vm.loadOutletChatThreads()
                            "points" -> vm.loadPoints()
                            "security" -> vm.loadSessions()
                            "complaints", "member_complaints", "vouchers", "addresses", "outlets" -> vm.refreshAll()
                        }
                    }
                    when (subPage) {
                        "points" -> MemberPointsScreen(
                            state = state,
                            onBack = { subPage = null },
                            onRedeem = { id, cb -> vm.redeemPoints(id, cb) }
                        )
                        "security" -> SecurityCenterScreen(
                            state = state,
                            vm = vm,
                            onBack = { subPage = null }
                        )
                        "addresses" -> MemberAddressesScreen(
                            user = state.user,
                            onBack = { subPage = null },
                            onAddAddress = { p, cb -> vm.addAddress(p, cb) },
                            onSetDefault = { vm.setDefaultAddress(it) },
                            onDeleteAddress = { vm.deleteAddress(it) }
                        )
                        "member_complaints" -> MemberComplaintsScreen(
                            state = state,
                            onBack = { subPage = null },
                            onCreateComplaint = { oid, tc, s, d, cb -> vm.createComplaint(oid, tc, s, d, cb) },
                            onReplyComplaint = { id, b, cb -> vm.replyComplaint(id, b, cb) }
                        )
                        "inventory" -> InventoryAdminScreen(
                            state = state,
                            onBack = { subPage = null },
                            onAdjust = { id, delta -> vm.adjustInventory(id, delta) },
                            onCreate = { p, cb -> vm.createInventory(p, cb) },
                            onDelete = { vm.deleteInventory(it) }
                        )
                        "finance" -> FinanceAdminScreen(
                            state = state,
                            onBack = { subPage = null },
                            onExportCsv = { cb -> vm.exportFinanceCsv(cb) },
                            onCreateExpense = { p, cb -> vm.createExpense(p, cb) },
                            onDeleteExpense = { vm.deleteExpense(it) }
                        )
                        "complaints" -> ComplaintsAdminScreen(
                            state = state,
                            onBack = { subPage = null },
                            onResolve = { id, st, res, cb -> vm.resolveComplaint(id, st, res, cb) },
                            onReply = { id, b, cb -> vm.replyComplaint(id, b, cb) }
                        )
                        "vouchers" -> VouchersAdminScreen(
                            state = state,
                            onBack = { subPage = null },
                            onCreate = { p, cb -> vm.createVoucher(p, cb) },
                            onDelete = { vm.deleteVoucher(it) }
                        )
                        "outlets" -> OutletsAdminScreen(
                            state = state,
                            onBack = { subPage = null },
                            onCreateOutlet = { p, cb -> vm.createOutlet(p, cb) },
                            onToggleActive = { vm.toggleOutletActive(it) }
                        )
                        "chat_inbox" -> ChatInboxAdminScreen(
                            state = state,
                            onBack = { subPage = null },
                            onSelectThread = { vm.selectOutletChatThread(it) },
                            onSendReply = { vm.sendOutletReply(it) }
                        )
                        "users" -> UsersAdminScreen(
                            state = state,
                            onBack = { subPage = null },
                            onCreateUser = { req, cb -> vm.createManagedUser(req, cb) },
                            onToggleActive = { vm.toggleUserActive(it) },
                            onUnlockUser = { vm.unlockUser(it) }
                        )
                        "reviews" -> ReviewsAdminScreen(
                            state = state,
                            onBack = { subPage = null },
                            onReply = { id, text, cb -> vm.replyReview(id, text, cb) },
                            onDelete = { vm.deleteReview(it) }
                        )
                        "logs" -> ActivityLogsAdminScreen(
                            state = state,
                            onBack = { subPage = null }
                        )
                    }
                }

                else -> {
                    AnimatedContent(
                        targetState = currentTab,
                        transitionSpec = {
                            val fromIdx = tabs.indexOfFirst { it.key == initialState }.coerceAtLeast(0)
                            val toIdx = tabs.indexOfFirst { it.key == targetState }.coerceAtLeast(0)
                            if (toIdx >= fromIdx) {
                                (slideInHorizontally { it / 6 } + fadeIn()) togetherWith
                                    (slideOutHorizontally { -it / 6 } + fadeOut())
                            } else {
                                (slideInHorizontally { -it / 6 } + fadeIn()) togetherWith
                                    (slideOutHorizontally { it / 6 } + fadeOut())
                            }
                        },
                        label = "tab-transition"
                    ) { tab ->
                        when (tab) {
                            "home" -> MemberHomeScreen(
                                state = state,
                                onRefresh = { vm.refreshAll() },
                                onOpenOrderCreate = { svcId ->
                                    preselectedServiceId = svcId
                                    currentTab = "create"
                                },
                                onOpenOrderDetail = { detailOrderId = it },
                                onOpenAddresses = { subPage = "addresses" },
                                onOpenComplaints = { subPage = "member_complaints" },
                                onMarkAllNotifRead = { vm.markAllNotificationsRead() }
                            )
                            "create" -> CreateOrderScreen(
                                state = state,
                                preselectedServiceId = preselectedServiceId,
                                onValidateVoucher = { c, s, cb -> vm.validateVoucher(c, s, cb) },
                                onSubmitOrder = { req, ch, cb -> vm.createOrderAndPay(req, ch, cb) },
                                onOrderCreated = { id ->
                                    preselectedServiceId = null
                                    detailOrderId = id
                                }
                            )
                            "orders" -> MemberOrdersScreen(
                                state = state,
                                onRefresh = { vm.refreshAll() },
                                onOpenOrderDetail = { detailOrderId = it }
                            )
                            "chat" -> MemberChatScreen(
                                state = state,
                                onRefresh = { vm.loadChat() },
                                onSend = { vm.sendChat(it) }
                            )
                            "tasks" -> CourierTasksScreen(
                                state = state,
                                onRefresh = { vm.refreshAll() },
                                onUpdateStatus = { id, st, w -> vm.updateOrderStatus(id, st, w) },
                                onConfirmCash = { vm.confirmCashPayment(it) },
                                onReleaseTask = { id, reason -> vm.releaseCourierTask(id, reason) },
                                onToggleAvailable = { online -> vm.updateProfile(courierAvailable = online) },
                                onSettleCod = { vm.settleAllCourierCod() }
                            )
                            "queue" -> OrdersQueueScreen(
                                state = state,
                                onRefresh = { vm.refreshAll() },
                                onUpdateStatus = { id, st, w -> vm.updateOrderStatus(id, st, w) },
                                onConfirmCash = { vm.confirmCashPayment(it) },
                                onDeleteOrder = { vm.deleteOrder(it) },
                                onCreateWalkIn = { n, p, s, q, nt, cb -> vm.createWalkInOrder(n, p, s, q, nt, cb) }
                            )
                            "services" -> ManageServicesScreen(
                                state = state,
                                onRefresh = { vm.refreshAll() },
                                onSaveService = { id, p, cb -> vm.saveService(id, p, cb) },
                                onDeleteService = { vm.deleteService(it) }
                            )
                            "stats" -> StatsScreen(
                                state = state,
                                onRefresh = { vm.refreshAll() },
                                onOpenModule = { key -> subPage = key }
                            )
                            else -> ProfileScreen(
                                user = state.user,
                                hasAppPin = state.hasAppPin,
                                onUpdateProfile = { n, p, cp, np, cb -> vm.updateProfile(name = n, phone = p, currentPw = cp, newPw = np, onDone = cb) },
                                onOpenPoints = { subPage = "points" },
                                onOpenSecurity = { subPage = "security" },
                                onOpenAddresses = { subPage = "addresses" },
                                onOpenComplaints = { subPage = "member_complaints" },
                                onLogout = { vm.logout() }
                            )
                        }
                    }
                }
            }
        }
    }
}
