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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.CalendarToday
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Radio
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FloatingActionButton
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import com.example.connections.ConnectionIntentHelper
import com.example.data.RadioPitchEntity
import com.example.data.VaultPlatformEntity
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
import java.time.LocalDate

@Composable
fun RadioPlugScreen(
    pitches: List<RadioPitchEntity>,
    aiBusy: Boolean,
    onUpsertPitch: (id: String?, track: String, outlet: String, email: String, status: String, followUpDate: String, notes: String) -> Unit,
    onUpdateStatus: (RadioPitchEntity, String) -> Unit,
    onDeletePitch: (String) -> Unit,
    onAiDraftPitch: (RadioPitchEntity, (String) -> Unit) -> Unit,
    vaultPlatforms: List<VaultPlatformEntity> = emptyList(),
    vaultUnlocked: Boolean = false,
    onOpenVaultPlatform: (VaultPlatformEntity) -> Unit = {},
    onCopyVaultPassword: (VaultPlatformEntity) -> Unit = {},
    onOpenPlatformVault: () -> Unit = {}
) {
    val context = LocalContext.current
    var statusFilter by remember { mutableStateOf("All") }
    var showAddDialog by remember { mutableStateOf(false) }
    var draftDialogTarget by remember { mutableStateOf<Pair<RadioPitchEntity, String>?>(null) }

    val statuses = listOf("All", "Draft", "QC pending", "Approved to send", "Sent", "Replied")
    val filtered = remember(pitches, statusFilter) {
        if (statusFilter == "All") pitches else pitches.filter { it.status.equals(statusFilter, ignoreCase = true) }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBg),
        contentAlignment = Alignment.TopCenter
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 900.dp)
                .fillMaxSize()
        ) {
            Column(
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("RADIO PLUG & CURATORS", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                        Text(
                            "${pitches.size} active pitches • Synced to Cloud Firestore",
                            style = MaterialTheme.typography.labelSmall,
                            color = InkMuted
                        )
                    }
                    StatusPill("${pitches.count { it.status == "Sent" || it.status == "Replied" }} SENT")
                }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    statuses.forEach { st ->
                        SelectablePill(
                            label = st,
                            selected = statusFilter == st,
                            onClick = { statusFilter = st }
                        )
                    }
                }

                VaultQuickAccessStrip(
                    title = "RADIO PORTALS (PROMOLY & SUBMISSIONS)",
                    subtitle = "Launch Promoly & radio pitching portals directly",
                    platforms = vaultPlatforms,
                    vaultUnlocked = vaultUnlocked,
                    onOpenPlatform = onOpenVaultPlatform,
                    onCopyPassword = onCopyVaultPassword,
                    onOpenVault = onOpenPlatformVault
                )
            }

            if (filtered.isEmpty()) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(32.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Icon(Icons.Default.Radio, contentDescription = null, tint = InkMuted, modifier = Modifier.size(40.dp))
                        Spacer(Modifier.height(8.dp))
                        Text("No radio pitches in \"$statusFilter\".", style = MaterialTheme.typography.titleMedium, color = InkPrimary)
                        Text("Tap + to log a station, show, or DJ plug.", style = MaterialTheme.typography.bodyMedium, color = InkMuted)
                    }
                }
            } else {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = 88.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    items(filtered, key = { it.id }) { pitch ->
                        val nextStatus = when (pitch.status) {
                            "Draft" -> "QC pending"
                            "QC pending" -> "Approved to send"
                            "Approved to send" -> "Sent"
                            "Sent" -> "Replied"
                            else -> "Draft"
                        }
                        val statusColor = when (pitch.status) {
                            "Sent", "Replied" -> SuccessGreen
                            "Approved to send" -> NeonLime
                            "QC pending" -> LabelGold
                            else -> InkMuted
                        }

                        LukuluGlassCard(modifier = Modifier.testTag("radio_pitch_card_${pitch.id}")) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.Top
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = pitch.track,
                                        style = MaterialTheme.typography.titleLarge,
                                        color = InkPrimary,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = pitch.outlet,
                                        style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                                        color = NeonLime
                                    )
                                    if (pitch.recipientEmail.isNotBlank()) {
                                        Text(
                                            text = pitch.recipientEmail,
                                            style = MaterialTheme.typography.labelSmall,
                                            color = InkMuted
                                        )
                                    }
                                }
                                StatusPill(pitch.status, accentColor = statusColor, backgroundColor = statusColor.copy(alpha = 0.14f))
                            }

                            if (pitch.notes.isNotBlank()) {
                                Spacer(Modifier.height(8.dp))
                                Text(pitch.notes, style = MaterialTheme.typography.bodyMedium, color = InkMuted)
                            }
                            Spacer(Modifier.height(8.dp))
                            Text(
                                text = "Follow-up target: ${pitch.followUpDate.ifBlank { "TBD" }}",
                                style = MaterialTheme.typography.labelSmall,
                                color = LabelGold
                            )
                            Spacer(Modifier.height(10.dp))

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                OutlinedButton(
                                    onClick = { onUpdateStatus(pitch, nextStatus) },
                                    border = BorderStroke(1.dp, BorderStrong),
                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                                    modifier = Modifier.height(48.dp)
                                ) {
                                    Text("Next: $nextStatus", style = MaterialTheme.typography.labelSmall, color = InkPrimary)
                                }

                                Button(
                                    onClick = {
                                        onAiDraftPitch(pitch) { body ->
                                            draftDialogTarget = pitch to body
                                        }
                                    },
                                    enabled = !aiBusy,
                                    colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                                    modifier = Modifier
                                        .height(48.dp)
                                        .testTag("ai_draft_pitch_${pitch.id}")
                                ) {
                                    Icon(Icons.Default.AutoAwesome, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.size(4.dp))
                                    Text(if (aiBusy) "Drafting..." else "AI Pitch", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold))
                                }

                                IconButton(
                                    onClick = {
                                        ConnectionIntentHelper.openEmail(
                                            context = context,
                                            to = pitch.recipientEmail.ifBlank { "lukulurecordings@gmail.com" },
                                            subject = "New Release Submission: ${pitch.track} (DJ Nastor / Lukulu Recordings)",
                                            body = "Hi ${pitch.outlet} team,\n\nSharing our new AfroTech / Afro House single \"${pitch.track}\" from DJ Nastor (Lukulu Recordings) for playlist & radio mix consideration.\n\nNotes: ${pitch.notes}\n\nBest,\nDJ Nastor\n+27 73 093 3554"
                                        )
                                    },
                                    modifier = Modifier.testTag("email_pitch_${pitch.id}")
                                ) {
                                    Icon(Icons.Default.Email, contentDescription = "Send email pitch", tint = NeonLime)
                                }

                                IconButton(
                                    onClick = {
                                        ConnectionIntentHelper.insertCalendarEvent(
                                            context = context,
                                            title = "Radio Follow-Up: ${pitch.track} -> ${pitch.outlet}",
                                            description = "Recipient: ${pitch.recipientEmail}\nNotes: ${pitch.notes}",
                                            isoDate = pitch.followUpDate
                                        )
                                    }
                                ) {
                                    Icon(Icons.Default.CalendarToday, contentDescription = "Schedule follow-up", tint = LabelGold)
                                }

                                IconButton(onClick = { onDeletePitch(pitch.id) }) {
                                    Icon(Icons.Default.DeleteOutline, contentDescription = "Delete pitch", tint = DangerCoral)
                                }
                            }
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
                .testTag("add_radio_pitch_fab")
        ) {
            Icon(Icons.Default.Add, contentDescription = "Add radio pitch")
        }
    }

    if (showAddDialog) {
        AddRadioPitchDialog(
            onDismiss = { showAddDialog = false },
            onSave = { track, outlet, email, date, notes ->
                onUpsertPitch(null, track, outlet, email, "Draft", date, notes)
                showAddDialog = false
            }
        )
    }

    draftDialogTarget?.let { (pitch, initialBody) ->
        AiPitchPreviewDialog(
            pitch = pitch,
            initialBody = initialBody,
            onDismiss = { draftDialogTarget = null },
            onSendEmail = { editedBody ->
                ConnectionIntentHelper.openEmail(
                    context = context,
                    to = pitch.recipientEmail.ifBlank { "lukulurecordings@gmail.com" },
                    subject = "Radio Submission: ${pitch.track} — DJ Nastor (Lukulu Recordings)",
                    body = editedBody
                )
                onUpdateStatus(pitch, "Sent")
                draftDialogTarget = null
            }
        )
    }
}

@Composable
private fun AddRadioPitchDialog(
    onDismiss: () -> Unit,
    onSave: (String, String, String, String, String) -> Unit
) {
    var track by remember { mutableStateOf("") }
    var outlet by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var date by remember { mutableStateOf(LocalDate.now().plusDays(4).toString()) }
    var notes by remember { mutableStateOf("") }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            color = GlassSurface,
            shape = RoundedCornerShape(22.dp),
            border = BorderStroke(1.dp, BorderStrong),
            modifier = Modifier.fillMaxWidth()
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
                    Text("New Radio / DJ Pitch", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = InkMuted)
                    }
                }
                OutlinedTextField(value = track, onValueChange = { track = it }, label = { Text("Track Title *") }, singleLine = true, colors = lukuluTextFieldColors(), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = outlet, onValueChange = { outlet = it }, label = { Text("Radio Station / DJ *") }, singleLine = true, colors = lukuluTextFieldColors(), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = email, onValueChange = { email = it }, label = { Text("Recipient Email") }, singleLine = true, colors = lukuluTextFieldColors(), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = date, onValueChange = { date = it }, label = { Text("Follow-up Date (YYYY-MM-DD)") }, singleLine = true, colors = lukuluTextFieldColors(), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = notes, onValueChange = { notes = it }, label = { Text("Pitch Notes / BPM / Clean Edit") }, colors = lukuluTextFieldColors(), modifier = Modifier.fillMaxWidth())

                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                    OutlinedButton(onClick = onDismiss) { Text("Cancel", color = InkPrimary) }
                    Spacer(Modifier.size(8.dp))
                    Button(
                        onClick = { onSave(track, outlet, email, date, notes) },
                        enabled = track.isNotBlank() && outlet.isNotBlank(),
                        colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black)
                    ) { Text("Save Pitch") }
                }
            }
        }
    }
}

@Composable
private fun AiPitchPreviewDialog(
    pitch: RadioPitchEntity,
    initialBody: String,
    onDismiss: () -> Unit,
    onSendEmail: (String) -> Unit
) {
    var body by remember(initialBody) { mutableStateOf(initialBody) }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            color = GlassSurface,
            shape = RoundedCornerShape(22.dp),
            border = BorderStroke(1.dp, BorderStrong),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier
                    .padding(20.dp)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("AI Radio Pitch Ready", style = MaterialTheme.typography.headlineMedium, color = NeonLime)
                Text("${pitch.track} -> ${pitch.outlet}", style = MaterialTheme.typography.labelMedium, color = InkMuted)
                OutlinedTextField(
                    value = body,
                    onValueChange = { body = it },
                    label = { Text("Editable Pitch Copy") },
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier.fillMaxWidth()
                )
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                    OutlinedButton(onClick = onDismiss) { Text("Close", color = InkPrimary) }
                    Spacer(Modifier.size(8.dp))
                    Button(
                        onClick = { onSendEmail(body) },
                        colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black)
                    ) {
                        Icon(Icons.Default.Email, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(6.dp))
                        Text("Open in Email & Mark Sent")
                    }
                }
            }
        }
    }
}
