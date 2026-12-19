package com.example.ui.intelligence

import android.graphics.Bitmap
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Hub
import androidx.compose.material.icons.filled.Image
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.MatchScope
import com.example.data.SmartMatchCandidate
import com.example.ui.MatchUiState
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

@Composable
fun SmartMatchTab(
    query: String,
    scope: MatchScope,
    attachedBitmap: Bitmap?,
    matchState: MatchUiState,
    onQueryChange: (String) -> Unit,
    onScopeChange: (MatchScope) -> Unit,
    onAttachImage: (android.net.Uri?) -> Unit,
    onClearAttachment: () -> Unit,
    onRunMatch: () -> Unit,
    onJumpToMatch: (SmartMatchCandidate) -> Unit
) {
    val context = LocalContext.current
    val photoPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        onAttachImage(uri)
    }

    val quickQueries = listOf(
        "Uplifting AfroTech track for FNB or SPAR brief",
        "Hollard 84 MP3 expired delivery & urgent tasks",
        "Traxsource / Beatport Afro House DJ contacts",
        "Digital Retro tracks missing ISRC or splits"
    )

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        LukuluGlassCard(containerColor = HeroOliveSurface) {
            Text(
                text = "SEMANTIC & MULTIMODAL SEARCH",
                style = MaterialTheme.typography.labelSmall,
                color = NeonLime
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = "Match across 1,336 tracks, brand sync briefs, contacts, and open tasks by mood, vibe, or cover artwork.",
                style = MaterialTheme.typography.bodySmall,
                color = InkMuted
            )
            Spacer(Modifier.height(10.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedTextField(
                    value = query,
                    onValueChange = onQueryChange,
                    label = { Text("Mood, sync brief, PRO, or artist...") },
                    maxLines = 2,
                    colors = lukuluTextFieldColors(),
                    modifier = Modifier
                        .weight(1f)
                        .testTag("smart_match_query_input")
                )
                Surface(
                    color = CardSurfaceHigh,
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, if (attachedBitmap != null) NeonLime else BorderStrong)
                ) {
                    IconButton(
                        onClick = {
                            photoPicker.launch(
                                PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                            )
                        },
                        modifier = Modifier.testTag("smart_match_attach_image_button")
                    ) {
                        Icon(
                            imageVector = Icons.Default.Image,
                            contentDescription = stringResource(R.string.cd_attach_image),
                            tint = if (attachedBitmap != null) NeonLime else InkPrimary
                        )
                    }
                }
            }

            AnimatedVisibility(visible = attachedBitmap != null) {
                attachedBitmap?.let { bmp ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(top = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Image(
                            bitmap = bmp.asImageBitmap(),
                            contentDescription = "Attached artwork reference",
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .size(52.dp)
                                .clip(RoundedCornerShape(10.dp))
                        )
                        Text(
                            text = "Cover art attached for mood & style matching",
                            style = MaterialTheme.typography.labelMedium,
                            color = NeonLime,
                            modifier = Modifier.weight(1f)
                        )
                        IconButton(onClick = onClearAttachment) {
                            Icon(
                                imageVector = Icons.Default.Close,
                                contentDescription = stringResource(R.string.cd_clear_attachment),
                                tint = InkMuted
                            )
                        }
                    }
                }
            }

            Spacer(Modifier.height(10.dp))
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                MatchScope.entries.forEach { sc ->
                    SelectablePill(
                        label = sc.label,
                        selected = scope == sc,
                        onClick = { onScopeChange(sc) }
                    )
                }
            }

            Spacer(Modifier.height(10.dp))
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                quickQueries.forEach { preset ->
                    Surface(
                        color = CardSurfaceHigh,
                        shape = RoundedCornerShape(999.dp),
                        border = BorderStroke(1.dp, BorderLine),
                        modifier = Modifier
                            .height(48.dp)
                            .clickable {
                                onQueryChange(preset)
                                onRunMatch()
                            }
                    ) {
                        Box(
                            contentAlignment = Alignment.Center,
                            modifier = Modifier.padding(horizontal = 14.dp)
                        ) {
                            Text(
                                text = preset,
                                style = MaterialTheme.typography.labelSmall,
                                color = InkPrimary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }

            Spacer(Modifier.height(12.dp))
            Button(
                onClick = onRunMatch,
                enabled = matchState !is MatchUiState.Loading,
                colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
                    .testTag("run_smart_match_button")
            ) {
                Icon(Icons.Default.Hub, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.size(8.dp))
                Text(
                    text = if (matchState is MatchUiState.Loading) "MATCHING..." else "RUN SMART MATCH",
                    style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold)
                )
            }
        }

        when (matchState) {
            is MatchUiState.Idle -> {
                LukuluGlassCard {
                    Text(
                        text = "READY TO SEARCH ACROSS HQ",
                        style = MaterialTheme.typography.labelSmall,
                        color = LabelGold
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "Try a mood prompt, paste a brand brief, or attach cover art to rank matching Lukulu tracks, deals, and overdue tasks.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = InkMuted
                    )
                }
            }

            is MatchUiState.Loading -> {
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
                            text = matchState.stage,
                            style = MaterialTheme.typography.bodyMedium,
                            color = InkPrimary
                        )
                    }
                }
            }

            is MatchUiState.Error -> {
                LukuluGlassCard(borderColor = DangerCoral.copy(alpha = 0.6f)) {
                    Text("MATCH ERROR", style = MaterialTheme.typography.labelSmall, color = DangerCoral)
                    Spacer(Modifier.height(4.dp))
                    Text(matchState.message, style = MaterialTheme.typography.bodyMedium, color = InkPrimary)
                    Spacer(Modifier.height(10.dp))
                    OutlinedButton(
                        onClick = onRunMatch,
                        border = BorderStroke(1.dp, DangerCoral.copy(alpha = 0.6f)),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = DangerCoral),
                        modifier = Modifier.height(48.dp)
                    ) {
                        Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(6.dp))
                        Text("Retry Match")
                    }
                }
            }

            is MatchUiState.Success -> {
                LukuluGlassCard {
                    Text("INTERPRETED INTENT", style = MaterialTheme.typography.labelSmall, color = NeonLime)
                    Spacer(Modifier.height(4.dp))
                    Text(matchState.intentSummary, style = MaterialTheme.typography.bodyMedium, color = InkPrimary)
                }

                if (matchState.results.isEmpty()) {
                    LukuluGlassCard {
                        Text(
                            text = "No matching records found for this scope. Try switching to All HQ.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = InkMuted
                        )
                    }
                } else {
                    matchState.results.forEach { item ->
                        LukuluGlassCard {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    StatusPill(
                                        text = item.entityType.uppercase(),
                                        accentColor = LabelGold,
                                        backgroundColor = LabelGold.copy(alpha = 0.14f)
                                    )
                                    StatusPill(
                                        text = "${item.similarityPct}% MATCH",
                                        accentColor = NeonLime,
                                        backgroundColor = NeonLime.copy(alpha = 0.14f)
                                    )
                                }
                            }
                            Spacer(Modifier.height(8.dp))
                            Text(
                                text = item.title,
                                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                color = InkPrimary
                            )
                            Text(
                                text = item.subtitle,
                                style = MaterialTheme.typography.labelSmall,
                                color = InkMuted
                            )
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = item.reason,
                                style = MaterialTheme.typography.bodySmall,
                                color = InkPrimary
                            )
                            Spacer(Modifier.height(10.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedButton(
                                    onClick = {
                                        ShareAndClipboardHelper.copyToClipboard(
                                            context,
                                            item.title,
                                            "${item.title} (${item.subtitle}) — ${item.reason}"
                                        )
                                    },
                                    border = BorderStroke(1.dp, BorderStrong),
                                    colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                                    modifier = Modifier.height(48.dp)
                                ) {
                                    Icon(Icons.Default.ContentCopy, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.size(6.dp))
                                    Text("Copy", style = MaterialTheme.typography.labelMedium)
                                }
                                Button(
                                    onClick = { onJumpToMatch(item) },
                                    colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                                    contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
                                    modifier = Modifier.height(48.dp)
                                ) {
                                    Text("Open", style = MaterialTheme.typography.labelMedium)
                                    Spacer(Modifier.size(6.dp))
                                    Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = null, modifier = Modifier.size(16.dp))
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
