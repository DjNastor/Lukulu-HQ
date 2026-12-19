package com.example.ui.intelligence

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AddTask
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.CloudDone
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.OpenInNew
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.cloud.ResearchSyncSummary
import com.example.data.ResearchCitation
import com.example.data.ResearchPreset
import com.example.data.ResearchReportEntity
import com.example.ui.ResearchUiState
import com.example.ui.components.LukuluGlassCard
import com.example.ui.components.SelectablePill
import com.example.ui.components.ShareAndClipboardHelper
import com.example.ui.components.StatusPill
import com.example.ui.components.lukuluTextFieldColors
import com.example.ui.theme.BorderLine
import com.example.ui.theme.BorderStrong
import com.example.ui.theme.CardSurfaceHigh
import com.example.ui.theme.DangerCoral
import com.example.ui.theme.HeroOliveSurface
import com.example.ui.theme.InkMuted
import com.example.ui.theme.InkPrimary
import com.example.ui.theme.LabelGold
import com.example.ui.theme.NeonLime

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun DeepResearchTab(
    activeCategory: String,
    promptText: String,
    researchState: ResearchUiState,
    savedReports: List<ResearchReportEntity>,
    syncSummaries: Map<String, ResearchSyncSummary>,
    isSyncingDb: Boolean,
    parseCitations: (String) -> List<ResearchCitation>,
    onSelectPreset: (ResearchPreset) -> Unit,
    onPromptChange: (String) -> Unit,
    onStartResearch: () -> Unit,
    onOpenSavedReport: (ResearchReportEntity) -> Unit,
    onDeleteSavedReport: (String) -> Unit,
    onCreateTaskFromReport: (ResearchReportEntity) -> Unit,
    onSyncReportToDb: (ResearchReportEntity) -> Unit,
    onOpenRadioPlug: () -> Unit,
    onOpenInvites: () -> Unit
) {
    val context = LocalContext.current

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        LukuluGlassCard(containerColor = HeroOliveSurface) {
            Text(
                text = "AUTONOMOUS WEB RESEARCH",
                style = MaterialTheme.typography.labelSmall,
                color = NeonLime
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = "Live Google Search grounded briefs for SA PRO rules, radio/playlist curators, and Expand brand sponsors.",
                style = MaterialTheme.typography.bodySmall,
                color = InkMuted
            )
            Spacer(Modifier.height(10.dp))

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                ResearchPreset.entries.forEach { preset ->
                    SelectablePill(
                        label = preset.title,
                        selected = activeCategory == preset.category,
                        onClick = { onSelectPreset(preset) }
                    )
                }
            }

            Spacer(Modifier.height(10.dp))
            OutlinedTextField(
                value = promptText,
                onValueChange = onPromptChange,
                label = { Text("Research prompt or brief") },
                minLines = 3,
                maxLines = 5,
                colors = lukuluTextFieldColors(),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("deep_research_prompt_input")
            )

            Spacer(Modifier.height(12.dp))
            Button(
                onClick = onStartResearch,
                enabled = researchState !is ResearchUiState.Running,
                colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
                    .testTag("start_deep_research_button")
            ) {
                Icon(Icons.Default.AutoAwesome, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.size(8.dp))
                Text(
                    text = if (researchState is ResearchUiState.Running) "RESEARCHING LIVE WEB..." else "START DEEP RESEARCH",
                    style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold)
                )
            }
        }

        when (researchState) {
            is ResearchUiState.Idle -> {
                LukuluGlassCard {
                    Text("PICK A PRESET OR CUSTOM BRIEF", style = MaterialTheme.typography.labelSmall, color = LabelGold)
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "Reports stream live findings, extract verified web citations, and save offline for your team.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = InkMuted
                    )
                }
            }

            is ResearchUiState.Running -> {
                LukuluGlassCard(borderColor = NeonLime.copy(alpha = 0.5f)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        CircularProgressIndicator(
                            color = NeonLime,
                            modifier = Modifier.size(22.dp),
                            strokeWidth = 2.5.dp
                        )
                        Column(modifier = Modifier.weight(1f)) {
                            Text(researchState.stage, style = MaterialTheme.typography.labelLarge, color = NeonLime)
                            Text(researchState.category, style = MaterialTheme.typography.labelSmall, color = InkMuted)
                        }
                    }

                    if (researchState.searchQueries.isNotEmpty()) {
                        Spacer(Modifier.height(10.dp))
                        FlowRow(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            researchState.searchQueries.take(4).forEach { q ->
                                StatusPill(text = q, accentColor = LabelGold, backgroundColor = CardSurfaceHigh)
                            }
                        }
                    }

                    if (researchState.partialMarkdown.isNotBlank()) {
                        Spacer(Modifier.height(12.dp))
                        Text(
                            text = researchState.partialMarkdown,
                            style = MaterialTheme.typography.bodyMedium,
                            color = InkPrimary
                        )
                    }

                    if (researchState.citations.isNotEmpty()) {
                        Spacer(Modifier.height(12.dp))
                        CitationsRow(citations = researchState.citations) { uri ->
                            runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(uri))) }
                        }
                    }
                }
            }

            is ResearchUiState.Error -> {
                LukuluGlassCard(borderColor = DangerCoral.copy(alpha = 0.6f)) {
                    Text("RESEARCH FAILED", style = MaterialTheme.typography.labelSmall, color = DangerCoral)
                    Spacer(Modifier.height(4.dp))
                    Text(researchState.message, style = MaterialTheme.typography.bodyMedium, color = InkPrimary)
                    Spacer(Modifier.height(10.dp))
                    OutlinedButton(
                        onClick = onStartResearch,
                        border = BorderStroke(1.dp, DangerCoral.copy(alpha = 0.6f)),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = DangerCoral),
                        modifier = Modifier.height(48.dp)
                    ) {
                        Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(6.dp))
                        Text("Retry Research")
                    }
                }
            }

            is ResearchUiState.Success -> {
                val report = researchState.report
                val citations = parseCitations(report.citationsJson)
                val syncSummary = syncSummaries[report.id]

                LukuluGlassCard(borderColor = NeonLime.copy(alpha = 0.55f)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.CloudDone,
                                contentDescription = "Firestore Research Sync",
                                tint = NeonLime,
                                modifier = Modifier.size(18.dp)
                            )
                            Text(
                                text = "FIRESTORE & DB AUTO-SYNC",
                                style = MaterialTheme.typography.labelSmall,
                                color = NeonLime
                            )
                        }
                        if (syncSummary != null) {
                            StatusPill(
                                text = "${syncSummary.firestoreSyncedCount} CLOUD SYNCED",
                                accentColor = NeonLime,
                                backgroundColor = NeonLime.copy(alpha = 0.14f)
                            )
                        }
                    }

                    Spacer(Modifier.height(8.dp))
                    if (isSyncingDb) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            CircularProgressIndicator(
                                color = NeonLime,
                                modifier = Modifier.size(18.dp),
                                strokeWidth = 2.dp
                            )
                            Text(
                                text = "Extracting radio station compilers, daily curator schedules & verified emails to Firestore...",
                                style = MaterialTheme.typography.bodySmall,
                                color = InkPrimary
                            )
                        }
                    } else if (syncSummary != null) {
                        FlowRow(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            StatusPill(text = "${syncSummary.compilersUpserted} Compilers")
                            StatusPill(
                                text = "${syncSummary.curatorsScheduled} Curators",
                                accentColor = LabelGold,
                                backgroundColor = LabelGold.copy(alpha = 0.14f)
                            )
                            StatusPill(text = "${syncSummary.verifiedEmailsCount} Verified Mail")
                            if (syncSummary.tasksQueued > 0) {
                                StatusPill(text = "${syncSummary.tasksQueued} Tasks")
                            }
                        }
                        Spacer(Modifier.height(6.dp))
                        Text(
                            text = syncSummary.headline,
                            style = MaterialTheme.typography.bodySmall,
                            color = InkMuted
                        )
                    } else {
                        Text(
                            text = "Extract radio compilers, daily curator schedules, and verified email addresses from this brief straight into Room & Cloud Firestore.",
                            style = MaterialTheme.typography.bodySmall,
                            color = InkMuted
                        )
                    }

                    Spacer(Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = onOpenRadioPlug,
                            border = BorderStroke(1.dp, BorderStrong),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp)
                                .testTag("research_jump_radio_plug")
                        ) {
                            Text("Radio Plug →", maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                        OutlinedButton(
                            onClick = onOpenInvites,
                            border = BorderStroke(1.dp, BorderStrong),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp)
                                .testTag("research_jump_invites")
                        ) {
                            Text("Curators CRM →", maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                        Button(
                            onClick = { onSyncReportToDb(report) },
                            enabled = !isSyncingDb,
                            colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                            modifier = Modifier
                                .height(48.dp)
                                .testTag("research_resync_firestore")
                        ) {
                            Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text(if (syncSummary == null) "Sync DB" else "Re-Sync", maxLines = 1)
                        }
                    }
                }

                LukuluGlassCard(borderColor = NeonLime.copy(alpha = 0.45f)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        StatusPill(text = report.category.uppercase())
                        StatusPill(
                            text = "${citations.size} CITATIONS",
                            accentColor = LabelGold,
                            backgroundColor = LabelGold.copy(alpha = 0.14f)
                        )
                    }
                    Spacer(Modifier.height(8.dp))
                    Text(
                        text = report.topic,
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                        color = Color.White
                    )
                    Spacer(Modifier.height(10.dp))
                    Text(
                        text = report.summaryMarkdown,
                        style = MaterialTheme.typography.bodyMedium,
                        color = InkPrimary
                    )

                    if (citations.isNotEmpty()) {
                        Spacer(Modifier.height(12.dp))
                        CitationsRow(citations = citations) { uri ->
                            runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(uri))) }
                        }
                    }

                    Spacer(Modifier.height(12.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = {
                                ShareAndClipboardHelper.copyToClipboard(context, "Research Brief", report.summaryMarkdown)
                            },
                            border = BorderStroke(1.dp, BorderStrong),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp)
                        ) {
                            Icon(Icons.Default.ContentCopy, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(6.dp))
                            Text("Copy", maxLines = 1)
                        }
                        Button(
                            onClick = { onCreateTaskFromReport(report) },
                            colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp)
                        ) {
                            Icon(Icons.Default.AddTask, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(6.dp))
                            Text("Queue Task", maxLines = 1)
                        }
                    }
                }
            }
        }

        if (savedReports.isNotEmpty()) {
            Text(
                text = "SAVED RESEARCH BRIEFS (${savedReports.size})",
                style = MaterialTheme.typography.labelSmall,
                color = InkMuted,
                modifier = Modifier.padding(top = 4.dp)
            )
            savedReports.forEach { saved ->
                Surface(
                    color = CardSurfaceHigh,
                    shape = RoundedCornerShape(14.dp),
                    border = BorderStroke(1.dp, BorderLine),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onOpenSavedReport(saved) }
                ) {
                    Row(
                        modifier = Modifier.padding(start = 14.dp, top = 10.dp, bottom = 10.dp, end = 4.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = saved.category.uppercase(),
                                style = MaterialTheme.typography.labelSmall,
                                color = NeonLime
                            )
                            Text(
                                text = saved.topic,
                                style = MaterialTheme.typography.bodyMedium,
                                color = InkPrimary,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        IconButton(onClick = { onDeleteSavedReport(saved.id) }) {
                            Icon(
                                imageVector = Icons.Default.DeleteOutline,
                                contentDescription = "Delete saved report",
                                tint = InkMuted
                            )
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun CitationsRow(
    citations: List<ResearchCitation>,
    onOpenUrl: (String) -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text("CITED SOURCES", style = MaterialTheme.typography.labelSmall, color = InkMuted)
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            citations.take(8).forEach { c ->
                Surface(
                    color = CardSurfaceHigh,
                    shape = RoundedCornerShape(999.dp),
                    border = BorderStroke(1.dp, BorderStrong),
                    modifier = Modifier
                        .height(48.dp)
                        .clickable { onOpenUrl(c.uri) }
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        modifier = Modifier.padding(horizontal = 12.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.OpenInNew,
                            contentDescription = "Open citation",
                            tint = NeonLime,
                            modifier = Modifier.size(14.dp)
                        )
                        Text(
                            text = c.title,
                            style = MaterialTheme.typography.labelSmall,
                            color = InkPrimary,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }
        }
    }
}
