package com.example.data

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "tracks",
    indices = [
        Index(value = ["title"]),
        Index(value = ["artist"]),
        Index(value = ["isrc"]),
        Index(value = ["stage"])
    ]
)
data class TrackEntity(
    @PrimaryKey val id: String,
    val title: String,
    val artist: String,
    val isrc: String,
    val releaseDate: String,
    val genre: String,
    val upc: String,
    val stage: String,
    val splitsJson: String = "[]",
    val registrationsJson: String = "{}",
    val notes: String = ""
)

@Entity(
    tableName = "tasks",
    indices = [
        Index(value = ["status"]),
        Index(value = ["date"]),
        Index(value = ["trackId"]),
        Index(value = ["organization"])
    ]
)
data class TaskEntity(
    @PrimaryKey val id: String,
    val title: String,
    val date: String,
    val status: String,
    val owner: String,
    val source: String,
    val notes: String,
    val trackId: String,
    val organization: String = "",
    val generated: Boolean = false
)

@Entity(tableName = "invites")
data class InviteEntity(
    @PrimaryKey val id: String,
    val name: String,
    val platform: String,
    val dateInvited: String,
    val source: String,
    val notes: String,
    val status: String
)

@Entity(tableName = "brand_deals")
data class BrandDealEntity(
    @PrimaryKey val id: String,
    val brand: String,
    val description: String,
    val status: String,
    val actionNote: String,
    val atRisk: Boolean
)

@Entity(tableName = "social_posts")
data class SocialPostEntity(
    @PrimaryKey val id: String,
    val publishDate: String,
    val platform: String,
    val format: String,
    val topic: String,
    val copyBlueprint: String,
    val variablesSource: String,
    val completed: Boolean = false
)

@Entity(tableName = "royalty_statements")
data class RoyaltyStatementEntity(
    @PrimaryKey val id: String,
    val carrier: String,
    val amountLabel: String,
    val period: String,
    val note: String,
    val progressPct: Int
)

@Entity(tableName = "workspace_profile")
data class WorkspaceProfileEntity(
    @PrimaryKey val id: String = "automation-settings",
    val title: String = "Label automation preferences",
    val autoCreate: Boolean = true,
    val plannedRatePerDay: Int = 0,
    val sprintStartDate: String = "2026-11-29",
    val sprintEndDate: String = "",
    val frequency: String = "Daily",
    val selectedOrgsCsv: String = "SAMRO Work,CAPASSO",
    val checklistCsv: String = "true,false,false,false,false",
    val portalLoginEmail: String = "googlepushplaymusic@gmail.com",
    val vaultMasterHash: String = "",
    val vaultAutoLockMinutes: Int = 2,
    val vaultRole: String = "Admin"
)

@Entity(
    tableName = "semantic_index",
    indices = [Index(value = ["entityType"])]
)
data class SemanticIndexEntity(
    @PrimaryKey val key: String,
    val entityType: String,
    val entityId: String,
    val displayTitle: String,
    val subtitle: String,
    val searchableText: String,
    val vectorCsv: String,
    val contentHash: Int
)

@Entity(tableName = "research_reports")
data class ResearchReportEntity(
    @PrimaryKey val id: String,
    val topic: String,
    val category: String,
    val status: String,
    val summaryMarkdown: String,
    val citationsJson: String = "[]",
    val queriesJson: String = "[]",
    val createdAtEpochMs: Long
)

@Entity(
    tableName = "decision_audits",
    indices = [Index(value = ["batchType"])]
)
data class DecisionAuditEntity(
    @PrimaryKey val id: String,
    val batchType: String,
    val targetId: String,
    val targetTitle: String,
    val score: Int,
    val verdict: String,
    val rationale: String,
    val recommendedAction: String,
    val applied: Boolean = false,
    val createdAtEpochMs: Long
)

@Entity(tableName = "radio_pitches")
data class RadioPitchEntity(
    @PrimaryKey val id: String,
    val track: String,
    val outlet: String,
    val recipientEmail: String,
    val status: String,
    val followUpDate: String,
    val notes: String = ""
)

@Entity(tableName = "approvals")
data class ApprovalItemEntity(
    @PrimaryKey val id: String,
    val title: String,
    val area: String,
    val owner: String,
    val dueDate: String,
    val status: String
)

@Entity(tableName = "integrations")
data class IntegrationConnectionEntity(
    @PrimaryKey val id: String,
    val name: String,
    val category: String,
    val summary: String,
    val endpointUrl: String,
    val actionType: String,
    val targetHandle: String,
    val status: String,
    val latencyMs: Int = 0,
    val lastCheckedIso: String = "",
    val liveDetail: String = "",
    val accountHint: String = "googlepushplaymusic@gmail.com",
    val sessionVerified: Boolean = false
)

@Entity(
    tableName = "vault_categories",
    indices = [Index(value = ["name"], unique = true)]
)
data class VaultCategoryEntity(
    @PrimaryKey val id: String,
    val name: String,
    val description: String = "",
    val iconKey: String = "other",
    val isCustom: Boolean = false,
    val sortOrder: Int = 100
)

@Entity(
    tableName = "vault_platforms",
    indices = [
        Index(value = ["platformName"]),
        Index(value = ["categoryName"]),
        Index(value = ["isFavorite"])
    ]
)
data class VaultPlatformEntity(
    @PrimaryKey val id: String,
    val platformName: String,
    val websiteUrl: String,
    val categoryName: String,
    val accountLabel: String = "Primary Account",
    val username: String = "",
    val email: String = "",
    val encryptedPassword: String = "",
    val passwordFingerprint: String = "",
    val passwordStrength: String = "Unset",
    val mfaEnabled: Boolean = false,
    val description: String = "",
    val notes: String = "",
    val accountRef: String = "",
    val isFavorite: Boolean = false,
    val lastAccessedIso: String = "",
    val passwordUpdatedIso: String = "",
    val ownerUserId: String = "",
    val createdIso: String = ""
)

@Entity(
    tableName = "vault_audit_logs",
    indices = [
        Index(value = ["timestampEpochMs"]),
        Index(value = ["platformId"])
    ]
)
data class VaultAuditLogEntity(
    @PrimaryKey val id: String,
    val platformId: String = "",
    val platformName: String = "",
    val actionType: String,
    val actorEmail: String = "",
    val detail: String = "",
    val timestampEpochMs: Long
)
