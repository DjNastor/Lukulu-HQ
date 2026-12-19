package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Analytics
import androidx.compose.material.icons.filled.Download
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.RoyaltyStatementEntity
import com.example.ui.analytics.AnalyticsAggregator
import com.example.ui.analytics.AnalyticsTimeframe
import com.example.ui.analytics.LukuluAnalyticsSnapshot
import com.example.ui.components.LukuluGlassCard
import com.example.ui.components.SelectablePill
import com.example.ui.theme.BorderLine
import com.example.ui.theme.CardSurfaceHigh
import com.example.ui.theme.HeroOliveSurface
import com.example.ui.theme.InkMuted
import com.example.ui.theme.InkPrimary
import com.example.ui.theme.LabelGold
import com.example.ui.theme.NeonLime
import com.example.ui.theme.ObsidianBg
import com.example.ui.theme.SuccessGreen

@Composable
fun AnalyticsDashboardScreen(
    snapshot: LukuluAnalyticsSnapshot,
    onSelectTimeframe: (AnalyticsTimeframe) -> Unit,
    onSelectGenre: (String) -> Unit,
    onUpsertRoyaltyStatement: (RoyaltyStatementEntity) -> Unit,
    onExportAnalyticsCsv: () -> Unit,
    onOpenRoyaltiesDesk: () -> Unit,
    onOpenCatalog: () -> Unit,
    onOpenReleasePlanner: () -> Unit,
    onOpenRadioPlug: () -> Unit,
    onOpenSocialDesk: () -> Unit,
    onOpenInviteCrm: () -> Unit
) {
    var editingStatement by remember { mutableStateOf<RoyaltyStatementEntity?>(null) }
    var showLogDialog by remember { mutableStateOf(false) }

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
                .testTag("analytics_dashboard_list"),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 92.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // EXECUTIVE ANALYTICS HERO & FILTERS
            item {
                LukuluGlassCard(
                    containerColor = HeroOliveSurface,
                    borderColor = NeonLime.copy(alpha = 0.35f)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            modifier = Modifier.weight(1f),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Icon(Icons.Default.Analytics, contentDescription = null, tint = NeonLime, modifier = Modifier.size(22.dp))
                            Column {
                                Text("LABEL ANALYTICS DASHBOARD", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                                Text(
                                    text = "Royalties • Distribution • Campaign Reach",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = InkMuted
                                )
                            }
                        }
                        Button(
                            onClick = onExportAnalyticsCsv,
                            colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
                            modifier = Modifier
                                .height(48.dp)
                                .testTag("analytics_export_csv_button")
                        ) {
                            Icon(Icons.Default.Download, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("CSV", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold))
                        }
                    }

                    Spacer(Modifier.height(12.dp))

                    // Timeframe switcher (6M / 12M / All)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        AnalyticsTimeframe.entries.forEach { tf ->
                            SelectablePill(
                                label = tf.label,
                                selected = snapshot.timeframe == tf,
                                onClick = { onSelectTimeframe(tf) },
                                modifier = Modifier
                                    .weight(1f)
                                    .testTag("analytics_timeframe_${tf.label}")
                            )
                        }
                    }

                    if (snapshot.availableGenres.size > 1) {
                        Spacer(Modifier.height(8.dp))
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            snapshot.availableGenres.forEach { genre ->
                                SelectablePill(
                                    label = genre,
                                    selected = snapshot.selectedGenre.equals(genre, ignoreCase = true),
                                    onClick = { onSelectGenre(genre) }
                                )
                            }
                        }
                    }

                    Spacer(Modifier.height(12.dp))

                    // 4 Executive KPI Cards
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        AnalyticsKpiTile(
                            label = "ROYALTIES",
                            value = AnalyticsAggregator.formatZar(snapshot.royalty.totalReportedZar),
                            sub = "${snapshot.royalty.thresholdProgressPct}% of R1k",
                            accent = LabelGold,
                            modifier = Modifier.weight(1f)
                        )
                        AnalyticsKpiTile(
                            label = "RELEASED",
                            value = "${snapshot.distribution.releasedCount}",
                            sub = "of ${snapshot.distribution.totalTracks} tracks",
                            accent = NeonLime,
                            modifier = Modifier.weight(1f)
                        )
                        AnalyticsKpiTile(
                            label = "DSP READY",
                            value = "${snapshot.distribution.dspBundleReadyPct}%",
                            sub = "${snapshot.distribution.validIsrcPct}% ISRC",
                            accent = SuccessGreen,
                            modifier = Modifier.weight(1f)
                        )
                        AnalyticsKpiTile(
                            label = "REACH",
                            value = "${snapshot.campaignReach.overallEngagementPct}%",
                            sub = "${snapshot.campaignReach.activeReachedUnits}/${snapshot.campaignReach.totalOutreachUnits} live",
                            accent = InkPrimary,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }

            // 1. MONTHLY ROYALTY TRENDS
            item {
                RoyaltyTrendsSectionCard(
                    royalty = snapshot.royalty,
                    onAddOrEditStatement = { target ->
                        editingStatement = target
                        showLogDialog = true
                    },
                    onOpenRoyaltiesDesk = onOpenRoyaltiesDesk
                )
            }

            // 2. DISTRIBUTION PERFORMANCE METRICS
            item {
                DistributionPerformanceSectionCard(
                    dist = snapshot.distribution,
                    onOpenCatalog = onOpenCatalog,
                    onOpenReleasePlanner = onOpenReleasePlanner
                )
            }

            // 3. ACTIVE CAMPAIGN REACH
            item {
                CampaignReachSectionCard(
                    campaign = snapshot.campaignReach,
                    onOpenRadioPlug = onOpenRadioPlug,
                    onOpenSocialDesk = onOpenSocialDesk,
                    onOpenInviteCrm = onOpenInviteCrm
                )
            }
        }
    }

    if (showLogDialog) {
        LogRoyaltyStatementDialog(
            initial = editingStatement,
            onDismiss = {
                showLogDialog = false
                editingStatement = null
            },
            onSave = { st ->
                onUpsertRoyaltyStatement(st)
                showLogDialog = false
                editingStatement = null
            }
        )
    }
}

@Composable
private fun AnalyticsKpiTile(
    label: String,
    value: String,
    sub: String,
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
            Text(
                text = value,
                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                color = accent,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            Text(
                text = sub,
                style = MaterialTheme.typography.labelSmall,
                color = InkMuted,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}
