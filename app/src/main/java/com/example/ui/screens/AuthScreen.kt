package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.filled.CloudSync
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.MusicNote
import androidx.compose.material.icons.filled.SwitchAccount
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.credentials.CredentialManager
import com.example.R
import com.example.cloud.GoogleSignInButton
import com.example.cloud.switchGoogleAccount
import com.example.connections.ConnectionIntentHelper
import com.example.data.ActiveUrls
import com.example.data.LabelReferenceData
import com.example.ui.components.LukuluGlassCard
import com.example.ui.components.StatusPill
import com.example.ui.components.VinylDiscGraphic
import com.example.ui.theme.BorderLine
import com.example.ui.theme.BorderStrong
import com.example.ui.theme.CardSurfaceHigh
import com.example.ui.theme.DangerCoral
import com.example.ui.theme.HeroOliveSurface
import com.example.ui.theme.InkMuted
import com.example.ui.theme.InkPrimary
import com.example.ui.theme.LabelGold
import com.example.ui.theme.NeonLime
import com.example.ui.theme.ObsidianBg

@Composable
fun AuthScreen(
    onAuthSuccess: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val credentialManager = remember(context) { CredentialManager.create(context) }
    var authError by remember { mutableStateOf<String?>(null) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBg)
            .windowInsetsPadding(WindowInsets.safeDrawing),
        contentAlignment = Alignment.Center
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 520.dp)
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(18.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            LukuluGlassCard(
                containerColor = HeroOliveSurface,
                borderColor = BorderLine
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Image(
                            painter = painterResource(id = R.drawable.img_lukulu_logo),
                            contentDescription = "Lukulu Recordings Logo",
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .size(44.dp)
                                .clip(RoundedCornerShape(10.dp))
                        )
                        Column {
                            Text("LUKULU RECORDINGS", style = MaterialTheme.typography.titleMedium, color = InkPrimary)
                            Text("Phushi Plan Music • South Africa", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                        }
                    }
                    StatusPill("CLOUD HQ", accentColor = Color.Black, backgroundColor = NeonLime)
                }

                Spacer(Modifier.height(16.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = buildAnnotatedString {
                                append("FULL AUTOMATION\n")
                                withStyle(SpanStyle(color = NeonLime)) { append("LABEL HQ") }
                            },
                            style = MaterialTheme.typography.displayLarge,
                            color = Color.White
                        )
                        Spacer(Modifier.height(8.dp))
                        Text(
                            text = "Sign in with Google to sync your 1,336-track catalog, dashboard analytics, Radio Plug, Approvals, and linked label portals.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = InkMuted
                        )
                    }
                    Spacer(Modifier.size(12.dp))
                    VinylDiscGraphic(modifier = Modifier.size(82.dp))
                }

                Spacer(Modifier.height(14.dp))

                // PRIMARY GOOGLE / PORTAL LOGIN HINT CARD
                Surface(
                    color = CardSurfaceHigh,
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, NeonLime.copy(alpha = 0.4f)),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text("LINKED PORTALS GOOGLE ACCOUNTS", style = MaterialTheme.typography.labelSmall, color = LabelGold)
                        Text(
                            text = "${LabelReferenceData.PRIMARY_PORTAL_EMAIL}\n${LabelReferenceData.PHUSHI_PLAN_EMAIL}",
                            style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                            color = NeonLime
                        )
                        Text(
                            text = "Sign in with either linked Google account for Play Console, YouTube Studio, Drive, Symphonic & Lukulu HQ.",
                            style = MaterialTheme.typography.labelSmall,
                            color = InkMuted
                        )
                    }
                }

                Spacer(Modifier.height(12.dp))

                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    AuthFeatureRow(
                        icon = Icons.Default.CloudSync,
                        title = "Real-time Firestore & Portal Hub",
                        subtitle = "Radio pitches, approvals, brand deals & portal logins synced per Google workspace"
                    )
                    AuthFeatureRow(
                        icon = Icons.Default.MusicNote,
                        title = "1,336-Track Vault & Analytics",
                        subtitle = "Stage pipeline breakdown, ISRC completeness & PRO split governance"
                    )
                    AuthFeatureRow(
                        icon = Icons.Default.Lock,
                        title = "Zero-Trust Owner Security",
                        subtitle = "Private /users/{uid} cloud collections enforced by Firebase Security Rules"
                    )
                }

                Spacer(Modifier.height(16.dp))

                GoogleSignInButton(
                    buttonText = "Sign in with Google",
                    onAuthSuccess = {
                        authError = null
                        onAuthSuccess()
                    },
                    onAuthError = { err ->
                        authError = err
                    }
                )

                Spacer(Modifier.height(8.dp))

                OutlinedButton(
                    onClick = {
                        authError = null
                        switchGoogleAccount(
                            context = context,
                            credentialManager = credentialManager,
                            scope = scope,
                            onAuthSuccess = {
                                authError = null
                                onAuthSuccess()
                            },
                            onAuthError = { err -> authError = err }
                        )
                    },
                    border = BorderStroke(1.dp, BorderStrong),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp)
                        .testTag("switch_google_account_auth_button")
                ) {
                    Icon(Icons.Default.SwitchAccount, contentDescription = null, tint = NeonLime, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.size(8.dp))
                    Text("Pick PushPlay or PhushiPlan Account", style = MaterialTheme.typography.labelLarge)
                }

                Spacer(Modifier.height(6.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedButton(
                        onClick = {
                            ConnectionIntentHelper.openUrl(context, ActiveUrls.GOOGLE_SIGNIN_PUSHPLAY)
                        },
                        border = BorderStroke(1.dp, BorderLine),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = LabelGold),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .weight(1f)
                            .height(48.dp)
                            .testTag("open_google_pushplay_portal_button")
                    ) {
                        Icon(Icons.AutoMirrored.Filled.OpenInNew, contentDescription = null, modifier = Modifier.size(14.dp))
                        Spacer(Modifier.size(4.dp))
                        Text("PushPlay ↗", style = MaterialTheme.typography.labelSmall)
                    }
                    OutlinedButton(
                        onClick = {
                            ConnectionIntentHelper.openUrl(context, ActiveUrls.GOOGLE_SIGNIN_PHUSHIPLAN)
                        },
                        border = BorderStroke(1.dp, BorderLine),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = LabelGold),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .weight(1f)
                            .height(48.dp)
                            .testTag("open_google_phushiplan_portal_button")
                    ) {
                        Icon(Icons.AutoMirrored.Filled.OpenInNew, contentDescription = null, modifier = Modifier.size(14.dp))
                        Spacer(Modifier.size(4.dp))
                        Text("PhushiPlan ↗", style = MaterialTheme.typography.labelSmall)
                    }
                }

                if (!authError.isNullOrBlank()) {
                    Spacer(Modifier.height(10.dp))
                    Surface(
                        color = DangerCoral.copy(alpha = 0.12f),
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, DangerCoral.copy(alpha = 0.45f)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = authError.orEmpty(),
                            style = MaterialTheme.typography.bodySmall,
                            color = DangerCoral,
                            modifier = Modifier.padding(12.dp)
                        )
                    }
                }
            }

            Text(
                text = "Lukulu Recordings • DJ Nastor • Durban & Johannesburg",
                style = MaterialTheme.typography.labelSmall,
                color = InkMuted
            )
        }
    }
}

@Composable
private fun AuthFeatureRow(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    title: String,
    subtitle: String
) {
    Surface(
        color = CardSurfaceHigh,
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(1.dp, BorderLine),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier.padding(12.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = NeonLime,
                modifier = Modifier.size(20.dp)
            )
            Column(modifier = Modifier.weight(1f)) {
                Text(title, style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold), color = InkPrimary)
                Text(subtitle, style = MaterialTheme.typography.labelSmall, color = InkMuted)
            }
        }
    }
}
