package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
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
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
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
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.LabelReferenceData
import com.example.data.VaultPlatformEntity
import com.example.ui.components.LukuluGlassCard
import com.example.ui.components.StatusPill
import com.example.ui.components.VaultQuickAccessStrip
import com.example.ui.theme.BorderLine
import com.example.ui.theme.BorderStrong
import com.example.ui.theme.CardSurfaceHigh
import com.example.ui.theme.InkMuted
import com.example.ui.theme.InkPrimary
import com.example.ui.theme.LabelGold
import com.example.ui.theme.NeonLime
import com.example.ui.theme.ObsidianBg
import com.example.ui.theme.SuccessGreen

@Composable
fun ReleasePlannerScreen(
    vaultPlatforms: List<VaultPlatformEntity> = emptyList(),
    vaultUnlocked: Boolean = false,
    onOpenVaultPlatform: (VaultPlatformEntity) -> Unit = {},
    onCopyVaultPassword: (VaultPlatformEntity) -> Unit = {},
    onOpenPlatformVault: () -> Unit = {}
) {
    var selectedReleaseId by remember { mutableStateOf("trooth") }
    val selectedRelease = LabelReferenceData.corroboratedReleases.firstOrNull { it.id == selectedReleaseId }
        ?: LabelReferenceData.corroboratedReleases.first()

    val scoreBreakdown = listOf(
        "Drive Consolidation" to 95,
        "Release Pipeline" to 30,
        "Revenue Collection" to 10,
        "Brand Deals" to 50
    )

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
                        title = "RELEASE DISTRIBUTION ACCESS",
                        subtitle = "Symphonic, Paradise Direct & DSP artist portals",
                        platforms = vaultPlatforms,
                        vaultUnlocked = vaultUnlocked,
                        onOpenPlatform = onOpenVaultPlatform,
                        onCopyPassword = onCopyVaultPassword,
                        onOpenVault = onOpenPlatformVault
                    )
                }
            }
            // DIGITAL RETRO ROLLOUT
            item {
                LukuluGlassCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Top
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Digital Retro", style = MaterialTheme.typography.headlineLarge, color = InkPrimary)
                            Text("by Dj Nastor • 10 TRACKS • 2026 ROLLOUT", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                        }
                        StatusPill("MIX → MASTER → DSP", accentColor = LabelGold, backgroundColor = LabelGold.copy(alpha = 0.14f))
                    }
                    Spacer(Modifier.height(14.dp))

                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        RolloutProgressCard("Mixing", "3/10 • 30%", 0.30f, LabelGold, Modifier.weight(1f))
                        RolloutProgressCard("Mastering", "0/10 • 0%", 0.04f, InkMuted, Modifier.weight(1f))
                    }
                    Spacer(Modifier.height(10.dp))

                    Surface(
                        color = CardSurfaceHigh,
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, BorderLine),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Text("COVER ART • 3000x3000", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                                Text("DIGITAL RETRO - Cover.jpg ready (4MB)", style = MaterialTheme.typography.bodyMedium, color = InkPrimary)
                            }
                            StatusPill("13 ISRCs TBC", accentColor = LabelGold)
                        }
                    }

                    Spacer(Modifier.height(14.dp))
                    Text("PRIORITY SINGLES", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                    Spacer(Modifier.height(8.dp))
                    LabelReferenceData.digitalRetroSingles.forEach { single ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 8.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(single.name, style = MaterialTheme.typography.titleMedium, color = InkPrimary)
                                Text(single.role, style = MaterialTheme.typography.labelSmall, color = InkMuted)
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                StatusPill(
                                    text = if (single.mixed) "MIX ✓" else "MIX —",
                                    accentColor = if (single.mixed) LabelGold else InkMuted
                                )
                                StatusPill(
                                    text = if (single.mastered) "MST ✓" else "MST N",
                                    accentColor = if (single.mastered) SuccessGreen else InkMuted
                                )
                            }
                        }
                        HorizontalDivider(color = BorderLine)
                    }
                }
            }

            // GLOBAL IMPROVEMENT SCORE
            item {
                LukuluGlassCard {
                    Text("GLOBAL IMPROVEMENT SCORE", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                    Spacer(Modifier.height(14.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(18.dp)
                    ) {
                        Box(
                            modifier = Modifier.size(120.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Canvas(modifier = Modifier.fillMaxSize()) {
                                drawArc(
                                    color = CardSurfaceHigh,
                                    startAngle = -90f,
                                    sweepAngle = 360f,
                                    useCenter = false,
                                    style = Stroke(width = 12.dp.toPx(), cap = StrokeCap.Round)
                                )
                                drawArc(
                                    color = LabelGold,
                                    startAngle = -90f,
                                    sweepAngle = 360f * 0.62f,
                                    useCenter = false,
                                    style = Stroke(width = 12.dp.toPx(), cap = StrokeCap.Round)
                                )
                            }
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Text("62/100", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                                Text("FOCUS", style = MaterialTheme.typography.labelSmall, color = LabelGold)
                            }
                        }

                        Column(
                            modifier = Modifier.weight(1f),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            scoreBreakdown.forEach { (label, pct) ->
                                Column {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Text(label, style = MaterialTheme.typography.labelSmall, color = InkMuted)
                                        Text("$pct%", style = MaterialTheme.typography.labelSmall, color = InkPrimary)
                                    }
                                    Spacer(Modifier.height(3.dp))
                                    LinearProgressIndicator(
                                        progress = { pct / 100f },
                                        color = LabelGold,
                                        trackColor = CardSurfaceHigh,
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .height(5.dp)
                                            .clip(RoundedCornerShape(999.dp))
                                    )
                                }
                            }
                        }
                    }

                    Spacer(Modifier.height(16.dp))
                    Text("3 AUTOMATED RECOMMENDATIONS", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                    Spacer(Modifier.height(8.dp))
                    LabelReferenceData.recommendations.forEach { rec ->
                        Surface(
                            color = CardSurfaceHigh,
                            shape = RoundedCornerShape(14.dp),
                            border = BorderStroke(1.dp, BorderLine),
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(bottom = 8.dp)
                        ) {
                            Row(
                                modifier = Modifier.padding(12.dp),
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                Text(
                                    text = rec.number,
                                    style = MaterialTheme.typography.headlineMedium,
                                    color = LabelGold
                                )
                                Column {
                                    Text(rec.title, style = MaterialTheme.typography.bodyLarge, color = InkPrimary)
                                    Spacer(Modifier.height(2.dp))
                                    Text(rec.description, style = MaterialTheme.typography.bodyMedium, color = InkMuted)
                                }
                            }
                        }
                    }
                }
            }

            // CORROBORATED DISCOGRAPHY MILESTONES
            item {
                LukuluGlassCard {
                    Text("CORROBORATED RELEASES (SYMPHONIC / BEATPORT)", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                    Spacer(Modifier.height(10.dp))
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        LabelReferenceData.corroboratedReleases.chunked(2).forEach { pair ->
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                pair.forEach { rel ->
                                    val selected = rel.id == selectedReleaseId
                                    Surface(
                                        color = if (selected) NeonLime.copy(alpha = 0.12f) else CardSurfaceHigh,
                                        shape = RoundedCornerShape(12.dp),
                                        border = BorderStroke(1.dp, if (selected) NeonLime else BorderLine),
                                        modifier = Modifier
                                            .weight(1f)
                                            .clickable { selectedReleaseId = rel.id }
                                    ) {
                                        Column(modifier = Modifier.padding(12.dp)) {
                                            Text("${rel.title} (${rel.year})", style = MaterialTheme.typography.labelLarge, color = InkPrimary)
                                            Text(rel.bpmKey, style = MaterialTheme.typography.labelSmall, color = NeonLime)
                                        }
                                    }
                                }
                            }
                        }
                    }
                    Spacer(Modifier.height(12.dp))
                    Surface(
                        color = CardSurfaceHigh,
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, BorderStrong),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Text(selectedRelease.title, style = MaterialTheme.typography.titleMedium, color = InkPrimary)
                            Text("ISRC: ${selectedRelease.isrc} • ${selectedRelease.distributor}", style = MaterialTheme.typography.labelSmall, color = LabelGold)
                            Spacer(Modifier.height(4.dp))
                            Text(selectedRelease.details, style = MaterialTheme.typography.bodyMedium, color = InkMuted)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun RolloutProgressCard(
    label: String,
    value: String,
    progress: Float,
    color: Color,
    modifier: Modifier = Modifier
) {
    Surface(
        color = CardSurfaceHigh,
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, BorderLine),
        modifier = modifier
    ) {
        Column(modifier = Modifier.padding(12.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(label, style = MaterialTheme.typography.labelSmall, color = InkMuted)
                Text(value, style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold), color = InkPrimary)
            }
            Spacer(Modifier.height(8.dp))
            LinearProgressIndicator(
                progress = { progress },
                color = color,
                trackColor = BorderLine,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(6.dp)
                    .clip(RoundedCornerShape(999.dp))
            )
        }
    }
}
