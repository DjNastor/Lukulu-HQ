package com.example.analytics

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performTextReplacement
import com.example.data.BrandDealEntity
import com.example.data.IntegrationConnectionEntity
import com.example.data.InviteEntity
import com.example.data.RadioPitchEntity
import com.example.data.RoyaltyStatementEntity
import com.example.data.SocialPostEntity
import com.example.data.TrackEntity
import com.example.ui.analytics.AnalyticsAggregator
import com.example.ui.analytics.AnalyticsTimeframe
import com.example.ui.screens.AnalyticsDashboardScreen
import com.example.ui.theme.LukuluHQTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w411dp-h915dp")
class AnalyticsDashboardRobolectricTest {

    @get:Rule
    val composeTestRule = createComposeRule()

    private fun sampleSnapshot() = AnalyticsAggregator.buildSnapshot(
        tracks = listOf(
            TrackEntity(
                id = "tr-1",
                title = "Jozi Sunset",
                artist = "DJ Nastor",
                isrc = "ZALUK2600010",
                releaseDate = "2026-08-01",
                genre = "Afro Tech",
                upc = "198000000010",
                stage = "Released",
                splitsJson = "[{\"name\":\"DJ Nastor\",\"pct\":100}]",
                registrationsJson = "{\"SAMRO\":\"Active\"}"
            ),
            TrackEntity(
                id = "tr-2",
                title = "Pretoria Rain",
                artist = "Lukulu Collective",
                isrc = "ZALUK2600011",
                releaseDate = "2026-10-15",
                genre = "Amapiano",
                upc = "198000000011",
                stage = "Scheduled"
            )
        ),
        royaltyStatements = listOf(
            RoyaltyStatementEntity(
                id = "roy-cca",
                carrier = "Content Connect Africa",
                amountLabel = "R420.00",
                period = "2026-08",
                note = "Monthly distributor payout",
                progressPct = 75
            )
        ),
        radioPitches = listOf(
            RadioPitchEntity("rp-1", "Jozi Sunset", "YFM", "music@yfm.co.za", "Added", "2026-09-01")
        ),
        socialPosts = listOf(
            SocialPostEntity("sp-1", "2026-09-10", "Instagram", "Reel", "Release Reel", "Caption", "Sheet", completed = true)
        ),
        invites = listOf(
            InviteEntity("in-1", "Metro Curator", "Spotify", "2026-09-11", "Direct", "Pitch", "Accepted")
        ),
        brandDeals = listOf(
            BrandDealEntity("bd-1", "Pulse Audio", "Campaign tie-in", "Delivered", "Live", atRisk = false)
        ),
        integrations = listOf(
            IntegrationConnectionEntity("int-1", "Symphonic", "Distribution", "Dist", "https://symphonic.com", "WEB", "lukulu", "LIVE", sessionVerified = true)
        ),
        timeframe = AnalyticsTimeframe.SIX_MONTHS,
        selectedGenre = "All"
    )

    @Test
    fun analyticsDashboardDisplaysAllThreePillarsSwitchesTimeframeAndLogsStatement() {
        var selectedTimeframe = AnalyticsTimeframe.SIX_MONTHS
        var exportedCsv = false
        var savedStatement: RoyaltyStatementEntity? = null

        composeTestRule.setContent {
            LukuluHQTheme {
                AnalyticsDashboardScreen(
                    snapshot = sampleSnapshot(),
                    onSelectTimeframe = { selectedTimeframe = it },
                    onSelectGenre = {},
                    onUpsertRoyaltyStatement = { savedStatement = it },
                    onExportAnalyticsCsv = { exportedCsv = true },
                    onOpenRoyaltiesDesk = {},
                    onOpenCatalog = {},
                    onOpenReleasePlanner = {},
                    onOpenRadioPlug = {},
                    onOpenSocialDesk = {},
                    onOpenInviteCrm = {}
                )
            }
        }

        composeTestRule.waitForIdle()
        composeTestRule.onNodeWithText("LABEL ANALYTICS DASHBOARD").assertIsDisplayed()

        // Verify timeframe filter & CSV export triggers
        composeTestRule.onNodeWithTag("analytics_timeframe_12M").performClick()
        assertEquals(AnalyticsTimeframe.TWELVE_MONTHS, selectedTimeframe)

        composeTestRule.onNodeWithTag("analytics_export_csv_button").performClick()
        assertTrue(exportedCsv)

        // Scroll through all three analytics pillars
        composeTestRule.onNodeWithTag("analytics_dashboard_list")
            .performScrollToNode(hasText("MONTHLY ROYALTY TRENDS"))
        composeTestRule.onNodeWithText("MONTHLY ROYALTY TRENDS").assertIsDisplayed()

        composeTestRule.onNodeWithTag("analytics_dashboard_list")
            .performScrollToNode(hasText("DISTRIBUTION PERFORMANCE"))
        composeTestRule.onNodeWithText("DISTRIBUTION PERFORMANCE").assertIsDisplayed()

        composeTestRule.onNodeWithTag("analytics_dashboard_list")
            .performScrollToNode(hasText("ACTIVE CAMPAIGN REACH"))
        composeTestRule.onNodeWithText("ACTIVE CAMPAIGN REACH").assertIsDisplayed()

        // Scroll back to Royalty section & log a new royalty statement
        composeTestRule.onNodeWithTag("analytics_dashboard_list")
            .performScrollToNode(hasText("Log Statement"))
        composeTestRule.onNodeWithTag("analytics_log_royalty_button").performClick()
        composeTestRule.waitForIdle()

        composeTestRule.onNodeWithTag("royalty_carrier_input").assertIsDisplayed()
        composeTestRule.onNodeWithTag("royalty_carrier_input").performTextReplacement("CAPASSO")
        composeTestRule.onNodeWithTag("royalty_amount_input").performTextReplacement("R320.00")
        composeTestRule.onNodeWithTag("royalty_period_input").performTextReplacement("2026-10")
        composeTestRule.onNodeWithTag("royalty_save_button").performClick()
        composeTestRule.waitForIdle()

        assertNotNull(savedStatement)
        assertEquals("CAPASSO", savedStatement?.carrier)
        assertEquals("R320.00", savedStatement?.amountLabel)
        assertEquals("2026-10", savedStatement?.period)
    }
}
