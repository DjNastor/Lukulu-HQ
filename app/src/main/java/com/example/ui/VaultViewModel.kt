package com.example.ui

import android.content.Context
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.cloud.FirestoreSyncRepository
import com.example.connections.ConnectionIntentHelper
import com.example.data.LukuluRepository
import com.example.data.VaultAuditLogEntity
import com.example.data.VaultCategoryEntity
import com.example.data.VaultConstants
import com.example.data.VaultPlatformEntity
import com.example.data.WorkspaceProfileEntity
import com.example.security.VaultCryptoManager
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.time.LocalDate
import java.util.UUID

data class VaultMetrics(
    val totalPlatforms: Int = 0,
    val distinctServiceCount: Int = 0,
    val savedLoginsCount: Int = 0,
    val favoritesCount: Int = 0,
    val recentlyAccessedCount: Int = 0,
    val categoryCount: Int = 0,
    val strongCount: Int = 0,
    val weakOrModerateCount: Int = 0,
    val unsetCount: Int = 0,
    val reusedCount: Int = 0,
    val mfaEnabledCount: Int = 0
)

enum class VaultFilterMode(val label: String) {
    ALL("All"),
    FAVORITES("Favorites"),
    RECENT("Recent"),
    SAVED_LOGINS("Saved Logins")
}

class VaultViewModel(
    private val repository: LukuluRepository,
    private val cloudRepository: FirestoreSyncRepository,
    private val crypto: VaultCryptoManager,
    private val currentUserId: String,
    private val currentUserEmail: String
) : ViewModel() {

    val categories: StateFlow<List<VaultCategoryEntity>> = repository.vaultCategories
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val platforms: StateFlow<List<VaultPlatformEntity>> = repository.vaultPlatforms
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val auditLogs: StateFlow<List<VaultAuditLogEntity>> = repository.vaultAuditLogs
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val profile: StateFlow<WorkspaceProfileEntity> = repository.profile
        .stateIn(viewModelScope, SharingStarted.Eagerly, WorkspaceProfileEntity())

    val searchQuery = MutableStateFlow("")
    val selectedCategory = MutableStateFlow("All")
    val filterMode = MutableStateFlow(VaultFilterMode.ALL)
    val isCardView = MutableStateFlow(true)

    private val _vaultUnlocked = MutableStateFlow(false)
    val vaultUnlocked: StateFlow<Boolean> = _vaultUnlocked.asStateFlow()

    val hasMasterPasscode: StateFlow<Boolean> = profile
        .map { it.vaultMasterHash.isNotBlank() }
        .stateIn(viewModelScope, SharingStarted.Eagerly, false)

    val autoLockMinutes: StateFlow<Int> = profile
        .map { it.vaultAutoLockMinutes.coerceIn(1, 30) }
        .stateIn(viewModelScope, SharingStarted.Eagerly, 2)

    val activeRole: StateFlow<String> = profile
        .map { it.vaultRole.takeIf { r -> r in VaultConstants.roles } ?: "Admin" }
        .stateIn(viewModelScope, SharingStarted.Eagerly, "Admin")

    private val _autoLockRemainingSeconds = MutableStateFlow(0)
    val autoLockRemainingSeconds: StateFlow<Int> = _autoLockRemainingSeconds.asStateFlow()

    private val _clipboardClearRemainingSeconds = MutableStateFlow(0)
    val clipboardClearRemainingSeconds: StateFlow<Int> = _clipboardClearRemainingSeconds.asStateFlow()

    private val _failedAttemptCount = MutableStateFlow(0)
    private val _failedLockoutSeconds = MutableStateFlow(0)
    val failedLockoutSeconds: StateFlow<Int> = _failedLockoutSeconds.asStateFlow()

    private val _vaultEvents = MutableSharedFlow<ExportShareEvent>()
    val vaultEvents: SharedFlow<ExportShareEvent> = _vaultEvents.asSharedFlow()

    private var autoLockTickerJob: Job? = null
    private var clipboardClearJob: Job? = null
    private var lockoutTickerJob: Job? = null

    val metrics: StateFlow<VaultMetrics> = combine(platforms, categories) { list, cats ->
        val saved = list.count { it.encryptedPassword.isNotBlank() }
        val favs = list.count { it.isFavorite }
        val recent = list.count { it.lastAccessedIso.isNotBlank() }
        val distinctServices = list.map { it.platformName.trim().lowercase() }.toSet().size
        val strong = list.count { it.passwordStrength == "Strong" }
        val weakOrMod = list.count { it.passwordStrength == "Weak" || it.passwordStrength == "Moderate" }
        val unset = list.count { it.passwordStrength == "Unset" || it.encryptedPassword.isBlank() }
        val fpGroups = list.filter { it.passwordFingerprint.isNotBlank() }
            .groupBy { it.passwordFingerprint }
        val reused = fpGroups.values.filter { it.size > 1 }.sumOf { it.size }
        val mfa = list.count { it.mfaEnabled }
        VaultMetrics(
            totalPlatforms = list.size,
            distinctServiceCount = distinctServices,
            savedLoginsCount = saved,
            favoritesCount = favs,
            recentlyAccessedCount = recent,
            categoryCount = cats.size,
            strongCount = strong,
            weakOrModerateCount = weakOrMod,
            unsetCount = unset,
            reusedCount = reused,
            mfaEnabledCount = mfa
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), VaultMetrics())

    val filteredPlatforms: StateFlow<List<VaultPlatformEntity>> = combine(
        platforms,
        searchQuery,
        selectedCategory,
        filterMode
    ) { list, qRaw, cat, mode ->
        val q = qRaw.trim().lowercase()
        val base = list.filter { p ->
            val matchesQuery = q.isEmpty() ||
                p.platformName.lowercase().contains(q) ||
                p.websiteUrl.lowercase().contains(q) ||
                p.categoryName.lowercase().contains(q) ||
                p.username.lowercase().contains(q) ||
                p.email.lowercase().contains(q) ||
                p.accountLabel.lowercase().contains(q) ||
                p.description.lowercase().contains(q) ||
                p.accountRef.lowercase().contains(q)

            val matchesCat = cat == "All" || p.categoryName.equals(cat, ignoreCase = true)
            val matchesMode = when (mode) {
                VaultFilterMode.ALL -> true
                VaultFilterMode.FAVORITES -> p.isFavorite
                VaultFilterMode.RECENT -> p.lastAccessedIso.isNotBlank()
                VaultFilterMode.SAVED_LOGINS -> p.encryptedPassword.isNotBlank()
            }
            matchesQuery && matchesCat && matchesMode
        }
        if (mode == VaultFilterMode.RECENT) {
            base.sortedByDescending { it.lastAccessedIso }
        } else {
            base
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    init {
        viewModelScope.launch {
            repository.initialize()
            startCloudSync()
        }
    }

    private fun startCloudSync() {
        if (currentUserId.isBlank()) return

        viewModelScope.launch {
            cloudRepository.observeVaultCategories(currentUserId)
                .catch { e -> if (e is CancellationException) throw e }
                .collect { cloudCats ->
                    cloudCats.forEach { c ->
                        repository.upsertVaultCategory(
                            VaultCategoryEntity(
                                id = c.id,
                                name = c.name,
                                description = c.description,
                                iconKey = c.iconKey,
                                isCustom = c.isCustom,
                                sortOrder = c.sortOrder.toInt()
                            )
                        )
                    }
                }
        }

        viewModelScope.launch {
            cloudRepository.observeVaultPlatforms(currentUserId)
                .catch { e -> if (e is CancellationException) throw e }
                .collect { cloudList ->
                    cloudList.forEach { remote ->
                        val local = repository.getVaultPlatformById(remote.id)
                        repository.upsertVaultPlatform(
                            VaultPlatformEntity(
                                id = remote.id,
                                platformName = remote.platformName,
                                websiteUrl = remote.websiteUrl,
                                categoryName = remote.categoryName,
                                accountLabel = remote.accountLabel,
                                username = remote.username,
                                email = remote.email,
                                encryptedPassword = local?.encryptedPassword.orEmpty(),
                                passwordFingerprint = local?.passwordFingerprint.orEmpty(),
                                passwordStrength = if (local?.encryptedPassword?.isNotBlank() == true) {
                                    local.passwordStrength
                                } else {
                                    remote.passwordStrength
                                },
                                mfaEnabled = remote.mfaEnabled,
                                description = remote.description,
                                notes = remote.notes,
                                accountRef = remote.accountRef,
                                isFavorite = remote.isFavorite,
                                lastAccessedIso = maxOf(remote.lastAccessedIso, local?.lastAccessedIso.orEmpty()),
                                passwordUpdatedIso = maxOf(remote.passwordUpdatedIso, local?.passwordUpdatedIso.orEmpty()),
                                ownerUserId = currentUserId,
                                createdIso = remote.createdIso.ifBlank { local?.createdIso.orEmpty() }
                            )
                        )
                    }
                }
        }

        viewModelScope.launch {
            cloudRepository.observeVaultAuditLogs(currentUserId)
                .catch { e -> if (e is CancellationException) throw e }
                .collect { logs ->
                    logs.forEach { l ->
                        repository.upsertVaultAuditRemoteCopy(
                            VaultAuditLogEntity(
                                id = l.id,
                                platformId = l.platformId,
                                platformName = l.platformName,
                                actionType = l.actionType,
                                actorEmail = l.actorEmail,
                                detail = l.detail,
                                timestampEpochMs = l.timestampEpochMs
                            )
                        )
                    }
                }
        }
    }

    fun canEditPlatforms(): Boolean = activeRole.value == "Admin" || activeRole.value == "Operator"
    fun canDeleteOrManageCategories(): Boolean = activeRole.value == "Admin"
    fun canRevealSecrets(): Boolean = (activeRole.value == "Admin" || activeRole.value == "Operator") && _vaultUnlocked.value

    fun touchActivity() {
        if (!_vaultUnlocked.value) return
        val timeoutSec = (autoLockMinutes.value.coerceIn(1, 30)) * 60
        _autoLockRemainingSeconds.value = timeoutSec
    }

    private fun startAutoLockCountdown() {
        autoLockTickerJob?.cancel()
        val timeoutSec = (autoLockMinutes.value.coerceIn(1, 30)) * 60
        _autoLockRemainingSeconds.value = timeoutSec
        autoLockTickerJob = viewModelScope.launch {
            while (_autoLockRemainingSeconds.value > 0 && _vaultUnlocked.value) {
                delay(1000L)
                val next = (_autoLockRemainingSeconds.value - 1).coerceAtLeast(0)
                _autoLockRemainingSeconds.value = next
                if (next == 0) {
                    performLock(reason = "Auto-locked after inactivity")
                    break
                }
            }
        }
    }

    fun lockVault(reason: String = "Locked manually") {
        performLock(reason)
    }

    private fun performLock(reason: String) {
        autoLockTickerJob?.cancel()
        _autoLockRemainingSeconds.value = 0
        if (_vaultUnlocked.value) {
            _vaultUnlocked.value = false
            viewModelScope.launch {
                logAudit("", "Platform Access Vault", "LOCKED", reason)
                _vaultEvents.emit(ExportShareEvent.ToastMessage("Vault locked ($reason)"))
            }
        }
    }

    fun setupMasterPasscode(newPasscode: String, existingPasscode: String? = null, onResult: (Boolean, String?) -> Unit) {
        if (newPasscode.length < 6) {
            onResult(false, "Passcode must be at least 6 characters")
            return
        }
        val currentHash = profile.value.vaultMasterHash
        if (currentHash.isNotBlank() && !crypto.verifyPasscode(existingPasscode.orEmpty(), currentHash)) {
            onResult(false, "Current master passcode is incorrect")
            return
        }
        viewModelScope.launch {
            val hashed = crypto.hashPasscode(newPasscode)
            val updated = profile.value.copy(vaultMasterHash = hashed)
            repository.updateProfile(updated)
            _vaultUnlocked.value = true
            startAutoLockCountdown()
            logAudit("", "Platform Access Vault", "MASTER_PASSCODE_SET", "Master passcode configured")
            _vaultEvents.emit(ExportShareEvent.ToastMessage("Vault passcode saved & unlocked"))
            onResult(true, null)
        }
    }

    fun unlockWithPasscode(passcode: String, onResult: (Boolean, String?) -> Unit) {
        if (_failedLockoutSeconds.value > 0) {
            onResult(false, "Too many attempts. Wait ${_failedLockoutSeconds.value}s")
            return
        }
        val storedHash = profile.value.vaultMasterHash
        if (storedHash.isBlank()) {
            onResult(false, "Set a master passcode first")
            return
        }
        if (crypto.verifyPasscode(passcode, storedHash)) {
            _failedAttemptCount.value = 0
            _vaultUnlocked.value = true
            startAutoLockCountdown()
            viewModelScope.launch {
                logAudit("", "Platform Access Vault", "UNLOCKED", "Unlocked via master passcode")
                _vaultEvents.emit(ExportShareEvent.ToastMessage("Vault unlocked (auto-locks in ${autoLockMinutes.value}m)"))
            }
            onResult(true, null)
        } else {
            val nextFails = _failedAttemptCount.value + 1
            _failedAttemptCount.value = nextFails
            viewModelScope.launch {
                logAudit("", "Platform Access Vault", "FAILED_UNLOCK", "Invalid passcode attempt #$nextFails")
            }
            if (nextFails >= 5) {
                startFailedAttemptLockout(30)
                onResult(false, "5 failed attempts — locked for 30s")
            } else {
                onResult(false, "Incorrect passcode (${5 - nextFails} tries left)")
            }
        }
    }

    fun unlockWithGoogleOwnerSession() {
        if (currentUserId.isBlank()) return
        _failedAttemptCount.value = 0
        _vaultUnlocked.value = true
        startAutoLockCountdown()
        viewModelScope.launch {
            logAudit("", "Platform Access Vault", "UNLOCKED", "Re-authenticated via Google account ($currentUserEmail)")
            _vaultEvents.emit(ExportShareEvent.ToastMessage("Vault unlocked via Google session"))
        }
    }

    private fun startFailedAttemptLockout(seconds: Int) {
        lockoutTickerJob?.cancel()
        _failedLockoutSeconds.value = seconds
        lockoutTickerJob = viewModelScope.launch {
            while (_failedLockoutSeconds.value > 0) {
                delay(1000L)
                _failedLockoutSeconds.value = (_failedLockoutSeconds.value - 1).coerceAtLeast(0)
            }
            _failedAttemptCount.value = 0
        }
    }

    fun setAutoLockMinutes(minutes: Int) {
        val clamped = minutes.coerceIn(1, 30)
        viewModelScope.launch {
            repository.updateProfile(profile.value.copy(vaultAutoLockMinutes = clamped))
            if (_vaultUnlocked.value) startAutoLockCountdown()
            _vaultEvents.emit(ExportShareEvent.ToastMessage("Vault auto-lock set to ${clamped}m"))
        }
    }

    fun setVaultRole(role: String) {
        if (role !in VaultConstants.roles) return
        viewModelScope.launch {
            repository.updateProfile(profile.value.copy(vaultRole = role))
            if (role == "Viewer" && _vaultUnlocked.value) {
                performLock("Switched to read-only Viewer role")
            }
            logAudit("", "Platform Access Vault", "ROLE_CHANGED", "Active access role changed to $role")
            _vaultEvents.emit(ExportShareEvent.ToastMessage("Vault access role: $role"))
        }
    }

    fun savePlatform(
        existingId: String?,
        platformName: String,
        websiteUrl: String,
        categoryName: String,
        accountLabel: String,
        username: String,
        email: String,
        plainPasswordInput: String,
        keepExistingPasswordWhenBlank: Boolean,
        mfaEnabled: Boolean,
        description: String,
        notes: String,
        accountRef: String,
        isFavorite: Boolean,
        onValidationError: (String) -> Unit = {}
    ): Boolean {
        if (!canEditPlatforms()) {
            onValidationError("Role '${activeRole.value}' has read-only access")
            return false
        }
        val cleanName = platformName.trim()
        if (cleanName.isBlank()) {
            onValidationError("Platform name is required")
            return false
        }
        val safeUrl = VaultCryptoManager.sanitizeLaunchUrl(websiteUrl)
        if (safeUrl == null) {
            onValidationError("Enter a valid http:// or https:// website URL")
            return false
        }

        viewModelScope.launch {
            touchActivity()
            val existing = existingId?.let { repository.getVaultPlatformById(it) }
            val today = LocalDate.now().toString()
            val (encryptedPwd, fp, strength, pwdUpdated) = if (plainPasswordInput.isNotEmpty()) {
                Quad(
                    crypto.encryptPassword(plainPasswordInput),
                    crypto.passwordFingerprint(plainPasswordInput),
                    crypto.evaluateStrength(plainPasswordInput),
                    today
                )
            } else if (existing != null && keepExistingPasswordWhenBlank) {
                Quad(
                    existing.encryptedPassword,
                    existing.passwordFingerprint,
                    existing.passwordStrength,
                    existing.passwordUpdatedIso
                )
            } else {
                Quad("", "", "Unset", "")
            }

            val id = existing?.id ?: "vp-${UUID.randomUUID().toString().take(10)}"
            val entity = VaultPlatformEntity(
                id = id,
                platformName = cleanName,
                websiteUrl = safeUrl,
                categoryName = categoryName.ifBlank { VaultConstants.CAT_OTHER_SERVICES },
                accountLabel = accountLabel.trim().ifBlank { "Primary Account" },
                username = username.trim(),
                email = email.trim(),
                encryptedPassword = encryptedPwd,
                passwordFingerprint = fp,
                passwordStrength = strength,
                mfaEnabled = mfaEnabled,
                description = description.trim(),
                notes = notes.trim(),
                accountRef = accountRef.trim(),
                isFavorite = isFavorite,
                lastAccessedIso = existing?.lastAccessedIso.orEmpty(),
                passwordUpdatedIso = pwdUpdated,
                ownerUserId = currentUserId,
                createdIso = existing?.createdIso?.ifBlank { today } ?: today
            )
            repository.upsertVaultPlatform(entity)
            if (currentUserId.isNotBlank()) cloudRepository.upsertVaultPlatform(entity)
            val action = if (existing == null) "CREATED" else "UPDATED"
            logAudit(entity.id, entity.platformName, action, "Account '${entity.accountLabel}' in ${entity.categoryName}")
            _vaultEvents.emit(ExportShareEvent.ToastMessage("Saved ${entity.platformName} (${entity.accountLabel})"))
        }
        return true
    }

    fun deletePlatform(platform: VaultPlatformEntity) {
        if (!canDeleteOrManageCategories()) {
            viewModelScope.launch {
                _vaultEvents.emit(ExportShareEvent.ToastMessage("Admin permission required to delete platforms"))
            }
            return
        }
        viewModelScope.launch {
            touchActivity()
            repository.deleteVaultPlatform(platform.id)
            if (currentUserId.isNotBlank()) cloudRepository.deleteVaultPlatform(platform.id)
            logAudit(platform.id, platform.platformName, "DELETED", "Removed account '${platform.accountLabel}'")
            _vaultEvents.emit(ExportShareEvent.ToastMessage("Deleted ${platform.platformName}"))
        }
    }

    fun toggleFavorite(platform: VaultPlatformEntity) {
        viewModelScope.launch {
            touchActivity()
            val nextFav = !platform.isFavorite
            val updated = platform.copy(isFavorite = nextFav)
            repository.setVaultPlatformFavorite(platform.id, nextFav)
            if (currentUserId.isNotBlank()) cloudRepository.upsertVaultPlatform(updated)
        }
    }

    fun openPlatformWebsite(context: Context, platform: VaultPlatformEntity) {
        touchActivity()
        val launched = ConnectionIntentHelper.openUrl(context, platform.websiteUrl)
        if (launched) {
            val today = LocalDate.now().toString()
            val updated = platform.copy(lastAccessedIso = today)
            viewModelScope.launch {
                repository.markVaultPlatformAccessed(platform.id, today)
                if (currentUserId.isNotBlank()) cloudRepository.upsertVaultPlatform(updated)
                logAudit(platform.id, platform.platformName, "OPENED_WEBSITE", "Opened ${platform.websiteUrl}")
            }
        }
    }

    fun decryptPasswordIfAuthorized(platform: VaultPlatformEntity): String? {
        if (!canRevealSecrets()) return null
        if (platform.encryptedPassword.isBlank()) return ""
        touchActivity()
        return runCatching {
            val plain = crypto.decryptPassword(platform.encryptedPassword)
            viewModelScope.launch {
                logAudit(platform.id, platform.platformName, "VIEWED_DETAILS", "Revealed password for ${platform.accountLabel}")
            }
            plain
        }.getOrNull()
    }

    fun recordDetailsViewed(platform: VaultPlatformEntity) {
        touchActivity()
        viewModelScope.launch {
            logAudit(platform.id, platform.platformName, "VIEWED_DETAILS", "Inspected account '${platform.accountLabel}'")
        }
    }

    fun copyUsername(context: Context, platform: VaultPlatformEntity) {
        if (platform.username.isBlank()) return
        touchActivity()
        com.example.ui.components.ShareAndClipboardHelper.copyToClipboard(context, "${platform.platformName} username", platform.username)
        viewModelScope.launch {
            logAudit(platform.id, platform.platformName, "COPIED_USERNAME", "Copied username for ${platform.accountLabel}")
        }
    }

    fun copyEmail(context: Context, platform: VaultPlatformEntity) {
        if (platform.email.isBlank()) return
        touchActivity()
        com.example.ui.components.ShareAndClipboardHelper.copyToClipboard(context, "${platform.platformName} email", platform.email)
        viewModelScope.launch {
            logAudit(platform.id, platform.platformName, "COPIED_EMAIL", "Copied email for ${platform.accountLabel}")
        }
    }

    fun copyPasswordSecurely(context: Context, platform: VaultPlatformEntity) {
        if (!canRevealSecrets()) {
            viewModelScope.launch {
                _vaultEvents.emit(ExportShareEvent.ToastMessage("Unlock vault (Admin/Operator) before copying password"))
            }
            return
        }
        if (platform.encryptedPassword.isBlank()) {
            viewModelScope.launch {
                _vaultEvents.emit(ExportShareEvent.ToastMessage("No password saved for ${platform.platformName}"))
            }
            return
        }
        touchActivity()
        val appContext = context.applicationContext
        val plain = runCatching { crypto.decryptPassword(platform.encryptedPassword) }.getOrNull()
        if (plain.isNullOrEmpty()) {
            viewModelScope.launch {
                _vaultEvents.emit(ExportShareEvent.ToastMessage("Unable to decrypt credential on this device"))
            }
            return
        }
        ConnectionIntentHelper.copySensitiveToClipboard(appContext, "${platform.platformName} password", plain)
        viewModelScope.launch {
            logAudit(platform.id, platform.platformName, "COPIED_PASSWORD", "Copied sensitive password (30s auto-clear)")
            _vaultEvents.emit(ExportShareEvent.ToastMessage("Password copied (auto-clears in 30s)"))
        }
        startClipboardAutoClear(appContext, plain)
    }

    private fun startClipboardAutoClear(appContext: Context, secret: String) {
        clipboardClearJob?.cancel()
        _clipboardClearRemainingSeconds.value = 30
        clipboardClearJob = viewModelScope.launch {
            for (sec in 29 downTo 0) {
                delay(1000L)
                _clipboardClearRemainingSeconds.value = sec
            }
            val cleared = ConnectionIntentHelper.clearClipboardIfMatches(appContext, secret)
            if (cleared) {
                _vaultEvents.emit(ExportShareEvent.ToastMessage("Clipboard auto-cleared for security"))
            }
        }
    }

    fun createCustomCategory(name: String, description: String, onError: (String) -> Unit = {}) {
        if (!canDeleteOrManageCategories()) {
            onError("Admin role required to create categories")
            return
        }
        val clean = name.trim()
        if (clean.isBlank()) {
            onError("Category name cannot be empty")
            return
        }
        if (categories.value.any { it.name.equals(clean, ignoreCase = true) }) {
            onError("Category '$clean' already exists")
            return
        }
        viewModelScope.launch {
            touchActivity()
            val slug = clean.lowercase().replace(Regex("[^a-z0-9]+"), "-").trim('-').ifBlank { "custom" }
            val cat = VaultCategoryEntity(
                id = "cat-custom-$slug-${UUID.randomUUID().toString().take(4)}",
                name = clean,
                description = description.trim().ifBlank { "Custom Lukulu HQ platform category" },
                iconKey = "other",
                isCustom = true,
                sortOrder = 100 + categories.value.size
            )
            repository.upsertVaultCategory(cat)
            if (currentUserId.isNotBlank()) cloudRepository.upsertVaultCategory(cat)
            logAudit("", clean, "CATEGORY_CREATED", "Created custom category '$clean'")
            _vaultEvents.emit(ExportShareEvent.ToastMessage("Created category: $clean"))
        }
    }

    fun generateStrongPassword(): String = crypto.generateStrongPassword()

    fun evaluatePasswordStrength(pwd: String): String = crypto.evaluateStrength(pwd)

    fun exportEncryptedBackup(passphrase: String, includeCredentials: Boolean) {
        if (!canDeleteOrManageCategories()) {
            viewModelScope.launch {
                _vaultEvents.emit(ExportShareEvent.ToastMessage("Admin role required to export vault backup"))
            }
            return
        }
        if (passphrase.length < 8) {
            viewModelScope.launch {
                _vaultEvents.emit(ExportShareEvent.ToastMessage("Backup passphrase must be at least 8 characters"))
            }
            return
        }
        if (includeCredentials && !_vaultUnlocked.value) {
            viewModelScope.launch {
                _vaultEvents.emit(ExportShareEvent.ToastMessage("Unlock vault first to include encrypted credentials"))
            }
            return
        }
        viewModelScope.launch {
            touchActivity()
            runCatching {
                repository.exportEncryptedVaultBackup(crypto, passphrase, includeCredentials)
            }.onSuccess { envelope ->
                logAudit("", "Platform Access Vault", "BACKUP_EXPORTED", "Exported AES-GCM backup envelope (creds=$includeCredentials)")
                val stamp = LocalDate.now().toString()
                _vaultEvents.emit(
                    ExportShareEvent.ShareFile("lukulu-vault-encrypted-$stamp.lvault", "text/plain", envelope)
                )
            }.onFailure { err ->
                _vaultEvents.emit(ExportShareEvent.ToastMessage("Backup export failed: ${err.localizedMessage}"))
            }
        }
    }

    fun importEncryptedBackup(envelope: String, passphrase: String) {
        if (!canEditPlatforms()) {
            viewModelScope.launch {
                _vaultEvents.emit(ExportShareEvent.ToastMessage("Admin or Operator role required to restore vault backup"))
            }
            return
        }
        viewModelScope.launch {
            touchActivity()
            runCatching {
                repository.restoreEncryptedVaultBackup(crypto, envelope, passphrase, currentUserId)
            }.onSuccess { count ->
                if (currentUserId.isNotBlank()) {
                    repository.getVaultPlatformsSnapshot().forEach { cloudRepository.upsertVaultPlatform(it) }
                }
                logAudit("", "Platform Access Vault", "BACKUP_IMPORTED", "Restored $count platforms from encrypted envelope")
                _vaultEvents.emit(ExportShareEvent.ToastMessage("Restored $count platforms into Vault"))
            }.onFailure {
                _vaultEvents.emit(ExportShareEvent.ToastMessage("Restore failed: wrong passphrase or invalid vault file"))
            }
        }
    }

    private suspend fun logAudit(platformId: String, platformName: String, actionType: String, detail: String) {
        val log = repository.recordVaultAudit(
            platformId = platformId,
            platformName = platformName,
            actionType = actionType,
            actorEmail = currentUserEmail.ifBlank { profile.value.portalLoginEmail },
            detail = detail
        )
        if (currentUserId.isNotBlank()) cloudRepository.recordVaultAuditLog(log)
    }

    private data class Quad(
        val enc: String,
        val fp: String,
        val strength: String,
        val updated: String
    )

    class Factory(
        private val repository: LukuluRepository,
        private val cloudRepository: FirestoreSyncRepository,
        private val crypto: VaultCryptoManager,
        private val currentUserId: String,
        private val currentUserEmail: String
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return VaultViewModel(
                repository = repository,
                cloudRepository = cloudRepository,
                crypto = crypto,
                currentUserId = currentUserId,
                currentUserEmail = currentUserEmail
            ) as T
        }
    }
}
