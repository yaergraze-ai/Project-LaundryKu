package com.umc.laundryku

import android.os.Bundle
import androidx.activity.ComponentActivity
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
                        else -> LoginScreen(
                            isLoading = state.isLoading,
                            onLogin = { id, pw -> vm.login(id, pw) { authRoute = "otp" } },
                            onGoRegister = { authRoute = "register" }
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
                NavTab("queue", "Antrean", Icons.Default.ListAlt),
                NavTab("services", "Layanan", Icons.Default.AutoAwesome),
                NavTab("stats", "Ringkasan", Icons.Default.BarChart),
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
    var detailOrderId by remember { mutableStateOf<String?>(null) }

    Scaffold(
        bottomBar = {
            if (detailOrderId == null) {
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
            if (detailOrderId != null) {
                LaunchedEffect(detailOrderId) {
                    detailOrderId?.let { vm.loadOrderDetail(it) }
                }
                OrderDetailScreen(
                    order = state.selectedOrder,
                    isLoading = state.isLoading,
                    onBack = { detailOrderId = null },
                    onSync = { vm.syncOrderPayment(it) },
                    onSwitchChannel = { id, ch -> vm.chargeExistingOrder(id, ch) },
                    onDelete = { id -> vm.deleteOrder(id) { detailOrderId = null } },
                    onSubmitReview = { id, r, c -> vm.submitReview(id, r, c) }
                )
            } else {
                AnimatedContent(
                    targetState = currentTab,
                    transitionSpec = { fadeIn() togetherWith fadeOut() },
                    label = "tab-transition"
                ) { tab ->
                    when (tab) {
                        "home" -> MemberHomeScreen(
                            state = state,
                            onRefresh = { vm.refreshAll() },
                            onOpenOrderCreate = { currentTab = "create" },
                            onOpenOrderDetail = { detailOrderId = it }
                        )
                        "create" -> CreateOrderScreen(
                            state = state,
                            onValidateVoucher = { c, s, cb -> vm.validateVoucher(c, s, cb) },
                            onSubmitOrder = { req, ch, cb -> vm.createOrderAndPay(req, ch, cb) },
                            onOrderCreated = { id -> detailOrderId = id }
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
                            onUpdateStatus = { id, st -> vm.updateOrderStatus(id, st) },
                            onConfirmCash = { vm.confirmCashPayment(it) }
                        )
                        "queue" -> OrdersQueueScreen(
                            state = state,
                            onRefresh = { vm.refreshAll() },
                            onUpdateStatus = { id, st -> vm.updateOrderStatus(id, st) },
                            onConfirmCash = { vm.confirmCashPayment(it) },
                            onDeleteOrder = { vm.deleteOrder(it) }
                        )
                        "services" -> ManageServicesScreen(
                            state = state,
                            onRefresh = { vm.refreshAll() },
                            onSaveService = { id, p, cb -> vm.saveService(id, p, cb) },
                            onDeleteService = { vm.deleteService(it) }
                        )
                        "stats" -> StatsScreen(state = state, onRefresh = { vm.refreshAll() })
                        else -> ProfileScreen(user = state.user, onLogout = { vm.logout() })
                    }
                }
            }
        }
    }
}
