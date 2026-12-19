package com.example.ui.components

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.core.content.FileProvider
import com.example.R
import com.example.data.IsrcValidator
import com.example.data.TrackEntity
import com.example.ui.theme.BorderLine
import com.example.ui.theme.BorderStrong
import com.example.ui.theme.CardSurfaceHigh
import com.example.ui.theme.DangerCoral
import com.example.ui.theme.GlassSurface
import com.example.ui.theme.InkMuted
import com.example.ui.theme.InkPrimary
import com.example.ui.theme.InputSurface
import com.example.ui.theme.LabelGold
import com.example.ui.theme.NeonLime
import com.example.ui.theme.ObsidianBg
import com.example.ui.theme.SuccessGreen
import java.io.File

@Composable
fun VinylDiscGraphic(
    modifier: Modifier = Modifier
) {
    Canvas(modifier = modifier) {
        val r = size.minDimension / 2f
        val center = Offset(size.width / 2f, size.height / 2f)

        // Outer vinyl rim & body
        drawCircle(
            brush = Brush.radialGradient(
                colors = listOf(Color(0xFF1F2229), Color(0xFF0C0E12)),
                center = center,
                radius = r
            ),
            radius = r,
            center = center
        )
        drawCircle(
            color = BorderStrong,
            radius = r,
            center = center,
            style = Stroke(width = 2.dp.toPx())
        )
        // Concentric vinyl grooves
        listOf(0.84f, 0.72f, 0.60f, 0.48f).forEach { factor ->
            drawCircle(
                color = Color(0xFF2B303A),
                radius = r * factor,
                center = center,
                style = Stroke(width = 1.dp.toPx())
            )
        }
        // Highlight sheen arc
        drawCircle(
            color = NeonLime.copy(alpha = 0.22f),
            radius = r * 0.90f,
            center = center,
            style = Stroke(width = 1.5.dp.toPx())
        )
        // Label center
        drawCircle(
            brush = Brush.radialGradient(
                colors = listOf(Color(0xFFC6FF00), Color(0xFF67D6C4)),
                center = center,
                radius = r * 0.34f
            ),
            radius = r * 0.34f,
            center = center
        )
        // Spindle hole
        drawCircle(
            color = Color(0xFF0A0A0A),
            radius = r * 0.08f,
            center = center
        )
    }
}

@Composable
fun LukuluTopBar(
    currentTitle: String,
    canNavigateBack: Boolean,
    onBack: () -> Unit,
    onExportBackup: () -> Unit,
    onNavigateWorkspace: (String) -> Unit,
    onSignOut: (() -> Unit)? = null
) {
    var workspaceMenuOpen by remember { mutableStateOf(false) }
    val workspaces = listOf(
        "Overview",
        "Analytics Hub",
        "Platform Access Vault",
        "Catalog",
        "Calendar & Tasks",
        "Forms & Splits",
        "Radio Plug",
        "Approvals & Reports",
        "Release Planner",
        "Social Desk",
        "Invite Follow-Up",
        "Royalties & Deals",
        "Active Connections & Directory"
    )

    Surface(
        color = ObsidianBg.copy(alpha = 0.96f),
        border = BorderStroke(1.dp, BorderLine),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (canNavigateBack) {
                IconButton(
                    onClick = onBack,
                    modifier = Modifier.testTag("topbar_back_button")
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                        contentDescription = stringResource(R.string.cd_back),
                        tint = InkPrimary
                    )
                }
            } else {
                Image(
                    painter = painterResource(id = R.drawable.img_lukulu_logo),
                    contentDescription = stringResource(R.string.cd_lukulu_logo),
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .size(34.dp)
                        .clip(RoundedCornerShape(8.dp))
                )
            }

            Column(modifier = Modifier.weight(1f)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = if (canNavigateBack) currentTitle else "LUKULU HQ",
                        style = MaterialTheme.typography.titleLarge,
                        color = InkPrimary,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    if (!canNavigateBack) {
                        Surface(
                            color = NeonLime,
                            shape = RoundedCornerShape(4.dp)
                        ) {
                            Text(
                                text = "CLOUD LIVE",
                                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                                color = Color.Black,
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                            )
                        }
                    }
                }
                Text(
                    text = "Lukulu Recordings • Phushi Plan Music",
                    style = MaterialTheme.typography.labelSmall,
                    color = InkMuted,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }

            Box {
                Surface(
                    color = CardSurfaceHigh,
                    shape = RoundedCornerShape(8.dp),
                    border = BorderStroke(1.dp, BorderStrong),
                    modifier = Modifier
                        .testTag("workspace_switcher_button")
                        .clickable { workspaceMenuOpen = true }
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Text(
                            text = "Hub",
                            style = MaterialTheme.typography.labelMedium,
                            color = InkPrimary
                        )
                        Icon(
                            imageVector = Icons.Default.KeyboardArrowDown,
                            contentDescription = "Switch workspace",
                            tint = NeonLime,
                            modifier = Modifier.size(16.dp)
                        )
                    }
                }
                DropdownMenu(
                    expanded = workspaceMenuOpen,
                    onDismissRequest = { workspaceMenuOpen = false },
                    modifier = Modifier.background(GlassSurface)
                ) {
                    workspaces.forEach { ws ->
                        DropdownMenuItem(
                            text = {
                                Text(
                                    text = ws,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = InkPrimary
                                )
                            },
                            onClick = {
                                workspaceMenuOpen = false
                                onNavigateWorkspace(ws)
                            }
                        )
                    }
                    if (onSignOut != null) {
                        HorizontalDivider(color = BorderLine)
                        DropdownMenuItem(
                            text = {
                                Text(
                                    text = "Sign Out",
                                    style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                                    color = DangerCoral
                                )
                            },
                            onClick = {
                                workspaceMenuOpen = false
                                onSignOut()
                            }
                        )
                    }
                }
            }

            IconButton(
                onClick = onExportBackup,
                modifier = Modifier.testTag("topbar_export_backup_button")
            ) {
                Icon(
                    imageVector = Icons.Default.Download,
                    contentDescription = stringResource(R.string.cd_export_backup),
                    tint = NeonLime
                )
            }
        }
    }
}

@Composable
fun LukuluGlassCard(
    modifier: Modifier = Modifier,
    containerColor: Color = GlassSurface,
    borderColor: Color = BorderLine,
    content: @Composable ColumnScope.() -> Unit
) {
    Surface(
        color = containerColor,
        shape = RoundedCornerShape(20.dp),
        border = BorderStroke(1.dp, borderColor),
        modifier = modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            content = content
        )
    }
}

@Composable
fun StatusPill(
    text: String,
    accentColor: Color = NeonLime,
    backgroundColor: Color = NeonLime.copy(alpha = 0.14f)
) {
    Surface(
        color = backgroundColor,
        shape = RoundedCornerShape(999.dp),
        border = BorderStroke(1.dp, accentColor.copy(alpha = 0.35f))
    ) {
        Text(
            text = text,
            style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.SemiBold),
            color = accentColor,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
        )
    }
}

@Composable
fun StageBadge(stage: String) {
    val (color, bg) = when (stage.lowercase()) {
        "released" -> SuccessGreen to SuccessGreen.copy(alpha = 0.15f)
        "ready", "mastering" -> LabelGold to LabelGold.copy(alpha = 0.15f)
        "mixing" -> NeonLime to NeonLime.copy(alpha = 0.14f)
        else -> InkMuted to CardSurfaceHigh
    }
    StatusPill(text = stage.ifBlank { "Planning" }, accentColor = color, backgroundColor = bg)
}

@Composable
fun lukuluTextFieldColors() = OutlinedTextFieldDefaults.colors(
    focusedBorderColor = NeonLime,
    unfocusedBorderColor = BorderStrong,
    focusedTextColor = InkPrimary,
    unfocusedTextColor = InkPrimary,
    focusedLabelColor = NeonLime,
    unfocusedLabelColor = InkMuted,
    cursorColor = NeonLime,
    focusedContainerColor = InputSurface,
    unfocusedContainerColor = InputSurface
)

@Composable
fun TrackEditorDialog(
    initialTrack: TrackEntity?,
    existingTracks: List<TrackEntity> = emptyList(),
    onDismiss: () -> Unit,
    onSave: (title: String, artist: String, isrc: String, upc: String, genre: String, date: String, stage: String) -> Unit,
    onDelete: (() -> Unit)? = null
) {
    var title by remember { mutableStateOf(initialTrack?.title ?: "") }
    var artist by remember { mutableStateOf(initialTrack?.artist ?: "DJ Nastor") }
    var isrc by remember { mutableStateOf(initialTrack?.isrc ?: "") }
    var upc by remember { mutableStateOf(initialTrack?.upc ?: "") }
    var genre by remember { mutableStateOf(initialTrack?.genre ?: "Afro House") }
    var date by remember { mutableStateOf(initialTrack?.releaseDate ?: "2026-10-16") }
    var stage by remember { mutableStateOf(initialTrack?.stage ?: "Planning") }
    val stages = listOf("Planning", "Mixing", "Mastering", "Ready", "Released")

    val normalizedIsrc = IsrcValidator.normalize(isrc)
    val isrcFormatValid = IsrcValidator.isValidFormat(normalizedIsrc)
    val duplicateTrack = remember(normalizedIsrc, existingTracks, initialTrack?.id) {
        if (normalizedIsrc.isBlank()) null
        else existingTracks.firstOrNull {
            IsrcValidator.normalize(it.isrc) == normalizedIsrc && it.id != initialTrack?.id
        }
    }
    val canSave = title.isNotBlank() && isrcFormatValid && duplicateTrack == null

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
                    Text(
                        text = if (initialTrack == null) "Add Release / Track" else "Edit Track",
                        style = MaterialTheme.typography.headlineMedium,
                        color = InkPrimary
                    )
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = InkMuted)
                    }
                }

                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("Track Title *") },
                    singleLine = true,
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("track_title_input")
                )
                OutlinedTextField(
                    value = artist,
                    onValueChange = { artist = it },
                    label = { Text("Artist(s)") },
                    singleLine = true,
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier.fillMaxWidth()
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = isrc,
                        onValueChange = { isrc = it.uppercase() },
                        label = { Text("ISRC (e.g. ZALUK2600001)") },
                        isError = !isrcFormatValid || duplicateTrack != null,
                        singleLine = true,
                        colors = lukuluTextFieldColors(),
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = upc,
                        onValueChange = { upc = it },
                        label = { Text("UPC") },
                        singleLine = true,
                        colors = lukuluTextFieldColors(),
                        modifier = Modifier.weight(1f)
                    )
                }
                if (!isrcFormatValid) {
                    Text(
                        text = "ISRC must match 12-char format CCXXXYYNNNNN (e.g. ZALUK2600001)",
                        style = MaterialTheme.typography.labelSmall,
                        color = DangerCoral
                    )
                } else if (duplicateTrack != null) {
                    Text(
                        text = "Duplicate ISRC already assigned to \"${duplicateTrack.title}\"",
                        style = MaterialTheme.typography.labelSmall,
                        color = DangerCoral
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = genre,
                        onValueChange = { genre = it },
                        label = { Text("Genre") },
                        singleLine = true,
                        colors = lukuluTextFieldColors(),
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = date,
                        onValueChange = { date = it },
                        label = { Text("Date") },
                        singleLine = true,
                        colors = lukuluTextFieldColors(),
                        modifier = Modifier.weight(1f)
                    )
                }

                Text("STAGE", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    stages.take(3).forEach { s ->
                        SelectablePill(
                            label = s,
                            selected = stage == s,
                            onClick = { stage = s },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    stages.drop(3).forEach { s ->
                        SelectablePill(
                            label = s,
                            selected = stage == s,
                            onClick = { stage = s },
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Spacer(Modifier.weight(1f))
                }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 6.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    if (onDelete != null) {
                        OutlinedButton(
                            onClick = onDelete,
                            border = BorderStroke(1.dp, DangerCoral.copy(alpha = 0.5f)),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = DangerCoral),
                            modifier = Modifier.testTag("delete_track_button")
                        ) {
                            Text("Delete")
                        }
                    }
                    Spacer(Modifier.weight(1f))
                    OutlinedButton(
                        onClick = onDismiss,
                        border = BorderStroke(1.dp, BorderStrong),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary)
                    ) {
                        Text("Cancel")
                    }
                    Button(
                        onClick = { onSave(title, artist, normalizedIsrc, upc, genre, date, stage) },
                        enabled = canSave,
                        colors = ButtonDefaults.buttonColors(
                            containerColor = NeonLime,
                            contentColor = Color.Black
                        ),
                        modifier = Modifier.testTag("save_track_button")
                    ) {
                        Text("Save")
                    }
                }
            }
        }
    }
}

@Composable
fun SelectablePill(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        color = if (selected) NeonLime else CardSurfaceHigh,
        shape = RoundedCornerShape(999.dp),
        border = BorderStroke(1.dp, if (selected) NeonLime else BorderStrong),
        modifier = modifier
            .height(48.dp)
            .clickable(onClick = onClick)
    ) {
        Box(contentAlignment = Alignment.Center, modifier = Modifier.padding(horizontal = 12.dp)) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelMedium.copy(
                    fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium
                ),
                color = if (selected) Color.Black else InkPrimary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

object ShareAndClipboardHelper {
    fun copyToClipboard(context: Context, label: String, text: String) {
        val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        clipboard.setPrimaryClip(ClipData.newPlainText(label, text))
        Toast.makeText(context, "$label copied", Toast.LENGTH_SHORT).show()
    }

    fun shareExportFile(context: Context, fileName: String, mimeType: String, content: String) {
        runCatching {
            val exportDir = File(context.cacheDir, "exports").apply { mkdirs() }
            val file = File(exportDir, fileName)
            file.writeText(content)
            val uri = FileProvider.getUriForFile(
                context,
                "${context.packageName}.fileprovider",
                file
            )
            val intent = Intent(Intent.ACTION_SEND).apply {
                type = mimeType
                putExtra(Intent.EXTRA_STREAM, uri)
                putExtra(Intent.EXTRA_SUBJECT, fileName)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            context.startActivity(Intent.createChooser(intent, "Share $fileName"))
        }.onFailure {
            Toast.makeText(context, "Export failed: ${it.localizedMessage}", Toast.LENGTH_SHORT).show()
        }
    }
}
