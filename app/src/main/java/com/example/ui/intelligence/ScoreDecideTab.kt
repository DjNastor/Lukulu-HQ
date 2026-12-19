package com.example.ui.intelligence

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Checklist
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.DecisionAuditEntity
import com.example.data.DecisionBatchType
import com.example.ui.DecideUiState
import com.example.ui.components.LukuluGlassCard
import com.example.ui.components.StatusPill
import com.example.ui.theme.BorderLine
import com.example.ui.theme.BorderStrong
import com.example.ui.theme.CardSurfaceHigh
import com.example.ui.theme.CrmAmber
import com.example.ui.theme.DangerCoral
import com.example.ui.theme.HeroOliveSurface
import com.example.ui.theme.InkMuted
import com.example.ui.theme.InkPrimary
import com.example.ui.theme.LabelGold
import com.example.ui.theme.NeonLime
import com.example.ui.theme.SuccessGreen

@Composable
fun ScoreDecideTab(
    selectedBatch: DecisionBatchType,
    decideState: DecideUiState,
    savedAudits: List<DecisionAuditEntity>,
    onRunBatch: (DecisionBatchType) -> Unit,
    onApplyAudit: (DecisionAuditEntity) -> Unit
) {
    val activeAudits = when (decideState) {
        is DecideUiState.Success -> decideState.audits
        else -> savedAudits.filter { it.batchType == selectedBatch.name }
    }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        LukuluGlassCard(containerColor = HeroOliveSurface) {
            Text(
                text = "CALIBRATED SORT, SCORE & DECIDE",
                style = MaterialTheme.typography.labelSmall,
                color = NeonLime
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = "Run structured 0–100 audits across PRO readiness, Invite CRM follow-ups, and open HQ backlog blockers.",
                style = MaterialTheme.typography.bodySmall,
                color = InkMuted
            )
            Spacer(Modifier.height(10.dp))

            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                DecisionBatchType.entries.forEach { batch ->
                    val isSelected = batch == selectedBatch
                    Surface(
                        color = if (isSelected) CardSurfaceHigh else Color.Transparent,
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, if (isSelected) NeonLime else BorderLine),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("decide_batch_${batch.name.lowercase()}")
                            .clickable { onRunBatch(batch) }
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = batch.title,
                                    style = MaterialTheme.typography.labelLarge,
                                    color = if (isSelected) NeonLime else InkPrimary
                                )
                                Text(
                                    text = batch.subtitle,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = InkMuted
                                )
                            }
                            StatusPill(
                                text = if (isSelected) "SELECTED" else "RUN",
                                accentColor = if (isSelected) Color.Black else NeonLime,
                                backgroundColor = if (isSelected) NeonLime else NeonLime.copy(alpha = 0.14f)
                            )
                        }
                    }
                }
            }

            Spacer(Modifier.height(12.dp))
            Button(
                onClick = { onRunBatch(selectedBatch) },
                enabled = decideState !is DecideUiState.Loading,
                colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
                    .testTag("run_decision_audit_button")
            ) {
                Icon(Icons.Default.Checklist, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.size(8.dp))
                Text(
                    text = if (decideState is DecideUiState.Loading) "EVALUATING BATCH..." else "SCORE ${selectedBatch.title.uppercase()}",
                    style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold)
                )
            }
        }

        when (decideState) {
            is DecideUiState.Loading -> {
                LukuluGlassCard {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        CircularProgressIndicator(
                            color = NeonLime,
                            modifier = Modifier.size(24.dp),
                            strokeWidth = 2.5.dp
                        )
                        Text(
                            text = "Scoring ${decideState.batchType.title} with Gemini rubric...",
                            style = MaterialTheme.typography.bodyMedium,
                            color = InkPrimary
                        )
                    }
                }
            }

            is DecideUiState.Error -> {
                LukuluGlassCard(borderColor = DangerCoral.copy(alpha = 0.6f)) {
                    Text("AUDIT ERROR", style = MaterialTheme.typography.labelSmall, color = DangerCoral)
                    Spacer(Modifier.height(4.dp))
                    Text(decideState.message, style = MaterialTheme.typography.bodyMedium, color = InkPrimary)
                    Spacer(Modifier.height(10.dp))
                    OutlinedButton(
                        onClick = { onRunBatch(selectedBatch) },
                        border = BorderStroke(1.dp, DangerCoral.copy(alpha = 0.6f)),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = DangerCoral),
                        modifier = Modifier.height(48.dp)
                    ) {
                        Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(6.dp))
                        Text("Retry Audit")
                    }
                }
            }

            else -> {
                if (activeAudits.isEmpty()) {
                    LukuluGlassCard {
                        Text(
                            text = "Tap any audit batch above to score and classify your live catalog, invites, or tasks.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = InkMuted
                        )
                    }
                } else {
                    val passCount = activeAudits.count { it.verdict == "PASS" }
                    val reviewCount = activeAudits.count { it.verdict == "REVIEW" }
                    val blockedCount = activeAudits.count { it.verdict == "BLOCKED" }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        StatusPill("PASS $passCount", accentColor = SuccessGreen, backgroundColor = SuccessGreen.copy(alpha = 0.14f))
                        StatusPill("REVIEW $reviewCount", accentColor = CrmAmber, backgroundColor = CrmAmber.copy(alpha = 0.14f))
                        StatusPill("BLOCKED $blockedCount", accentColor = DangerCoral, backgroundColor = DangerCoral.copy(alpha = 0.14f))
                    }

                    activeAudits.forEach { audit ->
                        val verdictColor = when (audit.verdict) {
                            "PASS" -> SuccessGreen
                            "BLOCKED" -> DangerCoral
                            else -> CrmAmber
                        }
                        LukuluGlassCard(borderColor = verdictColor.copy(alpha = 0.35f)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                Box(
                                    contentAlignment = Alignment.Center,
                                    modifier = Modifier.size(48.dp)
                                ) {
                                    CircularProgressIndicator(
                                        progress = { (audit.score / 100f).coerceIn(0f, 1f) },
                                        color = verdictColor,
                                        trackColor = BorderStrong,
                                        strokeWidth = 4.dp,
                                        modifier = Modifier.size(46.dp)
                                    )
                                    Text(
                                        text = audit.score.toString(),
                                        style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                                        color = InkPrimary
                                    )
                                }

                                Column(modifier = Modifier.weight(1f)) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        StatusPill(
                                            text = audit.verdict,
                                            accentColor = verdictColor,
                                            backgroundColor = verdictColor.copy(alpha = 0.14f)
                                        )
                                        if (audit.applied) {
                                            StatusPill(
                                                text = "APPLIED",
                                                accentColor = NeonLime,
                                                backgroundColor = NeonLime.copy(alpha = 0.14f)
                                            )
                                        }
                                    }
                                    Spacer(Modifier.height(4.dp))
                                    Text(
                                        text = audit.targetTitle,
                                        style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                                        color = InkPrimary
                                    )
                                }
                            }

                            Spacer(Modifier.height(8.dp))
                            Text(
                                text = audit.rationale,
                                style = MaterialTheme.typography.bodySmall,
                                color = InkMuted
                            )
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = "Next: ${audit.recommendedAction}",
                                style = MaterialTheme.typography.labelMedium,
                                color = LabelGold
                            )
                            Spacer(Modifier.height(10.dp))
                            Button(
                                onClick = { onApplyAudit(audit) },
                                enabled = !audit.applied,
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = if (audit.applied) CardSurfaceHigh else NeonLime,
                                    contentColor = if (audit.applied) InkMuted else Color.Black
                                ),
                                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(48.dp)
                            ) {
                                Icon(Icons.Default.CheckCircle, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.size(6.dp))
                                Text(
                                    text = if (audit.applied) "Action Applied to HQ" else "Apply Recommended Action",
                                    style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold)
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
