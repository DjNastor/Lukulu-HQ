package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FloatingActionButton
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
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import com.example.data.ApprovalItemEntity
import com.example.data.IsrcValidator
import com.example.data.RadioPitchEntity
import com.example.data.TrackEntity
import com.example.ui.OpsBriefUiState
import com.example.ui.components.LukuluGlassCard
import com.example.ui.components.StatusPill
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
import java.time.LocalDate

@Composable
fun ApprovalsReportsScreen(
    approvals: List<ApprovalItemEntity>,
    tracks: List<TrackEntity>,
    radioPitches: List<RadioPitchEntity>,
    opsBriefState: OpsBriefUiState,
    onAddApproval: (title: String, area: String, owner: String, dueDate: String) -> Unit,
    onUpdateApprovalStatus: (ApprovalItemEntity, String) -> Unit,
    onDeleteApproval: (String) -> Unit,
    onGenerateOpsBrief: () -> Unit
) {
    var showAddDialog by remember { mutableStateOf(false) }

    val totalTracks = tracks.size.coerceAtLeast(1)
    val releasedCount = tracks.count { it.stage.equals("Released", true) }
    val readyCount = tracks.count { it.stage.equals("Ready", true) }
    val masteringCount = tracks.count { it.stage.equals("Mastering", true) }
    val validIsrcCount = tracks.count { it.isrc.isNotBlank() && IsrcValidator.isValidFormat(it.isrc) }
    val missingMetaCount = tracks.count { it.isrc.isBlank() || it.upc.isBlank() || it.genre.isBlank() }
    val pendingApprovals = approvals.count { it.status == "Pending" }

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
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 88.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // GEMINI AI OPS BRIEF CARD
            item {
                LukuluGlassCard(containerColor = HeroOliveSurface, borderColor = NeonLime.copy(alpha = 0.35f)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("AI OPS BRIEF & METADATA REPORT", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                            Text("Live label health + Gemini priority actions", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                        }
                        StatusPill("$pendingApprovals PENDING", accentColor = LabelGold, backgroundColor = LabelGold.copy(alpha = 0.16f))
                    }
                    Spacer(Modifier.height(12.dp))
                    Button(
                        onClick = onGenerateOpsBrief,
                        enabled = opsBriefState !is OpsBriefUiState.Loading,
                        colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp)
                            .testTag("generate_ops_brief_button")
                    ) {
                        if (opsBriefState is OpsBriefUiState.Loading) {
                            CircularProgressIndicator(modifier = Modifier.size(18.dp), color = Color.Black, strokeWidth = 2.dp)
                            Spacer(Modifier.size(8.dp))
                            Text("Analyzing ${tracks.size} Tracks...")
                        } else {
                            Icon(Icons.Default.AutoAwesome, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.size(8.dp))
                            Text("Generate AI Ops Brief", style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold))
                        }
                    }

                    when (opsBriefState) {
                        is OpsBriefUiState.Ready -> {
                            Spacer(Modifier.height(12.dp))
                            Surface(
                                color = CardSurfaceHigh,
                                shape = RoundedCornerShape(12.dp),
                                border = BorderStroke(1.dp, BorderStrong),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text(
                                    text = opsBriefState.text,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = InkPrimary,
                                    modifier = Modifier.padding(14.dp)
                                )
                            }
                        }
                        is OpsBriefUiState.Error -> {
                            Spacer(Modifier.height(10.dp))
                            Text(opsBriefState.message, style = MaterialTheme.typography.bodySmall, color = DangerCoral)
                        }
                        else -> Unit
                    }
                }
            }

            // CATALOG QUALITY & STAGE PROGRESS BARS
            item {
                LukuluGlassCard {
                    Text("CATALOG HEALTH & PIPELINE", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                    Spacer(Modifier.height(12.dp))
                    ReportBar("Valid Format ISRCs", validIsrcCount, totalTracks, SuccessGreen)
                    ReportBar("Released on DSPs", releasedCount, totalTracks, NeonLime)
                    ReportBar("Ready / Mastering", readyCount + masteringCount, totalTracks, LabelGold)
                    ReportBar("Missing Metadata (ISRC/UPC/Genre)", missingMetaCount, totalTracks, DangerCoral)
                    ReportBar(
                        "Radio Pitches Sent / Replied",
                        radioPitches.count { it.status == "Sent" || it.status == "Replied" },
                        radioPitches.size.coerceAtLeast(1),
                        NeonLime
                    )
                }
            }

            // APPROVAL LOG SECTION HEADER
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("APPROVALS & SIGN-OFF GATES", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                    StatusPill("${approvals.count { it.status == "Approved" }}/${approvals.size} APPROVED")
                }
            }

            items(approvals, key = { it.id }) { item ->
                val badgeColor = when (item.status) {
                    "Approved" -> SuccessGreen
                    "Rejected" -> DangerCoral
                    else -> LabelGold
                }
                LukuluGlassCard(modifier = Modifier.testTag("approval_card_${item.id}")) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Top
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(item.title, style = MaterialTheme.typography.titleMedium, color = InkPrimary)
                            Text("${item.area} • Owner: ${item.owner} • Due ${item.dueDate}", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                        }
                        StatusPill(item.status, accentColor = badgeColor, backgroundColor = badgeColor.copy(alpha = 0.14f))
                    }
                    Spacer(Modifier.height(10.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Button(
                            onClick = { onUpdateApprovalStatus(item, "Approved") },
                            colors = ButtonDefaults.buttonColors(containerColor = SuccessGreen, contentColor = Color.Black),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                            modifier = Modifier
                                .height(48.dp)
                                .testTag("approve_button_${item.id}")
                        ) {
                            Icon(Icons.Default.Check, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("Approve", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold))
                        }
                        OutlinedButton(
                            onClick = { onUpdateApprovalStatus(item, "Rejected") },
                            border = BorderStroke(1.dp, DangerCoral.copy(alpha = 0.5f)),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = DangerCoral),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                            modifier = Modifier.height(48.dp)
                        ) {
                            Icon(Icons.Default.Close, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("Reject", style = MaterialTheme.typography.labelSmall)
                        }
                        if (item.status != "Pending") {
                            OutlinedButton(
                                onClick = { onUpdateApprovalStatus(item, "Pending") },
                                border = BorderStroke(1.dp, BorderStrong),
                                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                                modifier = Modifier.height(48.dp)
                            ) {
                                Text("Reset", style = MaterialTheme.typography.labelSmall, color = InkPrimary)
                            }
                        }
                        Spacer(Modifier.weight(1f))
                        IconButton(onClick = { onDeleteApproval(item.id) }) {
                            Icon(Icons.Default.DeleteOutline, contentDescription = "Delete approval", tint = InkMuted)
                        }
                    }
                }
            }
        }

        FloatingActionButton(
            onClick = { showAddDialog = true },
            containerColor = NeonLime,
            contentColor = Color.Black,
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(20.dp)
                .testTag("add_approval_fab")
        ) {
            Icon(Icons.Default.Add, contentDescription = "Log approval gate")
        }
    }

    if (showAddDialog) {
        AddApprovalDialog(
            onDismiss = { showAddDialog = false },
            onSave = { title, area, owner, due ->
                onAddApproval(title, area, owner, due)
                showAddDialog = false
            }
        )
    }
}

@Composable
private fun ReportBar(label: String, count: Int, total: Int, barColor: Color) {
    val pct = (count.toFloat() / total.coerceAtLeast(1).toFloat()).coerceIn(0f, 1f)
    Column(modifier = Modifier.padding(bottom = 10.dp)) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(label, style = MaterialTheme.typography.bodyMedium, color = InkPrimary)
            Text("$count / $total (${(pct * 100).toInt()}%)", style = MaterialTheme.typography.labelMedium, color = barColor)
        }
        Spacer(Modifier.height(4.dp))
        LinearProgressIndicator(
            progress = { pct },
            color = barColor,
            trackColor = CardSurfaceHigh,
            modifier = Modifier
                .fillMaxWidth()
                .height(6.dp)
                .clip(RoundedCornerShape(999.dp))
        )
    }
}

@Composable
private fun AddApprovalDialog(
    onDismiss: () -> Unit,
    onSave: (String, String, String, String) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var area by remember { mutableStateOf("Rights") }
    var owner by remember { mutableStateOf("DJ Nastor") }
    var due by remember { mutableStateOf(LocalDate.now().plusDays(3).toString()) }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            color = GlassSurface,
            shape = RoundedCornerShape(22.dp),
            border = BorderStroke(1.dp, BorderStrong),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("New Sign-off Gate", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Item / Deliverable *") }, singleLine = true, colors = lukuluTextFieldColors(), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = area, onValueChange = { area = it }, label = { Text("Area (Rights / Radio / Mastering / Brand)") }, singleLine = true, colors = lukuluTextFieldColors(), modifier = Modifier.fillMaxWidth())
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = owner, onValueChange = { owner = it }, label = { Text("Owner") }, singleLine = true, colors = lukuluTextFieldColors(), modifier = Modifier.weight(1f))
                    OutlinedTextField(value = due, onValueChange = { due = it }, label = { Text("Due Date") }, singleLine = true, colors = lukuluTextFieldColors(), modifier = Modifier.weight(1f))
                }
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                    OutlinedButton(onClick = onDismiss) { Text("Cancel", color = InkPrimary) }
                    Spacer(Modifier.size(8.dp))
                    Button(
                        onClick = { onSave(title, area, owner, due) },
                        enabled = title.isNotBlank(),
                        colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black)
                    ) { Text("Add Gate") }
                }
            }
        }
    }
}
