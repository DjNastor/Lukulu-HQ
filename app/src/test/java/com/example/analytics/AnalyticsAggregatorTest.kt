package com.example.analytics

import com.example.data.BrandDealEntity
import com.example.data.IntegrationConnectionEntity
import com.example.data.InviteEntity
import com.example.data.RadioPitchEntity
import com.example.data.RoyaltyStatementEntity
import com.example.data.SocialPostEntity
import com.example.data.TrackEntity
import com.example.ui.analytics.AnalyticsAggregator
import com.example.ui.analytics.AnalyticsTimeframe
import java.time.YearMonth
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class AnalyticsAggregatorTest {

    @Test
    fun parseZarAmountHandlesCurrencyCommasAndTbd() {
        assertEquals(0.0, AnalyticsAggregator.parseZarAmount("TBD"), 0.001)
        assertEquals(0.0, AnalyticsAggregator.parseZarAmount("—"), 0.001)
        assertEquals(0.0, AnalyticsAggregator.parseZarAmount("   "), 0.001)
        assertEquals(450.50, AnalyticsAggregator.parseZarAmount("R 450.50"), 0.001)
        assertEquals(1250.75, AnalyticsAggregator.parseZarAmount("R1,250.75"), 0.001)
    }

    @Test
    fun parsePeriodMonthsSupportsSingleRangesAndQuarters() {
        assertEquals(listOf(YearMonth.of(2026, 11)), AnalyticsAggregator.parsePeriodMonths("2026-11"))
        assertEquals(listOf(YearMonth.of(2026, 11)), AnalyticsAggregator.parsePeriodMonths("2026-11-29"))
        assertEquals(listOf(YearMonth.of(2026, 10)), AnalyticsAggregator.parsePeriodMonths("Oct 2026"))
        assertEquals(
            listOf(YearMonth.of(2026, 1), YearMonth.of(2026, 2), YearMonth.of(2026, 3)),
            AnalyticsAggregator.parsePeriodMonths("Q1 2026")
        )
        assertEquals(
            (3..8).map { YearMonth.of(2025, it) },
            AnalyticsAggregator.parsePeriodMonths("Mar-Aug 2025")
        )
        assertTrue(AnalyticsAggregator.parsePeriodMonths("Need check").isEmpty())
    }

    @Test
    fun buildSnapshotAggregatesRoyaltiesDistributionGenreFilterAndCampaignReach() {
        val tracks = listOf(
            TrackEntity(
                id = "t1",
                title = "Midnight Grooves",
                artist = "DJ Nastor",
                isrc = "ZALUK2600001",
                releaseDate = "2026-08-15",
                genre = "Afro Tech",
                upc = "198000000001",
                stage = "Released",
                splitsJson = "[{\"name\":\"DJ Nastor\",\"pct\":100}]",
                registrationsJson = "{\"SAMRO\":\"Submitted\"}"
            ),
            TrackEntity(
                id = "t2",
                title = "Soweto Dawn",
                artist = "Lukulu Collective",
                isrc = "ZALUK2600002",
                releaseDate = "2026-09-20",
                genre = "Amapiano",
                upc = "",
                stage = "Scheduled",
                splitsJson = "[]",
                registrationsJson = "{}"
            ),
            TrackEntity(
                id = "t3",
                title = "Deep Horizon",
                artist = "DJ Nastor",
                isrc = "INVALID",
                releaseDate = "2026-09-25",
                genre = "Afro Tech",
                upc = "198000000003",
                stage = "Planning",
                splitsJson = "[]",
                registrationsJson = "{}"
            )
        )

        val statements = listOf(
            RoyaltyStatementEntity(
                id = "s1",
                carrier = "Content Connect Africa",
                amountLabel = "R600.00",
                period = "2026-08",
                note = "Q3 settlement",
                progressPct = 80
            ),
            RoyaltyStatementEntity(
                id = "s2",
                carrier = "SAMRO",
                amountLabel = "TBD",
                period = "2026-09",
                note = "Awaiting distribution run",
                progressPct = 40
            )
        )

        val pitches = listOf(
            RadioPitchEntity("p1", "Midnight Grooves", "Metro FM", "comp@metro.co.za", "Added", "2026-09-01"),
            RadioPitchEntity("p2", "Midnight Grooves", "5FM", "music@5fm.co.za", "Sent", "2026-09-02"),
            RadioPitchEntity("p3", "Soweto Dawn", "YFM", "submit@yfm.co.za", "Draft", "2026-09-03")
        )
        val socials = listOf(
            SocialPostEntity("sp1", "2026-09-01", "Instagram", "Reel", "Teaser", "Copy", "Src", completed = true),
            SocialPostEntity("sp2", "2026-09-05", "TikTok", "Clip", "Drop", "Copy", "Src", completed = false)
        )
        val invites = listOf(
            InviteEntity("i1", "Curator A", "Spotify", "2026-09-01", "Direct", "Notes", "Accepted"),
            InviteEntity("i2", "Curator B", "Apple Music", "2026-09-02", "Email", "Notes", "Sent")
        )
        val deals = listOf(
            BrandDealEntity("d1", "StreetWear ZA", "Sync promo", "Delivered", "Done", atRisk = false),
            BrandDealEntity("d2", "EnergyCo", "Launch event", "Pending", "Follow up", atRisk = true)
        )
        val integrations = listOf(
            IntegrationConnectionEntity("int1", "Symphonic", "Distribution", "Dist", "https://symphonic.com", "WEB", "lukulu", "LIVE", sessionVerified = true),
            IntegrationConnectionEntity("int2", "CAPASSO", "Rights", "Rights", "https://capasso.co.za", "WEB", "lukulu", "PENDING", sessionVerified = false)
        )

        val fullSnapshot = AnalyticsAggregator.buildSnapshot(
            tracks = tracks,
            royaltyStatements = statements,
            radioPitches = pitches,
            socialPosts = socials,
            invites = invites,
            brandDeals = deals,
            integrations = integrations,
            timeframe = AnalyticsTimeframe.ALL,
            selectedGenre = "All"
        )

        // Royalty checks
        assertEquals(600.0, fullSnapshot.royalty.totalReportedZar, 0.001)
        assertEquals(60, fullSnapshot.royalty.thresholdProgressPct)
        assertEquals(1, fullSnapshot.royalty.settledOrActiveCount)
        assertEquals(1, fullSnapshot.royalty.pendingTbdCount)
        assertEquals(60, fullSnapshot.royalty.avgCollectionProgressPct)
        assertEquals(2, fullSnapshot.royalty.monthlySeries.size)
        assertEquals(600.0, fullSnapshot.royalty.monthlySeries.first().reportedZar, 0.001)

        // Distribution checks
        assertEquals(3, fullSnapshot.distribution.totalTracks)
        assertEquals(1, fullSnapshot.distribution.releasedCount)
        assertEquals(2, fullSnapshot.distribution.scheduledOrPipelineCount)
        assertEquals(2, fullSnapshot.distribution.validIsrcCount) // t1 & t2
        assertEquals(67, fullSnapshot.distribution.validIsrcPct)
        assertEquals(1, fullSnapshot.distribution.dspBundleReadyCount) // only t1 has ISRC + UPC + genre + date
        assertEquals(1, fullSnapshot.distribution.proLinkedCount)
        assertEquals(1, fullSnapshot.distribution.distributorPortalsLive)
        assertEquals(2, fullSnapshot.distribution.distributorPortalsTotal)

        // Campaign reach checks
        assertEquals(9, fullSnapshot.campaignReach.totalOutreachUnits)
        assertEquals(5, fullSnapshot.campaignReach.activeReachedUnits) // 2 radio + 1 social + 1 invite + 1 deal
        assertEquals(4, fullSnapshot.campaignReach.convertedUnits) // 1 radio added + 1 social + 1 invite accepted + 1 deal delivered
        assertEquals(1, fullSnapshot.campaignReach.atRiskCampaigns)
        assertEquals(4, fullSnapshot.campaignReach.channels.size)

        // Genre filter checks
        val amapianoSnapshot = AnalyticsAggregator.buildSnapshot(
            tracks = tracks,
            royaltyStatements = statements,
            radioPitches = pitches,
            socialPosts = socials,
            invites = invites,
            brandDeals = deals,
            integrations = integrations,
            timeframe = AnalyticsTimeframe.SIX_MONTHS,
            selectedGenre = "Amapiano"
        )
        assertEquals(1, amapianoSnapshot.distribution.totalTracks)
        assertEquals(0, amapianoSnapshot.distribution.releasedCount)
        assertTrue(amapianoSnapshot.availableGenres.contains("All"))
        assertTrue(amapianoSnapshot.availableGenres.contains("Afro Tech"))

        // CSV export checks
        val csv = AnalyticsAggregator.buildAnalyticsReportCsv(fullSnapshot)
        assertTrue(csv.contains("Royalty Trend"))
        assertTrue(csv.contains("Distribution Cadence"))
        assertTrue(csv.contains("Campaign Reach"))
        assertTrue(csv.contains("Radio Plug"))
    }
}
