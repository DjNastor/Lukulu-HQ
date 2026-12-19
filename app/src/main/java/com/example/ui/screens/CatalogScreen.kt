package com.example.ui.screens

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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.MusicNote
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.UploadFile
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.IsrcValidator
import com.example.data.TrackEntity
import com.example.data.VaultPlatformEntity
import com.example.ui.components.LukuluGlassCard
import com.example.ui.components.SelectablePill
import com.example.ui.components.StageBadge
import com.example.ui.components.StatusPill
import com.example.ui.components.TrackEditorDialog
import com.example.ui.components.VaultQuickAccessStrip
import com.example.ui.components.lukuluTextFieldColors
import com.example.ui.theme.BorderLine
import com.example.ui.theme.BorderStrong
import com.example.ui.theme.CardSurfaceHigh
import com.example.ui.theme.DangerCoral
import com.example.ui.theme.InkMuted
import com.example.ui.theme.InkPrimary
import com.example.ui.theme.LabelGold
import com.example.ui.theme.NeonLime
import com.example.ui.theme.ObsidianBg

@Composable
fun CatalogScreen(
    totalCount: Int,
    allTracks: List<TrackEntity>,
    tracks: List<TrackEntity>,
    searchQuery: String,
    stageFilter: String,
    missingOnly: Boolean,
    onSearchChange: (String) -> Unit,
    onStageFilterChange: (String) -> Unit,
    onMissingOnlyToggle: () -> Unit,
    onImportCsvClick: () -> Unit,
    onExportCsvClick: () -> Unit,
    onAiMatchClick: () -> Unit,
    onSaveTrack: (existingId: String?, title: String, artist: String, isrc: String, upc: String, genre: String, date: String, stage: String) -> Unit,
    onDeleteTrack: (String) -> Unit,
    vaultPlatforms: List<VaultPlatformEntity> = emptyList(),
    vaultUnlocked: Boolean = false,
    onOpenVaultPlatform: (VaultPlatformEntity) -> Unit = {},
    onCopyVaultPassword: (VaultPlatformEntity) -> Unit = {},
    onOpenPlatformVault: () -> Unit = {}
) {
    var editingTrack by remember { mutableStateOf<TrackEntity?>(null) }
    var showCreateDialog by remember { mutableStateOf(false) }
    val stages = listOf("All", "Planning", "Mixing", "Mastering", "Ready", "Released")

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
                        Text(
                            text = "MASTER CATALOG",
                            style = MaterialTheme.typography.headlineMedium,
                            color = InkPrimary
                        )
                        Text(
                            text = "${tracks.size} shown of $totalCount tracks • Symphonic & Lukulu HQ",
                            style = MaterialTheme.typography.labelSmall,
                            color = InkMuted
                        )
                    }
                    StatusPill("${totalCount} TRACKS")
                }

                // CSV IMPORT / EXPORT & AI MATCH TOOLBAR
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedButton(
                        onClick = onImportCsvClick,
                        border = BorderStroke(1.dp, BorderStrong),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                        modifier = Modifier
                            .weight(1f)
                            .height(48.dp)
                            .testTag("catalog_import_csv_button")
                    ) {
                        Icon(Icons.Default.UploadFile, contentDescription = null, tint = NeonLime, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(4.dp))
                        Text("Import CSV", style = MaterialTheme.typography.labelSmall, maxLines = 1)
                    }
                    OutlinedButton(
                        onClick = onExportCsvClick,
                        border = BorderStroke(1.dp, BorderStrong),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                        modifier = Modifier
                            .weight(1f)
                            .height(48.dp)
                            .testTag("catalog_export_csv_button")
                    ) {
                        Icon(Icons.Default.Download, contentDescription = null, tint = LabelGold, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(4.dp))
                        Text("Export CSV", style = MaterialTheme.typography.labelSmall, maxLines = 1)
                    }
                    OutlinedButton(
                        onClick = onAiMatchClick,
                        border = BorderStroke(1.dp, NeonLime.copy(alpha = 0.5f)),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = NeonLime),
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                        modifier = Modifier
                            .weight(1f)
                            .height(48.dp)
                            .testTag("catalog_ai_match_button")
                    ) {
                        Icon(Icons.Default.AutoAwesome, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(4.dp))
                        Text("AI Match", style = MaterialTheme.typography.labelSmall, maxLines = 1)
                    }
                }

                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = onSearchChange,
                    placeholder = { Text("Search title, artist, ISRC, UPC, genre...") },
                    leadingIcon = { Icon(Icons.Default.Search, contentDescription = null, tint = InkMuted) },
                    trailingIcon = {
                        if (searchQuery.isNotEmpty()) {
                            IconButton(onClick = { onSearchChange("") }) {
                                Icon(Icons.Default.Close, contentDescription = "Clear search", tint = InkMuted)
                            }
                        }
                    },
                    singleLine = true,
                    colors = lukuluTextFieldColors(),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("catalog_search_input")
                )

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    SelectablePill(
                        label = if (missingOnly) "Missing Meta ✓" else "Missing Meta",
                        selected = missingOnly,
                        onClick = onMissingOnlyToggle
                    )
                    stages.forEach { st ->
                        SelectablePill(
                            label = st,
                            selected = stageFilter == st,
                            onClick = { onStageFilterChange(st) }
                        )
                    }
                }

                VaultQuickAccessStrip(
                    title = "DISTRIBUTION & ARTIST PORTALS",
                    subtitle = "Quick access to Symphonic, Spotify & Apple Music",
                    platforms = vaultPlatforms,
                    vaultUnlocked = vaultUnlocked,
                    onOpenPlatform = onOpenVaultPlatform,
                    onCopyPassword = onCopyVaultPassword,
                    onOpenVault = onOpenPlatformVault
                )
            }

            if (tracks.isEmpty()) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(32.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Icon(
                            imageVector = Icons.Default.MusicNote,
                            contentDescription = null,
                            tint = InkMuted,
                            modifier = Modifier.size(40.dp)
                        )
                        Spacer(Modifier.height(8.dp))
                        Text(
                            text = "No tracks match your filters.",
                            style = MaterialTheme.typography.titleMedium,
                            color = InkPrimary
                        )
                        Text(
                            text = "Clear search or tap + to add a release.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = InkMuted
                        )
                    }
                }
            } else {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = 88.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    items(tracks, key = { it.id }) { track ->
                        val hasMissing = track.isrc.isBlank() || track.upc.isBlank() || track.genre.isBlank()
                        val badIsrcFormat = track.isrc.isNotBlank() && !IsrcValidator.isValidFormat(track.isrc)
                        LukuluGlassCard(
                            modifier = Modifier
                                .testTag("catalog_track_card_${track.id}")
                                .clickable { editingTrack = track }
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.Top
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = track.title.ifBlank { "Untitled Track" },
                                        style = MaterialTheme.typography.titleLarge,
                                        color = InkPrimary,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = track.artist.ifBlank { "Unknown Artist" },
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = NeonLime,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                                StageBadge(track.stage)
                            }
                            Spacer(Modifier.height(10.dp))
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                MetadataChip("ISRC", track.isrc.ifBlank { "TBC" }, missing = track.isrc.isBlank() || badIsrcFormat)
                                MetadataChip("GENRE", track.genre.ifBlank { "—" }, missing = track.genre.isBlank())
                                MetadataChip("DATE", track.releaseDate.ifBlank { "—" }, missing = track.releaseDate.isBlank())
                            }
                            if (hasMissing || track.upc.isNotBlank() || badIsrcFormat) {
                                Spacer(Modifier.height(8.dp))
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = "UPC: ${track.upc.ifBlank { "Missing" }}",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = if (track.upc.isBlank()) DangerCoral else InkMuted
                                    )
                                    if (badIsrcFormat) {
                                        Text(
                                            text = "CHECK ISRC FORMAT",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = DangerCoral
                                        )
                                    } else if (hasMissing) {
                                        Text(
                                            text = "NEEDS METADATA",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = LabelGold
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        FloatingActionButton(
            onClick = { showCreateDialog = true },
            containerColor = NeonLime,
            contentColor = Color.Black,
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(20.dp)
                .testTag("catalog_add_track_fab")
        ) {
            Icon(Icons.Default.Add, contentDescription = "Add release")
        }
    }

    if (showCreateDialog) {
        TrackEditorDialog(
            initialTrack = null,
            existingTracks = allTracks,
            onDismiss = { showCreateDialog = false },
            onSave = { title, artist, isrc, upc, genre, date, stage ->
                onSaveTrack(null, title, artist, isrc, upc, genre, date, stage)
                showCreateDialog = false
            }
        )
    }

    editingTrack?.let { tr ->
        TrackEditorDialog(
            initialTrack = tr,
            existingTracks = allTracks,
            onDismiss = { editingTrack = null },
            onSave = { title, artist, isrc, upc, genre, date, stage ->
                onSaveTrack(tr.id, title, artist, isrc, upc, genre, date, stage)
                editingTrack = null
            },
            onDelete = {
                onDeleteTrack(tr.id)
                editingTrack = null
            }
        )
    }
}

@Composable
private fun MetadataChip(label: String, value: String, missing: Boolean) {
    Surface(
        color = CardSurfaceHigh,
        shape = RoundedCornerShape(8.dp),
        border = BorderStroke(1.dp, if (missing) DangerCoral.copy(alpha = 0.35f) else BorderLine)
    ) {
        Text(
            text = "$label: $value",
            style = MaterialTheme.typography.labelSmall,
            color = if (missing) DangerCoral else InkPrimary,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
        )
    }
}
