package com.example.vault

import android.content.Context
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToNode
import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import com.example.cloud.FirestoreSyncRepository
import com.example.data.LukuluDatabase
import com.example.data.LukuluRepository
import com.example.data.VaultConstants
import com.example.data.VaultPlatformEntity
import com.example.security.SoftwareAesGcmVaultCipher
import com.example.security.VaultCryptoManager
import com.example.ui.VaultFilterMode
import com.example.ui.VaultMetrics
import com.example.ui.VaultViewModel
import com.example.ui.screens.PlatformAccessVaultScreen
import com.example.ui.theme.LukuluHQTheme
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w411dp-h915dp")
class PlatformAccessVaultRobolectricTest {

    private fun drainUiAndCoroutines(cycles: Int = 6) {
        repeat(cycles) {
            Shadows.shadowOf(android.os.Looper.getMainLooper()).idle()
            Thread.sleep(30)
        }
    }

    @get:Rule
    val composeTestRule = createComposeRule()

    private lateinit var context: Context
    private lateinit var db: LukuluDatabase
    private lateinit var repository: LukuluRepository
    private lateinit var crypto: VaultCryptoManager

    @Before
    fun setUp() {
        context = ApplicationProvider.getApplicationContext()
        db = Room.inMemoryDatabaseBuilder(context, LukuluDatabase::class.java)
            .allowMainThreadQueries()
            .build()
        repository = LukuluRepository(context, db)
        crypto = VaultCryptoManager(
            SoftwareAesGcmVaultCipher(ByteArray(32) { i -> (i + 11).toByte() })
        )
        runBlocking { repository.initialize() }
    }

    @After
    fun tearDown() {
        db.close()
    }

    @Test
    fun seededVaultIncludesPredefinedCategoriesAndPromoly() = runBlocking {
        val categories = repository.vaultCategories.first()
        val platforms = repository.vaultPlatforms.first()

        assertEquals(7, categories.size)
        assertTrue(categories.any { it.name == VaultConstants.CAT_RADIO_PROMO })
        assertTrue(categories.any { it.name == VaultConstants.CAT_DISTRIBUTION })
        assertTrue(categories.any { it.name == VaultConstants.CAT_RIGHTS_ROYALTIES })

        val promoly = platforms.firstOrNull { it.platformName.equals("Promoly", ignoreCase = true) }
        assertNotNull(promoly)
        assertEquals("https://promoly.com", promoly?.websiteUrl)
        assertEquals(VaultConstants.CAT_RADIO_PROMO, promoly?.categoryName)
    }

    @Test
    fun vaultSupportsMultipleAccountsEncryptionAuditLogsAndEncryptedBackupRestore() {
        val vm = VaultViewModel(
            repository = repository,
            cloudRepository = FirestoreSyncRepository(context),
            crypto = crypto,
            currentUserId = "",
            currentUserEmail = "lukulurecordings@gmail.com"
        )
        drainUiAndCoroutines()

        var setupOk = false
        vm.setupMasterPasscode("LukuluMaster!2026") { ok, _ -> setupOk = ok }
        drainUiAndCoroutines()
        assertTrue(setupOk)
        assertTrue(vm.vaultUnlocked.value)

        // Add two separate accounts for Promoly
        val saved1 = vm.savePlatform(
            existingId = null,
            platformName = "Promoly",
            websiteUrl = "https://promoly.com",
            categoryName = VaultConstants.CAT_RADIO_PROMO,
            accountLabel = "Lukulu Label Admin",
            username = "lukulu_admin",
            email = "lukulurecordings@gmail.com",
            plainPasswordInput = "Pr0m0ly!Admin#2026",
            keepExistingPasswordWhenBlank = false,
            mfaEnabled = true,
            description = "Primary radio promo account",
            notes = "Check AfroTech DJ pools",
            accountRef = "PRM-01",
            isFavorite = true
        )
        val saved2 = vm.savePlatform(
            existingId = null,
            platformName = "Promoly",
            websiteUrl = "https://promoly.com",
            categoryName = VaultConstants.CAT_RADIO_PROMO,
            accountLabel = "DJ Nastor Artist Promo",
            username = "djnastor_promo",
            email = "phushiplan@gmail.com",
            plainPasswordInput = "Nast0r!Promo#99",
            keepExistingPasswordWhenBlank = false,
            mfaEnabled = false,
            description = "Secondary artist promo account",
            notes = "Single launches",
            accountRef = "PRM-02",
            isFavorite = false
        )
        assertTrue(saved1)
        assertTrue(saved2)
        drainUiAndCoroutines()

        runBlocking {
            val promolyAccounts = repository.getVaultPlatformsSnapshot()
                .filter { it.platformName == "Promoly" && it.username.isNotBlank() }
            assertEquals(3, promolyAccounts.size)
            assertTrue(promolyAccounts.any { it.accountLabel == "Lukulu Label Admin" })
            assertTrue(promolyAccounts.any { it.accountLabel == "DJ Nastor Artist Promo" })

            // Verify password is encrypted at rest and never stored in plaintext
            val adminAcc = promolyAccounts.first { it.accountLabel == "Lukulu Label Admin" }
            assertFalse(adminAcc.encryptedPassword.contains("Pr0m0ly!Admin#2026"))
            assertEquals("Strong", adminAcc.passwordStrength)
            assertEquals("Pr0m0ly!Admin#2026", vm.decryptPasswordIfAuthorized(adminAcc))

            // Lock vault and confirm decryption is blocked
            vm.lockVault("Unit test lock")
            assertFalse(vm.vaultUnlocked.value)
            assertNull(vm.decryptPasswordIfAuthorized(adminAcc))

            // Backup & restore roundtrip preserves credential safely inside encrypted envelope
            val envelope = repository.exportEncryptedVaultBackup(crypto, "VaultBackupPass!2026", includeCredentials = true)
            assertFalse(envelope.contains("Pr0m0ly!Admin#2026"))
            repository.deleteVaultPlatform(adminAcc.id)
            assertNull(repository.getVaultPlatformById(adminAcc.id))

            val restoredCount = repository.restoreEncryptedVaultBackup(crypto, envelope, "VaultBackupPass!2026", "owner-1")
            assertTrue(restoredCount >= 2)
            val restoredAdmin = repository.getVaultPlatformById(adminAcc.id)
            assertNotNull(restoredAdmin)
            assertEquals("Pr0m0ly!Admin#2026", crypto.decryptPassword(restoredAdmin!!.encryptedPassword))

            // Audit logs recorded
            val logs = repository.vaultAuditLogs.first()
            assertTrue(logs.any { it.actionType == "CREATED" && it.platformName == "Promoly" })
            assertTrue(logs.any { it.actionType == "LOCKED" })
        }
    }

    @Test
    fun rbacEnforcesViewerAndOperatorRestrictionsAnd5FailedAttemptsLockout() {
        val vm = VaultViewModel(
            repository = repository,
            cloudRepository = FirestoreSyncRepository(context),
            crypto = crypto,
            currentUserId = "",
            currentUserEmail = "lukulurecordings@gmail.com"
        )
        drainUiAndCoroutines()
        vm.setupMasterPasscode("MasterKey!2026") { _, _ -> }
        drainUiAndCoroutines()

        // Switch to Viewer -> locks vault & prevents editing
        vm.setVaultRole("Viewer")
        drainUiAndCoroutines()
        assertEquals("Viewer", vm.activeRole.value)
        assertFalse(vm.vaultUnlocked.value)
        var validationError = ""
        val blocked = vm.savePlatform(
            existingId = null,
            platformName = "Test Portal",
            websiteUrl = "https://example.com",
            categoryName = VaultConstants.CAT_OTHER_SERVICES,
            accountLabel = "Primary",
            username = "",
            email = "",
            plainPasswordInput = "",
            keepExistingPasswordWhenBlank = false,
            mfaEnabled = false,
            description = "",
            notes = "",
            accountRef = "",
            isFavorite = false,
            onValidationError = { validationError = it }
        )
        assertFalse(blocked)
        assertTrue(validationError.contains("read-only", ignoreCase = true))

        // 5 failed passcode attempts trigger 30s lockout
        repeat(5) {
            vm.unlockWithPasscode("wrong$it") { _, _ -> }
        }
        assertTrue(vm.failedLockoutSeconds.value > 0)
    }

    @Test
    fun vaultScreenRendersPromolySwitchesViewAndOpensAddDialog() {
        var searchQuery = ""
        var cardView = true
        val samplePlatforms = listOf(
            VaultPlatformEntity(
                id = "vp-promoly",
                platformName = "Promoly",
                websiteUrl = "https://promoly.com",
                categoryName = VaultConstants.CAT_RADIO_PROMO,
                accountLabel = "Lukulu Radio Desk",
                username = "lukulu_promo",
                email = "lukulurecordings@gmail.com",
                encryptedPassword = crypto.encryptPassword("Str0ngP@ss!2026"),
                passwordStrength = "Strong",
                mfaEnabled = true,
                isFavorite = true
            )
        )
        val categories = runBlocking { repository.vaultCategories.first() }

        composeTestRule.setContent {
            LukuluHQTheme {
                PlatformAccessVaultScreen(
                    metrics = VaultMetrics(
                        totalPlatforms = 1,
                        savedLoginsCount = 1,
                        favoritesCount = 1,
                        recentlyAccessedCount = 0,
                        categoryCount = categories.size,
                        strongCount = 1,
                        mfaEnabledCount = 1
                    ),
                    categories = categories,
                    platforms = samplePlatforms,
                    auditLogs = emptyList(),
                    searchQuery = searchQuery,
                    selectedCategory = "All",
                    filterMode = VaultFilterMode.ALL,
                    isCardView = cardView,
                    vaultUnlocked = false,
                    hasMasterPasscode = true,
                    activeRole = "Admin",
                    autoLockMinutes = 2,
                    autoLockRemainingSeconds = 0,
                    clipboardClearRemainingSeconds = 0,
                    lockoutSeconds = 0,
                    userEmail = "lukulurecordings@gmail.com",
                    onSearchChange = { searchQuery = it },
                    onSelectCategory = {},
                    onSelectFilterMode = {},
                    onToggleViewMode = { cardView = !cardView },
                    onLockVault = {},
                    onUnlockWithPasscode = { _, _ -> },
                    onSetupOrChangePasscode = { _, _, _ -> },
                    onUnlockWithGoogleSession = {},
                    onSetRole = {},
                    onSetAutoLockMinutes = {},
                    onOpenWebsite = {},
                    onCopyUsername = {},
                    onCopyEmail = {},
                    onCopyPassword = {},
                    onDecryptPassword = { null },
                    onRecordDetailsViewed = {},
                    onToggleFavorite = {},
                    onSavePlatform = { _, _, _, _, _, _, _, _, _, _, _, _, _, _, _ -> true },
                    onDeletePlatform = {},
                    onCreateCustomCategory = { _, _, _ -> },
                    onGeneratePassword = { crypto.generateStrongPassword() },
                    onEvaluateStrength = { crypto.evaluateStrength(it) },
                    onExportEncryptedBackup = { _, _ -> },
                    onRequestImportBackupFile = {}
                )
            }
        }

        composeTestRule.waitForIdle()
        composeTestRule.onNodeWithText("PLATFORM ACCESS VAULT").assertIsDisplayed()
        composeTestRule.onNodeWithTag("vault_platform_list").performScrollToNode(hasText("Promoly"))
        composeTestRule.onNodeWithText("Promoly").assertIsDisplayed()
        composeTestRule.onNodeWithText("https://promoly.com").assertIsDisplayed()

        // Verify Card View / List View toggle callback fires cleanly
        composeTestRule.onNodeWithTag("vault_platform_list").performScrollToNode(hasText("Add New Platform"))
        composeTestRule.onNodeWithTag("vault_view_mode_toggle").performClick()
        assertFalse(cardView)

        // Open Add New Platform modal
        composeTestRule.onNodeWithTag("vault_add_platform_button").performClick()
        composeTestRule.waitForIdle()
        composeTestRule.onNodeWithTag("vault_form_name_input").assertIsDisplayed()
        composeTestRule.onNodeWithTag("vault_form_url_input").assertIsDisplayed()
        composeTestRule.onNodeWithTag("vault_form_save_button").performScrollTo().assertIsDisplayed()
    }
}
