package com.example.ui.components

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.filled.Key
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.LockOpen
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.VaultConstants
import com.example.data.VaultPlatformEntity
import com.example.ui.theme.BorderLine
import com.example.ui.theme.BorderStrong
import com.example.ui.theme.CardSurfaceHigh
import com.example.ui.theme.CrmAmber
import com.example.ui.theme.DangerCoral
import com.example.ui.theme.FacebookBlue
import com.example.ui.theme.InkMuted
import com.example.ui.theme.InkPrimary
import com.example.ui.theme.InstagramPink
import com.example.ui.theme.LabelGold
import com.example.ui.theme.NeonLime
import com.example.ui.theme.SuccessGreen

@Composable
fun VaultPlatformBadge(
    platformName: String,
    categoryName: String,
    modifier: Modifier = Modifier
) {
    val clean = platformName.trim()
    val initials = clean.split(" ", "-")
        .filter { it.isNotBlank() }
        .take(2)
        .joinToString("") { it.first().uppercaseChar().toString() }
        .ifBlank { "LK" }

    val accent = when (categoryName) {
        VaultConstants.CAT_DISTRIBUTION -> NeonLime
        VaultConstants.CAT_RADIO_PROMO -> CrmAmber
        VaultConstants.CAT_RIGHTS_ROYALTIES -> LabelGold
        VaultConstants.CAT_MARKETING_ADS -> FacebookBlue
        VaultConstants.CAT_STREAMING_ARTISTS -> SuccessGreen
        VaultConstants.CAT_SOCIAL_MEDIA -> InstagramPink
        else -> InkPrimary
    }

    Surface(
        color = accent.copy(alpha = 0.14f),
        shape = RoundedCornerShape(10.dp),
        border = BorderStroke(1.dp, accent.copy(alpha = 0.4f)),
        modifier = modifier.size(40.dp)
    ) {
        Box(contentAlignment = Alignment.Center) {
            Text(
                text = initials,
                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold),
                color = accent,
                maxLines = 1
            )
        }
    }
}

@Composable
fun PlatformStrengthPill(
    strength: String,
    hasSavedPassword: Boolean
) {
    val (label, color) = when {
        !hasSavedPassword || strength == "Unset" -> "No Password" to InkMuted
        strength == "Strong" -> "Strong" to SuccessGreen
        strength == "Moderate" -> "Moderate" to LabelGold
        else -> "Weak" to DangerCoral
    }
    StatusPill(
        text = label,
        accentColor = color,
        backgroundColor = color.copy(alpha = 0.14f)
    )
}

@Composable
fun VaultQuickAccessStrip(
    title: String,
    subtitle: String,
    platforms: List<VaultPlatformEntity>,
    vaultUnlocked: Boolean,
    onOpenPlatform: (VaultPlatformEntity) -> Unit,
    onCopyPassword: (VaultPlatformEntity) -> Unit,
    onOpenVault: () -> Unit,
    modifier: Modifier = Modifier
) {
    if (platforms.isEmpty()) return

    LukuluGlassCard(
        modifier = modifier,
        borderColor = NeonLime.copy(alpha = 0.35f)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(
                modifier = Modifier.weight(1f),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Icon(
                    imageVector = if (vaultUnlocked) Icons.Default.LockOpen else Icons.Default.Lock,
                    contentDescription = null,
                    tint = if (vaultUnlocked) SuccessGreen else LabelGold,
                    modifier = Modifier.size(18.dp)
                )
                Column {
                    Text(
                        text = title,
                        style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                        color = InkPrimary,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = subtitle,
                        style = MaterialTheme.typography.labelSmall,
                        color = InkMuted,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
            OutlinedButton(
                onClick = onOpenVault,
                border = BorderStroke(1.dp, BorderStrong),
                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                modifier = Modifier
                    .height(48.dp)
                    .testTag("quick_access_open_vault_button")
            ) {
                Text("Vault →", style = MaterialTheme.typography.labelSmall, color = NeonLime)
            }
        }

        Spacer(Modifier.height(10.dp))

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            platforms.take(6).forEach { platform ->
                Surface(
                    color = CardSurfaceHigh,
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, BorderLine),
                    modifier = Modifier.widthIn(min = 190.dp, max = 240.dp)
                ) {
                    Column(
                        modifier = Modifier.padding(10.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            VaultPlatformBadge(
                                platformName = platform.platformName,
                                categoryName = platform.categoryName
                            )
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = platform.platformName,
                                    style = MaterialTheme.typography.labelLarge,
                                    color = InkPrimary,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = platform.accountLabel.ifBlank { platform.categoryName },
                                    style = MaterialTheme.typography.labelSmall,
                                    color = InkMuted,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            if (platform.mfaEnabled) {
                                Icon(
                                    imageVector = Icons.Default.VerifiedUser,
                                    contentDescription = "MFA enabled",
                                    tint = SuccessGreen,
                                    modifier = Modifier.size(14.dp)
                                )
                            }
                        }

                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            Button(
                                onClick = { onOpenPlatform(platform) },
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = NeonLime,
                                    contentColor = Color.Black
                                ),
                                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                modifier = Modifier
                                    .weight(1f)
                                    .height(48.dp)
                                    .testTag("quick_open_${platform.id}")
                            ) {
                                Icon(
                                    imageVector = Icons.AutoMirrored.Filled.OpenInNew,
                                    contentDescription = null,
                                    modifier = Modifier.size(14.dp)
                                )
                                Spacer(Modifier.size(4.dp))
                                Text("Open", style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold))
                            }
                            if (platform.encryptedPassword.isNotBlank()) {
                                OutlinedButton(
                                    onClick = { onCopyPassword(platform) },
                                    border = BorderStroke(1.dp, BorderStrong),
                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                    modifier = Modifier
                                        .height(48.dp)
                                        .testTag("quick_copy_pwd_${platform.id}")
                                ) {
                                    Icon(
                                        imageVector = Icons.Default.Key,
                                        contentDescription = "Copy password for ${platform.platformName}",
                                        tint = if (vaultUnlocked) NeonLime else LabelGold,
                                        modifier = Modifier.size(14.dp)
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
