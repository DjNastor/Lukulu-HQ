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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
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
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import com.example.connections.ConnectionIntentHelper
import com.example.data.ActiveUrls
import com.example.data.BrandDealEntity
import com.example.data.LabelReferenceData
import com.example.data.RoyaltyStatementEntity
import com.example.data.VaultPlatformEntity
import com.example.ui.components.LukuluGlassCard
import com.example.ui.components.ShareAndClipboardHelper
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
import java.util.UUID

@Composable
fun RoyaltiesDealsScreen(
    statements: List<RoyaltyStatementEntity>,
    deals: List<BrandDealEntity>,
    onUpsertDeal: (BrandDealEntity) -> Unit,
    vaultPlatforms: List<VaultPlatformEntity> = emptyList(),
    vaultUnlocked: Boolean = false,
    onOpenVaultPlatform: (VaultPlatformEntity) -> Unit = {},
    onCopyVaultPassword: (VaultPlatformEntity) -> Unit = {},
    onOpenPlatformVault: () -> Unit = {}
) {
    val context = LocalContext.current
    var showAddDeal by remember { mutableStateOf(false) }

    val deliveredCount = deals.count { it.status.contains("Delivered", ignoreCase = true) }
    val totalDeals = deals.size.coerceAtLeast(1)
    val deliveredPct = (deliveredCount * 100) / totalDeals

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
                        title = "ROYALTY & PAYOUT PORTALS",
                        subtitle = "SAMPRA, CAPASSO, RISA & Stripe access",
                        platforms = vaultPlatforms,
                        vaultUnlocked = vaultUnlocked,
                        onOpenPlatform = onOpenVaultPlatform,
                        onCopyPassword = onCopyVaultPassword,
                        onOpenVault = onOpenPlatformVault
                    )
                }
            }
            // ROYALTIES & REVENUE ANALYTICS
            item {
                LukuluGlassCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("ROYALTIES & REVENUE", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                        StatusPill("BELOW R1000", accentColor = DangerCoral, backgroundColor = DangerCoral.copy(alpha = 0.14f))
                    }
                    Spacer(Modifier.height(12.dp))

                    statements.forEach { st ->
                        Surface(
                            color = CardSurfaceHigh,
                            shape = RoundedCornerShape(14.dp),
                            border = BorderStroke(1.dp, BorderLine),
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(bottom = 8.dp)
                        ) {
                            Column(modifier = Modifier.padding(12.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(st.carrier, style = MaterialTheme.typography.titleMedium, color = InkPrimary)
                                    Text(
                                        text = st.amountLabel,
                                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                        color = if (st.amountLabel == "TBD") InkMuted else LabelGold
                                    )
                                }
                                Text("${st.period} • ${st.note}", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                                Spacer(Modifier.height(8.dp))
                                LinearProgressIndicator(
                                    progress = { st.progressPct / 100f },
                                    color = if (st.amountLabel == "TBD") InkMuted else LabelGold,
                                    trackColor = BorderLine,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(5.dp)
                                        .clip(RoundedCornerShape(999.dp))
                                )
                            }
                        }
                    }

                    Spacer(Modifier.height(8.dp))
                    Surface(
                        color = CardSurfaceHigh,
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, BorderStrong),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Text(
                                text = "Insight: All statements below R1000 threshold — bundle invoices to unlock Content Connect (sakhile@contentca.co.za) payout.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = InkMuted
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(
                                    onClick = {
                                        ConnectionIntentHelper.openEmail(
                                            context = context,
                                            to = "sakhile@contentca.co.za",
                                            subject = "Invoice - MTN Zambia Royalties R0.01 (Mar-Aug 2025)",
                                            body = LabelReferenceData.royaltyInvoiceTemplate
                                        )
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = LabelGold, contentColor = Color.Black),
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(48.dp)
                                        .testTag("send_royalty_email_button")
                                ) {
                                    Icon(Icons.Default.Email, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.size(6.dp))
                                    Text("Email Sakhile ↗", style = MaterialTheme.typography.labelLarge)
                                }
                                OutlinedButton(
                                    onClick = {
                                        ShareAndClipboardHelper.copyToClipboard(
                                            context,
                                            "Royalty Invoice Email",
                                            LabelReferenceData.royaltyInvoiceTemplate
                                        )
                                    },
                                    border = BorderStroke(1.dp, BorderStrong),
                                    colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                                    modifier = Modifier
                                        .height(48.dp)
                                        .testTag("copy_royalty_invoice_button")
                                ) {
                                    Icon(Icons.Default.ContentCopy, contentDescription = "Copy template", modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.size(6.dp))
                                    Text("Copy", style = MaterialTheme.typography.labelLarge)
                                }
                            }
                        }
                    }
                }
            }

            // EXPAND DEALS - BRAND JINGLES
            item {
                LukuluGlassCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("EXPAND BRAND DEALS", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                            Text("warren@expand.co.za • nastor@expand.co.za", style = MaterialTheme.typography.labelSmall, color = InkMuted)
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            StatusPill("$deliveredPct% delivered", accentColor = SuccessGreen, backgroundColor = SuccessGreen.copy(alpha = 0.14f))
                            OutlinedButton(
                                onClick = { showAddDeal = true },
                                border = BorderStroke(1.dp, BorderStrong),
                                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                                modifier = Modifier.height(48.dp)
                            ) {
                                Icon(Icons.Default.Add, contentDescription = "Add deal", tint = NeonLime, modifier = Modifier.size(16.dp))
                            }
                        }
                    }
                    Spacer(Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = { ConnectionIntentHelper.openUrl(context, ActiveUrls.DRIVE_WORKSPACE) },
                            border = BorderStroke(1.dp, BorderStrong),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = NeonLime),
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp)
                                .testTag("open_expand_drive_button")
                        ) {
                            Icon(Icons.AutoMirrored.Filled.OpenInNew, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("10 - Expand Drive ↗", style = MaterialTheme.typography.labelSmall)
                        }
                        OutlinedButton(
                            onClick = {
                                ConnectionIntentHelper.openEmail(
                                    context = context,
                                    to = "warren@expand.co.za",
                                    subject = "Hollard 84 MP3s & Expand Brand Deliverables — DJ Nastor",
                                    body = "Hi Warren,\n\nSharing the updated permanent Drive folder link for the Hollard 84 MP3s and Expand deliverables:\n${ActiveUrls.DRIVE_WORKSPACE}\n\nBest,\nDJ Nastor\nLukulu Recordings"
                                )
                            },
                            border = BorderStroke(1.dp, BorderStrong),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = InkPrimary),
                            modifier = Modifier
                                .weight(1f)
                                .height(48.dp)
                                .testTag("email_warren_button")
                        ) {
                            Icon(Icons.Default.Email, contentDescription = null, tint = LabelGold, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("Email Warren ↗", style = MaterialTheme.typography.labelSmall)
                        }
                    }
                    Spacer(Modifier.height(12.dp))

                    deals.forEach { deal ->
                        Surface(
                            color = if (deal.atRisk) DangerCoral.copy(alpha = 0.08f) else CardSurfaceHigh,
                            shape = RoundedCornerShape(14.dp),
                            border = BorderStroke(1.dp, if (deal.atRisk) DangerCoral.copy(alpha = 0.4f) else BorderLine),
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(bottom = 10.dp)
                                .clickable {
                                    val nextStatus = when {
                                        deal.atRisk -> "Re-uploaded"
                                        deal.status.contains("Delivered", true) -> "Delivered"
                                        else -> "Delivered"
                                    }
                                    onUpsertDeal(deal.copy(status = nextStatus, atRisk = false, actionNote = "Synced in HQ"))
                                }
                        ) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        if (deal.atRisk) {
                                            Icon(Icons.Default.WarningAmber, contentDescription = "At risk", tint = DangerCoral, modifier = Modifier.size(18.dp))
                                        }
                                        Text(deal.brand, style = MaterialTheme.typography.titleLarge, color = InkPrimary)
                                    }
                                    StatusPill(
                                        text = deal.status,
                                        accentColor = when {
                                            deal.atRisk -> DangerCoral
                                            deal.status.contains("Delivered", true) -> SuccessGreen
                                            else -> LabelGold
                                        }
                                    )
                                }
                                Text(deal.description, style = MaterialTheme.typography.bodyMedium, color = InkMuted)
                                Text("Action: ${deal.actionNote} (tap to mark resolved)", style = MaterialTheme.typography.labelSmall, color = NeonLime)
                            }
                        }
                    }
                }
            }
        }
    }

    if (showAddDeal) {
        AddBrandDealDialog(
            onDismiss = { showAddDeal = false },
            onSave = { brand, desc, status, action ->
                onUpsertDeal(
                    BrandDealEntity(
                        id = "deal-${UUID.randomUUID().toString().take(8)}",
                        brand = brand,
                        description = desc,
                        status = status,
                        actionNote = action,
                        atRisk = status.contains("EXPIRED", true) || status.contains("Risk", true)
                    )
                )
                showAddDeal = false
            }
        )
    }
}

@Composable
private fun AddBrandDealDialog(
    onDismiss: () -> Unit,
    onSave: (String, String, String, String) -> Unit
) {
    var brand by remember { mutableStateOf("") }
    var desc by remember { mutableStateOf("") }
    var status by remember { mutableStateOf("In progress") }
    var action by remember { mutableStateOf("Upload master") }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            color = GlassSurface,
            shape = RoundedCornerShape(22.dp),
            border = BorderStroke(1.dp, BorderStrong),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Add Brand Deal", style = MaterialTheme.typography.headlineMedium, color = InkPrimary)
                OutlinedTextField(value = brand, onValueChange = { brand = it }, label = { Text("Brand *") }, singleLine = true, colors = lukuluTextFieldColors(), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = desc, onValueChange = { desc = it }, label = { Text("Deliverable") }, singleLine = true, colors = lukuluTextFieldColors(), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = status, onValueChange = { status = it }, label = { Text("Status") }, singleLine = true, colors = lukuluTextFieldColors(), modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = action, onValueChange = { action = it }, label = { Text("Next Action") }, singleLine = true, colors = lukuluTextFieldColors(), modifier = Modifier.fillMaxWidth())
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                    OutlinedButton(onClick = onDismiss) { Text("Cancel", color = InkPrimary) }
                    Spacer(Modifier.size(8.dp))
                    Button(
                        onClick = { onSave(brand, desc, status, action) },
                        enabled = brand.isNotBlank(),
                        colors = ButtonDefaults.buttonColors(containerColor = NeonLime, contentColor = Color.Black)
                    ) { Text("Save") }
                }
            }
        }
    }
}
