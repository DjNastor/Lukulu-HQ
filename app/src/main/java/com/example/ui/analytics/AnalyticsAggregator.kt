package com.example.ui.analytics

import com.example.data.BrandDealEntity
import com.example.data.IntegrationConnectionEntity
import com.example.data.InviteEntity
import com.example.data.IsrcValidator
import com.example.data.RadioPitchEntity
import com.example.data.RoyaltyStatementEntity
import com.example.data.SocialPostEntity
import com.example.data.TrackEntity
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.math.roundToInt

enum class AnalyticsTimeframe(val label: String, val monthCount: Int?) {
    SIX_MONTHS("6M", 6),
    TWELVE_MONTHS("12M", 12),
    ALL("All", null)
}

data class MonthlyRoyaltyPoint(
    val monthKey: String,
    val label: String,
    val reportedZar: Double,
    val avgProgressPct: Float,
    val statementCount: Int,
    val activeTracksEligible: Int
)

data class MonthlyDistributionPoint(
    val monthKey: String,
    val label: String,
    val releasedCount: Int,
    val pipelineCount: Int
) {
    val totalCount: Int get() = releasedCount + pipelineCount
}

data class ChannelReachMetric(
    val channel: String,
    val totalTargeted: Int,
    val activeOrReached: Int,
    val convertedOrCompleted: Int,
    val conversionPct: Int,
    val detail: String
)

data class NamedCount(
    val name: String,
    val count: Int,
    val sharePct: Int
)

data class RoyaltyAnalyticsSummary(
    val totalReportedZar: Double,
    val payoutThresholdZar: Double,
    val thresholdProgressPct: Int,
    val statementCount: Int,
    val settledOrActiveCount: Int,
    val pendingTbdCount: Int,
    val avgCollectionProgressPct: Int,
    val monthlySeries: List<MonthlyRoyaltyPoint>,
    val carrierBreakdown: List<RoyaltyStatementEntity>
)

data class DistributionAnalyticsSummary(
    val totalTracks: Int,
    val releasedCount: Int,
    val scheduledOrPipelineCount: Int,
    val validIsrcCount: Int,
    val validIsrcPct: Int,
    val upcCount: Int,
    val upcPct: Int,
    val dspBundleReadyCount: Int,
    val dspBundleReadyPct: Int,
    val proLinkedCount: Int,
    val proLinkedPct: Int,
    val stageBreakdown: List<NamedCount>,
    val topGenres: List<NamedCount>,
    val monthlyCadence: List<MonthlyDistributionPoint>,
    val distributorPortalsLive: Int,
    val distributorPortalsTotal: Int
)

data class CampaignReachSummary(
    val totalOutreachUnits: Int,
    val activeReachedUnits: Int,
    val convertedUnits: Int,
    val overallEngagementPct: Int,
    val atRiskCampaigns: Int,
    val channels: List<ChannelReachMetric>,
    val socialPlatformSplit: List<NamedCount>,
    val radioStatusSplit: List<NamedCount>
)

data class LukuluAnalyticsSnapshot(
    val timeframe: AnalyticsTimeframe,
    val selectedGenre: String,
    val availableGenres: List<String>,
    val royalty: RoyaltyAnalyticsSummary,
    val distribution: DistributionAnalyticsSummary,
    val campaignReach: CampaignReachSummary
)

object AnalyticsAggregator {

    const val CONTENT_CONNECT_THRESHOLD_ZAR = 1000.0

    private val shortLabelFmt = DateTimeFormatter.ofPattern("MMM yy", Locale.ENGLISH)

    private val monthNameMap = mapOf(
        "jan" to 1, "january" to 1,
        "feb" to 2, "february" to 2,
        "mar" to 3, "march" to 3,
        "apr" to 4, "april" to 4,
        "may" to 5,
        "jun" to 6, "june" to 6,
        "jul" to 7, "july" to 7,
        "aug" to 8, "august" to 8,
        "sep" to 9, "sept" to 9, "september" to 9,
        "oct" to 10, "october" to 10,
        "nov" to 11, "november" to 11,
        "dec" to 12, "december" to 12
    )

    fun buildSnapshot(
        tracks: List<TrackEntity>,
        royaltyStatements: List<RoyaltyStatementEntity>,
        radioPitches: List<RadioPitchEntity>,
        socialPosts: List<SocialPostEntity>,
        invites: List<InviteEntity>,
        brandDeals: List<BrandDealEntity>,
        integrations: List<IntegrationConnectionEntity>,
        timeframe: AnalyticsTimeframe = AnalyticsTimeframe.SIX_MONTHS,
        selectedGenre: String = "All"
    ): LukuluAnalyticsSnapshot {
        val availableGenres = buildList {
            add("All")
            addAll(
                tracks.map { it.genre.trim() }
                    .filter { it.isNotBlank() }
                    .groupingBy { it }
                    .eachCount()
                    .entries
                    .sortedByDescending { it.value }
                    .take(6)
                    .map { it.key }
            )
        }

        val genreTracks = if (selectedGenre == "All") {
            tracks
        } else {
            tracks.filter { it.genre.equals(selectedGenre, ignoreCase = true) }
        }

        val royalty = computeRoyalties(royaltyStatements, genreTracks, timeframe)
        val distribution = computeDistribution(genreTracks, integrations, timeframe)
        val campaignReach = computeCampaignReach(radioPitches, socialPosts, invites, brandDeals)

        return LukuluAnalyticsSnapshot(
            timeframe = timeframe,
            selectedGenre = selectedGenre,
            availableGenres = availableGenres,
            royalty = royalty,
            distribution = distribution,
            campaignReach = campaignReach
        )
    }

    private fun computeRoyalties(
        statements: List<RoyaltyStatementEntity>,
        tracks: List<TrackEntity>,
        timeframe: AnalyticsTimeframe
    ): RoyaltyAnalyticsSummary {
        var totalZar = 0.0
        var settledOrActive = 0
        var pendingTbd = 0

        val monthBucketZar = sortedMapOf<YearMonth, Double>()
        val monthBucketProgress = sortedMapOf<YearMonth, MutableList<Int>>()
        val monthBucketCount = sortedMapOf<YearMonth, Int>()

        val eligibleTracksByMonth = tracks
            .filter { it.isrc.isNotBlank() && IsrcValidator.isValidFormat(it.isrc) }
            .mapNotNull { parseYearMonth(it.releaseDate) }
            .sorted()

        statements.forEach { st ->
            val amount = parseZarAmount(st.amountLabel)
            val isTbd = st.amountLabel.isBlank() ||
                st.amountLabel.equals("TBD", ignoreCase = true) ||
                st.amountLabel == "—"
            if (isTbd) pendingTbd++ else settledOrActive++
            totalZar += amount

            val months = parsePeriodMonths(st.period)
            if (months.isNotEmpty()) {
                val perMonthAmount = amount / months.size.toDouble()
                months.forEach { ym ->
                    monthBucketZar[ym] = (monthBucketZar[ym] ?: 0.0) + perMonthAmount
                    monthBucketProgress.getOrPut(ym) { mutableListOf() }.add(st.progressPct.coerceIn(0, 100))
                    monthBucketCount[ym] = (monthBucketCount[ym] ?: 0) + 1
                }
            }
        }

        // Also anchor recent release months where catalog has ISRC-ready releases if statement periods are sparse
        val releaseMonths = eligibleTracksByMonth.distinct()
        val combinedMonths = (monthBucketZar.keys + releaseMonths).toSortedSet()
        val slicedMonths = timeframe.monthCount?.let { limit ->
            if (combinedMonths.size > limit) combinedMonths.toList().takeLast(limit) else combinedMonths.toList()
        } ?: combinedMonths.toList()

        val monthlySeries = slicedMonths.map { ym ->
            val zar = monthBucketZar[ym] ?: 0.0
            val progList = monthBucketProgress[ym]
            val avgProg = if (!progList.isNullOrEmpty()) {
                progList.average().toFloat()
            } else if (statements.isNotEmpty()) {
                statements.map { it.progressPct }.average().toFloat()
            } else 0f
            val eligibleCount = eligibleTracksByMonth.count { !it.isAfter(ym) }
            MonthlyRoyaltyPoint(
                monthKey = ym.toString(),
                label = ym.format(shortLabelFmt),
                reportedZar = zar,
                avgProgressPct = avgProg.coerceIn(0f, 100f),
                statementCount = monthBucketCount[ym] ?: 0,
                activeTracksEligible = eligibleCount
            )
        }

        val avgProgress = if (statements.isEmpty()) 0 else {
            statements.map { it.progressPct.coerceIn(0, 100) }.average().roundToInt()
        }
        val thresholdPct = ((totalZar / CONTENT_CONNECT_THRESHOLD_ZAR) * 100.0)
            .roundToInt()
            .coerceIn(0, 100)

        return RoyaltyAnalyticsSummary(
            totalReportedZar = totalZar,
            payoutThresholdZar = CONTENT_CONNECT_THRESHOLD_ZAR,
            thresholdProgressPct = thresholdPct,
            statementCount = statements.size,
            settledOrActiveCount = settledOrActive,
            pendingTbdCount = pendingTbd,
            avgCollectionProgressPct = avgProgress,
            monthlySeries = monthlySeries,
            carrierBreakdown = statements.sortedByDescending { parseZarAmount(it.amountLabel) }
        )
    }

    private fun computeDistribution(
        tracks: List<TrackEntity>,
        integrations: List<IntegrationConnectionEntity>,
        timeframe: AnalyticsTimeframe
    ): DistributionAnalyticsSummary {
        val total = tracks.size
        val denom = total.coerceAtLeast(1)

        val releasedCount = tracks.count { it.stage.equals("Released", ignoreCase = true) }
        val scheduledOrPipelineCount = (total - releasedCount).coerceAtLeast(0)
        val validIsrcCount = tracks.count { it.isrc.isNotBlank() && IsrcValidator.isValidFormat(it.isrc) }
        val upcCount = tracks.count { it.upc.isNotBlank() }
        val dspBundleReadyCount = tracks.count {
            it.isrc.isNotBlank() && IsrcValidator.isValidFormat(it.isrc) &&
                it.upc.isNotBlank() && it.genre.isNotBlank() && it.releaseDate.isNotBlank()
        }
        val proLinkedCount = tracks.count {
            it.registrationsJson.contains("SAMRO", ignoreCase = true) ||
                it.registrationsJson.contains("CAPASSO", ignoreCase = true) ||
                it.registrationsJson.contains("SAMPRA", ignoreCase = true) ||
                (it.splitsJson != "[]" && it.splitsJson.isNotBlank())
        }

        val canonicalStages = listOf("Released", "Scheduled", "Ready", "Mastering", "Mixing", "Planning")
        val stageCounts = tracks.groupingBy {
            val s = it.stage.trim()
            canonicalStages.firstOrNull { c -> c.equals(s, ignoreCase = true) } ?: "Planning"
        }.eachCount()
        val stageBreakdown = canonicalStages.mapNotNull { st ->
            val cnt = stageCounts[st] ?: 0
            if (cnt == 0) null else NamedCount(st, cnt, ((cnt * 100f) / denom).roundToInt())
        }

        val topGenres = tracks.groupingBy { it.genre.trim().ifBlank { "Unspecified" } }
            .eachCount()
            .entries
            .sortedByDescending { it.value }
            .take(6)
            .map { (g, cnt) ->
                NamedCount(g, cnt, ((cnt * 100f) / denom).roundToInt())
            }

        val monthBuckets = sortedMapOf<YearMonth, Pair<Int, Int>>()
        tracks.forEach { t ->
            val ym = parseYearMonth(t.releaseDate) ?: return@forEach
            val prev = monthBuckets[ym] ?: (0 to 0)
            monthBuckets[ym] = if (t.stage.equals("Released", ignoreCase = true)) {
                (prev.first + 1) to prev.second
            } else {
                prev.first to (prev.second + 1)
            }
        }
        val allDistMonths = monthBuckets.keys.toList()
        val slicedDistMonths = timeframe.monthCount?.let { limit ->
            if (allDistMonths.size > limit) allDistMonths.takeLast(limit) else allDistMonths
        } ?: allDistMonths

        val monthlyCadence = slicedDistMonths.map { ym ->
            val (rel, pipe) = monthBuckets[ym] ?: (0 to 0)
            MonthlyDistributionPoint(
                monthKey = ym.toString(),
                label = ym.format(shortLabelFmt),
                releasedCount = rel,
                pipelineCount = pipe
            )
        }

        val distPortals = integrations.filter {
            it.category in listOf("Distribution", "Rights", "A&R")
        }

        return DistributionAnalyticsSummary(
            totalTracks = total,
            releasedCount = releasedCount,
            scheduledOrPipelineCount = scheduledOrPipelineCount,
            validIsrcCount = validIsrcCount,
            validIsrcPct = if (total == 0) 0 else ((validIsrcCount * 100f) / denom).roundToInt(),
            upcCount = upcCount,
            upcPct = if (total == 0) 0 else ((upcCount * 100f) / denom).roundToInt(),
            dspBundleReadyCount = dspBundleReadyCount,
            dspBundleReadyPct = if (total == 0) 0 else ((dspBundleReadyCount * 100f) / denom).roundToInt(),
            proLinkedCount = proLinkedCount,
            proLinkedPct = if (total == 0) 0 else ((proLinkedCount * 100f) / denom).roundToInt(),
            stageBreakdown = stageBreakdown,
            topGenres = topGenres,
            monthlyCadence = monthlyCadence,
            distributorPortalsLive = distPortals.count { it.status == "LIVE" || it.sessionVerified },
            distributorPortalsTotal = distPortals.size
        )
    }

    private fun computeCampaignReach(
        radioPitches: List<RadioPitchEntity>,
        socialPosts: List<SocialPostEntity>,
        invites: List<InviteEntity>,
        brandDeals: List<BrandDealEntity>
    ): CampaignReachSummary {
        val radioActive = radioPitches.count {
            it.status in listOf("Approved to send", "Sent", "Replied", "Added")
        }
        val radioConverted = radioPitches.count { it.status in listOf("Replied", "Added") }

        val socialCompleted = socialPosts.count { it.completed }
        val inviteActive = invites.count { it.status in listOf("Followed Up", "Accepted") }
        val inviteAccepted = invites.count { it.status == "Accepted" }
        val dealActive = brandDeals.count { !it.atRisk }
        val dealDelivered = brandDeals.count { it.status.contains("Delivered", ignoreCase = true) }
        val atRiskDeals = brandDeals.count { it.atRisk }

        fun pct(num: Int, den: Int): Int = if (den <= 0) 0 else ((num * 100f) / den).roundToInt().coerceIn(0, 100)

        val channels = listOf(
            ChannelReachMetric(
                channel = "Radio Plug",
                totalTargeted = radioPitches.size,
                activeOrReached = radioActive,
                convertedOrCompleted = radioConverted,
                conversionPct = pct(radioActive, radioPitches.size),
                detail = "$radioActive active • $radioConverted replied/added"
            ),
            ChannelReachMetric(
                channel = "Social Desk",
                totalTargeted = socialPosts.size,
                activeOrReached = socialCompleted,
                convertedOrCompleted = socialCompleted,
                conversionPct = pct(socialCompleted, socialPosts.size),
                detail = "$socialCompleted/${socialPosts.size} campaigns published"
            ),
            ChannelReachMetric(
                channel = "Invite CRM",
                totalTargeted = invites.size,
                activeOrReached = inviteActive,
                convertedOrCompleted = inviteAccepted,
                conversionPct = pct(inviteActive, invites.size),
                detail = "$inviteActive engaged • $inviteAccepted accepted"
            ),
            ChannelReachMetric(
                channel = "Brand Deals",
                totalTargeted = brandDeals.size,
                activeOrReached = dealActive,
                convertedOrCompleted = dealDelivered,
                conversionPct = pct(dealActive, brandDeals.size),
                detail = "$dealDelivered delivered • $atRiskDeals at-risk"
            )
        )

        val totalUnits = channels.sumOf { it.totalTargeted }
        val activeUnits = channels.sumOf { it.activeOrReached }
        val convertedUnits = channels.sumOf { it.convertedOrCompleted }

        val socialSplit = socialPosts.groupingBy { it.platform.ifBlank { "Social" } }
            .eachCount()
            .entries
            .sortedByDescending { it.value }
            .map { (p, cnt) -> NamedCount(p, cnt, pct(cnt, socialPosts.size)) }

        val radioSplit = radioPitches.groupingBy { it.status.ifBlank { "Draft" } }
            .eachCount()
            .entries
            .sortedByDescending { it.value }
            .map { (s, cnt) -> NamedCount(s, cnt, pct(cnt, radioPitches.size)) }

        return CampaignReachSummary(
            totalOutreachUnits = totalUnits,
            activeReachedUnits = activeUnits,
            convertedUnits = convertedUnits,
            overallEngagementPct = pct(activeUnits, totalUnits),
            atRiskCampaigns = atRiskDeals,
            channels = channels,
            socialPlatformSplit = socialSplit,
            radioStatusSplit = radioSplit
        )
    }

    fun parseZarAmount(raw: String): Double {
        val clean = raw.trim()
        if (clean.isBlank() || clean.equals("TBD", ignoreCase = true) || clean == "—") return 0.0
        val numeric = clean.replace(Regex("[^0-9.,]"), "").replace(",", "")
        return numeric.toDoubleOrNull() ?: 0.0
    }

    fun formatZar(amount: Double): String {
        return "R%,.2f".format(Locale.ENGLISH, amount)
    }

    fun parseYearMonth(raw: String): YearMonth? {
        val clean = raw.trim()
        if (clean.length < 7) return null
        if (Regex("^\\d{4}-\\d{2}-\\d{2}.*").matches(clean)) {
            return runCatching { YearMonth.from(LocalDate.parse(clean.take(10))) }.getOrNull()
        }
        if (Regex("^\\d{4}-\\d{2}$").matches(clean)) {
            return runCatching { YearMonth.parse(clean) }.getOrNull()
        }
        return null
    }

    fun parsePeriodMonths(periodRaw: String): List<YearMonth> {
        val clean = periodRaw.trim()
        if (clean.isBlank() || clean == "—" || clean.equals("Need check", ignoreCase = true)) {
            return emptyList()
        }
        parseYearMonth(clean)?.let { return listOf(it) }

        // Pattern: "Mar-Aug 2025" or "Mar - Aug 2025"
        val rangeMatch = Regex("^([A-Za-z]+)\\s*-\\s*([A-Za-z]+)\\s+(\\d{4})$").find(clean)
        if (rangeMatch != null) {
            val startM = monthNameMap[rangeMatch.groupValues[1].lowercase()]
            val endM = monthNameMap[rangeMatch.groupValues[2].lowercase()]
            val year = rangeMatch.groupValues[3].toIntOrNull()
            if (startM != null && endM != null && year != null) {
                val startYm = YearMonth.of(year, startM)
                val endYm = YearMonth.of(if (endM < startM) year + 1 else year, endM)
                return buildList {
                    var cur = startYm
                    var guard = 0
                    while (!cur.isAfter(endYm) && guard < 24) {
                        add(cur)
                        cur = cur.plusMonths(1)
                        guard++
                    }
                }
            }
        }

        // Pattern: "Q1 2026"
        val quarterMatch = Regex("^Q([1-4])\\s+(\\d{4})$", RegexOption.IGNORE_CASE).find(clean)
        if (quarterMatch != null) {
            val q = quarterMatch.groupValues[1].toIntOrNull() ?: 1
            val year = quarterMatch.groupValues[2].toIntOrNull() ?: 2026
            val firstMonth = (q - 1) * 3 + 1
            return (0..2).map { YearMonth.of(year, firstMonth + it) }
        }

        // Pattern: "Oct 2026"
        val singleNameMatch = Regex("^([A-Za-z]+)\\s+(\\d{4})$").find(clean)
        if (singleNameMatch != null) {
            val m = monthNameMap[singleNameMatch.groupValues[1].lowercase()]
            val y = singleNameMatch.groupValues[2].toIntOrNull()
            if (m != null && y != null) return listOf(YearMonth.of(y, m))
        }

        return emptyList()
    }

    fun buildAnalyticsReportCsv(snapshot: LukuluAnalyticsSnapshot): String {
        return buildString {
            appendLine("Section,Metric,PeriodOrCategory,PrimaryValue,SecondaryValue,PercentOrNote")
            snapshot.royalty.monthlySeries.forEach { pt ->
                appendLine("Royalty Trend,\"${pt.label}\",\"${pt.monthKey}\",\"${formatZar(pt.reportedZar)}\",\"${pt.activeTracksEligible} ISRC tracks\",\"${pt.avgProgressPct.roundToInt()}% collection\"")
            }
            snapshot.distribution.monthlyCadence.forEach { pt ->
                appendLine("Distribution Cadence,\"${pt.label}\",\"${pt.monthKey}\",${pt.releasedCount},${pt.pipelineCount},\"${pt.totalCount} total\"")
            }
            snapshot.distribution.topGenres.forEach { g ->
                appendLine("Genre Distribution,\"${g.name}\",\"Catalog\",${g.count},${g.sharePct}%,\"${snapshot.distribution.totalTracks} tracks\"")
            }
            snapshot.campaignReach.channels.forEach { ch ->
                appendLine("Campaign Reach,\"${ch.channel}\",\"Active Channels\",${ch.activeOrReached},${ch.totalTargeted},\"${ch.conversionPct}% (${ch.convertedOrCompleted} converted)\"")
            }
        }
    }
}
