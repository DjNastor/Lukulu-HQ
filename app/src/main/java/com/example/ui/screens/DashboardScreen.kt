package com.example.ui.screens

import androidx.annotation.DrawableRes
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Analytics
import androidx.compose.material.icons.filled.Assignment
import androidx.compose.material.icons.filled.CalendarToday
import androidx.compose.material.icons.filled.Campaign
import androidx.compose.material.icons.filled.CheckBox
import androidx.compose.material.icons.filled.CheckBoxOutlineBlank
import androidx.compose.material.icons.filled.Contacts
import androidx.compose.material.icons.filled.ExpandLess
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material.icons.filled.FactCheck
import androidx.compose.material.icons.filled.GroupAdd
import androidx.compose.material.icons.filled.LibraryMusic
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Paid
import androidx.compose.material.icons.filled.Radio
import androidx.compose.material.icons.filled.SwitchAccount
import androidx.compose.material.icons.filled.Sync
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.connections.ConnectionIntentHelper
import com.example.data.ActiveUrls
import com.example.data.BrandDealEntity
import com.example.data.IntegrationConnectionEntity
import com.example.data.LabelReferenceData
import com.example.data.RadioPitchEntity
import com.example.data.TaskEntity
import com.example.data.TrackEntity
import com.example.data.WorkspaceProfileEntity
import com.example.ui.CloudSyncStatus
import com.example.ui.components.DashboardAnalyticsCard
import com.example.ui.components.DashboardPortalsCard
import com.example.ui.components.LukuluGlassCard
import com.example.ui.components.SelectablePill
import com.example.ui.components.StatusPill
import com.example.ui.components.VinylDiscGraphic
import com.example.ui.components.lukuluTextFieldColors
import com.example.ui.theme.BorderLine
import com.example.ui.theme.BorderStrong
import com.example.ui.theme.CardSurfaceHigh
import com.example.ui.theme.DangerCoral
import com.example.ui.theme.GlassSurface
import com.example.ui.theme.HeroOliveSurface
import com.example.ui.theme.InkMuted
import com.example.ui.theme.InkPrimary
import com.example.ui.theme.LabelGold
import com.example.ui.theme.NeonLime
import com.example.ui.theme.ObsidianBg
import com.example.ui.theme.SuccessGreen
import java.time.DayOfWeek
import java.time.LocalDate
import kotlin.math.ceil

@Composable
fun DashboardScreen(
    trackCount: Int,
    openTaskCount: Int,
    doneTaskCount: Int,
    pendingApprovalCount: Int,
    radioPitchCount: Int,
    tracks: List<TrackEntity>,
    brandDeals: List<BrandDealEntity>,
    radioPitches: List<RadioPitchEntity>,
    integrations: List<IntegrationConnectionEntity>,
    isCheckingConnections: Boolean,
    openTasksPreview: List<TaskEntity>,
    profile: WorkspaceProfileEntity,
    userEmail: String,
    cloudSyncStatus: CloudSyncStatus,
    onAddReleaseClick: () -> Unit,
    onGenerateSchedule: (orgs: List<String>, freq: String, start: String, end: String) -> Unit,
    onToggleTask: (TaskEntity) -> Unit,
    onExportIcs: () -> Unit,
    onVerifyAllConnections: () -> Unit,
    onTogglePortalSessionVerified: (IntegrationConnectionEntity) -> Unit,
    onSyncGitHub: () -> Unit,
    onSwitchGoogleAccount: () -> Unit,
    onOpenRadioPlug: () -> Unit,
    onOpenApprovalsReports: () -> Unit,
    onOpenForms: () -> Unit,
    onOpenCalendar: () -> Unit,
    onOpenReleasePlanner: () -> Unit,
    onOpenSocialDesk: () -> Unit,
    onOpenInviteFollowUp: () -> Unit,
    onOpenRoyaltiesDeals: () -> Unit,
    onOpenEcosystemHub: () -> Unit,
    vaultPlatformCount: Int = 0,
    onOpenPlatformVault: () -> Unit = {},
    onOpenAnalyticsDashboard: () -> Unit = {}
) {
    val context = LocalContext.current
    var schedulerExpanded by remember { mutableStateOf(false) }
    var studioGalleryExpanded by remember { mutableStateOf(false) }

    var selectedOrgs by remember(profile.selectedOrgsCsv) {
        mutableStateOf(
            profile.selectedOrgsCsv.split(",").map { it.trim() }.filter { it.isNotEmpty() }.toSet()
                .ifEmpty { setOf("SAMRO Work", "CAPASSO") }
        )
    }
    var frequency by remember(profile.frequency) {
        mutableStateOf(profile.frequency.ifBlank { "Daily" })
    }
    var startDate by remember(profile.sprintStartDate) {
        mutableStateOf(profile.sprintStartDate.ifBlank { "2026-11-29" })
    }
    var endDate by remember(profile.sprintEndDate) {
        mutableStateOf(profile.sprintEndDate.ifBlank { "2026-12-12" })
    }

    val plannedDays = remember(startDate, endDate, frequency) {
        val s = runCatching { LocalDate.parse(startDate) }.getOrNull()
        val e = runCatching { LocalDate.parse(endDate) }.getOrNull()
        if (s != null && e != null && !e.isBefore(s)) {
            var count = 0
            var d: LocalDate = s
            while (!d.isAfter(e) && count < 3650) {
                val wknd = d.dayOfWeek == DayOfWeek.SATURDAY || d.dayOfWeek == DayOfWeek.SUNDAY
                if (frequency != "Weekdays" || !wknd) count++
                d = d.plusDays(1)
            }
            count
        } else 0
    }
    val activeOrgCount = selectedOrgs.size.coerceAtLeast(1)
    val plannedReviewTotal = if (openTaskCount > 0) openTaskCount else trackCount * activeOrgCount
    val computedRate = if (plannedDays > 0) ceil(plannedReviewTotal.toDouble() / plannedDays).toInt() else profile.plannedRatePerDay

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBg),
        contentAlignment = Alignment.TopCenter
    ) {
        LazyColumn(
            modifier = Modifier
                .widthIn(max = 900.dp)
                .fillMaxSize(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // MISSION CONTROL HERO CARD
            item {
                LukuluGlassCard(
                    containerColor = HeroOliveSurface,
                    borderColor = BorderLine
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "MISSION CONTROL • PHUSHI PLAN",
                                style = MaterialTheme.typography.labelSmall,
                                color = InkMuted
                            )
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = buildAnnotatedString {
                                    append("LUKULU ")
                                    withStyle(SpanStyle(color = NeonLime)) { append("HQ") }
                                },
                                style = MaterialTheme.typography.displayLarge,
                                color = Color.White
                            )
                            Text(
                                text = userEmail.ifBlank { "Lukulu Workspace" },
                                style = MaterialTheme.typography.labelSmall,
                                color = InkMuted,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        VinylDiscGraphic(modifier = Modifier.size(76.dp))
                    }

                    Spacer(Modifier.height(12.dp))
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        val (syncLabel, syncColor) = when (cloudSyncStatus) {
                            is CloudSyncStatus.Synced -> "CLOUD SYNCED ✓" to SuccessGreen
                            is CloudSyncStatus.Error -> "SYNC RETRY" to DangerCoral
                            CloudSyncStatus.Connecting -> "CONNECTING..." to LabelGold
                        }
                        StatusPill(syncLabel, accentColor = syncColor, backgroundColor = syncColor.copy(alpha = 0.14f))
                        StatusPill("$trackCount MASTERS", accentColor = Color.Black, backgroundColor = NeonLime)
                    }

                    Spacer(Modifier.height(14.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Button(
                            onClick = onAddReleaseClick,
                            colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp)
                                .testTag("dashboard_add_release_button")
                        ) {
                            Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("Release", style = MaterialTheme.typography.labelLarge, maxLines = 1)
                        }
                        OutlinedButton(
                            onClick = onOpenRadioPlug,
                            border = BorderStroke(1.dp, BorderStrong),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp)
                                .testTag("dashboard_radio_plug_button")
                        ) {
                            Icon(Icons.Default.Radio, contentDescription = null, tint = NeonLime, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("Radio", style = MaterialTheme.typography.labelLarge, maxLines = 1)
                        }
                        OutlinedButton(
                            onClick = onOpenEcosystemHub,
                            border = BorderStroke(1.dp, BorderStrong),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp)
                                .testTag("dashboard_sync_hub_button")
                        ) {
                            Icon(Icons.Default.Sync, contentDescription = null, tint = LabelGold, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("Hub", style = MaterialTheme.typography.labelLarge, maxLines = 1)
                        }
                    }

                    HorizontalDivider(
                        color = BorderLine,
                        modifier = Modifier.padding(vertical = 12.dp)
                    )

                    // LINKED GOOGLE PORTALS ACCOUNT & SWITCHER STRIP
                    val isPrimaryOrFounderGoogle = userEmail.equals(LabelReferenceData.PRIMARY_PORTAL_EMAIL, ignoreCase = true) ||
                        userEmail.equals(LabelReferenceData.PHUSHI_PLAN_EMAIL, ignoreCase = true)
                    Surface(
                        color = CardSurfaceHigh,
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, if (isPrimaryOrFounderGoogle) SuccessGreen.copy(alpha = 0.45f) else NeonLime.copy(alpha = 0.4f)),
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
                                    Text("LINKED PORTALS GOOGLE LOGIN", style = MaterialTheme.typography.labelSmall, color = LabelGold)
                                    Text(
                                        text = "Active: ${userEmail.ifBlank { profile.portalLoginEmail }}",
                                        style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold),
                                        color = InkPrimary,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = "Hub targets: googlepushplaymusic@gmail.com • phushiplan@gmail.com",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = InkMuted,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                                StatusPill(
                                    text = if (isPrimaryOrFounderGoogle) "LINKED ✓" else "PORTAL READY",
                                    accentColor = if (isPrimaryOrFounderGoogle) SuccessGreen else LabelGold,
                                    backgroundColor = (if (isPrimaryOrFounderGoogle) SuccessGreen else LabelGold).copy(alpha = 0.14f)
                                )
                            }
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                OutlinedButton(
                                    onClick = onSwitchGoogleAccount,
                                    border = BorderStroke(1.dp, BorderStrong),
                                    colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(48.dp)
                                        .testTag("dashboard_switch_google_button")
                                ) {
                                    Icon(Icons.Default.SwitchAccount, contentDescription = null, tint = NeonLime, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.size(4.dp))
                                    Text("Switch Google", style = MaterialTheme.typography.labelSmall, maxLines = 1)
                                }
                                OutlinedButton(
                                    onClick = { ConnectionIntentHelper.openUrl(context, ActiveUrls.GOOGLE_SIGNIN_PUSHPLAY) },
                                    border = BorderStroke(1.dp, NeonLime.copy(alpha = 0.5f)),
                                    colors = ButtonDefaults.outlinedButtonColors(contentColor = NeonLime),
                                    contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp),
                                    modifier = Modifier
                                        .height(48.dp)
                                        .testTag("dashboard_pushplay_portal_button")
                                ) {
                                    Icon(Icons.AutoMirrored.Filled.OpenInNew, contentDescription = null, modifier = Modifier.size(14.dp))
                                    Spacer(Modifier.size(4.dp))
                                    Text("PushPlay ↗", style = MaterialTheme.typography.labelSmall)
                                }
                                OutlinedButton(
                                    onClick = { ConnectionIntentHelper.openUrl(context, ActiveUrls.GOOGLE_SIGNIN_PHUSHIPLAN) },
                                    border = BorderStroke(1.dp, LabelGold.copy(alpha = 0.5f)),
                                    colors = ButtonDefaults.outlinedButtonColors(contentColor = LabelGold),
                                    contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp),
                                    modifier = Modifier
                                        .height(48.dp)
                                        .testTag("dashboard_phushiplan_portal_button")
                                ) {
                                    Icon(Icons.AutoMirrored.Filled.OpenInNew, contentDescription = null, modifier = Modifier.size(14.dp))
                                    Spacer(Modifier.size(4.dp))
                                    Text("PhushiPlan ↗", style = MaterialTheme.typography.labelSmall)
                                }
                            }
                        }
                    }

                    HorizontalDivider(
                        color = BorderLine,
                        modifier = Modifier.padding(vertical = 14.dp)
                    )

                    // 4 CRISP KPI CELLS
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        HeroMetricCell(
                            label = "CATALOG",
                            value = trackCount.toString(),
                            valueColor = InkPrimary,
                            modifier = Modifier.weight(1f)
                        )
                        HeroMetricCell(
                            label = "OPEN TASKS",
                            value = openTaskCount.toString(),
                            valueColor = NeonLime,
                            modifier = Modifier.weight(1f)
                        )
                        HeroMetricCell(
                            label = "APPROVALS",
                            value = pendingApprovalCount.toString(),
                            valueColor = if (pendingApprovalCount > 0) LabelGold else SuccessGreen,
                            modifier = Modifier.weight(1f)
                        )
                        HeroMetricCell(
                            label = "PITCHES",
                            value = radioPitchCount.toString(),
                            valueColor = InkPrimary,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }

            // DASHBOARD LABEL ANALYTICS & PIPELINE HEALTH
            item {
                DashboardAnalyticsCard(
                    tracks = tracks,
                    brandDeals = brandDeals,
                    radioPitches = radioPitches,
                    integrations = integrations,
                    doneTaskCount = doneTaskCount,
                    openTaskCount = openTaskCount,
                    onOpenApprovalsReports = onOpenApprovalsReports,
                    onOpenAnalyticsDashboard = onOpenAnalyticsDashboard
                )
            }

            // RELEVANT PORTALS & SESSION LOGINS
            item {
                DashboardPortalsCard(
                    integrations = integrations,
                    isCheckingConnections = isCheckingConnections,
                    onVerifyAllConnections = onVerifyAllConnections,
                    onTogglePortalSessionVerified = onTogglePortalSessionVerified,
                    onSyncGitHub = onSyncGitHub,
                    onOpenEcosystemHub = onOpenEcosystemHub
                )
            }

            // PRIORITY WORK QUEUE PREVIEW
            item {
                LukuluGlassCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "PRIORITY QUEUE ($openTaskCount)",
                            style = MaterialTheme.typography.headlineMedium,
                            color = InkPrimary
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedButton(
                                onClick = onExportIcs,
                                border = BorderStroke(1.dp, BorderStrong),
                                colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                                modifier = Modifier.testTag("dashboard_export_ics_button")
                            ) {
                                Text("ICS", style = MaterialTheme.typography.labelMedium)
                            }
                            Button(
                                onClick = onOpenCalendar,
                                colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                                modifier = Modifier.testTag("open_task_queue_button")
                            ) {
                                Text("Queue →", style = MaterialTheme.typography.labelMedium)
                            }
                        }
                    }
                    Spacer(Modifier.height(8.dp))
                    openTasksPreview.take(5).forEach { task ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .clickable { onToggleTask(task) }
                                .padding(vertical = 8.dp, horizontal = 4.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Icon(
                                imageVector = if (task.status == "Done") Icons.Default.CheckBox else Icons.Default.CheckBoxOutlineBlank,
                                contentDescription = "Toggle ${task.title}",
                                tint = if (task.status == "Done") NeonLime else InkMuted,
                                modifier = Modifier.size(20.dp)
                            )
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = task.title,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = InkPrimary,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = "${task.date} • ${task.organization.ifBlank { task.owner }}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = InkMuted
                                )
                            }
                            IconButton(
                                onClick = {
                                    ConnectionIntentHelper.insertCalendarEvent(
                                        context = context,
                                        title = task.title,
                                        description = "${task.organization} | ${task.notes}",
                                        isoDate = task.date
                                    )
                                }
                            ) {
                                Icon(
                                    imageVector = Icons.Default.CalendarToday,
                                    contentDescription = "Add task to phone calendar",
                                    tint = LabelGold,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }
                        HorizontalDivider(color = BorderLine)
                    }
                }
            }

            // LAUNCHPAD — EVERY LABEL WORKFLOW
            item {
                Text(
                    text = "LABEL LAUNCHPAD",
                    style = MaterialTheme.typography.headlineMedium,
                    color = InkPrimary,
                    modifier = Modifier.padding(top = 4.dp)
                )
            }

            item {
                val shortcuts = listOf(
                    Triple("Analytics Hub", "Royalties, DSPs & reach", Icons.Default.Analytics) to onOpenAnalyticsDashboard,
                    Triple("Platform Vault", "$vaultPlatformCount platforms • AES-256", Icons.Default.Lock) to onOpenPlatformVault,
                    Triple("Radio Plug", "$radioPitchCount curator pitches", Icons.Default.Radio) to onOpenRadioPlug,
                    Triple("Approvals & Reports", "$pendingApprovalCount gates • AI brief", Icons.Default.FactCheck) to onOpenApprovalsReports,
                    Triple("Forms & Rights", "Splits 100% & PRO desk", Icons.Default.Assignment) to onOpenForms,
                    Triple("Release Planner", "Digital Retro rollout", Icons.Default.LibraryMusic) to onOpenReleasePlanner,
                    Triple("Invite CRM", "Human 4-day nudge", Icons.Default.GroupAdd) to onOpenInviteFollowUp,
                    Triple("Royalties & Deals", "Content Connect • Expand", Icons.Default.Paid) to onOpenRoyaltiesDeals,
                    Triple("Connections Hub", "Office, Android & PC setup", Icons.Default.Contacts) to onOpenEcosystemHub,
                    Triple("Social Desk", "IG/FB + AI copywriter", Icons.Default.Campaign) to onOpenSocialDesk
                )
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    shortcuts.chunked(2).forEach { pair ->
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            pair.forEach { (meta, action) ->
                                Surface(
                                    color = GlassSurface,
                                    shape = RoundedCornerShape(16.dp),
                                    border = BorderStroke(1.dp, BorderLine),
                                    modifier = Modifier
                                        .weight(1f)
                                        .testTag("workflow_${meta.first.lowercase().replace(" ", "_").replace("&", "")}")
                                        .clickable(onClick = action)
                                ) {
                                    Row(
                                        modifier = Modifier.padding(14.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        Surface(
                                            color = CardSurfaceHigh,
                                            shape = RoundedCornerShape(10.dp),
                                            modifier = Modifier.size(38.dp)
                                        ) {
                                            Box(contentAlignment = Alignment.Center) {
                                                Icon(
                                                    imageVector = meta.third,
                                                    contentDescription = meta.first,
                                                    tint = NeonLime,
                                                    modifier = Modifier.size(20.dp)
                                                )
                                            }
                                        }
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(
                                                text = meta.first,
                                                style = MaterialTheme.typography.labelLarge,
                                                color = InkPrimary,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                            Text(
                                                text = meta.second,
                                                style = MaterialTheme.typography.labelSmall,
                                                color = InkMuted,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                        }
                                        Icon(
                                            imageVector = Icons.AutoMirrored.Filled.ArrowForward,
                                            contentDescription = null,
                                            tint = InkMuted,
                                            modifier = Modifier.size(14.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // COLLAPSIBLE BACKLOG AUTOMATION SCHEDULER
            item {
                LukuluGlassCard {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { schedulerExpanded = !schedulerExpanded },
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("BACKLOG AUTOMATION SCHEDULER", style = MaterialTheme.typography.titleMedium, color = InkPrimary)
                            Text(
                                text = "$plannedReviewTotal open • $computedRate/day • $plannedDays days",
                                style = MaterialTheme.typography.labelSmall,
                                color = NeonLime
                            )
                        }
                        Icon(
                            imageVector = if (schedulerExpanded) Icons.Default.ExpandLess else Icons.Default.ExpandMore,
                            contentDescription = "Toggle scheduler",
                            tint = NeonLime
                        )
                    }

                    AnimatedVisibility(visible = schedulerExpanded) {
                        Column(modifier = Modifier.padding(top = 12.dp)) {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                SelectablePill(
                                    label = "14-day sprint",
                                    selected = plannedDays in 12..15,
                                    onClick = {
                                        val s = runCatching { LocalDate.parse(startDate) }.getOrElse { LocalDate.now() }
                                        startDate = s.toString()
                                        endDate = s.plusDays(13).toString()
                                    },
                                    modifier = Modifier.weight(1f)
                                )
                                SelectablePill(
                                    label = "30-day plan",
                                    selected = plannedDays in 28..31,
                                    onClick = {
                                        val s = runCatching { LocalDate.parse(startDate) }.getOrElse { LocalDate.now() }
                                        startDate = s.toString()
                                        endDate = s.plusDays(29).toString()
                                    },
                                    modifier = Modifier.weight(1f)
                                )
                            }
                            Spacer(Modifier.height(10.dp))
                            LabelReferenceData.organizations.chunked(2).forEach { pair ->
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(bottom = 8.dp),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    pair.forEach { org ->
                                        val checked = org in selectedOrgs
                                        Surface(
                                            color = CardSurfaceHigh,
                                            shape = RoundedCornerShape(10.dp),
                                            border = BorderStroke(1.dp, if (checked) NeonLime.copy(alpha = 0.6f) else BorderLine),
                                            modifier = Modifier
                                                .weight(1f)
                                                .height(48.dp)
                                                .clickable {
                                                    selectedOrgs = if (checked) selectedOrgs - org else selectedOrgs + org
                                                }
                                        ) {
                                            Row(
                                                verticalAlignment = Alignment.CenterVertically,
                                                modifier = Modifier.padding(horizontal = 12.dp)
                                            ) {
                                                Icon(
                                                    imageVector = if (checked) Icons.Default.CheckBox else Icons.Default.CheckBoxOutlineBlank,
                                                    contentDescription = org,
                                                    tint = if (checked) NeonLime else InkMuted,
                                                    modifier = Modifier.size(18.dp)
                                                )
                                                Spacer(Modifier.size(8.dp))
                                                Text(org, style = MaterialTheme.typography.bodyMedium, color = InkPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                            }
                                        }
                                    }
                                }
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                listOf("Daily", "Weekdays").forEach { freq ->
                                    SelectablePill(
                                        label = freq,
                                        selected = frequency == freq,
                                        onClick = { frequency = freq },
                                        modifier = Modifier.weight(1f)
                                    )
                                }
                            }
                            Spacer(Modifier.height(10.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedTextField(
                                    value = startDate,
                                    onValueChange = { startDate = it },
                                    label = { Text("Start") },
                                    singleLine = true,
                                    colors = lukuluTextFieldColors(),
                                    modifier = Modifier.weight(1f)
                                )
                                OutlinedTextField(
                                    value = endDate,
                                    onValueChange = { endDate = it },
                                    label = { Text("End") },
                                    singleLine = true,
                                    colors = lukuluTextFieldColors(),
                                    modifier = Modifier.weight(1f)
                                )
                            }
                            Spacer(Modifier.height(12.dp))
                            Button(
                                onClick = {
                                    onGenerateSchedule(selectedOrgs.toList(), frequency, startDate, endDate)
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(48.dp)
                                    .testTag("generate_review_schedule_button")
                            ) {
                                Text("GENERATE REVIEW SCHEDULE →", style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold))
                            }
                        }
                    }
                }
            }

            // COLLAPSIBLE STUDIO PHOTOGRAPHY MOSAIC
            item {
                LukuluGlassCard {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { studioGalleryExpanded = !studioGalleryExpanded },
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("LUKULU STUDIO & ARTIST ASSETS", style = MaterialTheme.typography.titleMedium, color = InkPrimary)
                            Text("Durban / JHB press & cover portraits", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                        }
                        Icon(
                            imageVector = if (studioGalleryExpanded) Icons.Default.ExpandLess else Icons.Default.ExpandMore,
                            contentDescription = "Toggle studio gallery",
                            tint = InkMuted
                        )
                    }

                    AnimatedVisibility(visible = studioGalleryExpanded) {
                        Column(
                            modifier = Modifier.padding(top = 12.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                PortraitTile(
                                    drawableRes = R.drawable.img_studio_durban,
                                    caption = "STUDIO · DURBAN",
                                    badgeBg = Color(0xCC111111),
                                    badgeText = Color.White,
                                    contentDescription = "DJ Nastor in the Durban studio",
                                    modifier = Modifier.weight(1f)
                                )
                                PortraitTile(
                                    drawableRes = R.drawable.img_phushi_plan,
                                    caption = "PHUSHI PLAN",
                                    badgeBg = NeonLime,
                                    badgeText = Color.Black,
                                    contentDescription = "Lukulu artist portrait",
                                    modifier = Modifier.weight(1f)
                                )
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                PortraitTile(
                                    drawableRes = R.drawable.img_lukulu_recordings,
                                    caption = "LUKULU RECORDINGS",
                                    badgeBg = Color.White,
                                    badgeText = Color.Black,
                                    contentDescription = "DJ Nastor portrait",
                                    modifier = Modifier.weight(1f)
                                )
                                PortraitTile(
                                    drawableRes = R.drawable.img_phushi_music,
                                    caption = "PHUSHI PLAN MUSIC",
                                    badgeBg = Color(0xCC111111),
                                    badgeText = NeonLime,
                                    contentDescription = "Phushi Plan Music workspace",
                                    modifier = Modifier.weight(1f)
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun HeroMetricCell(
    label: String,
    value: String,
    valueColor: Color,
    modifier: Modifier = Modifier
) {
    Column(modifier = modifier) {
        Text(text = label, style = MaterialTheme.typography.labelSmall, color = InkMuted, maxLines = 1)
        Spacer(Modifier.height(2.dp))
        Text(text = value, style = MaterialTheme.typography.headlineMedium, color = valueColor, maxLines = 1)
    }
}

@Composable
private fun PortraitTile(
    @DrawableRes drawableRes: Int,
    caption: String,
    badgeBg: Color,
    badgeText: Color,
    contentDescription: String,
    modifier: Modifier = Modifier
) {
    Box(
        modifier = modifier
            .height(145.dp)
            .clip(RoundedCornerShape(16.dp))
    ) {
        Image(
            painter = painterResource(id = drawableRes),
            contentDescription = contentDescription,
            contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxSize()
        )
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        colors = listOf(Color.Transparent, Color.Black.copy(alpha = 0.55f))
                    )
                )
        )
        Surface(
            color = badgeBg,
            shape = RoundedCornerShape(4.dp),
            modifier = Modifier
                .align(Alignment.BottomStart)
                .padding(10.dp)
        ) {
            Text(
                text = caption,
                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                color = badgeText,
                modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
            )
        }
    }
}
