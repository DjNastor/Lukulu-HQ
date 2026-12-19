package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CheckBox
import androidx.compose.material.icons.filled.CheckBoxOutlineBlank
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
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
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.LabelReferenceData
import com.example.data.TrackEntity
import com.example.data.VaultPlatformEntity
import com.example.data.WorkspaceProfileEntity
import com.example.data.WriterSplit
import com.example.ui.components.LukuluGlassCard
import com.example.ui.components.SelectablePill
import com.example.ui.components.StatusPill
import com.example.ui.components.VaultQuickAccessStrip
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
import com.example.ui.theme.ObsidianBg
import com.example.ui.theme.SuccessGreen

@Composable
fun FormsDeskScreen(
    tracks: List<TrackEntity>,
    profile: WorkspaceProfileEntity,
    parseSplits: (String) -> List<WriterSplit>,
    parseRegistrations: (String) -> Map<String, String>,
    onSaveSplitsAndRegs: (TrackEntity, List<WriterSplit>, Map<String, String>) -> Unit,
    onToggleChecklistItem: (Int) -> Unit,
    onLogApproval: (title: String, area: String) -> Unit = { _, _ -> },
    vaultPlatforms: List<VaultPlatformEntity> = emptyList(),
    vaultUnlocked: Boolean = false,
    onOpenVaultPlatform: (VaultPlatformEntity) -> Unit = {},
    onCopyVaultPassword: (VaultPlatformEntity) -> Unit = {},
    onOpenPlatformVault: () -> Unit = {}
) {
    var selectedTrackId by remember(tracks) {
        mutableStateOf(tracks.firstOrNull()?.id ?: "")
    }
    val selectedTrack = remember(tracks, selectedTrackId) {
        tracks.firstOrNull { it.id == selectedTrackId } ?: tracks.firstOrNull()
    }
    var trackPickerOpen by remember { mutableStateOf(false) }
    var rightType by remember { mutableStateOf("Composition (SAMRO / CAPASSO)") }

    val splits = remember(selectedTrack?.id) {
        val loaded = selectedTrack?.let { parseSplits(it.splitsJson) }.orEmpty()
        mutableStateListOf<WriterSplit>().apply {
            if (loaded.isNotEmpty()) addAll(loaded)
            else if (selectedTrack != null) {
                add(WriterSplit(name = selectedTrack.artist.ifBlank { "DJ Nastor" }, role = "Composer / Producer", percentage = 100))
            }
        }
    }

    val registrations = remember(selectedTrack?.id) {
        val loaded = selectedTrack?.let { parseRegistrations(it.registrationsJson) }.orEmpty()
        mutableStateMapOf<String, String>().apply {
            LabelReferenceData.organizations.forEach { org ->
                put(org, loaded[org] ?: "Pending")
            }
        }
    }

    val totalSplitPct = splits.sumOf { it.percentage }
    val splitValid = totalSplitPct == 100

    val checklistFlags = remember(profile.checklistCsv) {
        val parts = profile.checklistCsv.split(",").map { it.toBoolean() }
        List(LabelReferenceData.todayChecklistLabels.size) { idx -> parts.getOrElse(idx) { false } }
    }
    val doneChecklistCount = checklistFlags.count { it }
    val checklistPct = if (checklistFlags.isNotEmpty()) doneChecklistCount.toFloat() / checklistFlags.size else 0f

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
            if (vaultPlatforms.isNotEmpty()) {
                item {
                    VaultQuickAccessStrip(
                        title = "RIGHTS & PRO PORTALS (SAMPRA • CAPASSO • RISA)",
                        subtitle = "Direct access to CMOs and publishing submission portals",
                        platforms = vaultPlatforms,
                        vaultUnlocked = vaultUnlocked,
                        onOpenPlatform = onOpenVaultPlatform,
                        onCopyPassword = onCopyVaultPassword,
                        onOpenVault = onOpenPlatformVault
                    )
                }
            }
            // TODAY'S AUTOMATED LABEL OS CHECKLIST
            item {
                LukuluGlassCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text("TODAY'S AUTOMATED CHECKLIST", style = MaterialTheme.typography.titleMedium, color = InkPrimary)
                            Text("Label OS v1.0 • Actionable", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                        }
                        StatusPill(
                            text = "$doneChecklistCount/${checklistFlags.size} done",
                            accentColor = Color.Black,
                            backgroundColor = LabelGold
                        )
                    }
                    Spacer(Modifier.height(10.dp))
                    LinearProgressIndicator(
                        progress = { checklistPct },
                        color = LabelGold,
                        trackColor = CardSurfaceHigh,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(6.dp)
                            .clip(RoundedCornerShape(999.dp))
                    )
                    Spacer(Modifier.height(12.dp))
                    LabelReferenceData.todayChecklistLabels.forEachIndexed { index, label ->
                        val checked = checklistFlags[index]
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .clickable { onToggleChecklistItem(index) }
                                .padding(vertical = 8.dp, horizontal = 4.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Icon(
                                imageVector = if (checked) Icons.Default.CheckBox else Icons.Default.CheckBoxOutlineBlank,
                                contentDescription = label,
                                tint = if (checked) LabelGold else InkMuted,
                                modifier = Modifier.size(20.dp)
                            )
                            Text(
                                text = label,
                                style = MaterialTheme.typography.bodyMedium.copy(
                                    textDecoration = if (checked) TextDecoration.LineThrough else TextDecoration.None
                                ),
                                color = if (checked) InkMuted else InkPrimary,
                                modifier = Modifier.weight(1f)
                            )
                            if (index == 1) {
                                StatusPill("URGENT", accentColor = DangerCoral, backgroundColor = DangerCoral.copy(alpha = 0.16f))
                            }
                        }
                    }
                }
            }

            // PUBLISHING SPLITS & REGISTRATION EVIDENCE DESK
            item {
                LukuluGlassCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("RIGHTS & SPLITS DESK", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                        StatusPill(
                            text = if (splitValid) "100% VALID ✓" else "SUM: $totalSplitPct%",
                            accentColor = if (splitValid) SuccessGreen else DangerCoral,
                            backgroundColor = (if (splitValid) SuccessGreen else DangerCoral).copy(alpha = 0.15f)
                        )
                    }
                    Spacer(Modifier.height(8.dp))
                    Text(
                        text = "Select a track to verify writer shares (must total 100%) and PRO registration evidence.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = InkMuted
                    )
                    Spacer(Modifier.height(12.dp))

                    Box {
                        Surface(
                            color = CardSurfaceHigh,
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, BorderStrong),
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("forms_track_selector")
                                .clickable { trackPickerOpen = true }
                        ) {
                            Column(modifier = Modifier.padding(14.dp)) {
                                Text("SELECTED TRACK", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                                Spacer(Modifier.height(2.dp))
                                Text(
                                    text = selectedTrack?.let { "${it.title} — ${it.artist} (${it.isrc.ifBlank { "TBC" }})" }
                                        ?: "No track available",
                                    style = MaterialTheme.typography.titleMedium,
                                    color = NeonLime,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }
                        DropdownMenu(
                            expanded = trackPickerOpen,
                            onDismissRequest = { trackPickerOpen = false },
                            modifier = Modifier.background(GlassSurface)
                        ) {
                            tracks.take(25).forEach { track ->
                                DropdownMenuItem(
                                    text = {
                                        Text(
                                            text = "${track.title} • ${track.artist}",
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = InkPrimary
                                        )
                                    },
                                    onClick = {
                                        selectedTrackId = track.id
                                        trackPickerOpen = false
                                    }
                                )
                            }
                        }
                    }

                    Spacer(Modifier.height(12.dp))
                    Text("RIGHTS TYPE", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                    Spacer(Modifier.height(6.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("Composition (SAMRO / CAPASSO)", "Master (SAMPRA / Label)").forEach { rt ->
                            SelectablePill(
                                label = rt.substringBefore(" ("),
                                selected = rightType == rt,
                                onClick = { rightType = rt },
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }

                    Spacer(Modifier.height(14.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("WRITER SPLITS", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                        OutlinedButton(
                            onClick = {
                                splits.add(WriterSplit(name = "Co-Writer", role = "Writer", percentage = 0))
                            },
                            border = BorderStroke(1.dp, BorderStrong),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = NeonLime)
                        ) {
                            Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("Add Writer")
                        }
                    }
                    Spacer(Modifier.height(8.dp))

                    splits.forEachIndexed { idx, split ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(bottom = 8.dp),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            OutlinedTextField(
                                value = split.name,
                                onValueChange = { splits[idx] = split.copy(name = it) },
                                label = { Text("Writer") },
                                singleLine = true,
                                colors = lukuluTextFieldColors(),
                                modifier = Modifier.weight(1.4f)
                            )
                            OutlinedTextField(
                                value = split.percentage.toString(),
                                onValueChange = { raw ->
                                    val pct = raw.filter { it.isDigit() }.toIntOrNull()?.coerceIn(0, 100) ?: 0
                                    splits[idx] = split.copy(percentage = pct)
                                },
                                label = { Text("%") },
                                singleLine = true,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                colors = lukuluTextFieldColors(),
                                modifier = Modifier.weight(0.6f)
                            )
                            IconButton(
                                onClick = { if (splits.size > 1) splits.removeAt(idx) }
                            ) {
                                Icon(Icons.Default.DeleteOutline, contentDescription = "Remove writer", tint = DangerCoral)
                            }
                        }
                    }

                    Spacer(Modifier.height(10.dp))
                    Text("PRO REGISTRATION EVIDENCE", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                    Spacer(Modifier.height(8.dp))

                    LabelReferenceData.organizations.forEach { org ->
                        val status = registrations[org] ?: "Pending"
                        val verified = status == "Registered"
                        Surface(
                            color = CardSurfaceHigh,
                            shape = RoundedCornerShape(10.dp),
                            border = BorderStroke(1.dp, if (verified) SuccessGreen.copy(alpha = 0.5f) else BorderLine),
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(bottom = 8.dp)
                                .clickable {
                                    registrations[org] = when (status) {
                                        "Pending" -> "Submitted"
                                        "Submitted" -> "Registered"
                                        else -> "Pending"
                                    }
                                }
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Icon(
                                        imageVector = Icons.Default.VerifiedUser,
                                        contentDescription = null,
                                        tint = if (verified) SuccessGreen else LabelGold,
                                        modifier = Modifier.size(18.dp)
                                    )
                                    Text(org, style = MaterialTheme.typography.bodyLarge, color = InkPrimary)
                                }
                                StatusPill(
                                    text = status,
                                    accentColor = when (status) {
                                        "Registered" -> SuccessGreen
                                        "Submitted" -> NeonLime
                                        else -> LabelGold
                                    }
                                )
                            }
                        }
                    }

                    Spacer(Modifier.height(8.dp))
                    Button(
                        onClick = {
                            selectedTrack?.let {
                                onSaveSplitsAndRegs(it, splits.toList(), registrations.toMap())
                            }
                        },
                        enabled = selectedTrack != null && splitValid,
                        colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp)
                            .testTag("save_splits_registrations_button")
                    ) {
                        Text(
                            text = if (splitValid) "Save Splits & PRO Evidence ✓" else "Splits Must Total 100% (Current: $totalSplitPct%)",
                            style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold)
                        )
                    }
                    Spacer(Modifier.height(8.dp))
                    OutlinedButton(
                        onClick = {
                            selectedTrack?.let { tr ->
                                onLogApproval("${tr.title} — ${rightType.substringBefore(" (")} Splits Sign-off", "Rights")
                            }
                        },
                        enabled = selectedTrack != null && splitValid,
                        border = BorderStroke(1.dp, BorderStrong),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = LabelGold),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp)
                            .testTag("log_rights_approval_button")
                    ) {
                        Text("Log for Label Approval →", style = MaterialTheme.typography.labelLarge)
                    }
                }
            }
        }
    }
}
