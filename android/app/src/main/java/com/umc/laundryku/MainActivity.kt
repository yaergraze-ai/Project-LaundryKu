package com.umc.laundryku

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.lifecycle.viewmodel.compose.viewModel
import com.umc.laundryku.ui.*
import com.umc.laundryku.ui.theme.LaundryKuTheme
import com.umc.laundryku.ui.theme.PureWhite

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            LaundryKuTheme {
                LaundryKuApp()
            }
        }
    }
}

private data class NavTab(val key: String, val label: String, val icon: ImageVector)

@Composable
fun LaundryKuApp(vm: LaundryViewModel = viewModel()) {
    val state by vm.state.collectAsState()
    val snackbarHostState = remember { SnackbarHostState() }

    LaunchedEffect(state.message) {
        state.message?.let { msg ->
            snackbarHostState.showSnackbar(msg)
            vm.clearMessage()
        }
    }

    var authRoute by remember { mutableStateOf("login") }

    Scaffold(snackbarHost = { SnackbarHost(snackbarHostState) }) { innerPadding ->
        Box(Modifier.padding(innerPadding)) {
            if (state.user == null) {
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
                            onLogin = { id, pw -> vm.login(id, pw) { authRoute = "otp" } },
                            onGoRegister = { authRoute = "register" },
                            onGoForgot = { authRoute = "forgot" }
                        )
                    }
                }
            } else {
                AuthenticatedShell(state = state, vm = vm)
            }
        }
    }
}

@Composable
private fun AuthenticatedShell(state: UiState, vm: LaundryViewModel) {
    val role = state.user?.role ?: "member"
    val tabs = remember(role) {
        when (role) {
            "kurir" -> listOf(
                NavTab("tasks", "Tugas", Icons.Default.LocalShipping),
                NavTab("profile", "Profil", Icons.Default.Person)
            )
            "staf", "admin" -> listOf(
                NavTab("queue", "Antrean", Icons.Default.ViewKanban),
                NavTab("services", "Layanan", Icons.Default.AutoAwesome),
                NavTab("stats", "Panel", Icons.Default.Dashboard),
                NavTab("profile", "Profil", Icons.Default.Person)
            )
            else -> listOf(
                NavTab("home", "Beranda", Icons.Default.Home),
                NavTab("create", "Pesan", Icons.Default.AddCircle),
                NavTab("orders", "Pesanan", Icons.Default.Inventory2),
                NavTab("chat", "Chat", Icons.Default.Chat),
                NavTab("profile", "Profil", Icons.Default.Person)
            )
        }
    }

    var currentTab by remember(role) { mutableStateOf(tabs.first().key) }
    var preselectedServiceId by remember { mutableStateOf<String?>(null) }
    var detailOrderId by remember { mutableStateOf<String?>(null) }
    var subPage by remember { mutableStateOf<String?>(null) }

    // Hardware back button returns gracefully from detail / subpage
    BackHandler(enabled = detailOrderId != null || subPage != null) {
        if (detailOrderId != null) detailOrderId = null
        else subPage = null
    }

    Scaffold(
        bottomBar = {
            if (detailOrderId == null && subPage == null) {
                NavigationBar(containerColor = PureWhite) {
                    tabs.forEach { tab ->
                        NavigationBarItem(
                            selected = currentTab == tab.key,
                            onClick = { currentTab = tab.key },
                            icon = { Icon(tab.icon, contentDescription = tab.label) },
                            label = { Text(tab.label) }
                        )
                    }
                }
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
                        onSubmitComplaint = { oid, tc, s, d, cb -> vm.createComplaint(oid, tc, s, d, cb) }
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
                            "complaints", "member_complaints", "vouchers", "addresses" -> vm.refreshAll()
                        }
                    }
                    when (subPage) {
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
                            onCreateComplaint = { oid, tc, s, d, cb -> vm.createComplaint(oid, tc, s, d, cb) }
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
                            onResolve = { id, st, res, cb -> vm.resolveComplaint(id, st, res, cb) }
                        )
                        "vouchers" -> VouchersAdminScreen(
                            state = state,
                            onBack = { subPage = null },
                            onCreate = { p, cb -> vm.createVoucher(p, cb) },
                            onDelete = { vm.deleteVoucher(it) }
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
                            onToggleActive = { vm.toggleUserActive(it) }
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
                        transitionSpec = { fadeIn() togetherWith fadeOut() },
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
                                onConfirmCash = { vm.confirmCashPayment(it) }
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
                                onUpdateProfile = { n, p, cp, np, cb -> vm.updateProfile(n, p, cp, np, cb) },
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
