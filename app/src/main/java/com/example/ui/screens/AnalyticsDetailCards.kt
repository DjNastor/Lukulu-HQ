package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.data.RoyaltyStatementEntity
import com.example.ui.analytics.AnalyticsAggregator
import com.example.ui.analytics.CampaignReachSummary
import com.example.ui.analytics.DistributionAnalyticsSummary
import com.example.ui.analytics.RoyaltyAnalyticsSummary
import com.example.ui.components.AreaSeriesPoint
import com.example.ui.components.DonutSegmentItem
import com.example.ui.components.GroupedBarItem
import com.example.ui.components.LukuluAreaTrendChart
import com.example.ui.components.LukuluDonutBreakdownChart
import com.example.ui.components.LukuluGlassCard
import com.example.ui.components.LukuluGroupedBarChart
import com.example.ui.components.SelectablePill
import com.example.ui.components.StatusPill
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
import kotlin.math.roundToInt

private val ChartBlue = Color(0xFF64B5F6)
private val ChartPurple = Color(0xFFB388FF)

@Composable
fun RoyaltyTrendsSectionCard(
    royalty: RoyaltyAnalyticsSummary,
    onAddOrEditStatement: (RoyaltyStatementEntity?) -> Unit,
    onOpenRoyaltiesDesk: () -> Unit
) {
    var metricMode by remember { mutableStateOf("ZAR") }

    val chartPoints = remember(royalty.monthlySeries, metricMode) {
        royalty.monthlySeries.map { pt ->
            when (metricMode) {
                "Progress" -> AreaSeriesPoint(
                    label = pt.label,
                    primaryValue = pt.avgProgressPct,
                    secondaryValue = pt.activeTracksEligible.toFloat(),
                    tooltipTitle = "${pt.label} (${pt.monthKey})",
                    primaryFormatted = "${pt.avgProgressPct.roundToInt()}% collected",
                    secondaryFormatted = "${pt.activeTracksEligible} ISRC tracks"
                )
                "Eligible" -> AreaSeriesPoint(
                    label = pt.label,
                    primaryValue = pt.activeTracksEligible.toFloat(),
                    secondaryValue = pt.avgProgressPct,
                    tooltipTitle = "${pt.label} (${pt.monthKey})",
                    primaryFormatted = "${pt.activeTracksEligible} royalty-ready tracks",
                    secondaryFormatted = "${pt.avgProgressPct.roundToInt()}% progress"
                )
                else -> AreaSeriesPoint(
                    label = pt.label,
                    primaryValue = pt.reportedZar.toFloat(),
                    secondaryValue = pt.avgProgressPct,
                    tooltipTitle = "${pt.label} (${pt.monthKey})",
                    primaryFormatted = AnalyticsAggregator.formatZar(pt.reportedZar),
                    secondaryFormatted = "${pt.avgProgressPct.roundToInt()}% progress"
                )
            }
        }
    }

    LukuluGlassCard(modifier = Modifier.testTag("analytics_royalty_card")) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text("MONTHLY ROYALTY TRENDS", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                Text(
                    text = "${royalty.statementCount} statements • ${royalty.pendingTbdCount} TBD pending",
                    style = MaterialTheme.typography.labelSmall,
                    color = InkMuted
                )
            }
            OutlinedButton(
                onClick = { onAddOrEditStatement(null) },
                border = BorderStroke(1.dp, NeonLime.copy(alpha = 0.55f)),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = NeonLime),
                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                modifier = Modifier
                    .height(48.dp)
                    .testTag("analytics_log_royalty_button")
            ) {
                Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.size(4.dp))
                Text("Log Statement", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold))
            }
        }

        Spacer(Modifier.height(10.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            listOf("ZAR" to "Payout (R)", "Progress" to "Progress %", "Eligible" to "ISRC Catalog").forEach { (key, label) ->
                SelectablePill(
                    label = label,
                    selected = metricMode == key,
                    onClick = { metricMode = key },
                    modifier = Modifier.weight(1f)
                )
            }
        }

        Spacer(Modifier.height(12.dp))
        LukuluAreaTrendChart(
            points = chartPoints,
            primarySeriesLabel = when (metricMode) {
                "Progress" -> "Collection Progress"
                "Eligible" -> "Eligible Tracks"
                else -> "Monthly Payout"
            },
            secondarySeriesLabel = when (metricMode) {
                "Progress" -> "ISRC Catalog"
                "Eligible" -> "Collection %"
                else -> "Collection %"
            },
            primaryColor = if (metricMode == "ZAR") LabelGold else NeonLime,
            secondaryColor = if (metricMode == "ZAR") NeonLime else LabelGold,
            yAxisFormatter = { v ->
                when (metricMode) {
                    "Progress" -> "${v.roundToInt()}%"
                    "Eligible" -> "${v.roundToInt()}"
                    else -> if (v >= 1000f) "R${(v / 1000f).roundToInt()}k" else "R${"%.2f".format(v)}"
                }
            },
            emptyMessage = "Log a monthly royalty statement to plot payout curves."
        )

        Spacer(Modifier.height(12.dp))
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
                    Text("Payout Threshold (R1,000 min)", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                    Text(
                        text = "${AnalyticsAggregator.formatZar(royalty.totalReportedZar)} / R1,000 (${royalty.thresholdProgressPct}%)",
                        style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                        color = if (royalty.thresholdProgressPct >= 100) SuccessGreen else LabelGold
                    )
                }
                LinearProgressIndicator(
                    progress = { royalty.thresholdProgressPct / 100f },
                    color = if (royalty.thresholdProgressPct >= 100) SuccessGreen else LabelGold,
                    trackColor = BorderLine,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(6.dp)
                        .clip(RoundedCornerShape(999.dp))
                )
            }
        }

        Spacer(Modifier.height(10.dp))
        royalty.carrierBreakdown.take(5).forEach { st ->
            Surface(
                color = CardSurfaceHigh,
                shape = RoundedCornerShape(10.dp),
                border = BorderStroke(1.dp, BorderLine),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 6.dp)
                    .clickable { onAddOrEditStatement(st) }
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(st.carrier, style = MaterialTheme.typography.labelLarge, color = InkPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text("${st.period} • ${st.note}", style = MaterialTheme.typography.labelSmall, color = InkMuted, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text(
                            text = st.amountLabel,
                            style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                            color = if (st.amountLabel.equals("TBD", true)) InkMuted else LabelGold
                        )
                        Text("${st.progressPct}% tracked", style = MaterialTheme.typography.labelSmall, color = NeonLime)
                    }
                }
            }
        }

        OutlinedButton(
            onClick = onOpenRoyaltiesDesk,
            border = BorderStroke(1.dp, BorderStrong),
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp)
                .testTag("analytics_open_royalties_button")
        ) {
            Text("Open Royalties & Invoices Desk →", color = InkPrimary, style = MaterialTheme.typography.labelMedium)
        }
    }
}

@Composable
fun DistributionPerformanceSectionCard(
    dist: DistributionAnalyticsSummary,
    onOpenCatalog: () -> Unit,
    onOpenReleasePlanner: () -> Unit
) {
    val barItems = remember(dist.monthlyCadence) {
        dist.monthlyCadence.map { pt ->
            GroupedBarItem(
                label = pt.label,
                primaryValue = pt.releasedCount.toFloat(),
                secondaryValue = pt.pipelineCount.toFloat(),
                tooltipTitle = "${pt.label} (${pt.monthKey}) • ${pt.totalCount} tracks",
                primaryFormatted = "${pt.releasedCount} released",
                secondaryFormatted = "${pt.pipelineCount} scheduled/pipeline"
            )
        }
    }

    val stageColors = mapOf(
        "Released" to SuccessGreen,
        "Scheduled" to ChartBlue,
        "Ready" to NeonLime,
        "Mastering" to LabelGold,
        "Mixing" to ChartPurple,
        "Planning" to InkMuted
    )

    val donutSegments = remember(dist.stageBreakdown) {
        dist.stageBreakdown.map { st ->
            DonutSegmentItem(
                label = st.name,
                value = st.count,
                sharePct = st.sharePct,
                color = stageColors[st.name] ?: InkMuted
            )
        }
    }

    LukuluGlassCard(modifier = Modifier.testTag("analytics_distribution_card")) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text("DISTRIBUTION PERFORMANCE", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                Text(
                    text = "${dist.totalTracks} tracks • ${dist.distributorPortalsLive}/${dist.distributorPortalsTotal} DSP/PRO portals live",
                    style = MaterialTheme.typography.labelSmall,
                    color = InkMuted
                )
            }
            StatusPill(
                text = "${dist.dspBundleReadyPct}% DSP READY",
                accentColor = if (dist.dspBundleReadyPct >= 70) SuccessGreen else LabelGold,
                backgroundColor = (if (dist.dspBundleReadyPct >= 70) SuccessGreen else LabelGold).copy(alpha = 0.14f)
            )
        }

        Spacer(Modifier.height(12.dp))
        Text("MONTHLY RELEASE CADENCE", style = MaterialTheme.typography.labelSmall, color = LabelGold)
        Spacer(Modifier.height(6.dp))
        LukuluGroupedBarChart(
            items = barItems,
            primarySeriesLabel = "Released",
            secondarySeriesLabel = "Scheduled / Pipeline",
            primaryColor = NeonLime,
            secondaryColor = ChartBlue,
            emptyMessage = "No dated releases match the selected genre filter."
        )

        Spacer(Modifier.height(14.dp))
        Text("CATALOG PIPELINE BREAKDOWN", style = MaterialTheme.typography.labelSmall, color = LabelGold)
        Spacer(Modifier.height(8.dp))
        LukuluDonutBreakdownChart(
            segments = donutSegments,
            centerLabel = "Tracks",
            centerValue = "${dist.totalTracks}"
        )

        Spacer(Modifier.height(14.dp))
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            DistributionReadinessRow("Valid ISRC Assigned", "${dist.validIsrcCount}/${dist.totalTracks}", dist.validIsrcPct, NeonLime)
            DistributionReadinessRow("UPC Barcode Linked", "${dist.upcCount}/${dist.totalTracks}", dist.upcPct, ChartBlue)
            DistributionReadinessRow("Full DSP Delivery Bundle", "${dist.dspBundleReadyCount}/${dist.totalTracks}", dist.dspBundleReadyPct, SuccessGreen)
            DistributionReadinessRow("PRO / Split Registered", "${dist.proLinkedCount}/${dist.totalTracks}", dist.proLinkedPct, LabelGold)
        }

        if (dist.topGenres.isNotEmpty()) {
            Spacer(Modifier.height(12.dp))
            Text("TOP CATALOG GENRES", style = MaterialTheme.typography.labelSmall, color = InkMuted)
            Spacer(Modifier.height(6.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                dist.topGenres.take(3).forEach { g ->
                    StatusPill(
                        text = "${g.name} (${g.sharePct}%)",
                        accentColor = InkPrimary,
                        backgroundColor = CardSurfaceHigh
                    )
                }
            }
        }

        Spacer(Modifier.height(12.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            OutlinedButton(
                onClick = onOpenCatalog,
                border = BorderStroke(1.dp, BorderStrong),
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp)
            ) {
                Text("Inspect Catalog →", color = InkPrimary, style = MaterialTheme.typography.labelSmall)
            }
            OutlinedButton(
                onClick = onOpenReleasePlanner,
                border = BorderStroke(1.dp, NeonLime.copy(alpha = 0.45f)),
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp)
            ) {
                Text("Release Planner →", color = NeonLime, style = MaterialTheme.typography.labelSmall)
            }
        }
    }
}

@Composable
fun CampaignReachSectionCard(
    campaign: CampaignReachSummary,
    onOpenRadioPlug: () -> Unit,
    onOpenSocialDesk: () -> Unit,
    onOpenInviteCrm: () -> Unit
) {
    val barItems = remember(campaign.channels) {
        campaign.channels.map { ch ->
            GroupedBarItem(
                label = ch.channel.substringBefore(" "),
                primaryValue = ch.totalTargeted.toFloat(),
                secondaryValue = ch.activeOrReached.toFloat(),
                tooltipTitle = "${ch.channel} • ${ch.conversionPct}% active reach",
                primaryFormatted = "${ch.totalTargeted} targeted",
                secondaryFormatted = "${ch.activeOrReached} active (${ch.convertedOrCompleted} converted)"
            )
        }
    }

    LukuluGlassCard(modifier = Modifier.testTag("analytics_campaign_card")) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text("ACTIVE CAMPAIGN REACH", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                Text(
                    text = "${campaign.activeReachedUnits}/${campaign.totalOutreachUnits} active touchpoints • ${campaign.convertedUnits} converted",
                    style = MaterialTheme.typography.labelSmall,
                    color = InkMuted
                )
            }
            StatusPill(
                text = "${campaign.overallEngagementPct}% REACH",
                accentColor = if (campaign.overallEngagementPct >= 50) SuccessGreen else LabelGold,
                backgroundColor = (if (campaign.overallEngagementPct >= 50) SuccessGreen else LabelGold).copy(alpha = 0.14f)
            )
        }

        Spacer(Modifier.height(12.dp))
        LukuluGroupedBarChart(
            items = barItems,
            primarySeriesLabel = "Total Targeted",
            secondarySeriesLabel = "Active / Reached",
            primaryColor = LabelGold,
            secondaryColor = SuccessGreen,
            emptyMessage = "No outreach campaigns logged yet."
        )

        Spacer(Modifier.height(12.dp))
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            campaign.channels.forEach { ch ->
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
                            Text(ch.channel, style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.SemiBold), color = InkPrimary)
                            Text(
                                text = "${ch.activeOrReached}/${ch.totalTargeted} (${ch.conversionPct}%)",
                                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                                color = if (ch.channel == "Brand Deals" && campaign.atRiskCampaigns > 0) DangerCoral else NeonLime
                            )
                        }
                        Text(ch.detail, style = MaterialTheme.typography.labelSmall, color = InkMuted)
                        LinearProgressIndicator(
                            progress = { ch.conversionPct / 100f },
                            color = if (ch.channel == "Brand Deals" && campaign.atRiskCampaigns > 0) LabelGold else SuccessGreen,
                            trackColor = BorderLine,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(5.dp)
                                .clip(RoundedCornerShape(999.dp))
                        )
                    }
                }
            }
        }

        Spacer(Modifier.height(12.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            OutlinedButton(
                onClick = onOpenRadioPlug,
                border = BorderStroke(1.dp, BorderStrong),
                contentPadding = PaddingValues(horizontal = 8.dp),
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp)
            ) {
                Text("Radio →", color = NeonLime, style = MaterialTheme.typography.labelSmall, maxLines = 1)
            }
            OutlinedButton(
                onClick = onOpenSocialDesk,
                border = BorderStroke(1.dp, BorderStrong),
                contentPadding = PaddingValues(horizontal = 8.dp),
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp)
            ) {
                Text("Social →", color = ChartBlue, style = MaterialTheme.typography.labelSmall, maxLines = 1)
            }
            OutlinedButton(
                onClick = onOpenInviteCrm,
                border = BorderStroke(1.dp, BorderStrong),
                contentPadding = PaddingValues(horizontal = 8.dp),
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp)
            ) {
                Text("Invites →", color = LabelGold, style = MaterialTheme.typography.labelSmall, maxLines = 1)
            }
        }
    }
}

@Composable
private fun DistributionReadinessRow(
    label: String,
    detail: String,
    percent: Int,
    barColor: Color
) {
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(label, style = MaterialTheme.typography.labelSmall, color = InkPrimary)
            Text(
                text = "$detail ($percent%)",
                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                color = barColor
            )
        }
        LinearProgressIndicator(
            progress = { percent.coerceIn(0, 100) / 100f },
            color = barColor,
            trackColor = BorderLine,
            modifier = Modifier
                .fillMaxWidth()
                .height(6.dp)
                .clip(RoundedCornerShape(999.dp))
        )
    }
}

@Composable
fun LogRoyaltyStatementDialog(
    initial: RoyaltyStatementEntity?,
    onDismiss: () -> Unit,
    onSave: (RoyaltyStatementEntity) -> Unit
) {
    var carrier by remember { mutableStateOf(initial?.carrier ?: "SAMRO / CAPASSO") }
    var amountLabel by remember { mutableStateOf(initial?.amountLabel ?: "R0.00") }
    var period by remember { mutableStateOf(initial?.period ?: "2026-11") }
    var note by remember { mutableStateOf(initial?.note ?: "") }
    var progressText by remember { mutableStateOf((initial?.progressPct ?: 50).toString()) }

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
                        text = if (initial == null) "Log Royalty Statement" else "Update Royalty Statement",
                        style = MaterialTheme.typography.titleLarge,
                        color = InkPrimary
                    )
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = InkMuted)
                    }
                }
                OutlinedTextField(
                    value = carrier,
                    onValueChange = { carrier = it },
                    label = { Text("Distributor / PRO / Carrier *") },
                    singleLine = true,
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("royalty_carrier_input")
                )
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = amountLabel,
                        onValueChange = { amountLabel = it },
                        label = { Text("Amount (e.g. R850.00)") },
                        singleLine = true,
                        colors = lukuluTextFieldColors(),
                        modifier = Modifier
                            .weight(1f)
                            .testTag("royalty_amount_input")
                    )
                    OutlinedTextField(
                        value = period,
                        onValueChange = { period = it },
                        label = { Text("Period (YYYY-MM)") },
                        singleLine = true,
                        colors = lukuluTextFieldColors(),
                        modifier = Modifier
                            .weight(1f)
                            .testTag("royalty_period_input")
                    )
                }
                OutlinedTextField(
                    value = progressText,
                    onValueChange = { progressText = it.filter { ch -> ch.isDigit() } },
                    label = { Text("Collection Progress % (0-100)") },
                    singleLine = true,
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = note,
                    onValueChange = { note = it },
                    label = { Text("Notes / Reference") },
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier.fillMaxWidth()
                )
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                    OutlinedButton(onClick = onDismiss, modifier = Modifier.height(48.dp)) {
                        Text("Cancel", color = InkPrimary)
                    }
                    Spacer(Modifier.size(8.dp))
                    Button(
                        onClick = {
                            val id = initial?.id ?: "roy-${carrier.lowercase().replace(Regex("[^a-z0-9]+"), "-")}-${System.currentTimeMillis() % 10000}"
                            val pct = (progressText.toIntOrNull() ?: 0).coerceIn(0, 100)
                            onSave(
                                RoyaltyStatementEntity(
                                    id = id,
                                    carrier = carrier.trim(),
                                    amountLabel = amountLabel.trim().ifBlank { "TBD" },
                                    period = period.trim().ifBlank { "2026-12" },
                                    note = note.trim().ifBlank { "Logged in Lukulu Analytics" },
                                    progressPct = pct
                                )
                            )
                        },
                        enabled = carrier.isNotBlank(),
                        colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                        modifier = Modifier
                            .height(48.dp)
                            .testTag("royalty_save_button")
                    ) {
                        Text("Save Statement", style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold))
                    }
                }
            }
        }
    }
}
