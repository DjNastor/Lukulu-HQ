package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.filled.Analytics
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.RadioButtonUnchecked
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.connections.ConnectionIntentHelper
import com.example.data.ActiveUrls
import com.example.data.BrandDealEntity
import com.example.data.IntegrationConnectionEntity
import com.example.data.IsrcValidator
import com.example.data.RadioPitchEntity
import com.example.data.TrackEntity
import com.example.ui.theme.BorderLine
import com.example.ui.theme.BorderStrong
import com.example.ui.theme.CardSurfaceHigh
import com.example.ui.theme.DangerCoral
import com.example.ui.theme.InkMuted
import com.example.ui.theme.InkPrimary
import com.example.ui.theme.LabelGold
import com.example.ui.theme.NeonLime
import com.example.ui.theme.SuccessGreen
import java.time.LocalDate
import kotlin.math.roundToInt

private val StageMixingBlue = Color(0xFF64B5F6)

@Composable
fun DashboardAnalyticsCard(
    tracks: List<TrackEntity>,
    brandDeals: List<BrandDealEntity>,
    radioPitches: List<RadioPitchEntity>,
    integrations: List<IntegrationConnectionEntity>,
    doneTaskCount: Int,
    openTaskCount: Int,
    onOpenApprovalsReports: () -> Unit,
    onOpenAnalyticsDashboard: () -> Unit = {}
) {
    val totalTracks = tracks.size.coerceAtLeast(1)

    val releasedCount = remember(tracks) { tracks.count { it.stage.equals("Released", ignoreCase = true) } }
    val readyCount = remember(tracks) { tracks.count { it.stage.equals("Ready", ignoreCase = true) } }
    val masteringCount = remember(tracks) { tracks.count { it.stage.equals("Mastering", ignoreCase = true) } }
    val mixingCount = remember(tracks) { tracks.count { it.stage.equals("Mixing", ignoreCase = true) } }
    val planningCount = remember(tracks) {
        (tracks.size - releasedCount - readyCount - masteringCount - mixingCount).coerceAtLeast(0)
    }

    val validIsrcCount = remember(tracks) {
        tracks.count { it.isrc.isNotBlank() && IsrcValidator.isValidFormat(it.isrc) }
    }
    val metadataCompleteCount = remember(tracks) {
        tracks.count { it.isrc.isNotBlank() && it.upc.isNotBlank() && it.genre.isNotBlank() }
    }
    val isrcPct = ((validIsrcCount * 100f) / totalTracks).roundToInt().coerceIn(0, 100)
    val metaPct = ((metadataCompleteCount * 100f) / totalTracks).roundToInt().coerceIn(0, 100)

    val engagedPitches = remember(radioPitches) {
        radioPitches.count { it.status in listOf("Sent", "Replied", "Added") }
    }
    val pitchPct = if (radioPitches.isEmpty()) 0 else ((engagedPitches * 100f) / radioPitches.size).roundToInt().coerceIn(0, 100)

    val healthyDeals = remember(brandDeals) { brandDeals.count { !it.atRisk } }
    val dealPct = if (brandDeals.isEmpty()) 0 else ((healthyDeals * 100f) / brandDeals.size).roundToInt().coerceIn(0, 100)

    val totalTasks = (doneTaskCount + openTaskCount).coerceAtLeast(1)
    val taskCompletionPct = ((doneTaskCount * 100f) / totalTasks).roundToInt().coerceIn(0, 100)

    val loggedInPortals = integrations.count { it.sessionVerified }
    val portalPct = if (integrations.isEmpty()) 0 else ((loggedInPortals * 100f) / integrations.size).roundToInt().coerceIn(0, 100)

    val segments = listOf(
        Triple("Released", releasedCount, SuccessGreen),
        Triple("Ready", readyCount, NeonLime),
        Triple("Mastering", masteringCount, LabelGold),
        Triple("Mixing", mixingCount, StageMixingBlue),
        Triple("Planning", planningCount, InkMuted)
    )

    LukuluGlassCard(modifier = Modifier.testTag("dashboard_analytics_card")) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier
                    .weight(1f)
                    .clickable { onOpenAnalyticsDashboard() }
            ) {
                Icon(Icons.Default.Analytics, contentDescription = null, tint = NeonLime, modifier = Modifier.size(20.dp))
                Column {
                    Text("LABEL ANALYTICS", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                    Text(
                        text = "${tracks.size} catalog tracks • $taskCompletionPct% ops done",
                        style = MaterialTheme.typography.labelSmall,
                        color = InkMuted
                    )
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                OutlinedButton(
                    onClick = onOpenAnalyticsDashboard,
                    border = BorderStroke(1.dp, NeonLime.copy(alpha = 0.55f)),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = NeonLime),
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                    modifier = Modifier
                        .height(48.dp)
                        .testTag("dashboard_open_analytics_button")
                ) {
                    Text("Analytics →", style = MaterialTheme.typography.labelSmall)
                }
                OutlinedButton(
                    onClick = onOpenApprovalsReports,
                    border = BorderStroke(1.dp, BorderStrong),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = LabelGold),
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                    modifier = Modifier
                        .height(48.dp)
                        .testTag("analytics_full_brief_button")
                ) {
                    Text("AI Brief", style = MaterialTheme.typography.labelSmall)
                }
            }
        }

        Spacer(Modifier.height(12.dp))
        Text("CATALOG RELEASE PIPELINE", style = MaterialTheme.typography.labelSmall, color = LabelGold)
        Spacer(Modifier.height(6.dp))

        // Stacked proportional pipeline bar using Canvas
        Canvas(
            modifier = Modifier
                .fillMaxWidth()
                .height(14.dp)
                .clip(RoundedCornerShape(8.dp))
                .background(CardSurfaceHigh)
        ) {
            val total = tracks.size.coerceAtLeast(1).toFloat()
            var startX = 0f
            segments.forEach { (_, count, color) ->
                if (count > 0) {
                    val segWidth = (count / total) * size.width
                    drawRect(
                        color = color,
                        topLeft = Offset(startX, 0f),
                        size = Size(segWidth, size.height)
                    )
                    startX += segWidth
                }
            }
        }

        Spacer(Modifier.height(10.dp))

        // Stage legend pills
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            segments.take(3).forEach { (label, count, color) ->
                StageLegendBadge(label = label, count = count, color = color, modifier = Modifier.weight(1f))
            }
        }
        Spacer(Modifier.height(6.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            segments.drop(3).forEach { (label, count, color) ->
                StageLegendBadge(label = label, count = count, color = color, modifier = Modifier.weight(1f))
            }
            StageLegendBadge(
                label = "Portals On",
                count = loggedInPortals,
                color = NeonLime,
                modifier = Modifier.weight(1f)
            )
        }

        Spacer(Modifier.height(14.dp))

        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            AnalyticsMetricBar(
                label = "Valid ISRC Readiness",
                detail = "$validIsrcCount / ${tracks.size}",
                percent = isrcPct,
                barColor = NeonLime
            )
            AnalyticsMetricBar(
                label = "Metadata Complete (ISRC + UPC + Genre)",
                detail = "$metadataCompleteCount / ${tracks.size}",
                percent = metaPct,
                barColor = SuccessGreen
            )
            AnalyticsMetricBar(
                label = "Radio Plug Engagement",
                detail = "$engagedPitches / ${radioPitches.size} pitched",
                percent = pitchPct,
                barColor = StageMixingBlue
            )
            AnalyticsMetricBar(
                label = "Brand Deals On Track • Portals ($portalPct%)",
                detail = "$healthyDeals / ${brandDeals.size} deals",
                percent = dealPct,
                barColor = LabelGold
            )
        }
    }
}

@Composable
private fun StageLegendBadge(
    label: String,
    count: Int,
    color: Color,
    modifier: Modifier = Modifier
) {
    Surface(
        color = CardSurfaceHigh,
        shape = RoundedCornerShape(8.dp),
        border = BorderStroke(1.dp, BorderLine),
        modifier = modifier
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(8.dp)
                    .clip(CircleShape)
                    .background(color)
            )
            Text(
                text = "$label: $count",
                style = MaterialTheme.typography.labelSmall,
                color = InkPrimary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

@Composable
private fun AnalyticsMetricBar(
    label: String,
    detail: String,
    percent: Int,
    barColor: Color
) {
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelSmall,
                color = InkPrimary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.weight(1f)
            )
            Text(
                text = "$detail ($percent%)",
                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                color = barColor
            )
        }
        Canvas(
            modifier = Modifier
                .fillMaxWidth()
                .height(8.dp)
                .clip(RoundedCornerShape(4.dp))
                .background(CardSurfaceHigh)
        ) {
            val fillWidth = (percent.coerceIn(0, 100) / 100f) * size.width
            if (fillWidth > 0f) {
                drawRect(
                    color = barColor,
                    topLeft = Offset.Zero,
                    size = Size(fillWidth, size.height)
                )
            }
        }
    }
}

@Composable
fun DashboardPortalsCard(
    integrations: List<IntegrationConnectionEntity>,
    isCheckingConnections: Boolean,
    onVerifyAllConnections: () -> Unit,
    onTogglePortalSessionVerified: (IntegrationConnectionEntity) -> Unit,
    onSyncGitHub: () -> Unit,
    onOpenEcosystemHub: () -> Unit
) {
    val context = LocalContext.current
    var selectedFilter by remember { mutableStateOf("Key") }
    val loggedInCount = integrations.count { it.sessionVerified }
    val liveCount = integrations.count { it.status == "LIVE" }

    val keyIds = remember {
        setOf(
            "int-google-pushplay",
            "int-google-phushiplan",
            "int-play-console",
            "int-youtube-studio",
            "int-drive",
            "int-symphonic",
            "int-samro",
            "int-capasso",
            "int-sampra",
            "int-labelradar",
            "int-github",
            "int-gmail-sakhile"
        )
    }

    val visiblePortals = remember(integrations, selectedFilter) {
        when (selectedFilter) {
            "Google" -> integrations.filter {
                it.category == "Google Login" || it.accountHint.contains("gmail", ignoreCase = true)
            }.take(8)
            "Rights & DSP" -> integrations.filter {
                it.category in listOf("Rights", "Distribution", "A&R", "Royalties", "Commercial")
            }.take(8)
            else -> integrations.filter { it.id in keyIds }.take(8)
        }
    }

    LukuluGlassCard(modifier = Modifier.testTag("dashboard_portals_card")) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.weight(1f)
            ) {
                Icon(Icons.Default.VerifiedUser, contentDescription = null, tint = NeonLime, modifier = Modifier.size(20.dp))
                Column {
                    Text("RELEVANT PORTALS", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                    Text(
                        text = "$loggedInCount/${integrations.size} logged in • $liveCount live reachable",
                        style = MaterialTheme.typography.labelSmall,
                        color = if (loggedInCount > 0) SuccessGreen else LabelGold
                    )
                }
            }
            Button(
                onClick = onVerifyAllConnections,
                enabled = !isCheckingConnections,
                colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                modifier = Modifier
                    .height(48.dp)
                    .testTag("dashboard_verify_portals_button")
            ) {
                if (isCheckingConnections) {
                    CircularProgressIndicator(modifier = Modifier.size(16.dp), color = Color.Black, strokeWidth = 2.dp)
                    Spacer(Modifier.size(6.dp))
                    Text("Checking", style = MaterialTheme.typography.labelSmall)
                } else {
                    Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(4.dp))
                    Text("Verify All", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold))
                }
            }
        }

        Spacer(Modifier.height(10.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            listOf("Key", "Google", "Rights & DSP").forEach { tab ->
                SelectablePill(
                    label = tab,
                    selected = selectedFilter == tab,
                    onClick = { selectedFilter = tab },
                    modifier = Modifier.weight(1f)
                )
            }
        }

        Spacer(Modifier.height(10.dp))

        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            visiblePortals.forEach { portal ->
                val isLive = portal.status == "LIVE"
                val isOffline = portal.status == "OFFLINE"
                val statusColor = when {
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
                            portal.sessionVerified -> SuccessGreen.copy(alpha = 0.45f)
                            isLive -> NeonLime.copy(alpha = 0.3f)
                            else -> BorderLine
                        }
                    ),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = portal.name,
                                    style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.SemiBold),
                                    color = InkPrimary,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = "Login: ${portal.accountHint}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = NeonLime,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            StatusPill(
                                text = if (isLive && portal.latencyMs > 0) "LIVE ${portal.latencyMs}ms" else portal.status,
                                accentColor = statusColor,
                                backgroundColor = statusColor.copy(alpha = 0.14f)
                            )
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            OutlinedButton(
                                onClick = { onTogglePortalSessionVerified(portal) },
                                border = BorderStroke(
                                    1.dp,
                                    if (portal.sessionVerified) SuccessGreen else BorderStrong
                                ),
                                colors = ButtonDefaults.outlinedButtonColors(
                                    containerColor = if (portal.sessionVerified) SuccessGreen.copy(alpha = 0.14f) else Color.Transparent,
                                    contentColor = if (portal.sessionVerified) SuccessGreen else InkPrimary
                                ),
                                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                modifier = Modifier
                                    .weight(1f)
                                    .height(48.dp)
                            ) {
                                Icon(
                                    imageVector = if (portal.sessionVerified) Icons.Default.CheckCircle else Icons.Default.RadioButtonUnchecked,
                                    contentDescription = if (portal.sessionVerified) "Portal logged in" else "Mark portal logged in",
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(Modifier.size(4.dp))
                                Text(
                                    text = if (portal.sessionVerified) "Logged In ✓" else "Confirm Login",
                                    style = MaterialTheme.typography.labelSmall,
                                    maxLines = 1
                                )
                            }

                            Button(
                                onClick = {
                                    when (portal.actionType) {
                                        "GOOGLE_PUSHPLAY" -> ConnectionIntentHelper.openUrl(context, ActiveUrls.GOOGLE_SIGNIN_PUSHPLAY)
                                        "GOOGLE_PHUSHIPLAN" -> ConnectionIntentHelper.openUrl(context, ActiveUrls.GOOGLE_SIGNIN_PHUSHIPLAN)
                                        "EMAIL" -> ConnectionIntentHelper.openEmail(
                                            context = context,
                                            to = portal.targetHandle,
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
                                            email = portal.accountHint
                                        )
                                        "GITHUB_SYNC" -> onSyncGitHub()
                                        else -> ConnectionIntentHelper.openUrl(context, portal.endpointUrl)
                                    }
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
                                modifier = Modifier.height(48.dp)
                            ) {
                                val openLabel = when (portal.actionType) {
                                    "EMAIL" -> "Email ↗"
                                    "GITHUB_SYNC" -> "Sync ↻"
                                    else -> "Open ↗"
                                }
                                Icon(Icons.AutoMirrored.Filled.OpenInNew, contentDescription = null, modifier = Modifier.size(14.dp))
                                Spacer(Modifier.size(4.dp))
                                Text(openLabel, style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold))
                            }
                        }
                    }
                }
            }
        }

        Spacer(Modifier.height(10.dp))
        OutlinedButton(
            onClick = onOpenEcosystemHub,
            border = BorderStroke(1.dp, BorderStrong),
            colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp)
                .testTag("dashboard_all_portals_hub_button")
        ) {
            Text("Manage All ${integrations.size} Portals & Accounts →", style = MaterialTheme.typography.labelMedium)
        }
    }
}
