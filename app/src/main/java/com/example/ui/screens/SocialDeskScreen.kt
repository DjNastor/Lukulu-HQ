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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.RadioButtonUnchecked
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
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
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import com.example.connections.ConnectionIntentHelper
import com.example.data.SocialPostEntity
import com.example.data.VaultPlatformEntity
import com.example.ui.components.LukuluGlassCard
import com.example.ui.components.SelectablePill
import com.example.ui.components.ShareAndClipboardHelper
import com.example.ui.components.StatusPill
import com.example.ui.components.VaultQuickAccessStrip
import com.example.ui.components.lukuluTextFieldColors
import com.example.ui.theme.BorderLine
import com.example.ui.theme.BorderStrong
import com.example.ui.theme.CardSurfaceHigh
import com.example.ui.theme.FacebookBlue
import com.example.ui.theme.GlassSurface
import com.example.ui.theme.InkMuted
import com.example.ui.theme.InkPrimary
import com.example.ui.theme.InstagramPink
import com.example.ui.theme.LabelGold
import com.example.ui.theme.NeonLime
import com.example.ui.theme.ObsidianBg
import com.example.ui.theme.SuccessGreen
import java.time.LocalDate

@Composable
fun SocialDeskScreen(
    posts: List<SocialPostEntity>,
    aiBusy: Boolean = false,
    onTogglePost: (SocialPostEntity) -> Unit,
    onAddPost: (date: String, platform: String, format: String, topic: String, copy: String, vars: String) -> Unit,
    onAiRewritePost: (SocialPostEntity, (String) -> Unit) -> Unit = { _, _ -> },
    vaultPlatforms: List<VaultPlatformEntity> = emptyList(),
    vaultUnlocked: Boolean = false,
    onOpenVaultPlatform: (VaultPlatformEntity) -> Unit = {},
    onCopyVaultPassword: (VaultPlatformEntity) -> Unit = {},
    onOpenPlatformVault: () -> Unit = {}
) {
    val context = LocalContext.current
    var platformFilter by remember { mutableStateOf("All") }
    var showAddDialog by remember { mutableStateOf(false) }

    val filtered = remember(posts, platformFilter) {
        if (platformFilter == "All") posts else posts.filter { it.platform.equals(platformFilter, ignoreCase = true) }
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
                Text("SOCIAL AUTOMATION DESK", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                Text(
                    "Copy Blueprints & Schedule (${posts.count { it.completed }}/${posts.size} posted)",
                    style = MaterialTheme.typography.labelSmall,
                    color = InkMuted
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("All", "Instagram", "Facebook").forEach { plat ->
                        SelectablePill(
                            label = plat,
                            selected = platformFilter == plat,
                            onClick = { platformFilter = plat },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                VaultQuickAccessStrip(
                    title = "META BUSINESS SUITE & SOCIAL ACCOUNTS",
                    subtitle = "Launch ads, Instagram, Facebook & TikTok portals",
                    platforms = vaultPlatforms,
                    vaultUnlocked = vaultUnlocked,
                    onOpenPlatform = onOpenVaultPlatform,
                    onCopyPassword = onCopyVaultPassword,
                    onOpenVault = onOpenPlatformVault
                )
            }

            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = 88.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                items(filtered, key = { it.id }) { post ->
                    val platColor = if (post.platform == "Facebook") FacebookBlue else InstagramPink
                    LukuluGlassCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                StatusPill(post.publishDate, accentColor = LabelGold, backgroundColor = LabelGold.copy(alpha = 0.14f))
                                StatusPill("${post.platform} • ${post.format}", accentColor = platColor, backgroundColor = platColor.copy(alpha = 0.14f))
                            }
                            Surface(
                                color = Color.Transparent,
                                modifier = Modifier
                                    .testTag("toggle_social_${post.id}")
                                    .clickable { onTogglePost(post) }
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    modifier = Modifier.padding(6.dp)
                                ) {
                                    Icon(
                                        imageVector = if (post.completed) Icons.Default.CheckCircle else Icons.Default.RadioButtonUnchecked,
                                        contentDescription = "Mark posted",
                                        tint = if (post.completed) SuccessGreen else InkMuted,
                                        modifier = Modifier.size(20.dp)
                                    )
                                }
                            }
                        }

                        Spacer(Modifier.height(8.dp))
                        Text(
                            text = post.topic,
                            style = MaterialTheme.typography.titleLarge.copy(
                                textDecoration = if (post.completed) TextDecoration.LineThrough else TextDecoration.None
                            ),
                            color = if (post.completed) InkMuted else InkPrimary
                        )
                        Spacer(Modifier.height(8.dp))
                        Surface(
                            color = CardSurfaceHigh,
                            shape = RoundedCornerShape(10.dp),
                            border = BorderStroke(1.dp, BorderLine),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = post.copyBlueprint,
                                style = MaterialTheme.typography.bodyMedium,
                                color = InkPrimary,
                                modifier = Modifier.padding(12.dp)
                            )
                        }
                        if (post.variablesSource.isNotBlank()) {
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = "Vars: ${post.variablesSource}",
                                style = MaterialTheme.typography.labelSmall,
                                color = InkMuted
                            )
                        }
                        Spacer(Modifier.height(10.dp))
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            OutlinedButton(
                                onClick = { onAiRewritePost(post) { } },
                                enabled = !aiBusy,
                                border = BorderStroke(1.dp, BorderStrong),
                                colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                                modifier = Modifier
                                    .weight(1f)
                                    .height(48.dp)
                            ) {
                                Icon(Icons.Default.AutoAwesome, contentDescription = null, tint = NeonLime, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.size(4.dp))
                                Text(if (aiBusy) "Writing..." else "AI Rewrite", maxLines = 1)
                            }
                            OutlinedButton(
                                onClick = {
                                    ShareAndClipboardHelper.copyToClipboard(context, post.topic, post.copyBlueprint)
                                },
                                border = BorderStroke(1.dp, NeonLime.copy(alpha = 0.5f)),
                                colors = ButtonDefaults.outlinedButtonColors(contentColor = NeonLime),
                                modifier = Modifier.height(48.dp)
                            ) {
                                Icon(Icons.Default.ContentCopy, contentDescription = "Copy blueprint", modifier = Modifier.size(16.dp))
                                Spacer(Modifier.size(4.dp))
                                Text("Copy")
                            }
                            Button(
                                onClick = {
                                    ConnectionIntentHelper.shareText(context, post.topic, post.copyBlueprint)
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black),
                                modifier = Modifier.height(48.dp)
                            ) {
                                Icon(Icons.Default.Share, contentDescription = "Share post", modifier = Modifier.size(16.dp))
                                Spacer(Modifier.size(4.dp))
                                Text("Share ↗")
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
                .testTag("social_add_post_fab")
        ) {
            Icon(Icons.Default.Add, contentDescription = "Schedule post")
        }
    }

    if (showAddDialog) {
        AddSocialPostDialog(
            onDismiss = { showAddDialog = false },
            onSave = { date, plat, fmt, topic, copy, vars ->
                onAddPost(date, plat, fmt, topic, copy, vars)
                showAddDialog = false
            }
        )
    }
}

@Composable
private fun AddSocialPostDialog(
    onDismiss: () -> Unit,
    onSave: (String, String, String, String, String, String) -> Unit
) {
    var date by remember { mutableStateOf(LocalDate.now().toString()) }
    var platform by remember { mutableStateOf("Instagram") }
    var format by remember { mutableStateOf("Reel") }
    var topic by remember { mutableStateOf("") }
    var copy by remember { mutableStateOf("") }
    var vars by remember { mutableStateOf("") }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            color = GlassSurface,
            shape = RoundedCornerShape(22.dp),
            border = BorderStroke(1.dp, BorderStrong),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier.padding(20.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text("Schedule Social Post", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                OutlinedTextField(value = topic, onValueChange = { topic = it }, label = { Text("Topic / Track *") }, singleLine = true, colors = lukuluTextFieldColors(), modifier = Modifier.fillMaxWidth())
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = date, onValueChange = { date = it }, label = { Text("Date") }, singleLine = true, colors = lukuluTextFieldColors(), modifier = Modifier.weight(1f))
                    OutlinedTextField(value = format, onValueChange = { format = it }, label = { Text("Format") }, singleLine = true, colors = lukuluTextFieldColors(), modifier = Modifier.weight(1f))
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("Instagram", "Facebook").forEach { plat ->
                        SelectablePill(label = plat, selected = platform == plat, onClick = { platform = plat }, modifier = Modifier.weight(1f))
                    }
                }
                OutlinedTextField(value = copy, onValueChange = { copy = it }, label = { Text("Copy Blueprint") }, colors = lukuluTextFieldColors(), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = vars, onValueChange = { vars = it }, label = { Text("Variables / Data Source") }, singleLine = true, colors = lukuluTextFieldColors(), modifier = Modifier.fillMaxWidth())
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                    OutlinedButton(onClick = onDismiss) { Text("Cancel", color = InkPrimary) }
                    Spacer(Modifier.size(8.dp))
                    Button(
                        onClick = { onSave(date, platform, format, topic, copy, vars) },
                        enabled = topic.isNotBlank(),
                        colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black)
                    ) { Text("Save") }
                }
            }
        }
    }
}
