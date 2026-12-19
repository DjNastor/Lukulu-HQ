package com.example.ui.intelligence

import android.graphics.Bitmap
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Checklist
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Hub
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.cloud.ResearchSyncSummary
import com.example.data.DecisionAuditEntity
import com.example.data.DecisionBatchType
import com.example.data.IntelligenceMode
import com.example.data.MatchScope
import com.example.data.ResearchCitation
import com.example.data.ResearchPreset
import com.example.data.ResearchReportEntity
import com.example.data.SmartMatchCandidate
import com.example.ui.DecideUiState
import com.example.ui.MatchUiState
import com.example.ui.ResearchUiState
import com.example.ui.components.StatusPill
import com.example.ui.theme.BorderLine
import com.example.ui.theme.BorderStrong
import com.example.ui.theme.CardSurfaceHigh
import com.example.ui.theme.InkMuted
import com.example.ui.theme.InkPrimary
import com.example.ui.theme.NeonLime
import com.example.ui.theme.ObsidianBg

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun IntelligenceSheet(
    contextHint: String,
    activeMode: IntelligenceMode,
    matchQuery: String,
    matchScope: MatchScope,
    attachedBitmap: Bitmap?,
    matchState: MatchUiState,
    researchCategory: String,
    researchPrompt: String,
    researchState: ResearchUiState,
    savedReports: List<ResearchReportEntity>,
    researchSyncSummaries: Map<String, ResearchSyncSummary>,
    isSyncingResearchDb: Boolean,
    selectedBatch: DecisionBatchType,
    decideState: DecideUiState,
    savedAudits: List<DecisionAuditEntity>,
    parseCitations: (String) -> List<ResearchCitation>,
    onDismiss: () -> Unit,
    onSelectMode: (IntelligenceMode) -> Unit,
    onMatchQueryChange: (String) -> Unit,
    onMatchScopeChange: (MatchScope) -> Unit,
    onAttachImage: (Uri?) -> Unit,
    onClearAttachment: () -> Unit,
    onRunMatch: () -> Unit,
    onJumpToMatch: (SmartMatchCandidate) -> Unit,
    onSelectResearchPreset: (ResearchPreset) -> Unit,
    onResearchPromptChange: (String) -> Unit,
    onStartResearch: () -> Unit,
    onOpenSavedReport: (ResearchReportEntity) -> Unit,
    onDeleteSavedReport: (String) -> Unit,
    onCreateTaskFromReport: (ResearchReportEntity) -> Unit,
    onSyncReportToDb: (ResearchReportEntity) -> Unit,
    onOpenRadioPlug: () -> Unit,
    onOpenInvites: () -> Unit,
    onRunDecisionBatch: (DecisionBatchType) -> Unit,
    onApplyDecisionAudit: (DecisionAuditEntity) -> Unit
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = ObsidianBg,
        contentColor = InkPrimary,
        dragHandle = null
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .fillMaxHeight(0.92f)
                .background(ObsidianBg)
                .navigationBarsPadding()
                .padding(horizontal = 16.dp, vertical = 12.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text(
                            text = stringResource(R.string.ai_suite_title),
                            style = MaterialTheme.typography.titleLarge,
                            color = Color.White
                        )
                        StatusPill(text = contextHint)
                    }
                    Text(
                        text = "Firebase AI Logic • Gemini 4 Hydrogen",
                        style = MaterialTheme.typography.labelSmall,
                        color = InkMuted
                    )
                }
                IconButton(
                    onClick = onDismiss,
                    modifier = Modifier.testTag("intelligence_close_button")
                ) {
                    Icon(Icons.Default.Close, contentDescription = "Close Intelligence", tint = InkMuted)
                }
            }

            Spacer(Modifier.height(10.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                IntelligenceMode.entries.forEach { mode ->
                    val selected = mode == activeMode
                    val icon = when (mode) {
                        IntelligenceMode.MATCH -> Icons.Default.Hub
                        IntelligenceMode.RESEARCH -> Icons.Default.AutoAwesome
                        IntelligenceMode.DECIDE -> Icons.Default.Checklist
                    }
                    Surface(
                        color = if (selected) NeonLime else CardSurfaceHigh,
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, if (selected) NeonLime else BorderStrong),
                        modifier = Modifier
                            .weight(1f)
                            .height(48.dp)
                            .testTag("ai_mode_${mode.name.lowercase()}")
                            .clickable { onSelectMode(mode) }
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.Center,
                            modifier = Modifier.padding(horizontal = 6.dp)
                        ) {
                            Icon(
                                imageVector = icon,
                                contentDescription = mode.title,
                                tint = if (selected) Color.Black else NeonLime,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(Modifier.size(5.dp))
                            Text(
                                text = mode.title,
                                style = MaterialTheme.typography.labelSmall.copy(
                                    fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium
                                ),
                                color = if (selected) Color.Black else InkPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }

            Spacer(Modifier.height(12.dp))
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(1.dp)
                    .background(BorderLine)
            )
            Spacer(Modifier.height(12.dp))

            Column(
                modifier = Modifier
                    .weight(1f)
                    .verticalScroll(rememberScrollState())
            ) {
                when (activeMode) {
                    IntelligenceMode.MATCH -> SmartMatchTab(
                        query = matchQuery,
                        scope = matchScope,
                        attachedBitmap = attachedBitmap,
                        matchState = matchState,
                        onQueryChange = onMatchQueryChange,
                        onScopeChange = onMatchScopeChange,
                        onAttachImage = onAttachImage,
                        onClearAttachment = onClearAttachment,
                        onRunMatch = onRunMatch,
                        onJumpToMatch = onJumpToMatch
                    )
                    IntelligenceMode.RESEARCH -> DeepResearchTab(
                        activeCategory = researchCategory,
                        promptText = researchPrompt,
                        researchState = researchState,
                        savedReports = savedReports,
                        syncSummaries = researchSyncSummaries,
                        isSyncingDb = isSyncingResearchDb,
                        parseCitations = parseCitations,
                        onSelectPreset = onSelectResearchPreset,
                        onPromptChange = onResearchPromptChange,
                        onStartResearch = onStartResearch,
                        onOpenSavedReport = onOpenSavedReport,
                        onDeleteSavedReport = onDeleteSavedReport,
                        onCreateTaskFromReport = onCreateTaskFromReport,
                        onSyncReportToDb = onSyncReportToDb,
                        onOpenRadioPlug = onOpenRadioPlug,
                        onOpenInvites = onOpenInvites
                    )
                    IntelligenceMode.DECIDE -> ScoreDecideTab(
                        selectedBatch = selectedBatch,
                        decideState = decideState,
                        savedAudits = savedAudits,
                        onRunBatch = onRunDecisionBatch,
                        onApplyAudit = onApplyDecisionAudit
                    )
                }
                Spacer(Modifier.height(16.dp))
            }
        }
    }
}
