package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.filled.Business
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.CloudDone
import androidx.compose.material.icons.filled.Computer
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.PersonAdd
import androidx.compose.material.icons.filled.PhoneAndroid
import androidx.compose.material.icons.filled.RadioButtonUnchecked
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.SwitchAccount
import androidx.compose.material.icons.filled.UploadFile
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.connections.ConnectionIntentHelper
import com.example.connections.GitHubSyncResult
import com.example.data.ActiveUrls
import com.example.data.IntegrationConnectionEntity
import com.example.data.LabelReferenceData
import com.example.data.WorkspaceProfileEntity
import com.example.ui.CloudSyncStatus
import com.example.ui.components.LukuluGlassCard
import com.example.ui.components.SelectablePill
import com.example.ui.components.ShareAndClipboardHelper
import com.example.ui.components.StatusPill
import com.example.ui.components.lukuluTextFieldColors
import com.example.ui.theme.BorderLine
import com.example.ui.theme.BorderStrong
import com.example.ui.theme.CardSurfaceHigh
import com.example.ui.theme.DangerCoral
import com.example.ui.theme.HeroOliveSurface
import com.example.ui.theme.InkMuted
import com.example.ui.theme.InkPrimary
import com.example.ui.theme.LabelGold
import com.example.ui.theme.NeonLime
import com.example.ui.theme.ObsidianBg
import com.example.ui.theme.SuccessGreen
import java.time.LocalDate

@Composable
fun EcosystemHubScreen(
    profile: WorkspaceProfileEntity,
    trackCount: Int,
    openTaskCount: Int,
    userEmail: String,
    cloudSyncStatus: CloudSyncStatus,
    integrations: List<IntegrationConnectionEntity>,
    gitHubSync: GitHubSyncResult?,
    isCheckingConnections: Boolean,
    onToggleAutoCreate: (Boolean) -> Unit,
    onExportBackup: () -> Unit,
    onImportBackupClick: () -> Unit,
    onVerifyAllConnections: () -> Unit,
    onVerifySingleConnection: (IntegrationConnectionEntity) -> Unit,
    onTogglePortalSessionVerified: (IntegrationConnectionEntity) -> Unit,
    onSetPortalLoginEmail: (String) -> Unit,
    onSwitchGoogleAccount: () -> Unit,
    onSyncGitHub: () -> Unit,
    onSignOut: () -> Unit,
    vaultPlatformCount: Int = 0,
    vaultUnlocked: Boolean = false,
    onOpenPlatformVault: () -> Unit = {}
) {
    val context = LocalContext.current
    var connQuery by remember { mutableStateOf("") }
    var setupTab by remember { mutableStateOf("The Office") }
    var selectedNodeId by remember { mutableStateOf("lukulu-office") }
    val selectedNode = LabelReferenceData.ecosystemNodes.firstOrNull { it.id == selectedNodeId }
        ?: LabelReferenceData.ecosystemNodes.first()

    val filteredIntegrations = remember(integrations, connQuery) {
        val q = connQuery.trim().lowercase()
        if (q.isEmpty()) integrations
        else integrations.filter {
            it.name.lowercase().contains(q) ||
                it.category.lowercase().contains(q) ||
                it.summary.lowercase().contains(q)
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBg),
        contentAlignment = Alignment.TopCenter
    ) {
        LazyColumn(
            modifier = Modifier
                .widthIn(max = 900.dp)
                .fillMaxSize(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // GOOGLE ACCOUNT & CLOUD FIRESTORE SYNC CARD
            item {
                LukuluGlassCard(containerColor = HeroOliveSurface, borderColor = NeonLime.copy(alpha = 0.35f)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(Icons.Default.CloudDone, contentDescription = null, tint = NeonLime, modifier = Modifier.size(24.dp))
                            Column {
                                Text("GOOGLE WORKSPACE & PORTAL LOGINS", style = MaterialTheme.typography.titleMedium, color = InkPrimary)
                                Text(
                                    text = "Firebase: ${userEmail.ifBlank { "Signed in" }}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = NeonLime,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = "Portal Target: ${profile.portalLoginEmail}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = LabelGold,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }
                        OutlinedButton(
                            onClick = onSignOut,
                            border = BorderStroke(1.dp, DangerCoral.copy(alpha = 0.5f)),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = DangerCoral),
                            modifier = Modifier
                                .height(48.dp)
                                .testTag("hub_sign_out_button")
                        ) {
                            Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("Sign Out", style = MaterialTheme.typography.labelSmall)
                        }
                    }
                    Spacer(Modifier.height(8.dp))
                    val statusText = when (cloudSyncStatus) {
                        is CloudSyncStatus.Synced -> "Firestore active • Syncing Radio Pitches, Approvals, Brand Deals & Workspace (${cloudSyncStatus.syncedItemsCount} cloud records)"
                        is CloudSyncStatus.Error -> "Cloud warning: ${cloudSyncStatus.message}"
                        CloudSyncStatus.Connecting -> "Connecting to Cloud Firestore..."
                    }
                    Text(statusText, style = MaterialTheme.typography.bodySmall, color = InkMuted)

                    Spacer(Modifier.height(10.dp))
                    Text("SELECT LINKED PORTAL ACCOUNT", style = MaterialTheme.typography.labelSmall, color = LabelGold)
                    Spacer(Modifier.height(6.dp))
                    LabelReferenceData.linkedPortalAccounts.chunked(2).forEach { pair ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(bottom = 6.dp),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            pair.forEach { emailOption ->
                                val selected = profile.portalLoginEmail.equals(emailOption, ignoreCase = true)
                                OutlinedButton(
                                    onClick = { onSetPortalLoginEmail(emailOption) },
                                    border = BorderStroke(1.dp, if (selected) NeonLime else BorderLine),
                                    colors = ButtonDefaults.outlinedButtonColors(
                                        containerColor = if (selected) NeonLime.copy(alpha = 0.14f) else CardSurfaceHigh,
                                        contentColor = if (selected) NeonLime else InkPrimary
                                    ),
                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(48.dp)
                                ) {
                                    Text(
                                        text = emailOption,
                                        style = MaterialTheme.typography.labelSmall,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }
                        }
                    }

                    Spacer(Modifier.height(4.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Button(
                            onClick = onSwitchGoogleAccount,
                            colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp)
                                .testTag("hub_switch_google_account_button")
                        ) {
                            Icon(Icons.Default.SwitchAccount, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("Switch Google Login", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold), maxLines = 1)
                        }
                        OutlinedButton(
                            onClick = { ConnectionIntentHelper.openUrl(context, ActiveUrls.GOOGLE_SIGNIN_PUSHPLAY) },
                            border = BorderStroke(1.dp, BorderStrong),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                            modifier = Modifier
                                .height(48.dp)
                                .testTag("hub_pushplay_chooser_button")
                        ) {
                            Text("PushPlay ↗", style = MaterialTheme.typography.labelSmall)
                        }
                        OutlinedButton(
                            onClick = { ConnectionIntentHelper.openUrl(context, ActiveUrls.GOOGLE_SIGNIN_PHUSHIPLAN) },
                            border = BorderStroke(1.dp, BorderStrong),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = LabelGold),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                            modifier = Modifier
                                .height(48.dp)
                                .testTag("hub_phushiplan_chooser_button")
                        ) {
                            Text("PhushiPlan ↗", style = MaterialTheme.typography.labelSmall)
                        }
                    }
                }
            }

            // OFFICE, ANDROID & PC SETUP HUB
            item {
                LukuluGlassCard(borderColor = LabelGold.copy(alpha = 0.4f)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("OFFICE, ANDROID & PC SETUP", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                            Text("Unified label command across phone, web office & desktop", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                        }
                        StatusPill("3-WAY SYNC", accentColor = Color.Black, backgroundColor = NeonLime)
                    }
                    Spacer(Modifier.height(10.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        listOf("The Office", "Android", "PC Setup").forEach { tab ->
                            SelectablePill(
                                label = tab,
                                selected = setupTab == tab,
                                onClick = { setupTab = tab },
                                modifier = Modifier
                                    .weight(1f)
                                    .testTag("setup_tab_${tab.lowercase().replace(" ", "_")}")
                            )
                        }
                    }
                    Spacer(Modifier.height(12.dp))
                    Surface(
                        color = CardSurfaceHigh,
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, BorderLine),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            when (setupTab) {
                                "The Office" -> {
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Icon(Icons.Default.Business, contentDescription = null, tint = NeonLime, modifier = Modifier.size(18.dp))
                                        Text("LUKULU OFFICE • FULL AUTOMATION HQ", style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold), color = InkPrimary)
                                    }
                                    Text(
                                        text = "Active store: $trackCount tracks • $openTaskCount open tasks • Firebase lukulu-group & Gemini AI Logic active.",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = InkMuted
                                    )
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                                        Button(
                                            onClick = { ConnectionIntentHelper.openUrl(context, ActiveUrls.LUKULU_WEB) },
                                            colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                                            modifier = Modifier
                                                .weight(1f)
                                                .height(48.dp)
                                        ) {
                                            Text("Lukulu Web ↗", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold))
                                        }
                                        OutlinedButton(
                                            onClick = { ConnectionIntentHelper.openUrl(context, ActiveUrls.DRIVE_WORKSPACE) },
                                            border = BorderStroke(1.dp, BorderStrong),
                                            colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                                            modifier = Modifier
                                                .weight(1f)
                                                .height(48.dp)
                                        ) {
                                            Text("Drive HQ ↗", style = MaterialTheme.typography.labelSmall)
                                        }
                                    }
                                }
                                "Android" -> {
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Icon(Icons.Default.PhoneAndroid, contentDescription = null, tint = NeonLime, modifier = Modifier.size(18.dp))
                                        Text("ANDROID DEVICE SETUP", style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold), color = InkPrimary)
                                    }
                                    Text(
                                        text = "Package: com.aistudio.lukuluhq.tdzzpg\nFirebase Project: lukulu-group (Firestore + Google Auth + AI Logic + App Check)\nSigned in: ${userEmail.ifBlank { "Google Sign-In" }}",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = InkMuted
                                    )
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                                        Button(
                                            onClick = onSwitchGoogleAccount,
                                            colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                                            modifier = Modifier
                                                .weight(1f)
                                                .height(48.dp)
                                        ) {
                                            Text("Google Account", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold))
                                        }
                                        OutlinedButton(
                                            onClick = onExportBackup,
                                            border = BorderStroke(1.dp, BorderStrong),
                                            colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                                            modifier = Modifier
                                                .weight(1f)
                                                .height(48.dp)
                                        ) {
                                            Text("Export APK Data", style = MaterialTheme.typography.labelSmall)
                                        }
                                    }
                                }
                                else -> {
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Icon(Icons.Default.Computer, contentDescription = null, tint = NeonLime, modifier = Modifier.size(18.dp))
                                        Text("PC & DESKTOP WORKSPACE SETUP", style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold), color = InkPrimary)
                                    }
                                    Text(
                                        text = "1. Open Lukulu Web / Drive on PC browser with the same Google account.\n2. Clone DjNastor/Lukulu-office on PC and build/install via Android Studio or Gradle.\n3. Transfer JSON backups between Android and PC anytime.",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = InkMuted
                                    )
                                    val pcCommands = "git clone https://github.com/DjNastor/Lukulu-office.git\ncd Lukulu-office\n./gradlew :app:assembleDebug\nadb install -r app/build/outputs/apk/debug/app-debug.apk"
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                                        Button(
                                            onClick = { ShareAndClipboardHelper.copyToClipboard(context, "PC Setup Commands", pcCommands) },
                                            colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                                            modifier = Modifier
                                                .weight(1f)
                                                .height(48.dp)
                                                .testTag("copy_pc_setup_commands_button")
                                        ) {
                                            Icon(Icons.Default.ContentCopy, contentDescription = null, modifier = Modifier.size(15.dp))
                                            Spacer(Modifier.size(4.dp))
                                            Text("Copy PC CLI", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold))
                                        }
                                        OutlinedButton(
                                            onClick = onImportBackupClick,
                                            border = BorderStroke(1.dp, BorderStrong),
                                            colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                                            modifier = Modifier
                                                .weight(1f)
                                                .height(48.dp)
                                        ) {
                                            Text("Import PC JSON", style = MaterialTheme.typography.labelSmall)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // PLATFORM ACCESS VAULT BRIDGE
            item {
                LukuluGlassCard(borderColor = NeonLime.copy(alpha = 0.35f)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            modifier = Modifier.weight(1f),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Icon(Icons.Default.Lock, contentDescription = null, tint = NeonLime, modifier = Modifier.size(22.dp))
                            Column {
                                Text("PLATFORM ACCESS VAULT", style = MaterialTheme.typography.titleMedium, color = InkPrimary)
                                Text(
                                    text = "$vaultPlatformCount saved platforms • ${if (vaultUnlocked) "Unlocked" else "AES-256 Locked"}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (vaultUnlocked) SuccessGreen else LabelGold
                                )
                            }
                        }
                        Button(
                            onClick = onOpenPlatformVault,
                            colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                            modifier = Modifier
                                .height(48.dp)
                                .testTag("ecosystem_open_vault_button")
                        ) {
                            Text("Open Vault →", style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold))
                        }
                    }
                }
            }

            // LIVE GITHUB REPOSITORY & ISSUES CARD
            item {
                LukuluGlassCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("GITHUB • DjNastor/Lukulu-office", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                            Text(
                                text = if (gitHubSync != null && gitHubSync.ok) {
                                    "${gitHubSync.stars}★ • ${gitHubSync.openIssuesCount} open issues • branch ${gitHubSync.defaultBranch} • pushed ${gitHubSync.pushedAt}"
                                } else {
                                    "Live REST API connector for repo stats & Issue #10"
                                },
                                style = MaterialTheme.typography.labelSmall,
                                color = if (gitHubSync?.ok == true) SuccessGreen else InkMuted
                            )
                        }
                        if (gitHubSync?.ok == true) {
                            StatusPill("${gitHubSync.latencyMs}ms", accentColor = SuccessGreen, backgroundColor = SuccessGreen.copy(alpha = 0.14f))
                        }
                    }
                    Spacer(Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = onSyncGitHub,
                            enabled = !isCheckingConnections,
                            colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp)
                                .testTag("sync_github_button")
                        ) {
                            if (isCheckingConnections) {
                                CircularProgressIndicator(modifier = Modifier.size(16.dp), color = Color.Black, strokeWidth = 2.dp)
                                Spacer(Modifier.size(6.dp))
                                Text("Syncing...")
                            } else {
                                Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.size(6.dp))
                                Text("Sync GitHub ↻", style = MaterialTheme.typography.labelLarge)
                            }
                        }
                        OutlinedButton(
                            onClick = { ConnectionIntentHelper.openUrl(context, ActiveUrls.GITHUB_ISSUE_10) },
                            border = BorderStroke(1.dp, BorderStrong),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp)
                                .testTag("open_github_issue_10_button")
                        ) {
                            Icon(Icons.AutoMirrored.Filled.OpenInNew, contentDescription = null, tint = NeonLime, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(6.dp))
                            Text("Issue #10 ↗", style = MaterialTheme.typography.labelLarge)
                        }
                    }

                    if (gitHubSync != null && !gitHubSync.ok && !gitHubSync.error.isNullOrBlank()) {
                        Spacer(Modifier.height(8.dp))
                        Text("GitHub error: ${gitHubSync.error}", style = MaterialTheme.typography.bodySmall, color = DangerCoral)
                    }

                    if (gitHubSync != null && gitHubSync.recentIssues.isNotEmpty()) {
                        Spacer(Modifier.height(10.dp))
                        gitHubSync.recentIssues.take(5).forEach { issue ->
                            Surface(
                                color = CardSurfaceHigh,
                                shape = RoundedCornerShape(10.dp),
                                border = BorderStroke(1.dp, BorderLine),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(bottom = 6.dp)
                                    .clickable { ConnectionIntentHelper.openUrl(context, issue.htmlUrl) }
                            ) {
                                Row(
                                    modifier = Modifier.padding(10.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = "#${issue.number} ${issue.title}",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = InkPrimary,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                        modifier = Modifier.weight(1f)
                                    )
                                    StatusPill(
                                        text = issue.state.uppercase(),
                                        accentColor = if (issue.state == "open") NeonLime else InkMuted,
                                        backgroundColor = CardSurfaceHigh
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // ACTIVE CONNECTIONS REGISTRY WITH LIVE HTTP VERIFICATION
            item {
                LukuluGlassCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("ACTIVE CONNECTIONS (${integrations.size})", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                            Text("Live HTTP probes & native Android app launches", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                        }
                        Button(
                            onClick = onVerifyAllConnections,
                            enabled = !isCheckingConnections,
                            colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                            modifier = Modifier
                                .height(48.dp)
                                .testTag("verify_all_connections_button")
                        ) {
                            Text(if (isCheckingConnections) "Probing..." else "Verify All Live", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold))
                        }
                    }
                    Spacer(Modifier.height(10.dp))
                    OutlinedTextField(
                        value = connQuery,
                        onValueChange = { connQuery = it },
                        placeholder = { Text("Filter connections (Drive, SAMRO, Symphonic, Gmail...)") },
                        leadingIcon = { Icon(Icons.Default.Search, contentDescription = null, tint = InkMuted) },
                        singleLine = true,
                        colors = lukuluTextFieldColors(),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(Modifier.height(12.dp))

                    filteredIntegrations.forEach { conn ->
                        val isLive = conn.status == "LIVE"
                        val isOffline = conn.status == "OFFLINE"
                        val pillColor = when {
                            isLive -> SuccessGreen
                            isOffline -> DangerCoral
                            else -> LabelGold
                        }
                        Surface(
                            color = CardSurfaceHigh,
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(
                                1.dp,
                                when {
                                    conn.sessionVerified -> SuccessGreen.copy(alpha = 0.45f)
                                    isLive -> NeonLime.copy(alpha = 0.35f)
                                    else -> BorderLine
                                }
                            ),
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(bottom = 8.dp)
                        ) {
                            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(conn.name, style = MaterialTheme.typography.titleMedium, color = InkPrimary)
                                        Text("${conn.category} • Account: ${conn.accountHint}", style = MaterialTheme.typography.labelSmall, color = NeonLime)
                                    }
                                    StatusPill(
                                        text = if (isLive && conn.latencyMs > 0) "LIVE · ${conn.latencyMs}ms" else conn.status,
                                        accentColor = pillColor,
                                        backgroundColor = pillColor.copy(alpha = 0.14f)
                                    )
                                }
                                Text(conn.summary, style = MaterialTheme.typography.bodySmall, color = InkMuted)
                                if (conn.liveDetail.isNotBlank()) {
                                    Text("Probe: ${conn.liveDetail}", style = MaterialTheme.typography.labelSmall, color = pillColor)
                                }
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    OutlinedButton(
                                        onClick = { onTogglePortalSessionVerified(conn) },
                                        border = BorderStroke(1.dp, if (conn.sessionVerified) SuccessGreen else BorderStrong),
                                        colors = ButtonDefaults.outlinedButtonColors(
                                            containerColor = if (conn.sessionVerified) SuccessGreen.copy(alpha = 0.14f) else Color.Transparent,
                                            contentColor = if (conn.sessionVerified) SuccessGreen else InkPrimary
                                        ),
                                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                                        modifier = Modifier
                                            .weight(1f)
                                            .height(48.dp)
                                    ) {
                                        Icon(
                                            imageVector = if (conn.sessionVerified) Icons.Default.CheckCircle else Icons.Default.RadioButtonUnchecked,
                                            contentDescription = if (conn.sessionVerified) "Logged in" else "Confirm login",
                                            modifier = Modifier.size(16.dp)
                                        )
                                        Spacer(Modifier.size(4.dp))
                                        Text(
                                            text = if (conn.sessionVerified) "Logged In ✓" else "Confirm Login",
                                            style = MaterialTheme.typography.labelSmall,
                                            maxLines = 1
                                        )
                                    }
                                    Button(
                                        onClick = {
                                            when (conn.actionType) {
                                                "GOOGLE_PUSHPLAY" -> ConnectionIntentHelper.openUrl(context, ActiveUrls.GOOGLE_SIGNIN_PUSHPLAY)
                                                "GOOGLE_PHUSHIPLAN" -> ConnectionIntentHelper.openUrl(context, ActiveUrls.GOOGLE_SIGNIN_PHUSHIPLAN)
                                                "EMAIL" -> ConnectionIntentHelper.openEmail(
                                                    context = context,
                                                    to = conn.targetHandle,
                                                    subject = "Lukulu Recordings HQ",
                                                    body = "Hi team,\n\n"
                                                )
                                                "CALENDAR" -> ConnectionIntentHelper.insertCalendarEvent(
                                                    context = context,
                                                    title = "Lukulu HQ Catalog & PRO Review",
                                                    description = "Track review sprint across SAMRO, CAPASSO, SAMPRA",
                                                    isoDate = LocalDate.now().toString()
                                                )
                                                "CONTACTS" -> ConnectionIntentHelper.saveContact(
                                                    context = context,
                                                    name = "Push Play / Lukulu HQ",
                                                    role = "Label Portal Hub",
                                                    email = conn.accountHint
                                                )
                                                "GITHUB_SYNC" -> onSyncGitHub()
                                                else -> ConnectionIntentHelper.openUrl(context, conn.endpointUrl)
                                            }
                                        },
                                        colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                                        modifier = Modifier.height(48.dp)
                                    ) {
                                        val actionLabel = when (conn.actionType) {
                                            "EMAIL" -> "Compose ↗"
                                            "CALENDAR" -> "Add Event ↗"
                                            "CONTACTS" -> "Save Contact ↗"
                                            "GITHUB_SYNC" -> "Sync API ↻"
                                            else -> "Open ↗"
                                        }
                                        Text(actionLabel, style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold))
                                    }
                                    if (conn.endpointUrl.isNotBlank()) {
                                        IconButton(onClick = { onVerifySingleConnection(conn) }) {
                                            Icon(Icons.Default.Refresh, contentDescription = "Verify ${conn.name}", tint = LabelGold)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // AUTOMATION CENTER & BACKUP CONTROLS
            item {
                LukuluGlassCard {
                    Text("AUTOMATION CENTER & BACKUP", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                    Spacer(Modifier.height(10.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Auto-create missing metadata tasks", style = MaterialTheme.typography.bodyLarge, color = InkPrimary)
                            Text("Automatically generate review tasks when new tracks lack ISRC, UPC, or genre.", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                        }
                        Switch(
                            checked = profile.autoCreate,
                            onCheckedChange = onToggleAutoCreate,
                            colors = SwitchDefaults.colors(
                                checkedThumbColor = Color.Black,
                                checkedTrackColor = NeonLime
                            ),
                            modifier = Modifier.testTag("auto_create_switch")
                        )
                    }
                    Spacer(Modifier.height(12.dp))
                    Text(
                        text = "Active store: $trackCount tracks • $openTaskCount open tasks",
                        style = MaterialTheme.typography.labelSmall,
                        color = NeonLime
                    )
                    Spacer(Modifier.height(12.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = onExportBackup,
                            colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp)
                                .testTag("ecosystem_export_backup_button")
                        ) {
                            Icon(Icons.Default.Download, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(6.dp))
                            Text("Export JSON")
                        }
                        OutlinedButton(
                            onClick = onImportBackupClick,
                            border = BorderStroke(1.dp, BorderStrong),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp)
                                .testTag("ecosystem_import_backup_button")
                        ) {
                            Icon(Icons.Default.UploadFile, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(6.dp))
                            Text("Restore JSON")
                        }
                    }
                }
            }

            // CONTACTS, CONTRACTS & BOOKINGS DIRECTORY (WITH LIVE MAILTO & CONTACTS INTENTS)
            item {
                LukuluGlassCard {
                    Text("ACTIVE CONTACTS DIRECTORY", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                    Spacer(Modifier.height(10.dp))
                    LabelReferenceData.contacts.forEach { contact ->
                        val emailMatch = Regex("[A-Za-z0-9._%+\\-]+@[A-Za-z0-9.\\-]+\\.[A-Za-z]{2,}").find(contact.detail)?.value.orEmpty()
                        val phoneMatch = Regex("\\+\\d[\\d\\s]{7,16}").find(contact.detail)?.value?.trim().orEmpty()
                        Surface(
                            color = CardSurfaceHigh,
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, BorderLine),
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(bottom = 8.dp)
                        ) {
                            Column(modifier = Modifier.padding(12.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(contact.name, style = MaterialTheme.typography.titleMedium, color = InkPrimary, modifier = Modifier.weight(1f))
                                    StatusPill(contact.category, accentColor = LabelGold)
                                }
                                Text(contact.role, style = MaterialTheme.typography.labelSmall, color = NeonLime)
                                Spacer(Modifier.height(2.dp))
                                Text(contact.detail, style = MaterialTheme.typography.bodyMedium, color = InkMuted)
                                Spacer(Modifier.height(8.dp))
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    if (emailMatch.isNotBlank()) {
                                        OutlinedButton(
                                            onClick = {
                                                ConnectionIntentHelper.openEmail(
                                                    context = context,
                                                    to = emailMatch,
                                                    subject = "Lukulu Recordings — ${contact.category}",
                                                    body = "Hi ${contact.name},\n\n"
                                                )
                                            },
                                            border = BorderStroke(1.dp, NeonLime.copy(alpha = 0.5f)),
                                            colors = ButtonDefaults.outlinedButtonColors(contentColor = NeonLime),
                                            modifier = Modifier.height(48.dp)
                                        ) {
                                            Icon(Icons.Default.Email, contentDescription = null, modifier = Modifier.size(16.dp))
                                            Spacer(Modifier.size(4.dp))
                                            Text("Email ↗", style = MaterialTheme.typography.labelSmall)
                                        }
                                    }
                                    OutlinedButton(
                                        onClick = {
                                            ConnectionIntentHelper.saveContact(
                                                context = context,
                                                name = contact.name,
                                                role = contact.role,
                                                email = emailMatch,
                                                phone = phoneMatch
                                            )
                                        },
                                        border = BorderStroke(1.dp, BorderStrong),
                                        colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                                        modifier = Modifier.height(48.dp)
                                    ) {
                                        Icon(Icons.Default.PersonAdd, contentDescription = null, modifier = Modifier.size(16.dp))
                                        Spacer(Modifier.size(4.dp))
                                        Text("Save Contact ↗", style = MaterialTheme.typography.labelSmall)
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // ECOSYSTEM TOPOLOGY & OSINT EXPLORER
            item {
                LukuluGlassCard {
                    Text("LUKULU ECOSYSTEM TOPOLOGY", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = "Tap any node to inspect verified identifiers, workflows, and cross-domain anchors.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = InkMuted
                    )
                    Spacer(Modifier.height(12.dp))

                    LabelReferenceData.ecosystemNodes.forEach { node ->
                        val selected = node.id == selectedNodeId
                        Surface(
                            color = if (selected) NeonLime.copy(alpha = 0.12f) else CardSurfaceHigh,
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, if (selected) NeonLime else BorderLine),
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(bottom = 8.dp)
                                .clickable { selectedNodeId = node.id }
                        ) {
                            Column(modifier = Modifier.padding(12.dp)) {
                                Text(node.tier, style = MaterialTheme.typography.labelSmall, color = SuccessGreen)
                                Text(node.title, style = MaterialTheme.typography.titleMedium, color = InkPrimary)
                                Text(node.subtitle, style = MaterialTheme.typography.labelSmall, color = InkMuted)
                            }
                        }
                    }

                    Spacer(Modifier.height(8.dp))
                    Surface(
                        color = CardSurfaceHigh,
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, BorderStrong),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text("SELECTED DOSSIER", style = MaterialTheme.typography.labelSmall, color = NeonLime)
                            Text(selectedNode.title, style = MaterialTheme.typography.titleLarge, color = InkPrimary)
                            Text(selectedNode.role, style = MaterialTheme.typography.bodyMedium, color = InkPrimary)
                            selectedNode.signals.forEach { sig ->
                                Text("• $sig", style = MaterialTheme.typography.bodyMedium, color = InkMuted)
                            }
                            Text("Anchors: ${selectedNode.anchors}", style = MaterialTheme.typography.labelSmall, color = LabelGold)
                        }
                    }
                }
            }
        }
    }
}
