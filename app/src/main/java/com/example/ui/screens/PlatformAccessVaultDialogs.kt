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
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AutoFixHigh
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.LockOpen
import androidx.compose.material.icons.filled.UploadFile
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.R
import com.example.data.VaultAuditLogEntity
import com.example.data.VaultCategoryEntity
import com.example.data.VaultConstants
import com.example.data.VaultPlatformEntity
import com.example.security.VaultCryptoManager
import com.example.ui.components.PlatformStrengthPill
import com.example.ui.components.SelectablePill
import com.example.ui.components.StatusPill
import com.example.ui.components.VaultPlatformBadge
import com.example.ui.components.lukuluTextFieldColors
import com.example.ui.theme.BorderLine
import com.example.ui.theme.BorderStrong
import com.example.ui.theme.CardSurfaceHigh
import com.example.ui.theme.DangerCoral
import com.example.ui.theme.GlassSurface
import com.example.ui.theme.InkMuted
import com.example.ui.theme.InkPrimary
import com.example.ui.theme.LabelGold
import com.example.ui.theme.NeonLime
import com.example.ui.theme.SuccessGreen
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun VaultUnlockSetupDialog(
    hasExistingPasscode: Boolean,
    forceChangePasscode: Boolean,
    lockoutSeconds: Int,
    userEmail: String,
    onDismiss: () -> Unit,
    onUnlockWithPasscode: (String, (Boolean, String?) -> Unit) -> Unit,
    onSetupOrChangePasscode: (newPasscode: String, existingPasscode: String?, (Boolean, String?) -> Unit) -> Unit,
    onUnlockWithGoogleSession: () -> Unit
) {
    val isSetupOrChange = !hasExistingPasscode || forceChangePasscode
    var currentPasscode by remember { mutableStateOf("") }
    var passcode by remember { mutableStateOf("") }
    var confirmPasscode by remember { mutableStateOf("") }
    var showChars by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            color = GlassSurface,
            shape = RoundedCornerShape(22.dp),
            border = BorderStroke(1.dp, BorderStrong),
            modifier = Modifier
                .padding(horizontal = 16.dp, vertical = 24.dp)
                .widthIn(max = 560.dp)
                .fillMaxWidth()
        ) {
            Column(
                modifier = Modifier
                    .padding(20.dp)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Lock,
                            contentDescription = null,
                            tint = NeonLime
                        )
                        Text(
                            text = when {
                                !hasExistingPasscode -> "Set Vault Master Passcode"
                                forceChangePasscode -> "Change Master Passcode"
                                else -> "Unlock Access Vault"
                            },
                            style = MaterialTheme.typography.titleLarge,
                            color = InkPrimary
                        )
                    }
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = InkMuted)
                    }
                }

                Text(
                    text = if (isSetupOrChange) {
                        "Protects credential reveal, password copying, and encrypted exports with PBKDF2-HMAC-SHA256."
                    } else {
                        "Enter your Master Passcode or confirm your active Google owner session (${userEmail.ifBlank { "Lukulu Owner" }})."
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = InkMuted
                )

                if (forceChangePasscode && hasExistingPasscode) {
                    OutlinedTextField(
                        value = currentPasscode,
                        onValueChange = { currentPasscode = it; errorMsg = null },
                        label = { Text("Current Master Passcode") },
                        singleLine = true,
                        visualTransformation = if (showChars) VisualTransformation.None else PasswordVisualTransformation(),
                        colors = lukuluTextFieldColors(),
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                OutlinedTextField(
                    value = passcode,
                    onValueChange = { passcode = it; errorMsg = null },
                    label = { Text(if (isSetupOrChange) "New Master Passcode (min 6 chars)" else "Master Passcode") },
                    singleLine = true,
                    visualTransformation = if (showChars) VisualTransformation.None else PasswordVisualTransformation(),
                    trailingIcon = {
                        IconButton(onClick = { showChars = !showChars }) {
                            Icon(
                                imageVector = if (showChars) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                                contentDescription = stringResource(R.string.cd_vault_password_visibility),
                                tint = InkMuted
                            )
                        }
                    },
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("vault_passcode_input")
                )

                if (isSetupOrChange) {
                    OutlinedTextField(
                        value = confirmPasscode,
                        onValueChange = { confirmPasscode = it; errorMsg = null },
                        label = { Text("Confirm Master Passcode") },
                        singleLine = true,
                        visualTransformation = if (showChars) VisualTransformation.None else PasswordVisualTransformation(),
                        colors = lukuluTextFieldColors(),
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                if (lockoutSeconds > 0) {
                    Text(
                        text = "Too many failed attempts. Retry in ${lockoutSeconds}s",
                        style = MaterialTheme.typography.labelMedium,
                        color = DangerCoral
                    )
                } else if (!errorMsg.isNullOrBlank()) {
                    Text(
                        text = errorMsg.orEmpty(),
                        style = MaterialTheme.typography.labelMedium,
                        color = DangerCoral
                    )
                }

                Button(
                    onClick = {
                        if (isSetupOrChange) {
                            if (passcode != confirmPasscode) {
                                errorMsg = "Passcodes do not match"
                                return@Button
                            }
                            onSetupOrChangePasscode(
                                passcode,
                                if (forceChangePasscode && hasExistingPasscode) currentPasscode else null
                            ) { ok, err ->
                                if (ok) onDismiss() else errorMsg = err
                            }
                        } else {
                            onUnlockWithPasscode(passcode) { ok, err ->
                                if (ok) onDismiss() else errorMsg = err
                            }
                        }
                    },
                    enabled = lockoutSeconds == 0 && passcode.isNotBlank(),
                    colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp)
                        .testTag("vault_unlock_submit_button")
                ) {
                    Icon(Icons.Default.LockOpen, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(6.dp))
                    Text(
                        text = if (isSetupOrChange) "Save Passcode & Unlock" else "Unlock Vault",
                        style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold)
                    )
                }

                if (!isSetupOrChange && userEmail.isNotBlank()) {
                    OutlinedButton(
                        onClick = {
                            onUnlockWithGoogleSession()
                            onDismiss()
                        },
                        border = BorderStroke(1.dp, LabelGold.copy(alpha = 0.5f)),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = LabelGold),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp)
                            .testTag("vault_unlock_google_button")
                    ) {
                        Text("Unlock via Google Owner Session", style = MaterialTheme.typography.labelLarge)
                    }
                }
            }
        }
    }
}

@Composable
fun AddEditPlatformDialog(
    initialPlatform: VaultPlatformEntity?,
    prefillCloneFrom: VaultPlatformEntity? = null,
    categories: List<VaultCategoryEntity>,
    onDismiss: () -> Unit,
    onGeneratePassword: () -> String,
    onEvaluateStrength: (String) -> String,
    onSave: (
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
    ) -> Unit
) {
    val seed = initialPlatform ?: prefillCloneFrom
    var name by remember { mutableStateOf(seed?.platformName.orEmpty()) }
    var url by remember { mutableStateOf(seed?.websiteUrl.orEmpty()) }
    var category by remember {
        mutableStateOf(
            seed?.categoryName?.takeIf { it.isNotBlank() }
                ?: categories.firstOrNull()?.name
                ?: VaultConstants.CAT_OTHER_SERVICES
        )
    }
    var accountLabel by remember {
        mutableStateOf(
            when {
                initialPlatform != null -> initialPlatform.accountLabel
                prefillCloneFrom != null -> "Secondary Account"
                else -> "Primary Account"
            }
        )
    }
    var username by remember { mutableStateOf(if (initialPlatform != null) initialPlatform.username else "") }
    var email by remember { mutableStateOf(if (initialPlatform != null) initialPlatform.email else "") }
    var password by remember { mutableStateOf("") }
    var showPassword by remember { mutableStateOf(false) }
    var mfaEnabled by remember { mutableStateOf(seed?.mfaEnabled ?: false) }
    var isFavorite by remember { mutableStateOf(seed?.isFavorite ?: false) }
    var description by remember { mutableStateOf(seed?.description.orEmpty()) }
    var notes by remember { mutableStateOf(if (initialPlatform != null) initialPlatform.notes else "") }
    var accountRef by remember { mutableStateOf(if (initialPlatform != null) initialPlatform.accountRef else "") }
    var categoryMenuOpen by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    val hasExistingPwd = initialPlatform?.encryptedPassword?.isNotBlank() == true
    val previewStrength = remember(password) { onEvaluateStrength(password) }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            color = GlassSurface,
            shape = RoundedCornerShape(22.dp),
            border = BorderStroke(1.dp, BorderStrong),
            modifier = Modifier
                .padding(horizontal = 16.dp, vertical = 24.dp)
                .widthIn(max = 560.dp)
                .fillMaxWidth()
        ) {
            Column(
                modifier = Modifier
                    .padding(20.dp)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = when {
                            initialPlatform != null -> "Edit Platform Account"
                            prefillCloneFrom != null -> "Add Account: ${prefillCloneFrom.platformName}"
                            else -> "Add New Platform"
                        },
                        style = MaterialTheme.typography.titleLarge,
                        color = InkPrimary
                    )
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = InkMuted)
                    }
                }

                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it; errorMsg = null },
                    label = { Text("Platform Name * (e.g. Promoly)") },
                    singleLine = true,
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("vault_form_name_input")
                )

                OutlinedTextField(
                    value = url,
                    onValueChange = { url = it; errorMsg = null },
                    label = { Text("Website URL * (https://promoly.com)") },
                    singleLine = true,
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("vault_form_url_input")
                )

                Box {
                    Surface(
                        color = CardSurfaceHigh,
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, BorderStrong),
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { categoryMenuOpen = true }
                            .testTag("vault_form_category_picker")
                    ) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Text("CATEGORY", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                            Text(category, style = MaterialTheme.typography.bodyLarge, color = NeonLime)
                        }
                    }
                    DropdownMenu(
                        expanded = categoryMenuOpen,
                        onDismissRequest = { categoryMenuOpen = false },
                        modifier = Modifier.background(GlassSurface)
                    ) {
                        categories.forEach { cat ->
                            DropdownMenuItem(
                                text = { Text(cat.name, color = InkPrimary) },
                                onClick = {
                                    category = cat.name
                                    categoryMenuOpen = false
                                }
                            )
                        }
                    }
                }

                OutlinedTextField(
                    value = accountLabel,
                    onValueChange = { accountLabel = it },
                    label = { Text("Account Name / Profile (e.g. Lukulu Admin)") },
                    singleLine = true,
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("vault_form_account_label_input")
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedTextField(
                        value = username,
                        onValueChange = { username = it },
                        label = { Text("Login Username") },
                        singleLine = true,
                        colors = lukuluTextFieldColors(),
                        modifier = Modifier
                            .weight(1f)
                            .testTag("vault_form_username_input")
                    )
                    OutlinedTextField(
                        value = accountRef,
                        onValueChange = { accountRef = it },
                        label = { Text("Account Ref") },
                        singleLine = true,
                        colors = lukuluTextFieldColors(),
                        modifier = Modifier.weight(1f)
                    )
                }

                OutlinedTextField(
                    value = email,
                    onValueChange = { email = it },
                    label = { Text("Registered Login Email") },
                    singleLine = true,
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("vault_form_email_input")
                )

                OutlinedTextField(
                    value = password,
                    onValueChange = { password = it },
                    label = {
                        Text(
                            if (hasExistingPwd) "Password (leave blank to keep saved)" else "Password (AES-256 Encrypted)"
                        )
                    },
                    singleLine = true,
                    visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
                    trailingIcon = {
                        IconButton(onClick = { showPassword = !showPassword }) {
                            Icon(
                                imageVector = if (showPassword) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                                contentDescription = stringResource(R.string.cd_vault_password_visibility),
                                tint = InkMuted
                            )
                        }
                    },
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("vault_form_password_input")
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    if (password.isNotEmpty()) {
                        PlatformStrengthPill(strength = previewStrength, hasSavedPassword = true)
                    } else if (initialPlatform != null && hasExistingPwd) {
                        PlatformStrengthPill(
                            strength = initialPlatform.passwordStrength,
                            hasSavedPassword = true
                        )
                    } else {
                        Text("Stored encrypted via Android Keystore", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                    }

                    OutlinedButton(
                        onClick = {
                            password = onGeneratePassword()
                            showPassword = true
                        },
                        border = BorderStroke(1.dp, NeonLime.copy(alpha = 0.5f)),
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                        modifier = Modifier
                            .height(48.dp)
                            .testTag("vault_generate_password_button")
                    ) {
                        Icon(Icons.Default.AutoFixHigh, contentDescription = null, tint = NeonLime, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(4.dp))
                        Text("Generate", style = MaterialTheme.typography.labelSmall, color = NeonLime)
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("MFA Enabled on Account", style = MaterialTheme.typography.bodyMedium, color = InkPrimary)
                    Switch(
                        checked = mfaEnabled,
                        onCheckedChange = { mfaEnabled = it },
                        colors = SwitchDefaults.colors(checkedThumbColor = Color.Black, checkedTrackColor = NeonLime)
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Pin to Favorites", style = MaterialTheme.typography.bodyMedium, color = InkPrimary)
                    Switch(
                        checked = isFavorite,
                        onCheckedChange = { isFavorite = it },
                        colors = SwitchDefaults.colors(checkedThumbColor = Color.Black, checkedTrackColor = LabelGold)
                    )
                }

                OutlinedTextField(
                    value = description,
                    onValueChange = { description = it },
                    label = { Text("Description") },
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier.fillMaxWidth()
                )

                OutlinedTextField(
                    value = notes,
                    onValueChange = { notes = it },
                    label = { Text("Internal Label Notes") },
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier.fillMaxWidth()
                )

                if (!errorMsg.isNullOrBlank()) {
                    Text(errorMsg.orEmpty(), style = MaterialTheme.typography.labelMedium, color = DangerCoral)
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.End
                ) {
                    OutlinedButton(
                        onClick = onDismiss,
                        modifier = Modifier.height(48.dp)
                    ) {
                        Text("Cancel", color = InkPrimary)
                    }
                    Spacer(Modifier.size(8.dp))
                    Button(
                        onClick = {
                            onSave(
                                initialPlatform?.id,
                                name,
                                url,
                                category,
                                accountLabel,
                                username,
                                email,
                                password,
                                hasExistingPwd,
                                mfaEnabled,
                                description,
                                notes,
                                accountRef,
                                isFavorite
                            ) { err -> errorMsg = err }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                        modifier = Modifier
                            .height(48.dp)
                            .testTag("vault_form_save_button")
                    ) {
                        Text("Save Platform", style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold))
                    }
                }
            }
        }
    }
}

@Composable
fun PlatformDetailsDialog(
    platform: VaultPlatformEntity,
    vaultUnlocked: Boolean,
    canEdit: Boolean,
    canDelete: Boolean,
    canRevealSecrets: Boolean,
    platformLogs: List<VaultAuditLogEntity>,
    onDismiss: () -> Unit,
    onOpenWebsite: () -> Unit,
    onCopyUsername: () -> Unit,
    onCopyEmail: () -> Unit,
    onCopyPassword: () -> Unit,
    onDecryptPassword: () -> String?,
    onRequestUnlock: () -> Unit,
    onEdit: () -> Unit,
    onAddAnotherAccount: () -> Unit,
    onDelete: () -> Unit
) {
    var revealedPassword by remember(platform.id, vaultUnlocked) { mutableStateOf<String?>(null) }
    var confirmDelete by remember { mutableStateOf(false) }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            color = GlassSurface,
            shape = RoundedCornerShape(22.dp),
            border = BorderStroke(1.dp, BorderStrong),
            modifier = Modifier
                .padding(horizontal = 16.dp, vertical = 24.dp)
                .widthIn(max = 560.dp)
                .fillMaxWidth()
        ) {
            Column(
                modifier = Modifier
                    .padding(20.dp)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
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
                        Column {
                            Text(platform.platformName, style = MaterialTheme.typography.titleLarge, color = InkPrimary)
                            Text("${platform.accountLabel} • ${platform.categoryName}", style = MaterialTheme.typography.labelSmall, color = NeonLime)
                        }
                    }
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = InkMuted)
                    }
                }

                Text(platform.websiteUrl, style = MaterialTheme.typography.bodySmall, color = LabelGold)
                if (platform.description.isNotBlank()) {
                    Text(platform.description, style = MaterialTheme.typography.bodyMedium, color = InkPrimary)
                }

                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    PlatformStrengthPill(platform.passwordStrength, platform.encryptedPassword.isNotBlank())
                    if (platform.mfaEnabled) {
                        StatusPill("MFA Enabled", accentColor = SuccessGreen, backgroundColor = SuccessGreen.copy(alpha = 0.14f))
                    }
                    if (platform.lastAccessedIso.isNotBlank()) {
                        StatusPill("Used ${platform.lastAccessedIso}", accentColor = InkMuted, backgroundColor = CardSurfaceHigh)
                    }
                }

                Button(
                    onClick = onOpenWebsite,
                    colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp)
                        .testTag("vault_detail_open_website_button")
                ) {
                    Icon(Icons.AutoMirrored.Filled.OpenInNew, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(6.dp))
                    Text("Open Website in Secure Browser", style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold))
                }

                CredentialDetailRow(
                    label = "USERNAME",
                    value = platform.username.ifBlank { "Not set" },
                    actionEnabled = platform.username.isNotBlank(),
                    onCopy = onCopyUsername
                )

                val displayEmail = when {
                    platform.email.isBlank() -> "Not set"
                    vaultUnlocked -> platform.email
                    else -> VaultCryptoManager.maskEmail(platform.email)
                }
                CredentialDetailRow(
                    label = "LOGIN EMAIL",
                    value = displayEmail,
                    actionEnabled = platform.email.isNotBlank(),
                    onCopy = onCopyEmail
                )

                Surface(
                    color = CardSurfaceHigh,
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, BorderLine),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("PASSWORD", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                                Text(
                                    text = when {
                                        platform.encryptedPassword.isBlank() -> "No password saved"
                                        revealedPassword != null -> revealedPassword.orEmpty()
                                        else -> VaultCryptoManager.maskSecret()
                                    },
                                    style = MaterialTheme.typography.bodyLarge.copy(fontWeight = FontWeight.SemiBold),
                                    color = if (revealedPassword != null) NeonLime else InkPrimary
                                )
                            }
                            if (platform.encryptedPassword.isNotBlank()) {
                                Row {
                                    IconButton(
                                        onClick = {
                                            if (!canRevealSecrets) {
                                                onRequestUnlock()
                                            } else if (revealedPassword != null) {
                                                revealedPassword = null
                                            } else {
                                                revealedPassword = onDecryptPassword()
                                            }
                                        },
                                        modifier = Modifier.testTag("vault_detail_reveal_password_button")
                                    ) {
                                        Icon(
                                            imageVector = if (revealedPassword != null) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                                            contentDescription = stringResource(R.string.cd_vault_password_visibility),
                                            tint = if (canRevealSecrets) NeonLime else LabelGold
                                        )
                                    }
                                    IconButton(
                                        onClick = {
                                            if (canRevealSecrets) onCopyPassword() else onRequestUnlock()
                                        },
                                        modifier = Modifier.testTag("vault_detail_copy_password_button")
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.ContentCopy,
                                            contentDescription = "Copy password",
                                            tint = if (canRevealSecrets) NeonLime else LabelGold
                                        )
                                    }
                                }
                            }
                        }
                        if (platform.encryptedPassword.isNotBlank() && !vaultUnlocked) {
                            Text(
                                text = "Vault locked — unlock to reveal or copy (30s auto-clear clipboard)",
                                style = MaterialTheme.typography.labelSmall,
                                color = LabelGold
                            )
                        }
                    }
                }

                if (platform.accountRef.isNotBlank() || platform.notes.isNotBlank()) {
                    Surface(
                        color = CardSurfaceHigh,
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, BorderLine),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            if (platform.accountRef.isNotBlank()) {
                                Text("Ref: ${platform.accountRef}", style = MaterialTheme.typography.labelSmall, color = LabelGold)
                            }
                            if (platform.notes.isNotBlank()) {
                                Text(platform.notes, style = MaterialTheme.typography.bodySmall, color = InkMuted)
                            }
                        }
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    if (canEdit) {
                        OutlinedButton(
                            onClick = onEdit,
                            border = BorderStroke(1.dp, BorderStrong),
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp)
                                .testTag("vault_detail_edit_button")
                        ) {
                            Icon(Icons.Default.Edit, contentDescription = null, tint = InkPrimary, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("Edit", color = InkPrimary)
                        }
                        OutlinedButton(
                            onClick = onAddAnotherAccount,
                            border = BorderStroke(1.dp, NeonLime.copy(alpha = 0.45f)),
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp)
                                .testTag("vault_detail_add_account_button")
                        ) {
                            Icon(Icons.Default.Add, contentDescription = null, tint = NeonLime, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("+ Account", color = NeonLime)
                        }
                    }
                    if (canDelete) {
                        OutlinedButton(
                            onClick = {
                                if (confirmDelete) onDelete() else confirmDelete = true
                            },
                            border = BorderStroke(1.dp, DangerCoral.copy(alpha = 0.6f)),
                            modifier = Modifier
                                .height(48.dp)
                                .testTag("vault_detail_delete_button")
                        ) {
                            Icon(Icons.Default.DeleteOutline, contentDescription = "Delete platform", tint = DangerCoral, modifier = Modifier.size(16.dp))
                            if (confirmDelete) {
                                Spacer(Modifier.size(4.dp))
                                Text("Confirm", color = DangerCoral)
                            }
                        }
                    }
                }

                if (platformLogs.isNotEmpty()) {
                    HorizontalDivider(color = BorderLine)
                    Text("RECENT ACCESS HISTORY", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                    val fmt = remember { SimpleDateFormat("MMM dd HH:mm", Locale.getDefault()) }
                    platformLogs.take(5).forEach { log ->
                        Text(
                            text = "${fmt.format(Date(log.timestampEpochMs))} • ${log.actionType}: ${log.detail}",
                            style = MaterialTheme.typography.labelSmall,
                            color = InkMuted,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun CredentialDetailRow(
    label: String,
    value: String,
    actionEnabled: Boolean,
    onCopy: () -> Unit
) {
    Surface(
        color = CardSurfaceHigh,
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(1.dp, BorderLine),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(label, style = MaterialTheme.typography.labelSmall, color = InkMuted)
                Text(value, style = MaterialTheme.typography.bodyMedium, color = InkPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            if (actionEnabled) {
                IconButton(onClick = onCopy) {
                    Icon(Icons.Default.ContentCopy, contentDescription = "Copy $label", tint = NeonLime, modifier = Modifier.size(18.dp))
                }
            }
        }
    }
}

@Composable
fun AddCustomCategoryDialog(
    onDismiss: () -> Unit,
    onCreate: (name: String, description: String, onError: (String) -> Unit) -> Unit
) {
    var name by remember { mutableStateOf("") }
    var desc by remember { mutableStateOf("") }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            color = GlassSurface,
            shape = RoundedCornerShape(22.dp),
            border = BorderStroke(1.dp, BorderStrong),
            modifier = Modifier
                .padding(horizontal = 16.dp, vertical = 24.dp)
                .widthIn(max = 560.dp)
                .fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Add Custom Category", style = MaterialTheme.typography.titleLarge, color = InkPrimary)
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it; errorMsg = null },
                    label = { Text("Category Name *") },
                    singleLine = true,
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("vault_custom_category_name_input")
                )
                OutlinedTextField(
                    value = desc,
                    onValueChange = { desc = it },
                    label = { Text("Description") },
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier.fillMaxWidth()
                )
                if (!errorMsg.isNullOrBlank()) {
                    Text(errorMsg.orEmpty(), style = MaterialTheme.typography.labelMedium, color = DangerCoral)
                }
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                    OutlinedButton(onClick = onDismiss, modifier = Modifier.height(48.dp)) { Text("Cancel", color = InkPrimary) }
                    Spacer(Modifier.size(8.dp))
                    Button(
                        onClick = { onCreate(name, desc) { err -> errorMsg = err } },
                        colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                        modifier = Modifier
                            .height(48.dp)
                            .testTag("vault_custom_category_save_button")
                    ) { Text("Create") }
                }
            }
        }
    }
}

@Composable
fun VaultSecuritySettingsDialog(
    activeRole: String,
    autoLockMinutes: Int,
    vaultUnlocked: Boolean,
    onDismiss: () -> Unit,
    onChangeRole: (String) -> Unit,
    onChangeAutoLockMinutes: (Int) -> Unit,
    onOpenChangePasscode: () -> Unit,
    onExportBackup: (passphrase: String, includeCredentials: Boolean) -> Unit,
    onRequestImportFile: (passphrase: String) -> Unit
) {
    var backupPassphrase by remember { mutableStateOf("") }
    var includeCredentials by remember { mutableStateOf(true) }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            color = GlassSurface,
            shape = RoundedCornerShape(22.dp),
            border = BorderStroke(1.dp, BorderStrong),
            modifier = Modifier
                .padding(horizontal = 16.dp, vertical = 24.dp)
                .widthIn(max = 560.dp)
                .fillMaxWidth()
        ) {
            Column(
                modifier = Modifier
                    .padding(20.dp)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Vault Security & Backup", style = MaterialTheme.typography.titleLarge, color = InkPrimary)
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = InkMuted)
                    }
                }

                Text("ACCESS ROLE (RBAC)", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                    VaultConstants.roles.forEach { role ->
                        SelectablePill(
                            label = role,
                            selected = activeRole == role,
                            onClick = { onChangeRole(role) },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                Text("AUTO-LOCK INACTIVITY TIMER", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                    listOf(1, 2, 5, 10).forEach { mins ->
                        SelectablePill(
                            label = "${mins}m",
                            selected = autoLockMinutes == mins,
                            onClick = { onChangeAutoLockMinutes(mins) },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                OutlinedButton(
                    onClick = {
                        onDismiss()
                        onOpenChangePasscode()
                    },
                    border = BorderStroke(1.dp, BorderStrong),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp)
                ) {
                    Text("Configure / Change Master Passcode", color = InkPrimary)
                }

                HorizontalDivider(color = BorderLine)
                Text("ENCRYPTED BACKUP & RECOVERY (.LVAULT)", style = MaterialTheme.typography.labelSmall, color = LabelGold)
                OutlinedTextField(
                    value = backupPassphrase,
                    onValueChange = { backupPassphrase = it },
                    label = { Text("Backup Passphrase (min 8 chars)") },
                    singleLine = true,
                    visualTransformation = PasswordVisualTransformation(),
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier.fillMaxWidth()
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Include encrypted passwords", style = MaterialTheme.typography.bodySmall, color = InkPrimary)
                    Switch(
                        checked = includeCredentials && vaultUnlocked,
                        onCheckedChange = { includeCredentials = it },
                        enabled = vaultUnlocked,
                        colors = SwitchDefaults.colors(checkedThumbColor = Color.Black, checkedTrackColor = NeonLime)
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    Button(
                        onClick = { onExportBackup(backupPassphrase, includeCredentials && vaultUnlocked) },
                        enabled = backupPassphrase.length >= 8 && activeRole == "Admin",
                        colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                        modifier = Modifier
                            .weight(1f)
                            .height(48.dp)
                    ) {
                        Icon(Icons.Default.Download, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(4.dp))
                        Text("Export", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold))
                    }
                    OutlinedButton(
                        onClick = { onRequestImportFile(backupPassphrase) },
                        enabled = backupPassphrase.length >= 8 && activeRole != "Viewer",
                        border = BorderStroke(1.dp, BorderStrong),
                        modifier = Modifier
                            .weight(1f)
                            .height(48.dp)
                    ) {
                        Icon(Icons.Default.UploadFile, contentDescription = null, tint = LabelGold, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(4.dp))
                        Text("Restore", style = MaterialTheme.typography.labelSmall, color = InkPrimary)
                    }
                }
            }
        }
    }
}
