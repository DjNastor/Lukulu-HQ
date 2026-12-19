package com.example.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Message
import androidx.compose.material.icons.filled.PersonAdd
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import com.example.connections.ConnectionIntentHelper
import com.example.data.InviteEntity
import com.example.ui.components.LukuluGlassCard
import com.example.ui.components.SelectablePill
import com.example.ui.components.ShareAndClipboardHelper
import com.example.ui.components.StatusPill
import com.example.ui.components.lukuluTextFieldColors
import com.example.ui.theme.BorderLine
import com.example.ui.theme.BorderStrong
import com.example.ui.theme.CardSurfaceHigh
import com.example.ui.theme.CrmAmber
import com.example.ui.theme.CrmAmberSoft
import com.example.ui.theme.DangerCoral
import com.example.ui.theme.FacebookBlue
import com.example.ui.theme.GlassSurface
import com.example.ui.theme.InkMuted
import com.example.ui.theme.InkPrimary
import com.example.ui.theme.InstagramPink
import com.example.ui.theme.ObsidianBg
import com.example.ui.theme.SuccessGreen
import java.time.LocalDate
import java.time.temporal.ChronoUnit

@Composable
fun InviteFollowUpScreen(
    invites: List<InviteEntity>,
    onAddInvite: (name: String, platform: String, date: String, source: String, notes: String) -> Unit,
    onUpdateStatus: (id: String, status: String) -> Unit,
    onBulkFollowedUp: (List<String>) -> Unit,
    onDeleteInvite: (String) -> Unit,
    onExportCsv: () -> Unit,
    onExportJson: () -> Unit
) {
    val context = LocalContext.current
    var search by remember { mutableStateOf("") }
    var statusFilter by remember { mutableStateOf("All") }
    var addExpanded by remember { mutableStateOf(false) }
    var selectedIds by remember { mutableStateOf(setOf<String>()) }
    var activeMessageInvite by remember { mutableStateOf<InviteEntity?>(null) }

    var newName by remember { mutableStateOf("") }
    var newPlatform by remember { mutableStateOf("Facebook") }
    var newDate by remember { mutableStateOf(LocalDate.now().toString()) }
    var newSource by remember { mutableStateOf("") }
    var newNotes by remember { mutableStateOf("") }

    val total = invites.size
    val accepted = invites.count { it.status == "Accepted" }
    val pending = invites.count { it.status == "Invited" || it.status == "Followed Up" }
    val conversion = if (total > 0) (accepted * 100) / total else 0

    val filtered = remember(invites, search, statusFilter) {
        val q = search.trim().lowercase()
        invites.filter { inv ->
            val matchQ = q.isEmpty() || inv.name.lowercase().contains(q) || inv.source.lowercase().contains(q)
            val matchS = statusFilter == "All" || inv.status == statusFilter
            matchQ && matchS
        }
    }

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
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // KPI STRIP
            item {
                LukuluGlassCard(borderColor = CrmAmber.copy(alpha = 0.35f)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text("LUKULU RECORDINGS", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                            Text("Page Invite Follow-Up Hub • JHB", style = MaterialTheme.typography.labelSmall, color = CrmAmberSoft)
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            OutlinedButton(
                                onClick = onExportCsv,
                                border = BorderStroke(1.dp, BorderStrong),
                                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp)
                            ) {
                                Icon(Icons.Default.Download, contentDescription = null, tint = InkPrimary, modifier = Modifier.size(14.dp))
                                Spacer(Modifier.size(4.dp))
                                Text("CSV", style = MaterialTheme.typography.labelSmall, color = InkPrimary)
                            }
                            OutlinedButton(
                                onClick = onExportJson,
                                border = BorderStroke(1.dp, BorderStrong),
                                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp)
                            ) {
                                Text("JSON", style = MaterialTheme.typography.labelSmall, color = InkPrimary)
                            }
                        }
                    }
                    Spacer(Modifier.height(14.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        KpiMiniBox("INVITED", total.toString(), InkPrimary, Modifier.weight(1f))
                        KpiMiniBox("ACCEPTED", accepted.toString(), SuccessGreen, Modifier.weight(1f))
                        KpiMiniBox("PENDING", pending.toString(), InkPrimary, Modifier.weight(1f))
                        KpiMiniBox("CONV", "$conversion%", CrmAmber, Modifier.weight(1f))
                    }
                    Spacer(Modifier.height(10.dp))
                    LinearProgressIndicator(
                        progress = { conversion / 100f },
                        color = CrmAmber,
                        trackColor = CardSurfaceHigh,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(6.dp)
                            .clip(RoundedCornerShape(999.dp))
                    )
                }
            }

            // ADD NEW INVITE COLLAPSIBLE
            item {
                LukuluGlassCard {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { addExpanded = !addExpanded },
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Surface(color = CrmAmber, shape = CircleShape, modifier = Modifier.size(32.dp)) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(Icons.Default.Add, contentDescription = null, tint = Color.Black, modifier = Modifier.size(18.dp))
                                }
                            }
                            Column {
                                Text("Add New Invite", style = MaterialTheme.typography.titleMedium, color = InkPrimary)
                                Text("Log who you invited — keeps follow-ups humane", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                            }
                        }
                        Text(if (addExpanded) "HIDE" else "SHOW", style = MaterialTheme.typography.labelSmall, color = CrmAmber)
                    }

                    AnimatedVisibility(visible = addExpanded) {
                        Column(
                            modifier = Modifier.padding(top = 14.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            OutlinedTextField(
                                value = newName,
                                onValueChange = { newName = it },
                                label = { Text("Name *") },
                                singleLine = true,
                                colors = lukuluTextFieldColors(),
                                modifier = Modifier.fillMaxWidth()
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                listOf("Facebook", "Instagram").forEach { plat ->
                                    SelectablePill(
                                        label = plat,
                                        selected = newPlatform == plat,
                                        onClick = { newPlatform = plat },
                                        modifier = Modifier.weight(1f)
                                    )
                                }
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedTextField(
                                    value = newDate,
                                    onValueChange = { newDate = it },
                                    label = { Text("Date Invited") },
                                    singleLine = true,
                                    colors = lukuluTextFieldColors(),
                                    modifier = Modifier.weight(1f)
                                )
                                OutlinedTextField(
                                    value = newSource,
                                    onValueChange = { newSource = it },
                                    label = { Text("Source") },
                                    singleLine = true,
                                    colors = lukuluTextFieldColors(),
                                    modifier = Modifier.weight(1f)
                                )
                            }
                            OutlinedTextField(
                                value = newNotes,
                                onValueChange = { newNotes = it },
                                label = { Text("Notes") },
                                singleLine = true,
                                colors = lukuluTextFieldColors(),
                                modifier = Modifier.fillMaxWidth()
                            )
                            Button(
                                onClick = {
                                    onAddInvite(newName, newPlatform, newDate, newSource, newNotes)
                                    newName = ""
                                    newSource = ""
                                    newNotes = ""
                                    addExpanded = false
                                },
                                enabled = newName.isNotBlank(),
                                colors = ButtonDefaults.buttonColors(containerColor = CrmAmber, contentColor = Color.Black),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(48.dp)
                            ) {
                                Text("Add Invite", style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold))
                            }
                        }
                    }
                }
            }

            // SEARCH & STATUS CHIPS
            item {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = search,
                        onValueChange = { search = it },
                        placeholder = { Text("Search name or source...") },
                        leadingIcon = { Icon(Icons.Default.Search, contentDescription = null, tint = InkMuted) },
                        singleLine = true,
                        colors = lukuluTextFieldColors(),
                        shape = RoundedCornerShape(999.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        listOf("All", "Invited", "Accepted", "Followed Up", "Declined").forEach { st ->
                            SelectablePill(
                                label = st,
                                selected = statusFilter == st,
                                onClick = { statusFilter = st }
                            )
                        }
                    }
                    if (selectedIds.isNotEmpty()) {
                        Button(
                            onClick = {
                                onBulkFollowedUp(selectedIds.toList())
                                selectedIds = emptySet()
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = CrmAmber, contentColor = Color.Black),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Mark ${selectedIds.size} Selected Followed Up ✓")
                        }
                    }
                }
            }

            // INVITE LIST
            items(filtered, key = { it.id }) { inv ->
                val daysAgo = remember(inv.dateInvited) { calculateDaysAgo(inv.dateInvited) }
                val isDue = inv.status == "Invited" && daysAgo >= 4
                val isChecked = inv.id in selectedIds
                val platColor = if (inv.platform == "Facebook") FacebookBlue else InstagramPink

                LukuluGlassCard(
                    borderColor = if (isChecked) CrmAmber else BorderLine
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Checkbox(
                            checked = isChecked,
                            onCheckedChange = { checked ->
                                selectedIds = if (checked) selectedIds + inv.id else selectedIds - inv.id
                            },
                            colors = CheckboxDefaults.colors(checkedColor = CrmAmber, checkmarkColor = Color.Black)
                        )
                        Surface(
                            color = platColor.copy(alpha = 0.16f),
                            shape = CircleShape,
                            border = BorderStroke(1.dp, platColor.copy(alpha = 0.35f)),
                            modifier = Modifier.size(34.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Text(
                                    text = if (inv.platform == "Facebook") "f" else "ig",
                                    style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Bold),
                                    color = platColor
                                )
                            }
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(inv.name, style = MaterialTheme.typography.titleMedium, color = InkPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text(
                                text = listOfNotNull(inv.source.takeIf { it.isNotBlank() }, inv.notes.takeIf { it.isNotBlank() })
                                    .joinToString(" • ").ifBlank { inv.dateInvited },
                                style = MaterialTheme.typography.labelSmall,
                                color = InkMuted,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        if (isDue) {
                            StatusPill("DUE (${daysAgo}d)", accentColor = Color.Black, backgroundColor = CrmAmber)
                        } else {
                            StatusPill("${daysAgo}d", accentColor = InkMuted, backgroundColor = CardSurfaceHigh)
                        }
                    }

                    Spacer(Modifier.height(10.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        val nextStatus = when (inv.status) {
                            "Invited" -> "Followed Up"
                            "Followed Up" -> "Accepted"
                            "Accepted" -> "Declined"
                            else -> "Invited"
                        }
                        StatusPill(
                            text = "${inv.status} (tap)",
                            accentColor = when (inv.status) {
                                "Accepted" -> SuccessGreen
                                "Declined" -> DangerCoral
                                "Followed Up" -> CrmAmberSoft
                                else -> InkPrimary
                            },
                            backgroundColor = CardSurfaceHigh
                        )
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            OutlinedButton(
                                onClick = { onUpdateStatus(inv.id, nextStatus) },
                                border = BorderStroke(1.dp, BorderStrong),
                                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp)
                            ) {
                                Icon(Icons.Default.Check, contentDescription = "Cycle status", tint = SuccessGreen, modifier = Modifier.size(14.dp))
                                Spacer(Modifier.size(4.dp))
                                Text("Status", style = MaterialTheme.typography.labelSmall, color = InkPrimary)
                            }
                            Button(
                                onClick = { activeMessageInvite = inv },
                                colors = ButtonDefaults.buttonColors(containerColor = CrmAmber, contentColor = Color.Black),
                                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                                modifier = Modifier.testTag("message_invite_${inv.id}")
                            ) {
                                Icon(Icons.Default.Message, contentDescription = null, modifier = Modifier.size(14.dp))
                                Spacer(Modifier.size(4.dp))
                                Text("Msg", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold))
                            }
                            IconButton(
                                onClick = {
                                    ConnectionIntentHelper.saveContact(
                                        context = context,
                                        name = inv.name,
                                        role = "${inv.platform} Contact (${inv.source.ifBlank { "Lukulu CRM" }})",
                                        email = "",
                                        phone = ""
                                    )
                                }
                            ) {
                                Icon(Icons.Default.PersonAdd, contentDescription = "Save contact", tint = CrmAmberSoft)
                            }
                            IconButton(onClick = { onDeleteInvite(inv.id) }) {
                                Icon(Icons.Default.DeleteOutline, contentDescription = "Delete invite", tint = DangerCoral)
                            }
                        }
                    }
                }
            }

            // BEST PRACTICES FOOTER CARD
            item {
                LukuluGlassCard {
                    Text("BEST PRACTICES — KEEP IT HUMAN", style = MaterialTheme.typography.titleMedium, color = InkPrimary)
                    Spacer(Modifier.height(8.dp))
                    Text("1. Invite 20–30 / day max (spread across Facebook + Instagram).", style = MaterialTheme.typography.bodyMedium, color = InkMuted)
                    Text("2. Wait 3–5 days before follow-up. App flags DUE after 4 days.", style = MaterialTheme.typography.bodyMedium, color = InkMuted)
                    Text("3. Personalize every DM with event/source memory.", style = MaterialTheme.typography.bodyMedium, color = InkMuted)
                    Text("! Don't auto-DM or spam — human touch only.", style = MaterialTheme.typography.bodyMedium, color = DangerCoral)
                }
            }
        }
    }

    activeMessageInvite?.let { inv ->
        FollowUpMessageDialog(
            invite = inv,
            onDismiss = { activeMessageInvite = null },
            onCopy = { label, txt -> ShareAndClipboardHelper.copyToClipboard(context, label, txt) },
            onMarkFollowedUp = {
                onUpdateStatus(inv.id, "Followed Up")
                activeMessageInvite = null
            }
        )
    }
}

@Composable
private fun KpiMiniBox(label: String, value: String, color: Color, modifier: Modifier = Modifier) {
    Surface(
        color = CardSurfaceHigh,
        shape = RoundedCornerShape(10.dp),
        border = BorderStroke(1.dp, BorderLine),
        modifier = modifier
    ) {
        Column(modifier = Modifier.padding(10.dp)) {
            Text(label, style = MaterialTheme.typography.labelSmall, color = InkMuted, maxLines = 1)
            Text(value, style = MaterialTheme.typography.headlineMedium, color = color, maxLines = 1)
        }
    }
}

@Composable
private fun FollowUpMessageDialog(
    invite: InviteEntity,
    onDismiss: () -> Unit,
    onCopy: (String, String) -> Unit,
    onMarkFollowedUp: () -> Unit
) {
    val dialogContext = LocalContext.current
    val firstName = invite.name.substringBefore(" ").ifBlank { invite.name }
    val templates = listOf(
        Triple(
            "Standard Invite Follow-Up",
            "Hey $firstName! Thanks for connecting. I recently invited you to like my label page Lukulu Recordings - we're pushing Afro House / AfroTech from JHB (Beatport / Traxsource featured). No pressure at all, but a like would mean a lot and keeps you in loop on new drops. Appreciate you! - Nastor",
            invite.status == "Invited"
        ),
        Triple(
            "Short Nudge",
            "Hey $firstName! Quick nudge — invited you to Lukulu Recordings (Afro House / AfroTech out of JHB). Would mean a lot if you hit like when you get a sec. 🙏 — Nastor",
            false
        ),
        Triple(
            "Thank You (Accepted)",
            "Hey $firstName! Saw you liked Lukulu Recordings — thank you so much! Really appreciate the support. New Afro House / AfroTech drops incoming from JHB, will keep you posted. Bless! — Nastor",
            invite.status == "Accepted"
        )
    )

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
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Message for ${invite.name}", style = MaterialTheme.typography.titleLarge, color = InkPrimary)
                        Text("${invite.platform} • ${invite.status}", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                    }
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = InkMuted)
                    }
                }

                templates.forEach { (title, body, recommended) ->
                    Surface(
                        color = if (recommended) CrmAmber.copy(alpha = 0.12f) else CardSurfaceHigh,
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, if (recommended) CrmAmber.copy(alpha = 0.45f) else BorderLine),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = if (recommended) "$title ★" else title,
                                    style = MaterialTheme.typography.labelLarge,
                                    color = if (recommended) CrmAmberSoft else InkPrimary,
                                    modifier = Modifier.weight(1f)
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    OutlinedButton(
                                        onClick = { onCopy(title, body) },
                                        border = BorderStroke(1.dp, BorderStrong),
                                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                                    ) {
                                        Icon(Icons.Default.ContentCopy, contentDescription = null, tint = CrmAmber, modifier = Modifier.size(14.dp))
                                        Spacer(Modifier.size(4.dp))
                                        Text("Copy", style = MaterialTheme.typography.labelSmall, color = InkPrimary)
                                    }
                                    OutlinedButton(
                                        onClick = {
                                            ConnectionIntentHelper.shareText(
                                                context = dialogContext,
                                                title = title,
                                                text = body
                                            )
                                        },
                                        border = BorderStroke(1.dp, CrmAmber.copy(alpha = 0.5f)),
                                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                                    ) {
                                        Icon(Icons.Default.Share, contentDescription = null, tint = CrmAmber, modifier = Modifier.size(14.dp))
                                        Spacer(Modifier.size(4.dp))
                                        Text("Share", style = MaterialTheme.typography.labelSmall, color = InkPrimary)
                                    }
                                }
                            }
                            Text(body, style = MaterialTheme.typography.bodyMedium, color = InkPrimary)
                        }
                    }
                }

                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                    OutlinedButton(onClick = onDismiss) { Text("Close", color = InkPrimary) }
                    Spacer(Modifier.size(8.dp))
                    Button(
                        onClick = onMarkFollowedUp,
                        colors = ButtonDefaults.buttonColors(containerColor = CrmAmber, contentColor = Color.Black)
                    ) {
                        Text("Mark Followed Up")
                    }
                }
            }
        }
    }
}

private fun calculateDaysAgo(dateStr: String): Long {
    val parsed = runCatching { LocalDate.parse(dateStr) }.getOrNull() ?: return 0L
    return ChronoUnit.DAYS.between(parsed, LocalDate.now()).coerceAtLeast(0L)
}
