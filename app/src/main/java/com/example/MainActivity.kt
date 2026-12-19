package com.example

import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Assignment
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Dashboard
import androidx.compose.material.icons.filled.LibraryMusic
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.credentials.CredentialManager
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavDestination.Companion.hasRoute
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.example.ai.configureAppCheck
import com.example.cloud.attemptAutoSignIn
import com.example.cloud.authStateFlow
import com.example.cloud.signOutGoogle
import com.example.cloud.switchGoogleAccount
import com.example.data.VaultConstants
import com.example.ui.ExportShareEvent
import com.example.ui.IntelligenceViewModel
import com.example.ui.LukuluViewModel
import com.example.ui.VaultViewModel
import com.example.ui.components.LukuluTopBar
import com.example.ui.components.ShareAndClipboardHelper
import com.example.ui.components.TrackEditorDialog
import com.example.ui.intelligence.IntelligenceSheet
import com.example.ui.navigation.AnalyticsRoute
import com.example.ui.navigation.ApprovalsReportsRoute
import com.example.ui.navigation.CalendarRoute
import com.example.ui.navigation.CatalogRoute
import com.example.ui.navigation.DashboardRoute
import com.example.ui.navigation.EcosystemHubRoute
import com.example.ui.navigation.FormsRoute
import com.example.ui.navigation.InviteFollowUpRoute
import com.example.ui.navigation.PlatformVaultRoute
import com.example.ui.navigation.RadioPlugRoute
import com.example.ui.navigation.ReleasePlannerRoute
import com.example.ui.navigation.RoyaltiesDealsRoute
import com.example.ui.navigation.SocialDeskRoute
import com.example.ui.screens.AnalyticsDashboardScreen
import com.example.ui.screens.ApprovalsReportsScreen
import com.example.ui.screens.AuthScreen
import com.example.ui.screens.CalendarTasksScreen
import com.example.ui.screens.CatalogScreen
import com.example.ui.screens.DashboardScreen
import com.example.ui.screens.EcosystemHubScreen
import com.example.ui.screens.FormsDeskScreen
import com.example.ui.screens.InviteFollowUpScreen
import com.example.ui.screens.PlatformAccessVaultScreen
import com.example.ui.screens.RadioPlugScreen
import com.example.ui.screens.ReleasePlannerScreen
import com.example.ui.screens.RoyaltiesDealsScreen
import com.example.ui.screens.SocialDeskScreen
import com.example.ui.theme.InkMuted
import com.example.ui.theme.InkPrimary
import com.example.ui.theme.LukuluHQTheme
import com.example.ui.theme.NeonLime
import com.example.ui.theme.ObsidianBg
import com.google.firebase.Firebase
import com.google.firebase.auth.auth

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Configure App Check synchronously with launch intent before Compose/ViewModels/Firebase
        configureAppCheck(this, intent)
        enableEdgeToEdge()
        val app = application as LukuluApplication
        setContent {
            LukuluHQTheme {
                val context = LocalContext.current
                val scope = rememberCoroutineScope()
                val credentialManager = remember(context) { CredentialManager.create(context) }
                val currentUser by Firebase.auth.authStateFlow()
                    .collectAsStateWithLifecycle(initialValue = Firebase.auth.currentUser)

                LaunchedEffect(Unit) {
                    if (Firebase.auth.currentUser == null) {
                        attemptAutoSignIn(
                            context = context,
                            credentialManager = credentialManager,
                            onAuthSuccess = {},
                            onUnauthenticated = {},
                            scope = scope
                        )
                    }
                }

                val activeUser = currentUser
                if (activeUser == null) {
                    AuthScreen(onAuthSuccess = {})
                } else {
                    key(activeUser.uid) {
                        val vm: LukuluViewModel = viewModel(
                            key = activeUser.uid,
                            factory = LukuluViewModel.Factory(
                                repository = app.repository,
                                cloudRepository = app.cloudRepository,
                                aiService = app.aiService,
                                currentUserId = activeUser.uid,
                                currentUserEmail = activeUser.email.orEmpty()
                            )
                        )
                        val aiVm: IntelligenceViewModel = viewModel(
                            key = "ai_${activeUser.uid}",
                            factory = IntelligenceViewModel.Factory(app.repository, app.cloudRepository, app.aiService)
                        )
                        val vaultVm: VaultViewModel = viewModel(
                            key = "vault_${activeUser.uid}",
                            factory = VaultViewModel.Factory(
                                repository = app.repository,
                                cloudRepository = app.cloudRepository,
                                crypto = app.vaultCryptoManager,
                                currentUserId = activeUser.uid,
                                currentUserEmail = activeUser.email.orEmpty()
                            )
                        )
                        LukuluAppRoot(
                            viewModel = vm,
                            intelligenceViewModel = aiVm,
                            vaultViewModel = vaultVm,
                            userEmail = activeUser.email.orEmpty(),
                            onSwitchGoogleAccount = {
                                switchGoogleAccount(
                                    context = context,
                                    credentialManager = credentialManager,
                                    scope = scope,
                                    onAuthError = { msg ->
                                        Toast.makeText(context, msg, Toast.LENGTH_LONG).show()
                                    }
                                )
                            },
                            onSignOut = {
                                signOutGoogle(credentialManager, scope)
                            }
                        )
                    }
                }
            }
        }
    }
}

private data class TopLevelTab(
    val route: Any,
    val label: String,
    val icon: ImageVector,
    val tag: String
)

@Composable
private fun LukuluAppRoot(
    viewModel: LukuluViewModel,
    intelligenceViewModel: IntelligenceViewModel,
    vaultViewModel: VaultViewModel,
    userEmail: String,
    onSwitchGoogleAccount: () -> Unit,
    onSignOut: () -> Unit
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val navController = rememberNavController()
    val backStackEntry by navController.currentBackStackEntryAsState()
    val snackbarHostState = remember { SnackbarHostState() }

    val isLoading by viewModel.isLoading.collectAsStateWithLifecycle()
    val tracks by viewModel.tracks.collectAsStateWithLifecycle()
    val filteredTracks by viewModel.filteredTracks.collectAsStateWithLifecycle()
    val trackCount by viewModel.trackCount.collectAsStateWithLifecycle()
    val openTasksPreview by viewModel.openTasksPreview.collectAsStateWithLifecycle()
    val filteredTasks by viewModel.filteredTasks.collectAsStateWithLifecycle()
    val openTaskCount by viewModel.openTaskCount.collectAsStateWithLifecycle()
    val doneTaskCount by viewModel.doneTaskCount.collectAsStateWithLifecycle()
    val invites by viewModel.invites.collectAsStateWithLifecycle()
    val brandDeals by viewModel.brandDeals.collectAsStateWithLifecycle()
    val socialPosts by viewModel.socialPosts.collectAsStateWithLifecycle()
    val royaltyStatements by viewModel.royaltyStatements.collectAsStateWithLifecycle()
    val radioPitches by viewModel.radioPitches.collectAsStateWithLifecycle()
    val approvals by viewModel.approvals.collectAsStateWithLifecycle()
    val integrations by viewModel.integrations.collectAsStateWithLifecycle()
    val profile by viewModel.profile.collectAsStateWithLifecycle()
    val cloudSyncStatus by viewModel.cloudSyncStatus.collectAsStateWithLifecycle()
    val gitHubSync by viewModel.gitHubSync.collectAsStateWithLifecycle()
    val isCheckingConnections by viewModel.isCheckingConnections.collectAsStateWithLifecycle()
    val aiDraftBusy by viewModel.aiDraftBusy.collectAsStateWithLifecycle()
    val opsBriefState by viewModel.opsBriefState.collectAsStateWithLifecycle()
    val analyticsSnapshot by viewModel.analyticsSnapshot.collectAsStateWithLifecycle()

    val catalogSearch by viewModel.catalogSearch.collectAsStateWithLifecycle()
    val catalogStage by viewModel.catalogStageFilter.collectAsStateWithLifecycle()
    val catalogMissing by viewModel.catalogMissingOnly.collectAsStateWithLifecycle()
    val taskSearch by viewModel.taskSearch.collectAsStateWithLifecycle()
    val taskStatus by viewModel.taskStatusFilter.collectAsStateWithLifecycle()
    val taskOrg by viewModel.taskOrgFilter.collectAsStateWithLifecycle()

    val sheetOpen by intelligenceViewModel.sheetOpen.collectAsStateWithLifecycle()
    val activeAiMode by intelligenceViewModel.activeMode.collectAsStateWithLifecycle()
    val aiContextHint by intelligenceViewModel.contextHint.collectAsStateWithLifecycle()
    val matchQuery by intelligenceViewModel.matchQuery.collectAsStateWithLifecycle()
    val matchScope by intelligenceViewModel.matchScope.collectAsStateWithLifecycle()
    val attachedBitmap by intelligenceViewModel.attachedBitmap.collectAsStateWithLifecycle()
    val matchState by intelligenceViewModel.matchState.collectAsStateWithLifecycle()
    val researchCategory by intelligenceViewModel.researchCategory.collectAsStateWithLifecycle()
    val researchPrompt by intelligenceViewModel.researchPrompt.collectAsStateWithLifecycle()
    val researchState by intelligenceViewModel.researchState.collectAsStateWithLifecycle()
    val savedReports by intelligenceViewModel.savedReports.collectAsStateWithLifecycle()
    val researchSyncSummaries by intelligenceViewModel.researchSyncSummaries.collectAsStateWithLifecycle()
    val isSyncingResearchDb by intelligenceViewModel.isSyncingResearchDb.collectAsStateWithLifecycle()
    val selectedBatch by intelligenceViewModel.selectedBatch.collectAsStateWithLifecycle()
    val decideState by intelligenceViewModel.decideState.collectAsStateWithLifecycle()
    val savedAudits by intelligenceViewModel.savedAudits.collectAsStateWithLifecycle()

    val vaultCategories by vaultViewModel.categories.collectAsStateWithLifecycle()
    val allVaultPlatforms by vaultViewModel.platforms.collectAsStateWithLifecycle()
    val filteredVaultPlatforms by vaultViewModel.filteredPlatforms.collectAsStateWithLifecycle()
    val vaultMetrics by vaultViewModel.metrics.collectAsStateWithLifecycle()
    val vaultAuditLogs by vaultViewModel.auditLogs.collectAsStateWithLifecycle()
    val vaultSearch by vaultViewModel.searchQuery.collectAsStateWithLifecycle()
    val vaultCategoryFilter by vaultViewModel.selectedCategory.collectAsStateWithLifecycle()
    val vaultFilterMode by vaultViewModel.filterMode.collectAsStateWithLifecycle()
    val vaultCardView by vaultViewModel.isCardView.collectAsStateWithLifecycle()
    val vaultUnlocked by vaultViewModel.vaultUnlocked.collectAsStateWithLifecycle()
    val vaultHasPasscode by vaultViewModel.hasMasterPasscode.collectAsStateWithLifecycle()
    val vaultRole by vaultViewModel.activeRole.collectAsStateWithLifecycle()
    val vaultAutoLockMin by vaultViewModel.autoLockMinutes.collectAsStateWithLifecycle()
    val vaultAutoLockRemSec by vaultViewModel.autoLockRemainingSeconds.collectAsStateWithLifecycle()
    val vaultClipboardRemSec by vaultViewModel.clipboardClearRemainingSeconds.collectAsStateWithLifecycle()
    val vaultLockoutSec by vaultViewModel.failedLockoutSeconds.collectAsStateWithLifecycle()

    var pendingVaultRestorePassphrase by remember { mutableStateOf("") }
    val vaultBackupPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null && pendingVaultRestorePassphrase.isNotBlank()) {
            runCatching {
                context.contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }
            }.getOrNull()?.let { raw ->
                vaultViewModel.importEncryptedBackup(raw, pendingVaultRestorePassphrase)
            } ?: Toast.makeText(context, "Unable to read selected encrypted vault file", Toast.LENGTH_SHORT).show()
            pendingVaultRestorePassphrase = ""
        }
    }

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_STOP) {
                vaultViewModel.lockVault("App backgrounded")
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    var showQuickAddRelease by remember { mutableStateOf(false) }

    val backupPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) {
            runCatching {
                context.contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }
            }.getOrNull()?.let { raw ->
                viewModel.restoreFullBackup(raw)
            } ?: Toast.makeText(context, "Unable to read selected JSON file", Toast.LENGTH_SHORT).show()
        }
    }

    val csvPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) {
            runCatching {
                context.contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }
            }.getOrNull()?.let { raw ->
                viewModel.importTracksCsv(raw)
            } ?: Toast.makeText(context, "Unable to read selected CSV file", Toast.LENGTH_SHORT).show()
        }
    }

    LaunchedEffect(Unit) {
        viewModel.exportEvents.collect { evt ->
            when (evt) {
                is ExportShareEvent.ShareFile -> {
                    ShareAndClipboardHelper.shareExportFile(context, evt.fileName, evt.mimeType, evt.content)
                }
                is ExportShareEvent.ToastMessage -> {
                    snackbarHostState.showSnackbar(evt.text)
                }
            }
        }
    }

    LaunchedEffect(Unit) {
        vaultViewModel.vaultEvents.collect { evt ->
            when (evt) {
                is ExportShareEvent.ShareFile -> {
                    ShareAndClipboardHelper.shareExportFile(context, evt.fileName, evt.mimeType, evt.content)
                }
                is ExportShareEvent.ToastMessage -> {
                    snackbarHostState.showSnackbar(evt.text)
                }
            }
        }
    }

    LaunchedEffect(Unit) {
        intelligenceViewModel.statusMessages.collect { msg ->
            snackbarHostState.showSnackbar(msg)
        }
    }

    val topTabs = listOf(
        TopLevelTab(DashboardRoute, "Dashboard", Icons.Default.Dashboard, "nav_dashboard"),
        TopLevelTab(CatalogRoute, "Catalog", Icons.Default.LibraryMusic, "nav_catalog"),
        TopLevelTab(CalendarRoute, "Calendar", Icons.Default.CalendarMonth, "nav_calendar"),
        TopLevelTab(FormsRoute, "Forms", Icons.Default.Assignment, "nav_forms")
    )

    val destination = backStackEntry?.destination
    val isTopLevel = destination?.let { d ->
        d.hasRoute<DashboardRoute>() || d.hasRoute<CatalogRoute>() ||
            d.hasRoute<CalendarRoute>() || d.hasRoute<FormsRoute>()
    } ?: true

    val screenTitle = when {
        destination?.hasRoute<AnalyticsRoute>() == true -> "Analytics Hub"
        destination?.hasRoute<PlatformVaultRoute>() == true -> "Platform Access Vault"
        destination?.hasRoute<RadioPlugRoute>() == true -> "Radio Plug"
        destination?.hasRoute<ApprovalsReportsRoute>() == true -> "Approvals & Reports"
        destination?.hasRoute<ReleasePlannerRoute>() == true -> "Release Planner"
        destination?.hasRoute<SocialDeskRoute>() == true -> "Social Desk"
        destination?.hasRoute<InviteFollowUpRoute>() == true -> "Invite Follow-Up"
        destination?.hasRoute<RoyaltiesDealsRoute>() == true -> "Royalties & Deals"
        destination?.hasRoute<EcosystemHubRoute>() == true -> "Office, Android & PC Setup"
        else -> "LUKULU HQ"
    }

    val useRail = LocalConfiguration.current.screenWidthDp >= 600

    fun navigateTopLevel(route: Any) {
        navController.navigate(route) {
            popUpTo(navController.graph.findStartDestination().id) { saveState = true }
            launchSingleTop = true
            restoreState = true
        }
    }

    val routeLabel = when {
        destination?.hasRoute<AnalyticsRoute>() == true -> "Analytics Hub (Royalties & DSPs)"
        destination?.hasRoute<PlatformVaultRoute>() == true -> "Platform Access Vault (${allVaultPlatforms.size})"
        destination?.hasRoute<CatalogRoute>() == true -> "Catalog ($trackCount tracks)"
        destination?.hasRoute<CalendarRoute>() == true -> "Calendar ($openTaskCount open)"
        destination?.hasRoute<FormsRoute>() == true -> "Forms & PRO Splits"
        destination?.hasRoute<RadioPlugRoute>() == true -> "Radio Plug (${radioPitches.size} pitches)"
        destination?.hasRoute<ApprovalsReportsRoute>() == true -> "Approvals & Reports"
        destination?.hasRoute<ReleasePlannerRoute>() == true -> "Release Planner"
        destination?.hasRoute<SocialDeskRoute>() == true -> "Social Desk"
        destination?.hasRoute<InviteFollowUpRoute>() == true -> "Invite Follow-Up"
        destination?.hasRoute<RoyaltiesDealsRoute>() == true -> "Royalties & Deals"
        destination?.hasRoute<EcosystemHubRoute>() == true -> "Office, Android & PC Setup"
        else -> "Mission Control HQ"
    }

    Scaffold(
        containerColor = ObsidianBg,
        contentWindowInsets = WindowInsets.safeDrawing,
        snackbarHost = { SnackbarHost(snackbarHostState) },
        floatingActionButton = {
            FloatingActionButton(
                onClick = { intelligenceViewModel.openLauncher(routeLabel) },
                containerColor = NeonLime,
                contentColor = Color.Black,
                modifier = Modifier.testTag("intelligence_fab")
            ) {
                Icon(
                    imageVector = Icons.Default.AutoAwesome,
                    contentDescription = stringResource(R.string.cd_open_intelligence)
                )
            }
        },
        topBar = {
            LukuluTopBar(
                currentTitle = screenTitle,
                canNavigateBack = !isTopLevel,
                onBack = { navController.popBackStack() },
                onExportBackup = { viewModel.exportFullBackup() },
                onNavigateWorkspace = { name ->
                    when (name) {
                        "Overview" -> navigateTopLevel(DashboardRoute)
                        "Analytics Hub" -> navController.navigate(AnalyticsRoute)
                        "Platform Access Vault" -> navController.navigate(PlatformVaultRoute)
                        "Catalog" -> navigateTopLevel(CatalogRoute)
                        "Calendar & Tasks" -> navigateTopLevel(CalendarRoute)
                        "Forms & Splits" -> navigateTopLevel(FormsRoute)
                        "Radio Plug" -> navController.navigate(RadioPlugRoute)
                        "Approvals & Reports" -> navController.navigate(ApprovalsReportsRoute)
                        "Release Planner" -> navController.navigate(ReleasePlannerRoute)
                        "Social Desk" -> navController.navigate(SocialDeskRoute)
                        "Invite Follow-Up" -> navController.navigate(InviteFollowUpRoute)
                        "Royalties & Deals" -> navController.navigate(RoyaltiesDealsRoute)
                        "Active Connections & Directory" -> navController.navigate(EcosystemHubRoute)
                    }
                },
                onSignOut = onSignOut
            )
        },
        bottomBar = {
            if (!useRail && isTopLevel) {
                NavigationBar(
                    containerColor = ObsidianBg,
                    contentColor = InkPrimary
                ) {
                    topTabs.forEach { tab ->
                        val selected = destination?.hasRoute(tab.route::class) == true
                        NavigationBarItem(
                            selected = selected,
                            onClick = { navigateTopLevel(tab.route) },
                            icon = { Icon(tab.icon, contentDescription = tab.label) },
                            label = {
                                Text(
                                    text = tab.label,
                                    style = MaterialTheme.typography.labelSmall
                                )
                            },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = Color.Black,
                                selectedTextColor = NeonLime,
                                indicatorColor = NeonLime,
                                unselectedIconColor = InkMuted,
                                unselectedTextColor = InkMuted
                            ),
                            modifier = Modifier.testTag(tab.tag)
                        )
                    }
                }
            }
        }
    ) { innerPadding ->
        Row(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            if (useRail) {
                NavigationRail(
                    containerColor = ObsidianBg,
                    modifier = Modifier.fillMaxHeight()
                ) {
                    topTabs.forEach { tab ->
                        val selected = destination?.hasRoute(tab.route::class) == true
                        NavigationRailItem(
                            selected = selected,
                            onClick = { navigateTopLevel(tab.route) },
                            icon = { Icon(tab.icon, contentDescription = tab.label) },
                            label = { Text(tab.label, style = MaterialTheme.typography.labelSmall) },
                            colors = NavigationRailItemDefaults.colors(
                                selectedIconColor = Color.Black,
                                selectedTextColor = NeonLime,
                                indicatorColor = NeonLime,
                                unselectedIconColor = InkMuted,
                                unselectedTextColor = InkMuted
                            )
                        )
                    }
                }
            }

            Box(modifier = Modifier.weight(1f).fillMaxSize()) {
                if (isLoading && trackCount == 0) {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            CircularProgressIndicator(color = NeonLime)
                            Text(
                                text = "Loading 1,336 Lukulu catalog tracks...",
                                style = MaterialTheme.typography.bodyMedium,
                                color = InkMuted,
                                modifier = Modifier.padding(top = 12.dp)
                            )
                        }
                    }
                } else {
                    NavHost(
                        navController = navController,
                        startDestination = DashboardRoute
                    ) {
                        composable<DashboardRoute> {
                            DashboardScreen(
                                trackCount = trackCount,
                                openTaskCount = openTaskCount,
                                doneTaskCount = doneTaskCount,
                                pendingApprovalCount = approvals.count { it.status == "Pending" },
                                radioPitchCount = radioPitches.size,
                                tracks = tracks,
                                brandDeals = brandDeals,
                                radioPitches = radioPitches,
                                integrations = integrations,
                                isCheckingConnections = isCheckingConnections,
                                openTasksPreview = openTasksPreview,
                                profile = profile,
                                userEmail = userEmail,
                                cloudSyncStatus = cloudSyncStatus,
                                onAddReleaseClick = { showQuickAddRelease = true },
                                onGenerateSchedule = { orgs, freq, start, end ->
                                    viewModel.generateReviewSchedule(orgs, freq, start, end)
                                },
                                onToggleTask = { viewModel.toggleTask(it) },
                                onExportIcs = { viewModel.exportTasksIcs() },
                                onVerifyAllConnections = { viewModel.verifyAllConnections() },
                                onTogglePortalSessionVerified = { viewModel.togglePortalSessionVerified(it) },
                                onSyncGitHub = { viewModel.syncGitHubRepo() },
                                onSwitchGoogleAccount = onSwitchGoogleAccount,
                                onOpenRadioPlug = { navController.navigate(RadioPlugRoute) },
                                onOpenApprovalsReports = { navController.navigate(ApprovalsReportsRoute) },
                                onOpenForms = { navigateTopLevel(FormsRoute) },
                                onOpenCalendar = { navigateTopLevel(CalendarRoute) },
                                onOpenReleasePlanner = { navController.navigate(ReleasePlannerRoute) },
                                onOpenSocialDesk = { navController.navigate(SocialDeskRoute) },
                                onOpenInviteFollowUp = { navController.navigate(InviteFollowUpRoute) },
                                onOpenRoyaltiesDeals = { navController.navigate(RoyaltiesDealsRoute) },
                                onOpenEcosystemHub = { navController.navigate(EcosystemHubRoute) },
                                vaultPlatformCount = allVaultPlatforms.size,
                                onOpenPlatformVault = { navController.navigate(PlatformVaultRoute) },
                                onOpenAnalyticsDashboard = { navController.navigate(AnalyticsRoute) }
                            )
                        }
                        composable<AnalyticsRoute> {
                            AnalyticsDashboardScreen(
                                snapshot = analyticsSnapshot,
                                onSelectTimeframe = { viewModel.analyticsTimeframe.value = it },
                                onSelectGenre = { viewModel.analyticsGenreFilter.value = it },
                                onUpsertRoyaltyStatement = { viewModel.upsertRoyaltyStatement(it) },
                                onExportAnalyticsCsv = { viewModel.exportAnalyticsCsv() },
                                onOpenRoyaltiesDesk = { navController.navigate(RoyaltiesDealsRoute) },
                                onOpenCatalog = { navigateTopLevel(CatalogRoute) },
                                onOpenReleasePlanner = { navController.navigate(ReleasePlannerRoute) },
                                onOpenRadioPlug = { navController.navigate(RadioPlugRoute) },
                                onOpenSocialDesk = { navController.navigate(SocialDeskRoute) },
                                onOpenInviteCrm = { navController.navigate(InviteFollowUpRoute) }
                            )
                        }
                        composable<PlatformVaultRoute> {
                            PlatformAccessVaultScreen(
                                metrics = vaultMetrics,
                                categories = vaultCategories,
                                platforms = filteredVaultPlatforms,
                                auditLogs = vaultAuditLogs,
                                searchQuery = vaultSearch,
                                selectedCategory = vaultCategoryFilter,
                                filterMode = vaultFilterMode,
                                isCardView = vaultCardView,
                                vaultUnlocked = vaultUnlocked,
                                hasMasterPasscode = vaultHasPasscode,
                                activeRole = vaultRole,
                                autoLockMinutes = vaultAutoLockMin,
                                autoLockRemainingSeconds = vaultAutoLockRemSec,
                                clipboardClearRemainingSeconds = vaultClipboardRemSec,
                                lockoutSeconds = vaultLockoutSec,
                                userEmail = userEmail,
                                onSearchChange = { vaultViewModel.searchQuery.value = it },
                                onSelectCategory = { vaultViewModel.selectedCategory.value = it },
                                onSelectFilterMode = { vaultViewModel.filterMode.value = it },
                                onToggleViewMode = { vaultViewModel.isCardView.value = !vaultCardView },
                                onLockVault = { vaultViewModel.lockVault() },
                                onUnlockWithPasscode = { pwd, cb -> vaultViewModel.unlockWithPasscode(pwd, cb) },
                                onSetupOrChangePasscode = { newPwd, curPwd, cb -> vaultViewModel.setupMasterPasscode(newPwd, curPwd, cb) },
                                onUnlockWithGoogleSession = { vaultViewModel.unlockWithGoogleOwnerSession() },
                                onSetRole = { vaultViewModel.setVaultRole(it) },
                                onSetAutoLockMinutes = { vaultViewModel.setAutoLockMinutes(it) },
                                onOpenWebsite = { vaultViewModel.openPlatformWebsite(context, it) },
                                onCopyUsername = { vaultViewModel.copyUsername(context, it) },
                                onCopyEmail = { vaultViewModel.copyEmail(context, it) },
                                onCopyPassword = { vaultViewModel.copyPasswordSecurely(context, it) },
                                onDecryptPassword = { vaultViewModel.decryptPasswordIfAuthorized(it) },
                                onRecordDetailsViewed = { vaultViewModel.recordDetailsViewed(it) },
                                onToggleFavorite = { vaultViewModel.toggleFavorite(it) },
                                onSavePlatform = { id, name, url, cat, accLabel, user, email, pwd, keepBlank, mfa, desc, notes, ref, fav, onErr ->
                                    vaultViewModel.savePlatform(
                                        existingId = id,
                                        platformName = name,
                                        websiteUrl = url,
                                        categoryName = cat,
                                        accountLabel = accLabel,
                                        username = user,
                                        email = email,
                                        plainPasswordInput = pwd,
                                        keepExistingPasswordWhenBlank = keepBlank,
                                        mfaEnabled = mfa,
                                        description = desc,
                                        notes = notes,
                                        accountRef = ref,
                                        isFavorite = fav,
                                        onValidationError = onErr
                                    )
                                },
                                onDeletePlatform = { vaultViewModel.deletePlatform(it) },
                                onCreateCustomCategory = { name, desc, onErr -> vaultViewModel.createCustomCategory(name, desc, onErr) },
                                onGeneratePassword = { vaultViewModel.generateStrongPassword() },
                                onEvaluateStrength = { vaultViewModel.evaluatePasswordStrength(it) },
                                onExportEncryptedBackup = { pass, inc -> vaultViewModel.exportEncryptedBackup(pass, inc) },
                                onRequestImportBackupFile = { pass ->
                                    pendingVaultRestorePassphrase = pass
                                    vaultBackupPicker.launch(arrayOf("text/plain", "application/octet-stream", "*/*"))
                                }
                            )
                        }
                        composable<CatalogRoute> {
                            CatalogScreen(
                                totalCount = trackCount,
                                allTracks = tracks,
                                tracks = filteredTracks,
                                searchQuery = catalogSearch,
                                stageFilter = catalogStage,
                                missingOnly = catalogMissing,
                                onSearchChange = { viewModel.catalogSearch.value = it },
                                onStageFilterChange = { viewModel.catalogStageFilter.value = it },
                                onMissingOnlyToggle = { viewModel.catalogMissingOnly.value = !catalogMissing },
                                onImportCsvClick = {
                                    csvPicker.launch(arrayOf("text/csv", "text/comma-separated-values", "text/plain"))
                                },
                                onExportCsvClick = { viewModel.exportTracksCsv() },
                                onAiMatchClick = { intelligenceViewModel.openLauncher("Catalog ($trackCount tracks)") },
                                onSaveTrack = { id, t, a, isrc, upc, genre, date, stage ->
                                    viewModel.saveTrack(id, t, a, isrc, upc, genre, date, stage)
                                },
                                onDeleteTrack = { viewModel.deleteTrack(it) },
                                vaultPlatforms = allVaultPlatforms.filter {
                                    it.categoryName == VaultConstants.CAT_DISTRIBUTION || it.categoryName == VaultConstants.CAT_STREAMING_ARTISTS
                                },
                                vaultUnlocked = vaultUnlocked,
                                onOpenVaultPlatform = { vaultViewModel.openPlatformWebsite(context, it) },
                                onCopyVaultPassword = { vaultViewModel.copyPasswordSecurely(context, it) },
                                onOpenPlatformVault = { navController.navigate(PlatformVaultRoute) }
                            )
                        }
                        composable<CalendarRoute> {
                            CalendarTasksScreen(
                                tasks = filteredTasks,
                                openCount = openTaskCount,
                                doneCount = doneTaskCount,
                                searchQuery = taskSearch,
                                statusFilter = taskStatus,
                                orgFilter = taskOrg,
                                onSearchChange = { viewModel.taskSearch.value = it },
                                onStatusFilterChange = { viewModel.taskStatusFilter.value = it },
                                onOrgFilterChange = { viewModel.taskOrgFilter.value = it },
                                onToggleTask = { viewModel.toggleTask(it) },
                                onDeleteTask = { viewModel.deleteTask(it) },
                                onAddTask = { t, d, o, n, org -> viewModel.addManualTask(t, d, o, n, org) },
                                onMarkBatchDone = { viewModel.markVisibleTasksDone(it) },
                                onExportIcs = { viewModel.exportTasksIcs() }
                            )
                        }
                        composable<FormsRoute> {
                            FormsDeskScreen(
                                tracks = tracks,
                                profile = profile,
                                parseSplits = { viewModel.parseSplits(it) },
                                parseRegistrations = { viewModel.parseRegistrations(it) },
                                onSaveSplitsAndRegs = { tr, sp, reg -> viewModel.saveTrackSplitsAndRegistrations(tr, sp, reg) },
                                onToggleChecklistItem = { viewModel.toggleChecklistItem(it) },
                                onLogApproval = { title, area ->
                                    viewModel.addApproval(title, area, "DJ Nastor", "")
                                },
                                vaultPlatforms = allVaultPlatforms.filter {
                                    it.categoryName == VaultConstants.CAT_RIGHTS_ROYALTIES
                                },
                                vaultUnlocked = vaultUnlocked,
                                onOpenVaultPlatform = { vaultViewModel.openPlatformWebsite(context, it) },
                                onCopyVaultPassword = { vaultViewModel.copyPasswordSecurely(context, it) },
                                onOpenPlatformVault = { navController.navigate(PlatformVaultRoute) }
                            )
                        }
                        composable<RadioPlugRoute> {
                            RadioPlugScreen(
                                pitches = radioPitches,
                                aiBusy = aiDraftBusy,
                                onUpsertPitch = { id, tr, out, em, st, dt, nt ->
                                    viewModel.upsertRadioPitch(id, tr, out, em, st, dt, nt)
                                },
                                onUpdateStatus = { pitch, st -> viewModel.updateRadioPitchStatus(pitch, st) },
                                onDeletePitch = { viewModel.deleteRadioPitch(it) },
                                onAiDraftPitch = { pitch, cb -> viewModel.draftRadioPitchWithAi(pitch, cb) },
                                vaultPlatforms = allVaultPlatforms.filter {
                                    it.categoryName == VaultConstants.CAT_RADIO_PROMO
                                },
                                vaultUnlocked = vaultUnlocked,
                                onOpenVaultPlatform = { vaultViewModel.openPlatformWebsite(context, it) },
                                onCopyVaultPassword = { vaultViewModel.copyPasswordSecurely(context, it) },
                                onOpenPlatformVault = { navController.navigate(PlatformVaultRoute) }
                            )
                        }
                        composable<ApprovalsReportsRoute> {
                            ApprovalsReportsScreen(
                                approvals = approvals,
                                tracks = tracks,
                                radioPitches = radioPitches,
                                opsBriefState = opsBriefState,
                                onAddApproval = { t, a, o, d -> viewModel.addApproval(t, a, o, d) },
                                onUpdateApprovalStatus = { item, st -> viewModel.updateApprovalStatus(item, st) },
                                onDeleteApproval = { viewModel.deleteApproval(it) },
                                onGenerateOpsBrief = { viewModel.generateOpsBriefWithAi() }
                            )
                        }
                        composable<ReleasePlannerRoute> {
                            ReleasePlannerScreen(
                                vaultPlatforms = allVaultPlatforms.filter {
                                    it.categoryName == VaultConstants.CAT_DISTRIBUTION || it.categoryName == VaultConstants.CAT_STREAMING_ARTISTS
                                },
                                vaultUnlocked = vaultUnlocked,
                                onOpenVaultPlatform = { vaultViewModel.openPlatformWebsite(context, it) },
                                onCopyVaultPassword = { vaultViewModel.copyPasswordSecurely(context, it) },
                                onOpenPlatformVault = { navController.navigate(PlatformVaultRoute) }
                            )
                        }
                        composable<SocialDeskRoute> {
                            SocialDeskScreen(
                                posts = socialPosts,
                                aiBusy = aiDraftBusy,
                                onTogglePost = { viewModel.toggleSocialPost(it) },
                                onAddPost = { d, p, f, t, c, v -> viewModel.addSocialPost(d, p, f, t, c, v) },
                                onAiRewritePost = { post, cb -> viewModel.draftSocialCopyWithAi(post, cb) },
                                vaultPlatforms = allVaultPlatforms.filter {
                                    it.categoryName == VaultConstants.CAT_MARKETING_ADS || it.categoryName == VaultConstants.CAT_SOCIAL_MEDIA
                                },
                                vaultUnlocked = vaultUnlocked,
                                onOpenVaultPlatform = { vaultViewModel.openPlatformWebsite(context, it) },
                                onCopyVaultPassword = { vaultViewModel.copyPasswordSecurely(context, it) },
                                onOpenPlatformVault = { navController.navigate(PlatformVaultRoute) }
                            )
                        }
                        composable<InviteFollowUpRoute> {
                            InviteFollowUpScreen(
                                invites = invites,
                                onAddInvite = { n, p, d, s, no -> viewModel.addInvite(n, p, d, s, no) },
                                onUpdateStatus = { id, st -> viewModel.updateInviteStatus(id, st) },
                                onBulkFollowedUp = { viewModel.markInvitesFollowedUp(it) },
                                onDeleteInvite = { viewModel.deleteInvite(it) },
                                onExportCsv = { viewModel.exportInvitesCsv() },
                                onExportJson = { viewModel.exportInvitesJson() }
                            )
                        }
                        composable<RoyaltiesDealsRoute> {
                            RoyaltiesDealsScreen(
                                statements = royaltyStatements,
                                deals = brandDeals,
                                onUpsertDeal = { viewModel.upsertBrandDeal(it) },
                                vaultPlatforms = allVaultPlatforms.filter {
                                    it.categoryName == VaultConstants.CAT_RIGHTS_ROYALTIES || it.platformName.contains("Stripe", ignoreCase = true)
                                },
                                vaultUnlocked = vaultUnlocked,
                                onOpenVaultPlatform = { vaultViewModel.openPlatformWebsite(context, it) },
                                onCopyVaultPassword = { vaultViewModel.copyPasswordSecurely(context, it) },
                                onOpenPlatformVault = { navController.navigate(PlatformVaultRoute) }
                            )
                        }
                        composable<EcosystemHubRoute> {
                            EcosystemHubScreen(
                                profile = profile,
                                trackCount = trackCount,
                                openTaskCount = openTaskCount,
                                userEmail = userEmail,
                                cloudSyncStatus = cloudSyncStatus,
                                integrations = integrations,
                                gitHubSync = gitHubSync,
                                isCheckingConnections = isCheckingConnections,
                                onToggleAutoCreate = { viewModel.toggleAutoCreate(it) },
                                onExportBackup = { viewModel.exportFullBackup() },
                                onImportBackupClick = {
                                    backupPicker.launch(arrayOf("application/json", "text/plain"))
                                },
                                onVerifyAllConnections = { viewModel.verifyAllConnections() },
                                onVerifySingleConnection = { viewModel.verifySingleConnection(it) },
                                onTogglePortalSessionVerified = { viewModel.togglePortalSessionVerified(it) },
                                onSetPortalLoginEmail = { viewModel.setPortalLoginEmail(it) },
                                onSwitchGoogleAccount = onSwitchGoogleAccount,
                                onSyncGitHub = { viewModel.syncGitHubRepo() },
                                onSignOut = onSignOut,
                                vaultPlatformCount = allVaultPlatforms.size,
                                vaultUnlocked = vaultUnlocked,
                                onOpenPlatformVault = { navController.navigate(PlatformVaultRoute) }
                            )
                        }
                    }
                }
            }
        }
    }

    if (showQuickAddRelease) {
        TrackEditorDialog(
            initialTrack = null,
            existingTracks = tracks,
            onDismiss = { showQuickAddRelease = false },
            onSave = { title, artist, isrc, upc, genre, date, stage ->
                viewModel.saveTrack(null, title, artist, isrc, upc, genre, date, stage)
                showQuickAddRelease = false
            }
        )
    }

    if (sheetOpen) {
        IntelligenceSheet(
            contextHint = aiContextHint,
            activeMode = activeAiMode,
            matchQuery = matchQuery,
            matchScope = matchScope,
            attachedBitmap = attachedBitmap,
            matchState = matchState,
            researchCategory = researchCategory,
            researchPrompt = researchPrompt,
            researchState = researchState,
            savedReports = savedReports,
            researchSyncSummaries = researchSyncSummaries,
            isSyncingResearchDb = isSyncingResearchDb,
            selectedBatch = selectedBatch,
            decideState = decideState,
            savedAudits = savedAudits,
            parseCitations = { intelligenceViewModel.parseCitations(it) },
            onDismiss = { intelligenceViewModel.closeLauncher() },
            onSelectMode = { intelligenceViewModel.selectMode(it) },
            onMatchQueryChange = { intelligenceViewModel.matchQuery.value = it },
            onMatchScopeChange = { intelligenceViewModel.matchScope.value = it },
            onAttachImage = { intelligenceViewModel.attachImageUri(context, it) },
            onClearAttachment = { intelligenceViewModel.clearAttachment() },
            onRunMatch = { intelligenceViewModel.runSmartMatch() },
            onJumpToMatch = { hit ->
                intelligenceViewModel.closeLauncher()
                when (hit.entityType) {
                    "track" -> {
                        viewModel.catalogSearch.value = hit.title
                        navigateTopLevel(CatalogRoute)
                    }
                    "deal" -> navController.navigate(RoyaltiesDealsRoute)
                    "invite" -> navController.navigate(InviteFollowUpRoute)
                    "contact" -> navController.navigate(EcosystemHubRoute)
                    "task" -> {
                        viewModel.taskSearch.value = hit.title
                        navigateTopLevel(CalendarRoute)
                    }
                }
            },
            onSelectResearchPreset = { intelligenceViewModel.selectResearchPreset(it) },
            onResearchPromptChange = { intelligenceViewModel.researchPrompt.value = it },
            onStartResearch = { intelligenceViewModel.startDeepResearch() },
            onOpenSavedReport = { intelligenceViewModel.openSavedReport(it) },
            onDeleteSavedReport = { intelligenceViewModel.deleteResearchReport(it) },
            onCreateTaskFromReport = { intelligenceViewModel.createTaskFromResearch(it) },
            onSyncReportToDb = { intelligenceViewModel.syncReportToDatabase(it) },
            onOpenRadioPlug = {
                intelligenceViewModel.closeLauncher()
                navController.navigate(RadioPlugRoute)
            },
            onOpenInvites = {
                intelligenceViewModel.closeLauncher()
                navController.navigate(InviteFollowUpRoute)
            },
            onRunDecisionBatch = { intelligenceViewModel.runDecisionBatch(it) },
            onApplyDecisionAudit = { intelligenceViewModel.applyDecisionAudit(it) }
        )
    }
}
