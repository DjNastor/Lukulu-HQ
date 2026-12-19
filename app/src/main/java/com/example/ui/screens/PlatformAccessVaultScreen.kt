package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.automirrored.filled.ViewList
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.CreateNewFolder
import androidx.compose.material.icons.filled.GridView
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Key
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.LockOpen
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.StarBorder
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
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
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.VaultAuditLogEntity
import com.example.data.VaultCategoryEntity
import com.example.data.VaultPlatformEntity
import com.example.security.VaultCryptoManager
import com.example.ui.VaultFilterMode
import com.example.ui.VaultMetrics
import com.example.ui.components.LukuluGlassCard
import com.example.ui.components.PlatformStrengthPill
import com.example.ui.components.SelectablePill
import com.example.ui.components.StatusPill
import com.example.ui.components.VaultPlatformBadge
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
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun PlatformAccessVaultScreen(
    metrics: VaultMetrics,
    categories: List<VaultCategoryEntity>,
    platforms: List<VaultPlatformEntity>,
    auditLogs: List<VaultAuditLogEntity>,
    searchQuery: String,
    selectedCategory: String,
    filterMode: VaultFilterMode,
    isCardView: Boolean,
    vaultUnlocked: Boolean,
    hasMasterPasscode: Boolean,
    activeRole: String,
    autoLockMinutes: Int,
    autoLockRemainingSeconds: Int,
    clipboardClearRemainingSeconds: Int,
    lockoutSeconds: Int,
    userEmail: String,
    onSearchChange: (String) -> Unit,
    onSelectCategory: (String) -> Unit,
    onSelectFilterMode: (VaultFilterMode) -> Unit,
    onToggleViewMode: () -> Unit,
    onLockVault: () -> Unit,
    onUnlockWithPasscode: (String, (Boolean, String?) -> Unit) -> Unit,
    onSetupOrChangePasscode: (String, String?, (Boolean, String?) -> Unit) -> Unit,
    onUnlockWithGoogleSession: () -> Unit,
    onSetRole: (String) -> Unit,
    onSetAutoLockMinutes: (Int) -> Unit,
    onOpenWebsite: (VaultPlatformEntity) -> Unit,
    onCopyUsername: (VaultPlatformEntity) -> Unit,
    onCopyEmail: (VaultPlatformEntity) -> Unit,
    onCopyPassword: (VaultPlatformEntity) -> Unit,
    onDecryptPassword: (VaultPlatformEntity) -> String?,
    onRecordDetailsViewed: (VaultPlatformEntity) -> Unit,
    onToggleFavorite: (VaultPlatformEntity) -> Unit,
    onSavePlatform: (
        existingId: String?,
        name: String,
        url: String,
        category: String,
        accountLabel: String,
        username: String,
        email: String,
        plainPassword: String,
        keepExistingWhenBlank: Boolean,
        mfaEnabled: Boolean,
        description: String,
        notes: String,
        accountRef: String,
        isFavorite: Boolean,
        onError: (String) -> Unit
    ) -> Boolean,
    onDeletePlatform: (VaultPlatformEntity) -> Unit,
    onCreateCustomCategory: (name: String, desc: String, onError: (String) -> Unit) -> Unit,
    onGeneratePassword: () -> String,
    onEvaluateStrength: (String) -> String,
    onExportEncryptedBackup: (passphrase: String, includeCreds: Boolean) -> Unit,
    onRequestImportBackupFile: (passphrase: String) -> Unit
) {
    val canEdit = activeRole == "Admin" || activeRole == "Operator"
    val canAdmin = activeRole == "Admin"
    val canReveal = canEdit && vaultUnlocked

    var showUnlockDialog by remember { mutableStateOf(false) }
    var forceChangePasscode by remember { mutableStateOf(false) }
    var showSecurityDialog by remember { mutableStateOf(false) }
    var showAddCategoryDialog by remember { mutableStateOf(false) }
    var showAddEditDialog by remember { mutableStateOf(false) }
    var editingTarget by remember { mutableStateOf<VaultPlatformEntity?>(null) }
    var cloneSource by remember { mutableStateOf<VaultPlatformEntity?>(null) }
    var inspectingPlatform by remember { mutableStateOf<VaultPlatformEntity?>(null) }
    var showAuditHistoryTab by remember { mutableStateOf(false) }

    LocalContext.current

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBg),
        contentAlignment = Alignment.TopCenter
    ) {
        LazyColumn(
            modifier = Modifier
                .widthIn(max = 960.dp)
                .fillMaxSize()
                .testTag("vault_platform_list"),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 92.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // SECURITY BANNER & VAULT CONTROLS
            item {
                LukuluGlassCard(
                    containerColor = HeroOliveSurface,
                    borderColor = if (vaultUnlocked) SuccessGreen.copy(alpha = 0.45f) else LabelGold.copy(alpha = 0.4f)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("PLATFORM ACCESS VAULT", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                            val lockLabel = if (vaultUnlocked) {
                                val mm = autoLockRemainingSeconds / 60
                                val ss = autoLockRemainingSeconds % 60
                                "UNLOCKED • Auto-lock ${mm}:%02d • Role: $activeRole".format(ss)
                            } else {
                                "LOCKED • Credentials encrypted (AES-256) • Role: $activeRole"
                            }
                            Text(
                                text = lockLabel,
                                style = MaterialTheme.typography.labelSmall,
                                color = if (vaultUnlocked) SuccessGreen else LabelGold
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            IconButton(
                                onClick = { showSecurityDialog = true },
                                modifier = Modifier.testTag("vault_security_settings_button")
                            ) {
                                Icon(Icons.Default.Security, contentDescription = "Vault security and backup", tint = LabelGold)
                            }
                            Button(
                                onClick = {
                                    if (vaultUnlocked) onLockVault()
                                    else {
                                        forceChangePasscode = false
                                        showUnlockDialog = true
                                    }
                                },
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = if (vaultUnlocked) CardSurfaceHigh else NeonLime,
                                    contentColor = if (vaultUnlocked) InkPrimary else Color.Black
                                ),
                                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
                                modifier = Modifier
                                    .height(48.dp)
                                    .testTag("vault_lock_toggle_button")
                            ) {
                                Icon(
                                    imageVector = if (vaultUnlocked) Icons.Default.Lock else Icons.Default.LockOpen,
                                    contentDescription = stringResource(R.string.cd_vault_lock),
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(Modifier.size(4.dp))
                                Text(if (vaultUnlocked) "Lock" else "Unlock", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold))
                            }
                        }
                    }

                    if (clipboardClearRemainingSeconds > 0) {
                        Spacer(Modifier.height(8.dp))
                        Surface(
                            color = NeonLime.copy(alpha = 0.14f),
                            shape = RoundedCornerShape(10.dp),
                            border = BorderStroke(1.dp, NeonLime.copy(alpha = 0.4f)),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = "Sensitive password in clipboard • Auto-clearing in ${clipboardClearRemainingSeconds}s",
                                style = MaterialTheme.typography.labelSmall,
                                color = NeonLime,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                            )
                        }
                    }
                }
            }

            // VAULT OVERVIEW KPIS & PASSWORD SECURITY STATUS
            item {
                LukuluGlassCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        VaultMetricTile("PLATFORMS", "${metrics.totalPlatforms}", NeonLime, Modifier.weight(1f))
                        VaultMetricTile("LOGINS", "${metrics.savedLoginsCount}", SuccessGreen, Modifier.weight(1f))
                        VaultMetricTile("FAVORITES", "${metrics.favoritesCount}", LabelGold, Modifier.weight(1f))
                        VaultMetricTile("RECENT", "${metrics.recentlyAccessedCount}", InkPrimary, Modifier.weight(1f))
                    }
                    Spacer(Modifier.height(10.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        StatusPill("${metrics.categoryCount} Categories", accentColor = InkPrimary, backgroundColor = CardSurfaceHigh)
                        StatusPill("${metrics.strongCount} Strong", accentColor = SuccessGreen, backgroundColor = SuccessGreen.copy(alpha = 0.14f))
                        if (metrics.weakOrModerateCount > 0) {
                            StatusPill("${metrics.weakOrModerateCount} Weak/Mod", accentColor = DangerCoral, backgroundColor = DangerCoral.copy(alpha = 0.14f))
                        }
                        if (metrics.reusedCount > 0) {
                            StatusPill("${metrics.reusedCount} Reused", accentColor = DangerCoral, backgroundColor = DangerCoral.copy(alpha = 0.14f))
                        }
                        StatusPill("${metrics.unsetCount} Unset", accentColor = InkMuted, backgroundColor = CardSurfaceHigh)
                        StatusPill("${metrics.mfaEnabledCount} MFA", accentColor = NeonLime, backgroundColor = NeonLime.copy(alpha = 0.14f))
                    }
                }
            }

            // SEARCH, ACTION BAR & VIEW TOGGLES
            item {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        OutlinedTextField(
                            value = searchQuery,
                            onValueChange = onSearchChange,
                            placeholder = { Text("Search platform, URL, category, username...") },
                            leadingIcon = { Icon(Icons.Default.Search, contentDescription = null, tint = InkMuted) },
                            trailingIcon = {
                                if (searchQuery.isNotEmpty()) {
                                    IconButton(onClick = { onSearchChange("") }) {
                                        Icon(Icons.Default.Close, contentDescription = "Clear search", tint = InkMuted)
                                    }
                                }
                            },
                            singleLine = true,
                            colors = lukuluTextFieldColors(),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier
                                .weight(1f)
                                .testTag("vault_search_input")
                        )
                        IconButton(
                            onClick = onToggleViewMode,
                            modifier = Modifier.testTag("vault_view_mode_toggle")
                        ) {
                            Icon(
                                imageVector = if (isCardView) Icons.AutoMirrored.Filled.ViewList else Icons.Default.GridView,
                                contentDescription = stringResource(R.string.cd_vault_toggle_view),
                                tint = NeonLime
                            )
                        }
                        IconButton(
                            onClick = { showAuditHistoryTab = !showAuditHistoryTab },
                            modifier = Modifier.testTag("vault_audit_tab_toggle")
                        ) {
                            Icon(
                                imageVector = Icons.Default.History,
                                contentDescription = "Toggle vault audit history",
                                tint = if (showAuditHistoryTab) NeonLime else LabelGold
                            )
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        if (canEdit) {
                            Button(
                                onClick = {
                                    editingTarget = null
                                    cloneSource = null
                                    showAddEditDialog = true
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                                modifier = Modifier
                                    .weight(1f)
                                    .height(48.dp)
                                    .testTag("vault_add_platform_button")
                            ) {
                                Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.size(4.dp))
                                Text("Add New Platform", style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold))
                            }
                        }
                        if (canAdmin) {
                            OutlinedButton(
                                onClick = { showAddCategoryDialog = true },
                                border = BorderStroke(1.dp, BorderStrong),
                                modifier = Modifier
                                    .height(48.dp)
                                    .testTag("vault_add_category_button")
                            ) {
                                Icon(Icons.Default.CreateNewFolder, contentDescription = null, tint = LabelGold, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.size(4.dp))
                                Text("+ Category", color = InkPrimary, style = MaterialTheme.typography.labelSmall)
                            }
                        }
                    }

                    // QUICK FILTERS
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        VaultFilterMode.entries.forEach { mode ->
                            SelectablePill(
                                label = mode.label,
                                selected = filterMode == mode && !showAuditHistoryTab,
                                onClick = {
                                    showAuditHistoryTab = false
                                    onSelectFilterMode(mode)
                                }
                            )
                        }
                    }

                    // CATEGORY CHIPS
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        SelectablePill(
                            label = "All Categories",
                            selected = selectedCategory == "All",
                            onClick = { onSelectCategory("All") }
                        )
                        categories.forEach { cat ->
                            SelectablePill(
                                label = cat.name,
                                selected = selectedCategory == cat.name,
                                onClick = { onSelectCategory(cat.name) }
                            )
                        }
                    }
                }
            }

            if (showAuditHistoryTab) {
                item {
                    Text("VAULT ACCESS & AUDIT HISTORY (${auditLogs.size})", style = MaterialTheme.typography.titleMedium, color = LabelGold)
                }
                if (auditLogs.isEmpty()) {
                    item {
                        LukuluGlassCard {
                            Text("No access events logged yet.", style = MaterialTheme.typography.bodyMedium, color = InkMuted)
                        }
                    }
                } else {
                    items(auditLogs, key = { it.id }) { log ->
                        val fmt = remember { SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.getDefault()) }
                        Surface(
                            color = CardSurfaceHigh,
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, BorderLine),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier.padding(12.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("${log.platformName} • ${log.actionType}", style = MaterialTheme.typography.labelLarge, color = InkPrimary)
                                    Text(log.detail, style = MaterialTheme.typography.bodySmall, color = InkMuted)
                                }
                                Text(fmt.format(Date(log.timestampEpochMs)), style = MaterialTheme.typography.labelSmall, color = LabelGold)
                            }
                        }
                    }
                }
            } else if (platforms.isEmpty()) {
                item {
                    LukuluGlassCard {
                        Text("No platforms match your current search or filter.", style = MaterialTheme.typography.titleMedium, color = InkPrimary)
                        Spacer(Modifier.height(4.dp))
                        Text("Clear filters or tap Add New Platform to register a service.", style = MaterialTheme.typography.bodySmall, color = InkMuted)
                    }
                }
            } else {
                items(platforms, key = { it.id }) { platform ->
                    if (isCardView) {
                        VaultPlatformCard(
                            platform = platform,
                            vaultUnlocked = vaultUnlocked,
                            canReveal = canReveal,
                            onOpenWebsite = { onOpenWebsite(platform) },
                            onViewDetails = {
                                onRecordDetailsViewed(platform)
                                inspectingPlatform = platform
                            },
                            onCopyUsername = { onCopyUsername(platform) },
                            onCopyEmail = { onCopyEmail(platform) },
                            onCopyPassword = {
                                if (canReveal) onCopyPassword(platform)
                                else {
                                    forceChangePasscode = false
                                    showUnlockDialog = true
                                }
                            },
                            onToggleFavorite = { onToggleFavorite(platform) }
                        )
                    } else {
                        VaultPlatformListRow(
                            platform = platform,
                            onOpenWebsite = { onOpenWebsite(platform) },
                            onViewDetails = {
                                onRecordDetailsViewed(platform)
                                inspectingPlatform = platform
                            },
                            onToggleFavorite = { onToggleFavorite(platform) }
                        )
                    }
                }
            }
        }
    }

    if (showUnlockDialog) {
        VaultUnlockSetupDialog(
            hasExistingPasscode = hasMasterPasscode,
            forceChangePasscode = forceChangePasscode,
            lockoutSeconds = lockoutSeconds,
            userEmail = userEmail,
            onDismiss = { showUnlockDialog = false; forceChangePasscode = false },
            onUnlockWithPasscode = onUnlockWithPasscode,
            onSetupOrChangePasscode = onSetupOrChangePasscode,
            onUnlockWithGoogleSession = onUnlockWithGoogleSession
        )
    }

    if (showAddEditDialog) {
        AddEditPlatformDialog(
            initialPlatform = editingTarget,
            prefillCloneFrom = cloneSource,
            categories = categories,
            onDismiss = { showAddEditDialog = false; editingTarget = null; cloneSource = null },
            onGeneratePassword = onGeneratePassword,
            onEvaluateStrength = onEvaluateStrength,
            onSave = { existingId, name, url, cat, accLabel, user, email, pwd, keepBlank, mfa, desc, notes, ref, fav, onErr ->
                val saved = onSavePlatform(existingId, name, url, cat, accLabel, user, email, pwd, keepBlank, mfa, desc, notes, ref, fav, onErr)
                if (saved) {
                    showAddEditDialog = false
                    editingTarget = null
                    cloneSource = null
                }
            }
        )
    }

    inspectingPlatform?.let { selected ->
        val latest = platforms.firstOrNull { it.id == selected.id } ?: selected
        val logs = remember(auditLogs, latest.id) { auditLogs.filter { it.platformId == latest.id } }
        PlatformDetailsDialog(
            platform = latest,
            vaultUnlocked = vaultUnlocked,
            canEdit = canEdit,
            canDelete = canAdmin,
            canRevealSecrets = canReveal,
            platformLogs = logs,
            onDismiss = { inspectingPlatform = null },
            onOpenWebsite = { onOpenWebsite(latest) },
            onCopyUsername = { onCopyUsername(latest) },
            onCopyEmail = { onCopyEmail(latest) },
            onCopyPassword = { onCopyPassword(latest) },
            onDecryptPassword = { onDecryptPassword(latest) },
            onRequestUnlock = {
                forceChangePasscode = false
                showUnlockDialog = true
            },
            onEdit = {
                inspectingPlatform = null
                editingTarget = latest
                cloneSource = null
                showAddEditDialog = true
            },
            onAddAnotherAccount = {
                inspectingPlatform = null
                editingTarget = null
                cloneSource = latest
                showAddEditDialog = true
            },
            onDelete = {
                onDeletePlatform(latest)
                inspectingPlatform = null
            }
        )
    }

    if (showAddCategoryDialog) {
        AddCustomCategoryDialog(
            onDismiss = { showAddCategoryDialog = false },
            onCreate = { name, desc, onErr ->
                onCreateCustomCategory(name, desc) { err ->
                    onErr(err)
                }
                if (name.isNotBlank() && categories.none { it.name.equals(name.trim(), ignoreCase = true) }) {
                    showAddCategoryDialog = false
                }
            }
        )
    }

    if (showSecurityDialog) {
        VaultSecuritySettingsDialog(
            activeRole = activeRole,
            autoLockMinutes = autoLockMinutes,
            vaultUnlocked = vaultUnlocked,
            onDismiss = { showSecurityDialog = false },
            onChangeRole = onSetRole,
            onChangeAutoLockMinutes = onSetAutoLockMinutes,
            onOpenChangePasscode = {
                forceChangePasscode = true
                showUnlockDialog = true
            },
            onExportBackup = onExportEncryptedBackup,
            onRequestImportFile = onRequestImportBackupFile
        )
    }
}

@Composable
private fun VaultMetricTile(
    label: String,
    value: String,
    accent: Color,
    modifier: Modifier = Modifier
) {
    Surface(
        color = CardSurfaceHigh,
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(1.dp, BorderLine),
        modifier = modifier
    ) {
        Column(modifier = Modifier.padding(10.dp)) {
            Text(label, style = MaterialTheme.typography.labelSmall, color = InkMuted, maxLines = 1)
            Text(value, style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold), color = accent)
        }
    }
}

@Composable
private fun VaultPlatformCard(
    platform: VaultPlatformEntity,
    vaultUnlocked: Boolean,
    canReveal: Boolean,
    onOpenWebsite: () -> Unit,
    onViewDetails: () -> Unit,
    onCopyUsername: () -> Unit,
    onCopyEmail: () -> Unit,
    onCopyPassword: () -> Unit,
    onToggleFavorite: () -> Unit
) {
    LukuluGlassCard(
        modifier = Modifier
            .testTag("vault_platform_card_${platform.id}")
            .clickable(onClick = onViewDetails)
    ) {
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
                VaultPlatformBadge(platform.platformName, platform.categoryName)
                Column(modifier = Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(
                            text = platform.platformName,
                            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                            color = InkPrimary,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        if (platform.mfaEnabled) {
                            Icon(Icons.Default.VerifiedUser, contentDescription = "MFA Enabled", tint = SuccessGreen, modifier = Modifier.size(14.dp))
                        }
                    }
                    Text(
                        text = "${platform.accountLabel} • ${platform.categoryName}",
                        style = MaterialTheme.typography.labelSmall,
                        color = NeonLime,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = platform.websiteUrl,
                        style = MaterialTheme.typography.labelSmall,
                        color = InkMuted,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
            IconButton(
                onClick = onToggleFavorite,
                modifier = Modifier.testTag("vault_favorite_${platform.id}")
            ) {
                Icon(
                    imageVector = if (platform.isFavorite) Icons.Default.Star else Icons.Default.StarBorder,
                    contentDescription = stringResource(R.string.cd_vault_favorite),
                    tint = if (platform.isFavorite) LabelGold else InkMuted
                )
            }
        }

        Spacer(Modifier.height(8.dp))
        val accountLine = buildString {
            if (platform.username.isNotBlank()) append("@${platform.username}")
            if (platform.email.isNotBlank()) {
                if (isNotEmpty()) append(" • ")
                append(if (vaultUnlocked) platform.email else VaultCryptoManager.maskEmail(platform.email))
            }
            if (isEmpty()) append("No login details added yet")
        }
        Text(text = accountLine, style = MaterialTheme.typography.bodySmall, color = InkPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)

        Spacer(Modifier.height(8.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
            PlatformStrengthPill(platform.passwordStrength, platform.encryptedPassword.isNotBlank())
            if (platform.lastAccessedIso.isNotBlank()) {
                StatusPill("Accessed ${platform.lastAccessedIso}", accentColor = InkMuted, backgroundColor = CardSurfaceHigh)
            }
        }

        Spacer(Modifier.height(10.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Button(
                onClick = onOpenWebsite,
                colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp)
                    .testTag("vault_open_site_${platform.id}")
            ) {
                Icon(Icons.AutoMirrored.Filled.OpenInNew, contentDescription = stringResource(R.string.cd_vault_open_site), modifier = Modifier.size(15.dp))
                Spacer(Modifier.size(4.dp))
                Text("Open Site", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold), maxLines = 1)
            }
            OutlinedButton(
                onClick = onViewDetails,
                border = BorderStroke(1.dp, BorderStrong),
                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                modifier = Modifier
                    .height(48.dp)
                    .testTag("vault_details_${platform.id}")
            ) {
                Text("Details", style = MaterialTheme.typography.labelSmall, color = InkPrimary)
            }
            if (platform.username.isNotBlank()) {
                IconButton(onClick = onCopyUsername) {
                    Icon(Icons.Default.ContentCopy, contentDescription = "Copy username", tint = InkPrimary, modifier = Modifier.size(18.dp))
                }
            } else if (platform.email.isNotBlank()) {
                IconButton(onClick = onCopyEmail) {
                    Icon(Icons.Default.ContentCopy, contentDescription = "Copy email", tint = InkPrimary, modifier = Modifier.size(18.dp))
                }
            }
            if (platform.encryptedPassword.isNotBlank()) {
                IconButton(onClick = onCopyPassword) {
                    Icon(
                        imageVector = Icons.Default.Key,
                        contentDescription = "Copy password",
                        tint = if (canReveal) NeonLime else LabelGold,
                        modifier = Modifier.size(18.dp)
                    )
                }
            }
        }
    }
}

@Composable
private fun VaultPlatformListRow(
    platform: VaultPlatformEntity,
    onOpenWebsite: () -> Unit,
    onViewDetails: () -> Unit,
    onToggleFavorite: () -> Unit
) {
    Surface(
        color = CardSurfaceHigh,
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, BorderLine),
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onViewDetails)
            .testTag("vault_list_row_${platform.id}")
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            VaultPlatformBadge(platform.platformName, platform.categoryName)
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "${platform.platformName} (${platform.accountLabel})",
                    style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.SemiBold),
                    color = InkPrimary,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = "${platform.categoryName} • ${platform.websiteUrl}",
                    style = MaterialTheme.typography.labelSmall,
                    color = InkMuted,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
            IconButton(onClick = onToggleFavorite) {
                Icon(
                    imageVector = if (platform.isFavorite) Icons.Default.Star else Icons.Default.StarBorder,
                    contentDescription = stringResource(R.string.cd_vault_favorite),
                    tint = if (platform.isFavorite) LabelGold else InkMuted
                )
            }
            IconButton(onClick = onOpenWebsite) {
                Icon(
                    imageVector = Icons.AutoMirrored.Filled.OpenInNew,
                    contentDescription = stringResource(R.string.cd_vault_open_site),
                    tint = NeonLime
                )
            }
        }
    }
}
