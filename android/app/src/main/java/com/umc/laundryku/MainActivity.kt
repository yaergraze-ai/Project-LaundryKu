package com.umc.laundryku

import android.graphics.Color as AndroidColor
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.ime
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Chat
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.umc.laundryku.ui.*
import com.umc.laundryku.ui.theme.ForestTeal
import com.umc.laundryku.ui.theme.LaundryKuTheme
import com.umc.laundryku.ui.theme.MintGlow
import com.umc.laundryku.ui.theme.ObsidianDark
import com.umc.laundryku.ui.theme.PureWhite
import com.umc.laundryku.ui.theme.WarmAlabaster

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.light(AndroidColor.TRANSPARENT, AndroidColor.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.light(AndroidColor.TRANSPARENT, AndroidColor.TRANSPARENT)
        )
        setContent {
            LaundryKuTheme {
                LaundryKuApp()
            }
        }
    }
}

private enum class RootStage { AUTH, PIN_LOCK, SHELL }

private sealed interface ShellScreen {
    data object Tabs : ShellScreen
    data class Sub(val key: String, val initialDialog: String? = null) : ShellScreen
    data class Detail(val orderId: String) : ShellScreen
}

@Composable
fun LaundryKuApp(
    vm: LaundryViewModel = viewModel()
) {
    val state by vm.state.collectAsState()
    val snackbarHostState = remember { SnackbarHostState() }

    LaunchedEffect(state.message) {
        state.message?.let { msg ->
            snackbarHostState.showSnackbar(msg, duration = SnackbarDuration.Short)
            vm.clearMessage()
        }
    }

    var authRoute by remember { mutableStateOf("login") }
    val rootStage = when {
        state.user == null -> RootStage.AUTH
        state.hasAppPin && !state.appUnlocked -> RootStage.PIN_LOCK
        else -> RootStage.SHELL
    }

    Scaffold(
        containerColor = WarmAlabaster,
        contentWindowInsets = WindowInsets.statusBars,
        snackbarHost = {
            SnackbarHost(hostState = snackbarHostState) { data ->
                Surface(
                    modifier = Modifier
                        .padding(horizontal = 18.dp, vertical = 12.dp)
                        .shadow(14.dp, RoundedCornerShape(99.dp)),
                    shape = RoundedCornerShape(99.dp),
                    color = ObsidianDark
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(24.dp)
                                .clip(CircleShape)
                                .background(ForestTeal),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Default.AutoAwesome, null, tint = MintGlow, modifier = Modifier.size(14.dp))
                        }
                        Text(
                            text = data.visuals.message,
                            color = PureWhite,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.weight(1f, fill = false)
                        )
                    }
                }
            }
        }
    ) { innerPadding ->
        Box(Modifier.fillMaxSize().padding(innerPadding)) {
            AnimatedContent(
                targetState = rootStage,
                transitionSpec = {
                    (scaleIn(spring(dampingRatio = 0.80f, stiffness = 260f), initialScale = 0.88f) + fadeIn(tween(340))) togetherWith
                        (scaleOut(tween(260, easing = FastOutSlowInEasing), targetScale = 1.07f) + fadeOut(tween(220)))
                },
                label = "root-stage-transition"
            ) { stage ->
                when (stage) {
                    RootStage.AUTH -> {
                        AnimatedContent(
                            targetState = authRoute,
                            transitionSpec = {
                                val goingForward = targetState != "login"
                                val dir = if (goingForward) 1 else -1
                                (slideInHorizontally(spring(dampingRatio = 0.82f, stiffness = 270f)) { dir * it } +
                                    scaleIn(spring(dampingRatio = 0.84f, stiffness = 270f), initialScale = 0.94f) +
                                    fadeIn(tween(300))) togetherWith
                                    (slideOutHorizontally(spring(dampingRatio = 0.88f, stiffness = 290f)) { -dir * it / 3 } +
                                        scaleOut(tween(260), targetScale = 0.92f) +
                                        fadeOut(tween(220)))
                            },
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

                    RootStage.PIN_LOCK -> {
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

                    RootStage.SHELL -> {
                        AuthenticatedShell(state = state, vm = vm)
                    }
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
    var queueInitialStage by remember { mutableStateOf<String?>(null) }
    var detailOrderId by remember { mutableStateOf<String?>(null) }
    var subPage by remember { mutableStateOf<String?>(null) }
    var subPageInitialDialog by remember { mutableStateOf<String?>(null) }

    val activeScreen: ShellScreen = when {
        detailOrderId != null -> ShellScreen.Detail(detailOrderId!!)
        subPage != null -> ShellScreen.Sub(subPage!!, subPageInitialDialog)
        else -> ShellScreen.Tabs
    }

    fun openSecurity(dialog: String? = null) {
        subPageInitialDialog = dialog
        subPage = "security"
    }

    fun closeSubPage() {
        subPage = null
        subPageInitialDialog = null
    }

    BackHandler(enabled = detailOrderId != null || subPage != null) {
        if (detailOrderId != null) detailOrderId = null
        else closeSubPage()
    }

    val imeVisible = WindowInsets.ime.getBottom(LocalDensity.current) > 0

    Scaffold(
        containerColor = WarmAlabaster,
        contentWindowInsets = WindowInsets(0, 0, 0, 0),
        bottomBar = {
            AnimatedVisibility(
                visible = detailOrderId == null && subPage == null && !imeVisible,
                enter = slideInVertically(
                    animationSpec = spring(dampingRatio = 0.82f, stiffness = Spring.StiffnessMediumLow),
                    initialOffsetY = { it }
                ) + fadeIn(tween(220)),
                exit = slideOutVertically(
                    animationSpec = tween(220, easing = FastOutSlowInEasing),
                    targetOffsetY = { it }
                ) + fadeOut(tween(180))
            ) {
                AnimatedFloatingBottomBar(
                    items = tabs,
                    selectedKey = currentTab,
                    onSelect = { currentTab = it }
                )
            }
        }
    ) { padding ->
        Box(Modifier.fillMaxSize().padding(padding)) {
            AnimatedContent(
                targetState = activeScreen,
                transitionSpec = {
                    val isPushing = (initialState is ShellScreen.Tabs && targetState !is ShellScreen.Tabs) ||
                        (initialState is ShellScreen.Sub && targetState is ShellScreen.Detail)
                    if (isPushing) {
                        (slideInHorizontally(spring(dampingRatio = 0.84f, stiffness = 280f)) { it } +
                            scaleIn(spring(dampingRatio = 0.86f, stiffness = 280f), initialScale = 0.95f) +
                            fadeIn(tween(280))) togetherWith
                            (slideOutHorizontally(spring(dampingRatio = 0.90f, stiffness = 300f)) { -(it * 0.28f).toInt() } +
                                scaleOut(tween(300, easing = FastOutSlowInEasing), targetScale = 0.90f) +
                                fadeOut(tween(240)))
                    } else {
                        (slideInHorizontally(spring(dampingRatio = 0.86f, stiffness = 280f)) { -(it * 0.28f).toInt() } +
                            scaleIn(spring(dampingRatio = 0.86f, stiffness = 280f), initialScale = 0.90f) +
                            fadeIn(tween(280))) togetherWith
                            (slideOutHorizontally(spring(dampingRatio = 0.86f, stiffness = 300f)) { it } +
                                scaleOut(tween(260, easing = FastOutSlowInEasing), targetScale = 0.95f) +
                                fadeOut(tween(220)))
                    }
                },
                label = "shell-depth-transition"
            ) { screen ->
                when (screen) {
                    is ShellScreen.Detail -> {
                        LaunchedEffect(screen.orderId) {
                            vm.loadOrderDetail(screen.orderId)
                        }
                        OrderDetailScreen(
                            order = state.selectedOrder,
                            channels = state.channels,
                            codChannel = state.codChannel,
                            isLoading = state.isLoading,
                            onBack = { detailOrderId = null },
                            onSync = { vm.syncOrderPayment(it) },
                            onReload = { vm.loadOrderDetail(it) },
                            onSwitchChannel = { id, ch -> vm.chargeExistingOrder(id, ch) },
                            onCancel = { id -> vm.cancelOrder(id) },
                            onDelete = { id -> vm.deleteOrder(id) { detailOrderId = null } },
                            onSubmitReview = { id, r, c -> vm.submitReview(id, r, c) },
                            onSubmitComplaint = { oid, tc, s, d, cb -> vm.createComplaint(oid, tc, s, d, cb) },
                            onReorder = { id -> vm.reorderOrder(id) { newId -> detailOrderId = newId } },
                            onConfirmWeight = { id, dec -> vm.confirmWeight(id, dec) }
                        )
                    }

                    is ShellScreen.Sub -> {
                        LaunchedEffect(screen.key) {
                            when (screen.key) {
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
                        when (screen.key) {
                            "points" -> MemberPointsScreen(
                                state = state,
                                onBack = { closeSubPage() },
                                onRedeem = { id, cb -> vm.redeemPoints(id, cb) },
                                onUseVoucher = {
                                    closeSubPage()
                                    currentTab = "create"
                                }
                            )
                            "security" -> SecurityCenterScreen(
                                state = state,
                                vm = vm,
                                initialDialog = screen.initialDialog,
                                onBack = { closeSubPage() }
                            )
                            "addresses" -> MemberAddressesScreen(
                                user = state.user,
                                onBack = { closeSubPage() },
                                onAddAddress = { p, cb -> vm.addAddress(p, cb) },
                                onSetDefault = { vm.setDefaultAddress(it) },
                                onDeleteAddress = { vm.deleteAddress(it) }
                            )
                            "member_complaints" -> MemberComplaintsScreen(
                                state = state,
                                onBack = { closeSubPage() },
                                onCreateComplaint = { oid, tc, s, d, cb -> vm.createComplaint(oid, tc, s, d, cb) },
                                onReplyComplaint = { id, b, cb -> vm.replyComplaint(id, b, cb) }
                            )
                            "inventory" -> InventoryAdminScreen(
                                state = state,
                                onBack = { closeSubPage() },
                                onAdjust = { id, delta -> vm.adjustInventory(id, delta) },
                                onCreate = { p, cb -> vm.createInventory(p, cb) },
                                onDelete = { vm.deleteInventory(it) }
                            )
                            "finance" -> FinanceAdminScreen(
                                state = state,
                                onBack = { closeSubPage() },
                                onExportCsv = { cb -> vm.exportFinanceCsv(cb) },
                                onCreateExpense = { p, cb -> vm.createExpense(p, cb) },
                                onDeleteExpense = { vm.deleteExpense(it) }
                            )
                            "complaints" -> ComplaintsAdminScreen(
                                state = state,
                                onBack = { closeSubPage() },
                                onResolve = { id, st, res, cb -> vm.resolveComplaint(id, st, res, cb) },
                                onReply = { id, b, cb -> vm.replyComplaint(id, b, cb) }
                            )
                            "vouchers" -> VouchersAdminScreen(
                                state = state,
                                onBack = { closeSubPage() },
                                onCreate = { p, cb -> vm.createVoucher(p, cb) },
                                onDelete = { vm.deleteVoucher(it) }
                            )
                            "outlets" -> OutletsAdminScreen(
                                state = state,
                                onBack = { closeSubPage() },
                                onCreateOutlet = { p, cb -> vm.createOutlet(p, cb) },
                                onToggleActive = { vm.toggleOutletActive(it) }
                            )
                            "chat_inbox" -> ChatInboxAdminScreen(
                                state = state,
                                onBack = { closeSubPage() },
                                onSelectThread = { vm.selectOutletChatThread(it) },
                                onSendReply = { vm.sendOutletReply(it) }
                            )
                            "users" -> UsersAdminScreen(
                                state = state,
                                onBack = { closeSubPage() },
                                onCreateUser = { req, cb -> vm.createManagedUser(req, cb) },
                                onUpdateUser = { id, req, cb -> vm.updateManagedUser(id, req, cb) },
                                onDeleteUser = { vm.deleteManagedUser(it) },
                                onToggleActive = { vm.toggleUserActive(it) },
                                onUnlockUser = { vm.unlockUser(it) }
                            )
                            "reviews" -> ReviewsAdminScreen(
                                state = state,
                                onBack = { closeSubPage() },
                                onReply = { id, text, cb -> vm.replyReview(id, text, cb) },
                                onDelete = { vm.deleteReview(it) }
                            )
                            "logs" -> ActivityLogsAdminScreen(
                                state = state,
                                onBack = { closeSubPage() }
                            )
                        }
                    }

                    ShellScreen.Tabs -> {
                        AnimatedContent(
                            targetState = currentTab,
                            transitionSpec = {
                                val fromIdx = tabs.indexOfFirst { it.key == initialState }.coerceAtLeast(0)
                                val toIdx = tabs.indexOfFirst { it.key == targetState }.coerceAtLeast(0)
                                val dir = if (toIdx >= fromIdx) 1 else -1
                                (slideInHorizontally(spring(dampingRatio = 0.80f, stiffness = 285f)) { dir * it / 2 } +
                                    scaleIn(spring(dampingRatio = 0.82f, stiffness = 285f), initialScale = 0.93f) +
                                    fadeIn(tween(260))) togetherWith
                                    (slideOutHorizontally(spring(dampingRatio = 0.86f, stiffness = 310f)) { -dir * it / 3 } +
                                        scaleOut(tween(240, easing = FastOutSlowInEasing), targetScale = 0.94f) +
                                        fadeOut(tween(200)))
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
                                    onOpenAllOrders = { currentTab = "orders" },
                                    onOpenVouchers = { subPage = "points" },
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
                                    initialStage = queueInitialStage,
                                    onStageConsumed = { queueInitialStage = null },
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
                                    onOpenModule = { key -> subPage = key },
                                    onOpenQueue = { stage ->
                                        queueInitialStage = stage
                                        currentTab = "queue"
                                    }
                                )
                                else -> ProfileScreen(
                                    user = state.user,
                                    hasAppPin = state.hasAppPin,
                                    onUpdateProfile = { n, p, cp, np, cb -> vm.updateProfile(name = n, phone = p, currentPw = cp, newPw = np, onDone = cb) },
                                    onOpenPoints = { subPage = "points" },
                                    onOpenSecurity = { openSecurity(null) },
                                    onOpenSecurityAction = { action -> openSecurity(action) },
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
}
