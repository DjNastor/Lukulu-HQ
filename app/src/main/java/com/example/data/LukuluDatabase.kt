package com.example.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.migration.Migration
import androidx.room.withTransaction
import androidx.sqlite.db.SupportSQLiteDatabase
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json

@Database(
    entities = [
        TrackEntity::class,
        TaskEntity::class,
        InviteEntity::class,
        BrandDealEntity::class,
        SocialPostEntity::class,
        RoyaltyStatementEntity::class,
        WorkspaceProfileEntity::class,
        SemanticIndexEntity::class,
        ResearchReportEntity::class,
        DecisionAuditEntity::class,
        RadioPitchEntity::class,
        ApprovalItemEntity::class,
        IntegrationConnectionEntity::class,
        VaultCategoryEntity::class,
        VaultPlatformEntity::class,
        VaultAuditLogEntity::class
    ],
    version = 5,
    exportSchema = false
)
abstract class LukuluDatabase : RoomDatabase() {
    abstract fun trackDao(): TrackDao
    abstract fun taskDao(): TaskDao
    abstract fun inviteDao(): InviteDao
    abstract fun brandDealDao(): BrandDealDao
    abstract fun socialPostDao(): SocialPostDao
    abstract fun royaltyStatementDao(): RoyaltyStatementDao
    abstract fun workspaceProfileDao(): WorkspaceProfileDao
    abstract fun semanticIndexDao(): SemanticIndexDao
    abstract fun researchReportDao(): ResearchReportDao
    abstract fun decisionAuditDao(): DecisionAuditDao
    abstract fun radioPitchDao(): RadioPitchDao
    abstract fun approvalDao(): ApprovalDao
    abstract fun integrationConnectionDao(): IntegrationConnectionDao
    abstract fun vaultCategoryDao(): VaultCategoryDao
    abstract fun vaultPlatformDao(): VaultPlatformDao
    abstract fun vaultAuditLogDao(): VaultAuditLogDao

    companion object {
        @Volatile
        private var INSTANCE: LukuluDatabase? = null

        private val MIGRATION_1_2 = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS `semantic_index` (
                        `key` TEXT NOT NULL,
                        `entityType` TEXT NOT NULL,
                        `entityId` TEXT NOT NULL,
                        `displayTitle` TEXT NOT NULL,
                        `subtitle` TEXT NOT NULL,
                        `searchableText` TEXT NOT NULL,
                        `vectorCsv` TEXT NOT NULL,
                        `contentHash` INTEGER NOT NULL,
                        PRIMARY KEY(`key`)
                    )
                    """.trimIndent()
                )
                db.execSQL("CREATE INDEX IF NOT EXISTS `index_semantic_index_entityType` ON `semantic_index` (`entityType`)")
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS `research_reports` (
                        `id` TEXT NOT NULL,
                        `topic` TEXT NOT NULL,
                        `category` TEXT NOT NULL,
                        `status` TEXT NOT NULL,
                        `summaryMarkdown` TEXT NOT NULL,
                        `citationsJson` TEXT NOT NULL,
                        `queriesJson` TEXT NOT NULL,
                        `createdAtEpochMs` INTEGER NOT NULL,
                        PRIMARY KEY(`id`)
                    )
                    """.trimIndent()
                )
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS `decision_audits` (
                        `id` TEXT NOT NULL,
                        `batchType` TEXT NOT NULL,
                        `targetId` TEXT NOT NULL,
                        `targetTitle` TEXT NOT NULL,
                        `score` INTEGER NOT NULL,
                        `verdict` TEXT NOT NULL,
                        `rationale` TEXT NOT NULL,
                        `recommendedAction` TEXT NOT NULL,
                        `applied` INTEGER NOT NULL,
                        `createdAtEpochMs` INTEGER NOT NULL,
                        PRIMARY KEY(`id`)
                    )
                    """.trimIndent()
                )
                db.execSQL("CREATE INDEX IF NOT EXISTS `index_decision_audits_batchType` ON `decision_audits` (`batchType`)")
            }
        }

        private val MIGRATION_2_3 = object : Migration(2, 3) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS `radio_pitches` (
                        `id` TEXT NOT NULL,
                        `track` TEXT NOT NULL,
                        `outlet` TEXT NOT NULL,
                        `recipientEmail` TEXT NOT NULL,
                        `status` TEXT NOT NULL,
                        `followUpDate` TEXT NOT NULL,
                        `notes` TEXT NOT NULL,
                        PRIMARY KEY(`id`)
                    )
                    """.trimIndent()
                )
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS `approvals` (
                        `id` TEXT NOT NULL,
                        `title` TEXT NOT NULL,
                        `area` TEXT NOT NULL,
                        `owner` TEXT NOT NULL,
                        `dueDate` TEXT NOT NULL,
                        `status` TEXT NOT NULL,
                        PRIMARY KEY(`id`)
                    )
                    """.trimIndent()
                )
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS `integrations` (
                        `id` TEXT NOT NULL,
                        `name` TEXT NOT NULL,
                        `category` TEXT NOT NULL,
                        `summary` TEXT NOT NULL,
                        `endpointUrl` TEXT NOT NULL,
                        `actionType` TEXT NOT NULL,
                        `targetHandle` TEXT NOT NULL,
                        `status` TEXT NOT NULL,
                        `latencyMs` INTEGER NOT NULL,
                        `lastCheckedIso` TEXT NOT NULL,
                        `liveDetail` TEXT NOT NULL,
                        `accountHint` TEXT NOT NULL DEFAULT 'googlepushplaymusic@gmail.com',
                        `sessionVerified` INTEGER NOT NULL DEFAULT 0,
                        PRIMARY KEY(`id`)
                    )
                    """.trimIndent()
                )
            }
        }

        private val MIGRATION_3_4 = object : Migration(3, 4) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("ALTER TABLE `workspace_profile` ADD COLUMN `portalLoginEmail` TEXT NOT NULL DEFAULT 'googlepushplaymusic@gmail.com'")
                db.execSQL("ALTER TABLE `integrations` ADD COLUMN `accountHint` TEXT NOT NULL DEFAULT 'googlepushplaymusic@gmail.com'")
                db.execSQL("ALTER TABLE `integrations` ADD COLUMN `sessionVerified` INTEGER NOT NULL DEFAULT 0")
            }
        }

        private val MIGRATION_4_5 = object : Migration(4, 5) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("ALTER TABLE `workspace_profile` ADD COLUMN `vaultMasterHash` TEXT NOT NULL DEFAULT ''")
                db.execSQL("ALTER TABLE `workspace_profile` ADD COLUMN `vaultAutoLockMinutes` INTEGER NOT NULL DEFAULT 2")
                db.execSQL("ALTER TABLE `workspace_profile` ADD COLUMN `vaultRole` TEXT NOT NULL DEFAULT 'Admin'")

                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS `vault_categories` (
                        `id` TEXT NOT NULL,
                        `name` TEXT NOT NULL,
                        `description` TEXT NOT NULL,
                        `iconKey` TEXT NOT NULL,
                        `isCustom` INTEGER NOT NULL,
                        `sortOrder` INTEGER NOT NULL,
                        PRIMARY KEY(`id`)
                    )
                    """.trimIndent()
                )
                db.execSQL("CREATE UNIQUE INDEX IF NOT EXISTS `index_vault_categories_name` ON `vault_categories` (`name`)")

                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS `vault_platforms` (
                        `id` TEXT NOT NULL,
                        `platformName` TEXT NOT NULL,
                        `websiteUrl` TEXT NOT NULL,
                        `categoryName` TEXT NOT NULL,
                        `accountLabel` TEXT NOT NULL,
                        `username` TEXT NOT NULL,
                        `email` TEXT NOT NULL,
                        `encryptedPassword` TEXT NOT NULL,
                        `passwordFingerprint` TEXT NOT NULL,
                        `passwordStrength` TEXT NOT NULL,
                        `mfaEnabled` INTEGER NOT NULL,
                        `description` TEXT NOT NULL,
                        `notes` TEXT NOT NULL,
                        `accountRef` TEXT NOT NULL,
                        `isFavorite` INTEGER NOT NULL,
                        `lastAccessedIso` TEXT NOT NULL,
                        `passwordUpdatedIso` TEXT NOT NULL,
                        `ownerUserId` TEXT NOT NULL,
                        `createdIso` TEXT NOT NULL,
                        PRIMARY KEY(`id`)
                    )
                    """.trimIndent()
                )
                db.execSQL("CREATE INDEX IF NOT EXISTS `index_vault_platforms_platformName` ON `vault_platforms` (`platformName`)")
                db.execSQL("CREATE INDEX IF NOT EXISTS `index_vault_platforms_categoryName` ON `vault_platforms` (`categoryName`)")
                db.execSQL("CREATE INDEX IF NOT EXISTS `index_vault_platforms_isFavorite` ON `vault_platforms` (`isFavorite`)")

                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS `vault_audit_logs` (
                        `id` TEXT NOT NULL,
                        `platformId` TEXT NOT NULL,
                        `platformName` TEXT NOT NULL,
                        `actionType` TEXT NOT NULL,
                        `actorEmail` TEXT NOT NULL,
                        `detail` TEXT NOT NULL,
                        `timestampEpochMs` INTEGER NOT NULL,
                        PRIMARY KEY(`id`)
                    )
                    """.trimIndent()
                )
                db.execSQL("CREATE INDEX IF NOT EXISTS `index_vault_audit_logs_timestampEpochMs` ON `vault_audit_logs` (`timestampEpochMs`)")
                db.execSQL("CREATE INDEX IF NOT EXISTS `index_vault_audit_logs_platformId` ON `vault_audit_logs` (`platformId`)")
            }
        }

        fun getInstance(context: Context): LukuluDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    LukuluDatabase::class.java,
                    "lukulu_hq.db"
                )
                    .addMigrations(MIGRATION_1_2, MIGRATION_2_3, MIGRATION_3_4, MIGRATION_4_5)
                    .build()
                    .also { INSTANCE = it }
            }
        }
    }
}

object SeedDataManager {
    private val json = Json {
        ignoreUnknownKeys = true
        isLenient = true
    }

    suspend fun ensureSeeded(context: Context, db: LukuluDatabase) {
        withContext(Dispatchers.IO) {
            if (db.workspaceProfileDao().getProfile() == null) {
                db.workspaceProfileDao().upsert(WorkspaceProfileEntity())
            }

            if (db.trackDao().count() == 0) {
                runCatching {
                    val raw = context.assets.open("lukulu_hq_backup.json").bufferedReader().use { it.readText() }
                    importBackupJson(db, raw, replaceExisting = false)
                }
            }
            runCatching {
                mergeSymphonicCatalogCsv(context, db)
            }

            if (db.inviteDao().count() == 0) {
                db.inviteDao().insertAll(defaultInvites())
            }
            if (db.brandDealDao().count() == 0) {
                db.brandDealDao().insertAll(defaultBrandDeals())
            }
            if (db.socialPostDao().count() == 0) {
                db.socialPostDao().insertAll(defaultSocialPosts())
            }
            if (db.royaltyStatementDao().count() == 0) {
                db.royaltyStatementDao().insertAll(defaultRoyaltyStatements())
            }
            if (db.radioPitchDao().count() == 0) {
                db.radioPitchDao().insertAll(defaultRadioPitches())
            }
            if (db.approvalDao().count() == 0) {
                db.approvalDao().insertAll(defaultApprovals())
            }
            val existingConns = db.integrationConnectionDao().getAllSnapshot().associateBy { it.id }
            val defaults = defaultIntegrations()
            if (existingConns.isEmpty()) {
                db.integrationConnectionDao().insertAll(defaults)
            } else {
                val toUpsert = defaults.filter { it.id !in existingConns }
                if (toUpsert.isNotEmpty()) {
                    db.integrationConnectionDao().insertAll(toUpsert)
                }
            }

            if (db.vaultCategoryDao().count() == 0) {
                db.vaultCategoryDao().insertAll(defaultVaultCategories())
            }
            if (db.vaultPlatformDao().count() == 0) {
                db.vaultPlatformDao().insertAll(defaultVaultPlatforms())
            }
        }
    }

    private suspend fun mergeSymphonicCatalogCsv(context: Context, db: LukuluDatabase) {
        val raw = context.assets.open("symphonic_catalog.csv").bufferedReader().use { it.readText() }
        val lines = raw.lines().map { it.trim() }.filter { it.isNotEmpty() }
        if (lines.size <= 1) return

        val headerCols = parseCsvRow(lines.first()).map { it.trim().lowercase() }
        val existingTracks = db.trackDao().getAllSnapshot()
        val byIsrc = existingTracks
            .filter { it.isrc.isNotBlank() && !it.isrc.equals("TBC", ignoreCase = true) }
            .associateBy { IsrcValidator.normalize(it.isrc) }
            .toMutableMap()
        val byTitle = existingTracks
            .groupBy { it.title.trim().lowercase() }
            .toMutableMap()

        val toUpsert = ArrayList<TrackEntity>()
        lines.drop(1).forEachIndexed { idx, line ->
            val cols = parseCsvRow(line)
            val candidate = trackFromSymphonicRow(headerCols, cols, idx) ?: return@forEachIndexed
            val normIsrc = IsrcValidator.normalize(candidate.isrc)
            val byExactIsrc = if (normIsrc.isNotBlank()) byIsrc[normIsrc] else null
            if (byExactIsrc != null) {
                if (byExactIsrc.upc.isBlank() || byExactIsrc.genre.isBlank() || byExactIsrc.releaseDate.isBlank()) {
                    val updated = byExactIsrc.copy(
                        upc = byExactIsrc.upc.ifBlank { candidate.upc },
                        genre = byExactIsrc.genre.ifBlank { candidate.genre },
                        releaseDate = byExactIsrc.releaseDate.ifBlank { candidate.releaseDate },
                        notes = byExactIsrc.notes.ifBlank { candidate.notes }
                    )
                    toUpsert.add(updated)
                    byIsrc[normIsrc] = updated
                }
                return@forEachIndexed
            }

            val titleKey = candidate.title.trim().lowercase()
            val titleMatches = byTitle[titleKey].orEmpty()
            val incompleteMatch = titleMatches.firstOrNull {
                it.isrc.isBlank() || it.isrc.equals("TBC", ignoreCase = true) || it.upc.isBlank()
            }
            if (incompleteMatch != null) {
                val updated = incompleteMatch.copy(
                    isrc = incompleteMatch.isrc.takeIf { it.isNotBlank() && !it.equals("TBC", ignoreCase = true) } ?: normIsrc,
                    upc = incompleteMatch.upc.ifBlank { candidate.upc },
                    genre = incompleteMatch.genre.ifBlank { candidate.genre },
                    releaseDate = incompleteMatch.releaseDate.ifBlank { candidate.releaseDate },
                    stage = if (incompleteMatch.stage == "Planning" && candidate.stage == "Released") "Released" else incompleteMatch.stage,
                    notes = incompleteMatch.notes.ifBlank { candidate.notes }
                )
                toUpsert.add(updated)
                if (normIsrc.isNotBlank()) byIsrc[normIsrc] = updated
            } else if (titleMatches.none { it.artist.contains(candidate.artist.substringBefore(",").trim(), ignoreCase = true) }) {
                toUpsert.add(candidate)
                if (normIsrc.isNotBlank()) byIsrc[normIsrc] = candidate
                byTitle[titleKey] = titleMatches + candidate
            }
        }
        toUpsert.chunked(200).forEach { db.trackDao().insertAll(it) }
    }

    fun trackFromSymphonicRow(headerCols: List<String>, cols: List<String>, rowIdx: Int): TrackEntity? {
        fun col(name: String, fallbackIdx: Int): String {
            val idx = headerCols.indexOf(name)
            return (if (idx >= 0) cols.getOrNull(idx) else cols.getOrNull(fallbackIdx)).orEmpty().trim()
        }
        val songName = col("song name", 11).ifBlank { col("release name", 3) }
        if (songName.isBlank()) return null

        val mixVersion = col("mix version", 12)
        val fullTitle = if (mixVersion.isNotBlank() && !songName.contains(mixVersion, ignoreCase = true)) {
            "$songName ($mixVersion)"
        } else {
            songName
        }

        val primaryArtists = col("primary artists", 13).ifBlank { col("release artist", 5) }.ifBlank { "DJ Nastor" }
        val feat = col("featuring artists", 14)
        val fullArtist = if (feat.isNotBlank()) "$primaryArtists feat. $feat" else primaryArtists

        val catalogNo = col("catalog #", 1)
        val labelName = col("label name", 0)
        val upc = col("upc", 2)
        val releaseDate = col("release date", 6)
        val isrc = IsrcValidator.normalize(col("isrc", 10))
        val genre = col("song subgenre", 18)
            .ifBlank { col("release subgenre", 8) }
            .ifBlank { col("song genre", 17) }
            .ifBlank { col("release genre", 7) }
            .ifBlank { "Afro House" }
        val releaseName = col("release name", 3)
        val length = col("track length", 16)
        val stage = if (releaseDate >= "2026-07-01") "Scheduled" else "Released"

        val idSlug = listOf(catalogNo, isrc.ifBlank { rowIdx.toString() })
            .filter { it.isNotBlank() }
            .joinToString("-")
            .replace(Regex("[^a-zA-Z0-9_-]"), "_")

        val notes = listOfNotNull(
            labelName.takeIf { it.isNotBlank() },
            catalogNo.takeIf { it.isNotBlank() }?.let { "Cat $it" },
            releaseName.takeIf { it.isNotBlank() && !it.equals(songName, ignoreCase = true) }?.let { "Release: $it" },
            length.takeIf { it.isNotBlank() }
        ).joinToString(" • ")

        return TrackEntity(
            id = "sym-$idSlug",
            title = fullTitle,
            artist = fullArtist,
            isrc = isrc,
            releaseDate = releaseDate,
            genre = genre,
            upc = upc,
            stage = stage,
            notes = notes
        )
    }

    fun parseCsvRow(line: String): List<String> {
        val out = ArrayList<String>()
        val cur = StringBuilder()
        var inQuotes = false
        var i = 0
        while (i < line.length) {
            val ch = line[i]
            if (ch == '"') {
                if (inQuotes && i + 1 < line.length && line[i + 1] == '"') {
                    cur.append('"')
                    i++
                } else {
                    inQuotes = !inQuotes
                }
            } else if (ch == ',' && !inQuotes) {
                out.add(cur.toString())
                cur.clear()
            } else {
                cur.append(ch)
            }
            i++
        }
        out.add(cur.toString())
        return out
    }

    suspend fun importBackupJson(db: LukuluDatabase, rawJson: String, replaceExisting: Boolean): Pair<Int, Int> {
        val entries = json.decodeFromString<List<BackupEntry>>(rawJson)
        val tracks = ArrayList<TrackEntity>()
        val tasks = ArrayList<TaskEntity>()
        var importedProfile: WorkspaceProfileEntity? = null

        for (entry in entries) {
            when (entry.kind) {
                "track" -> {
                    tracks.add(
                        TrackEntity(
                            id = entry.id,
                            title = entry.title,
                            artist = entry.artist,
                            isrc = entry.isrc,
                            releaseDate = entry.date,
                            genre = entry.genre,
                            upc = entry.upc,
                            stage = entry.stage.ifBlank { "Planning" },
                            splitsJson = json.encodeToString(entry.splits),
                            registrationsJson = json.encodeToString(entry.registrations),
                            notes = ""
                        )
                    )
                }
                "task" -> {
                    val inferredOrg = when {
                        entry.source.startsWith("rights") -> "SAMRO Work"
                        entry.source.startsWith("splits") -> "CAPASSO"
                        entry.source.startsWith("metadata") -> "Metadata"
                        entry.source.startsWith("links") -> "Links"
                        else -> ""
                    }
                    tasks.add(
                        TaskEntity(
                            id = entry.id,
                            title = entry.title,
                            date = entry.date,
                            status = entry.status.ifBlank { "Open" },
                            owner = entry.owner.ifBlank { "DJ Nastor" },
                            source = entry.source,
                            notes = entry.notes,
                            trackId = entry.trackId,
                            organization = inferredOrg,
                            generated = entry.generated
                        )
                    )
                }
                "profile" -> {
                    importedProfile = WorkspaceProfileEntity(
                        id = entry.id.ifBlank { "automation-settings" },
                        title = entry.title.ifBlank { "Label automation preferences" },
                        autoCreate = entry.autoCreate
                    )
                }
            }
        }

        db.withTransaction {
            if (replaceExisting) {
                db.trackDao().clearAll()
                db.taskDao().clearAll()
            }
            tracks.chunked(400).forEach { db.trackDao().insertAll(it) }
            tasks.chunked(500).forEach { db.taskDao().insertAll(it) }
            if (importedProfile != null) {
                val existing = db.workspaceProfileDao().getProfile()
                if (existing == null) {
                    db.workspaceProfileDao().upsert(importedProfile)
                } else {
                    db.workspaceProfileDao().upsert(
                        existing.copy(
                            title = importedProfile.title,
                            autoCreate = importedProfile.autoCreate
                        )
                    )
                }
            }
        }
        return tracks.size to tasks.size
    }

    private fun defaultInvites() = listOf(
        InviteEntity("1", "Thandi Mbeki", "Facebook", "2026-05-06", "Event: Deep House JHB", "Loves AfroTech, met at Kitchener's", "Invited"),
        InviteEntity("2", "Lerato Khumalo", "Instagram", "2026-05-05", "Friend list", "", "Accepted"),
        InviteEntity("3", "Marcus de Souza", "Facebook", "2026-05-04", "Beatport followers", "Producer, Soulful house", "Followed Up"),
        InviteEntity("4", "Amahle Ndlovu", "Facebook", "2026-05-03", "Traxsource comment", "DJ at Truth", "Invited"),
        InviteEntity("5", "James Okafor", "Instagram", "2026-05-01", "Friend list", "Runs Amapiano playlist", "Declined"),
        InviteEntity("6", "Zara Patel", "Facebook", "2026-04-29", "Event: Afro House Sundays", "Promoter", "Accepted")
    )

    private fun defaultBrandDeals() = listOf(
        BrandDealEntity("deal-hollard", "Hollard", "84 mp3 60sec trim", "EXPIRED WeTransfer", "Re-upload urgent to 10 - Expand", true),
        BrandDealEntity("deal-fnb", "FNB", "Rev Nu mastered 4.74MB", "Delivered", "Client happy", false),
        BrandDealEntity("deal-hollywoodbets", "Hollywoodbets", "Q1-Q7 quiz + soundtrack", "Brief received", "In queue", false),
        BrandDealEntity("deal-spar", "SPAR", "Loyalty song", "In progress", "Mixing", false)
    )

    private fun defaultSocialPosts() = listOf(
        SocialPostEntity(
            id = "soc-1",
            publishDate = "2026-10-22",
            platform = "Instagram",
            format = "Reel",
            topic = "New Single Teaser - Abe'Belive",
            copyBlueprint = "Hook: {track} is still doing numbers 🔥 | Body: 30sec studio loop + {visual} | CTA: Drop {emoji} if spinning | Tags: @djnastor @lukulurecordings @dubnakave | Hashtags: #AbeBelive #AfroTech",
            variablesSource = "track=Abe'Belive, visual=soulful vocal overlay, emoji=💿, link=ffm.to/abelive"
        ),
        SocialPostEntity(
            id = "soc-2",
            publishDate = "2026-10-23",
            platform = "Facebook",
            format = "Video",
            topic = "Press Repurpose - iPLUG style",
            copyBlueprint = "Hook: ICYMI: {press} covered {release} | Body: Top format from history - {likes} likes | CTA: Full article in comments | Tags: @lukulurecordings",
            variablesSource = "press=Local press, release=THE RYTHM, likes=41"
        ),
        SocialPostEntity(
            id = "soc-3",
            publishDate = "2026-10-25",
            platform = "Instagram",
            format = "Carousel",
            topic = "Label Story - Lukulu Blueprint",
            copyBlueprint = "Slide1: Origin: Lukulu 2020-2026 | Slide2: Stats: {catalog} releases | Slide3: Next: Presave | CTA: Swipe 👉",
            variablesSource = "catalog=Maputo to Jozi, Ralf Gum blueprint"
        ),
        SocialPostEntity(
            id = "soc-4",
            publishDate = "2026-10-27",
            platform = "Instagram",
            format = "Post",
            topic = "Artist Portrait",
            copyBlueprint = "Visual: Red bucket hat + gold chain | Caption: New heat loading. Which cover vibe? | CTA: Comment 1/2/3",
            variablesSource = "Cover options: charcoal, gold, desert"
        ),
        SocialPostEntity(
            id = "soc-5",
            publishDate = "2026-10-29",
            platform = "Instagram",
            format = "Reel",
            topic = "Live Clip - Knysna/Fourways",
            copyBlueprint = "Hook: Crowd reaction from {venue} | Body: 15sec drop | CTA: Stream + share fave moment",
            variablesSource = "venue=Fourways, track=LOST in a dream"
        ),
        SocialPostEntity(
            id = "soc-6",
            publishDate = "2026-10-30",
            platform = "Facebook",
            format = "Post",
            topic = "Studio Late Night",
            copyBlueprint = "Visual: Silhouette DAW | Caption: What time do you create best? | CTA: Comment 🌙",
            variablesSource = "Reason 14 / Durban studio session"
        ),
        SocialPostEntity(
            id = "soc-7",
            publishDate = "2026-11-01",
            platform = "Instagram",
            format = "Post",
            topic = "Thank You - Spotify",
            copyBlueprint = "Hook: Thank you for streaming @spotifyafrica | Body: {streams} thank yous | CTA: Add to playlist link in bio",
            variablesSource = "streams=22 likes last thank you"
        ),
        SocialPostEntity(
            id = "soc-8",
            publishDate = "2026-11-03",
            platform = "Instagram",
            format = "Reel",
            topic = "Gig Alert",
            copyBlueprint = "Hook: Catch us {location} | Body: {collab} | CTA: Who's pulling up?",
            variablesSource = "location=Knysna this weekend, collab=@harrisoncrump @djmjilo"
        )
    )

    private fun defaultRoyaltyStatements() = listOf(
        RoyaltyStatementEntity("roy-mtn-zm", "MTN Zambia", "R0.01", "Mar-Aug 2025", "Very low - review", 4),
        RoyaltyStatementEntity("roy-mtn-ug", "MTN Uganda", "TBD", "Need check", "Await statement", 15),
        RoyaltyStatementEntity("roy-telkom", "Telkom / Vodacom CRBT", "TBD", "—", "CRBT pending", 10)
    )

    private fun defaultRadioPitches() = listOf(
        RadioPitchEntity(
            id = "rp-1",
            track = "iPatte",
            outlet = "Metro FM Urban Beat",
            recipientEmail = "submissions@metrofm.co.za",
            status = "QC pending",
            followUpDate = "2026-10-20",
            notes = "AfroTech single — verify clean WAV & 30sec radio drop"
        ),
        RadioPitchEntity(
            id = "rp-2",
            track = "Find A Way (Digital Retro)",
            outlet = "Gagasi FM Night Mix",
            recipientEmail = "music@gagasifm.co.za",
            status = "Approved to send",
            followUpDate = "2026-10-24",
            notes = "Lead single from Digital Retro LP • Durban home station"
        ),
        RadioPitchEntity(
            id = "rp-3",
            track = "Trooth",
            outlet = "5FM Dance & Afro House",
            recipientEmail = "music@5fm.co.za",
            status = "Sent",
            followUpDate = "2026-10-18",
            notes = "ISRC GBWUL2651894 • 118 BPM E♭m"
        )
    )

    private fun defaultApprovals() = listOf(
        ApprovalItemEntity(
            id = "ap-1",
            title = "iPatte metadata & PRO registration review",
            area = "Rights",
            owner = "DJ Nastor",
            dueDate = "2026-10-14",
            status = "Pending"
        ),
        ApprovalItemEntity(
            id = "ap-2",
            title = "Digital Retro 3000x3000 Cover.jpg Symphonic sign-off",
            area = "Release",
            owner = "DJ Nastor",
            dueDate = "2026-10-16",
            status = "Approved"
        ),
        ApprovalItemEntity(
            id = "ap-3",
            title = "Hollard 84 MP3 60s trim re-upload to 10 - Expand",
            area = "Brand Deal",
            owner = "Warren / Expand",
            dueDate = "2026-10-13",
            status = "Pending"
        )
    )

    private fun defaultIntegrations() = listOf(
        IntegrationConnectionEntity(
            id = "int-google-pushplay",
            name = "Push Play Music / Google Hub",
            category = "Google Login",
            summary = "Primary Google OAuth account linked across Play, YouTube & portals",
            endpointUrl = ActiveUrls.GOOGLE_ACCOUNTS,
            actionType = "GOOGLE_PUSHPLAY",
            targetHandle = LabelReferenceData.PRIMARY_PORTAL_EMAIL,
            status = "Active",
            liveDetail = "Primary sign-in: googlepushplaymusic@gmail.com",
            accountHint = LabelReferenceData.PRIMARY_PORTAL_EMAIL
        ),
        IntegrationConnectionEntity(
            id = "int-google-phushiplan",
            name = "Phushi Plan Google Account",
            category = "Google Login",
            summary = "Founder & publishing Google account (phushiplan@gmail.com)",
            endpointUrl = ActiveUrls.GOOGLE_ACCOUNTS,
            actionType = "GOOGLE_PHUSHIPLAN",
            targetHandle = LabelReferenceData.PHUSHI_PLAN_EMAIL,
            status = "Active",
            liveDetail = "Linked founder login: phushiplan@gmail.com",
            accountHint = LabelReferenceData.PHUSHI_PLAN_EMAIL
        ),
        IntegrationConnectionEntity(
            id = "int-play-console",
            name = "Google Play / Push Play Console",
            category = "Google Login",
            summary = "App distribution & linked Google Play developer/music account",
            endpointUrl = ActiveUrls.GOOGLE_PLAY_CONSOLE,
            actionType = "OPEN_URL",
            targetHandle = LabelReferenceData.PRIMARY_PORTAL_EMAIL,
            status = "Active",
            liveDetail = "Sign in with googlepushplaymusic@gmail.com",
            accountHint = LabelReferenceData.PRIMARY_PORTAL_EMAIL
        ),
        IntegrationConnectionEntity(
            id = "int-youtube-studio",
            name = "YouTube Studio & Content ID",
            category = "Distribution",
            summary = "Official artist channel, Content ID & music video uploads",
            endpointUrl = ActiveUrls.YOUTUBE_STUDIO,
            actionType = "OPEN_URL",
            targetHandle = LabelReferenceData.PRIMARY_PORTAL_EMAIL,
            status = "Active",
            liveDetail = "Linked via googlepushplaymusic@gmail.com",
            accountHint = LabelReferenceData.PRIMARY_PORTAL_EMAIL
        ),
        IntegrationConnectionEntity(
            id = "int-github",
            name = "GitHub (DjNastor/Lukulu-office)",
            category = "Workspace",
            summary = "Source repo, backup schema & Issue #10 tracker",
            endpointUrl = ActiveUrls.GITHUB_API_REPO,
            actionType = "GITHUB_SYNC",
            targetHandle = ActiveUrls.GITHUB_ISSUE_10,
            status = "Active",
            liveDetail = "Tap Verify or Sync GitHub for live repo & issues",
            accountHint = LabelReferenceData.PRIMARY_PORTAL_EMAIL
        ),
        IntegrationConnectionEntity(
            id = "int-drive",
            name = "Google Drive (Lukulu Label Ops)",
            category = "Workspace",
            summary = "14-folder master archive, 10 - Expand & 3000x3000 cover art",
            endpointUrl = ActiveUrls.DRIVE_WORKSPACE,
            actionType = "OPEN_URL",
            targetHandle = ActiveUrls.DRIVE_WORKSPACE,
            status = "Active",
            liveDetail = "Permanent shared Drive workspace link",
            accountHint = LabelReferenceData.PRIMARY_PORTAL_EMAIL
        ),
        IntegrationConnectionEntity(
            id = "int-gmail-label",
            name = "Gmail • Lukulu Label Desk",
            category = "Comms",
            summary = "Direct label & editor dispatch (lukulurecordings@gmail.com)",
            endpointUrl = "",
            actionType = "EMAIL",
            targetHandle = "lukulurecordings@gmail.com",
            status = "Active",
            liveDetail = "Opens Android email composer with pre-filled brief",
            accountHint = "lukulurecordings@gmail.com"
        ),
        IntegrationConnectionEntity(
            id = "int-gmail-sakhile",
            name = "Content Connect Royalties",
            category = "Royalties",
            summary = "MTN Zambia / Uganda / CRBT invoice bundle (sakhile@contentca.co.za)",
            endpointUrl = "",
            actionType = "EMAIL",
            targetHandle = "sakhile@contentca.co.za",
            status = "Active",
            liveDetail = "Direct invoice email composer ready",
            accountHint = "lukulurecordings@gmail.com"
        ),
        IntegrationConnectionEntity(
            id = "int-gmail-warren",
            name = "Expand Brand Jingles",
            category = "Commercial",
            summary = "Hollard, FNB, Hollywoodbets & SPAR delivery (warren@expand.co.za)",
            endpointUrl = "",
            actionType = "EMAIL",
            targetHandle = "warren@expand.co.za",
            status = "Active",
            liveDetail = "Direct client email + Drive handoff",
            accountHint = "nastor@expand.co.za"
        ),
        IntegrationConnectionEntity(
            id = "int-calendar",
            name = "Google Calendar Native",
            category = "Workspace",
            summary = "Insert release dates, radio follow-ups & PRO sprint events",
            endpointUrl = "",
            actionType = "CALENDAR",
            targetHandle = "Lukulu HQ Schedule",
            status = "Active",
            liveDetail = "Native CalendarContract event insertion + ICS export",
            accountHint = LabelReferenceData.PRIMARY_PORTAL_EMAIL
        ),
        IntegrationConnectionEntity(
            id = "int-contacts",
            name = "Google Contacts Native",
            category = "Comms",
            summary = "Save curators, collaborators & brand leads to device Contacts",
            endpointUrl = "",
            actionType = "CONTACTS",
            targetHandle = "DJ Nastor / Lukulu Contacts",
            status = "Active",
            liveDetail = "Native ContactsContract insert intent",
            accountHint = LabelReferenceData.PRIMARY_PORTAL_EMAIL
        ),
        IntegrationConnectionEntity(
            id = "int-symphonic",
            name = "Symphonic Distribution",
            category = "Distribution",
            summary = "Global DSP delivery (Spotify, Apple, Beatport, Traxsource)",
            endpointUrl = ActiveUrls.SYMPHONIC,
            actionType = "OPEN_URL",
            targetHandle = ActiveUrls.SYMPHONIC,
            status = "Active",
            accountHint = LabelReferenceData.PRIMARY_PORTAL_EMAIL
        ),
        IntegrationConnectionEntity(
            id = "int-spotify",
            name = "Spotify for Artists / Catalog",
            category = "Distribution",
            summary = "Dj Nastor & Lukulu Recordings live streaming profiles",
            endpointUrl = ActiveUrls.SPOTIFY_ARTIST,
            actionType = "OPEN_URL",
            targetHandle = ActiveUrls.SPOTIFY_ARTIST,
            status = "Active",
            accountHint = LabelReferenceData.PRIMARY_PORTAL_EMAIL
        ),
        IntegrationConnectionEntity(
            id = "int-labelradar",
            name = "LabelRadar Demo Intake",
            category = "A&R",
            summary = "MP3/WAV Afro House & AfroTech submission funnel",
            endpointUrl = ActiveUrls.LABELRADAR,
            actionType = "OPEN_URL",
            targetHandle = ActiveUrls.LABELRADAR,
            status = "Active",
            accountHint = LabelReferenceData.PRIMARY_PORTAL_EMAIL
        ),
        IntegrationConnectionEntity(
            id = "int-samro",
            name = "SAMRO Portal",
            category = "Rights",
            summary = "Performance rights & composer work registrations",
            endpointUrl = ActiveUrls.SAMRO,
            actionType = "OPEN_URL",
            targetHandle = ActiveUrls.SAMRO,
            status = "Active",
            accountHint = "lukulurecordings@gmail.com"
        ),
        IntegrationConnectionEntity(
            id = "int-capasso",
            name = "CAPASSO Portal",
            category = "Rights",
            summary = "Mechanical & digital licensing registrations",
            endpointUrl = ActiveUrls.CAPASSO,
            actionType = "OPEN_URL",
            targetHandle = ActiveUrls.CAPASSO,
            status = "Active",
            accountHint = "lukulurecordings@gmail.com"
        ),
        IntegrationConnectionEntity(
            id = "int-sampra",
            name = "SAMPRA Portal",
            category = "Rights",
            summary = "Needletime master recording royalties",
            endpointUrl = ActiveUrls.SAMPRA,
            actionType = "OPEN_URL",
            targetHandle = ActiveUrls.SAMPRA,
            status = "Active",
            accountHint = "lukulurecordings@gmail.com"
        ),
        IntegrationConnectionEntity(
            id = "int-metricool",
            name = "Metricool Social Desk",
            category = "Comms",
            summary = "IG/FB reels & carousel scheduling analytics",
            endpointUrl = ActiveUrls.METRICOOL,
            actionType = "OPEN_URL",
            targetHandle = ActiveUrls.METRICOOL,
            status = "Active",
            accountHint = LabelReferenceData.PRIMARY_PORTAL_EMAIL
        ),
        IntegrationConnectionEntity(
            id = "int-airtable",
            name = "Airtable Base",
            category = "Workspace",
            summary = "Structured promo & label spreadsheet sync",
            endpointUrl = ActiveUrls.AIRTABLE,
            actionType = "OPEN_URL",
            targetHandle = ActiveUrls.AIRTABLE,
            status = "Active",
            accountHint = LabelReferenceData.PRIMARY_PORTAL_EMAIL
        ),
        IntegrationConnectionEntity(
            id = "int-paradise",
            name = "Paradise Direct Pro",
            category = "Distribution",
            summary = "Electronic music distribution & catalog tools",
            endpointUrl = ActiveUrls.PARADISE_DIRECT,
            actionType = "OPEN_URL",
            targetHandle = ActiveUrls.PARADISE_DIRECT,
            status = "Active",
            accountHint = "lukulurecordings@gmail.com"
        ),
        IntegrationConnectionEntity(
            id = "int-lar-web",
            name = "Lukulu Academy Web (lar-main)",
            category = "Workspace",
            summary = "Student courses, Reason 14 certification & Stripe portal",
            endpointUrl = ActiveUrls.LAR_MAIN_WEB,
            actionType = "OPEN_URL",
            targetHandle = ActiveUrls.LAR_MAIN_WEB,
            status = "Active",
            accountHint = LabelReferenceData.PRIMARY_PORTAL_EMAIL
        ),
        IntegrationConnectionEntity(
            id = "int-lukulu-web",
            name = "Lukulu Recordings Web",
            category = "Distribution",
            summary = "Primary web A&R & 2026 catalog feed",
            endpointUrl = ActiveUrls.LUKULU_WEB,
            actionType = "OPEN_URL",
            targetHandle = ActiveUrls.LUKULU_WEB,
            status = "Active",
            accountHint = LabelReferenceData.PRIMARY_PORTAL_EMAIL
        ),
        IntegrationConnectionEntity(
            id = "int-lovable",
            name = "Lovable Workspace Project",
            category = "Workspace",
            summary = "Linked web prototype (834e651a-65b1-48bd-a853-3b05512790b0)",
            endpointUrl = ActiveUrls.LOVABLE_PROJECT,
            actionType = "OPEN_URL",
            targetHandle = ActiveUrls.LOVABLE_PROJECT,
            status = "Active",
            accountHint = LabelReferenceData.PRIMARY_PORTAL_EMAIL
        )
    )

    fun defaultVaultCategories() = listOf(
        VaultCategoryEntity(
            id = "cat-distribution",
            name = VaultConstants.CAT_DISTRIBUTION,
            description = "Symphonic Distribution, Paradise Direct, music delivery & release management",
            iconKey = "distribution",
            isCustom = false,
            sortOrder = 1
        ),
        VaultCategoryEntity(
            id = "cat-radio-promo",
            name = VaultConstants.CAT_RADIO_PROMO,
            description = "Promoly, radio submission portals, DJ promotion & music pitching services",
            iconKey = "radio",
            isCustom = false,
            sortOrder = 2
        ),
        VaultCategoryEntity(
            id = "cat-rights-royalties",
            name = VaultConstants.CAT_RIGHTS_ROYALTIES,
            description = "SAMPRA, CAPASSO, RISA, SAMRO and music rights & royalty organisations",
            iconKey = "rights",
            isCustom = false,
            sortOrder = 3
        ),
        VaultCategoryEntity(
            id = "cat-marketing-ads",
            name = VaultConstants.CAT_MARKETING_ADS,
            description = "Meta Business Suite, advertising platforms & campaign management services",
            iconKey = "marketing",
            isCustom = false,
            sortOrder = 4
        ),
        VaultCategoryEntity(
            id = "cat-streaming-artists",
            name = VaultConstants.CAT_STREAMING_ARTISTS,
            description = "Spotify for Artists, Apple Music for Artists, YouTube Studio & DSP profiles",
            iconKey = "streaming",
            isCustom = false,
            sortOrder = 5
        ),
        VaultCategoryEntity(
            id = "cat-social-media",
            name = VaultConstants.CAT_SOCIAL_MEDIA,
            description = "Facebook, Instagram, TikTok, YouTube & artist social channels",
            iconKey = "social",
            isCustom = false,
            sortOrder = 6
        ),
        VaultCategoryEntity(
            id = "cat-other-services",
            name = VaultConstants.CAT_OTHER_SERVICES,
            description = "Google Drive, GitHub, Stripe payments, custom label & production tools",
            iconKey = "other",
            isCustom = false,
            sortOrder = 7
        )
    )

    fun defaultVaultPlatforms() = listOf(
        VaultPlatformEntity(
            id = "vp-promoly",
            platformName = "Promoly",
            websiteUrl = ActiveUrls.PROMOLY,
            categoryName = VaultConstants.CAT_RADIO_PROMO,
            accountLabel = "Lukulu Label Promo",
            username = "lukulurecordings",
            email = "lukulurecordings@gmail.com",
            mfaEnabled = false,
            description = "DJ & radio promo distribution, stream tracking and EPK campaigns",
            notes = "Use for Afro House & AfroTech radio/DJ mailouts. Open Website to sign in directly.",
            accountRef = "PROMO-LUKULU",
            isFavorite = true,
            createdIso = "2026-10-01"
        ),
        VaultPlatformEntity(
            id = "vp-symphonic",
            platformName = "Symphonic Distribution",
            websiteUrl = ActiveUrls.SYMPHONIC,
            categoryName = VaultConstants.CAT_DISTRIBUTION,
            accountLabel = "Lukulu Recordings Master Account",
            username = "LukuluRecordings",
            email = LabelReferenceData.PRIMARY_PORTAL_EMAIL,
            mfaEnabled = true,
            description = "Global DSP release delivery, ISRC/UPC tracking & royalty statements",
            notes = "Primary distributor for Digital Retro LP & Trooth rollout.",
            accountRef = "SYM-LUKULU",
            isFavorite = true,
            createdIso = "2026-10-01"
        ),
        VaultPlatformEntity(
            id = "vp-paradise",
            platformName = "Paradise Direct Pro",
            websiteUrl = ActiveUrls.PARADISE_DIRECT,
            categoryName = VaultConstants.CAT_DISTRIBUTION,
            accountLabel = "Lukulu Electronic Catalog",
            username = "lukulu-direct",
            email = "lukulurecordings@gmail.com",
            mfaEnabled = false,
            description = "Electronic music catalog distribution & Beatport/Traxsource tools",
            notes = "Track electronic back-catalog releases.",
            createdIso = "2026-10-01"
        ),
        VaultPlatformEntity(
            id = "vp-sampra",
            platformName = "SAMPRA",
            websiteUrl = ActiveUrls.SAMPRA,
            categoryName = VaultConstants.CAT_RIGHTS_ROYALTIES,
            accountLabel = "Lukulu Recordings Label Member",
            username = "lukulu_sampra",
            email = "lukulurecordings@gmail.com",
            mfaEnabled = false,
            description = "South African Music Performance Rights Association (needletime master royalties)",
            notes = "Submit sound recording declarations and track royalty schedules.",
            accountRef = "SAMPRA-LABEL",
            isFavorite = true,
            createdIso = "2026-10-01"
        ),
        VaultPlatformEntity(
            id = "vp-capasso",
            platformName = "CAPASSO",
            websiteUrl = ActiveUrls.CAPASSO,
            categoryName = VaultConstants.CAT_RIGHTS_ROYALTIES,
            accountLabel = "Phushi Plan Music Publishing",
            username = "phushiplan",
            email = LabelReferenceData.PHUSHI_PLAN_EMAIL,
            mfaEnabled = false,
            description = "Composers, Authors and Publishers Association — mechanical & digital licensing",
            notes = "Verify 100% split sheets before registering Digital Retro tracks.",
            accountRef = "CAPASSO-PUB",
            isFavorite = true,
            createdIso = "2026-10-01"
        ),
        VaultPlatformEntity(
            id = "vp-risa",
            platformName = "RISA",
            websiteUrl = ActiveUrls.RISA,
            categoryName = VaultConstants.CAT_RIGHTS_ROYALTIES,
            accountLabel = "Lukulu Recordings ISRC Registrant",
            username = "lukulurecordings",
            email = "lukulurecordings@gmail.com",
            mfaEnabled = false,
            description = "Recording Industry of South Africa — label membership & ISRC allocation",
            notes = "Use for ZA- prefix ISRC allocation & anti-piracy governance.",
            accountRef = "RISA-ISRC",
            createdIso = "2026-10-01"
        ),
        VaultPlatformEntity(
            id = "vp-samro",
            platformName = "SAMRO",
            websiteUrl = ActiveUrls.SAMRO,
            categoryName = VaultConstants.CAT_RIGHTS_ROYALTIES,
            accountLabel = "DJ Nastor / Phushi Plan",
            username = "djnastor",
            email = LabelReferenceData.PHUSHI_PLAN_EMAIL,
            mfaEnabled = false,
            description = "Southern African Music Rights Organisation — performing rights & cue sheets",
            notes = "Register composer works and radio/TV cue sheets.",
            accountRef = "SAMRO-WRITER",
            createdIso = "2026-10-01"
        ),
        VaultPlatformEntity(
            id = "vp-meta-biz",
            platformName = "Meta Business Suite",
            websiteUrl = ActiveUrls.META_BUSINESS_SUITE,
            categoryName = VaultConstants.CAT_MARKETING_ADS,
            accountLabel = "Lukulu Recordings Ads & Pages",
            username = "lukulurecordings",
            email = LabelReferenceData.PRIMARY_PORTAL_EMAIL,
            mfaEnabled = true,
            description = "Facebook & Instagram ad campaigns, Reels scheduling & Pixel attribution",
            notes = "Manage paid boost campaigns for single releases and gigs.",
            accountRef = "META-BIZ",
            isFavorite = true,
            createdIso = "2026-10-01"
        ),
        VaultPlatformEntity(
            id = "vp-spotify-artists",
            platformName = "Spotify for Artists",
            websiteUrl = ActiveUrls.SPOTIFY_FOR_ARTISTS,
            categoryName = VaultConstants.CAT_STREAMING_ARTISTS,
            accountLabel = "DJ Nastor Official Profile",
            username = "djnastor",
            email = LabelReferenceData.PRIMARY_PORTAL_EMAIL,
            mfaEnabled = true,
            description = "Editorial playlist pitching, listener analytics & Canvas uploads",
            notes = "Pitch unreleased tracks 21+ days ahead of Symphonic release date.",
            accountRef = "S4A-NASTOR",
            isFavorite = true,
            createdIso = "2026-10-01"
        ),
        VaultPlatformEntity(
            id = "vp-apple-artists",
            platformName = "Apple Music for Artists",
            websiteUrl = ActiveUrls.APPLE_MUSIC_FOR_ARTISTS,
            categoryName = VaultConstants.CAT_STREAMING_ARTISTS,
            accountLabel = "DJ Nastor / Lukulu Roster",
            username = "djnastor",
            email = LabelReferenceData.PRIMARY_PORTAL_EMAIL,
            mfaEnabled = true,
            description = "Shazam insights, Apple Music listener analytics & artist branding",
            notes = "Monitor Shazam spikes from South African radio play.",
            createdIso = "2026-10-01"
        ),
        VaultPlatformEntity(
            id = "vp-youtube-studio",
            platformName = "YouTube Studio",
            websiteUrl = ActiveUrls.YOUTUBE_STUDIO,
            categoryName = VaultConstants.CAT_STREAMING_ARTISTS,
            accountLabel = "Push Play / Lukulu Channel",
            username = "lukulurecordings",
            email = LabelReferenceData.PRIMARY_PORTAL_EMAIL,
            mfaEnabled = true,
            description = "Official Artist Channel analytics, Content ID & premieres",
            notes = "Linked via googlepushplaymusic@gmail.com.",
            createdIso = "2026-10-01"
        ),
        VaultPlatformEntity(
            id = "vp-instagram",
            platformName = "Instagram",
            websiteUrl = ActiveUrls.INSTAGRAM,
            categoryName = VaultConstants.CAT_SOCIAL_MEDIA,
            accountLabel = "@lukulurecordings",
            username = "@lukulurecordings",
            email = LabelReferenceData.PRIMARY_PORTAL_EMAIL,
            mfaEnabled = true,
            description = "Label announcements, artist reels & promo teasers",
            notes = "Also manage @djnastor artist handle.",
            createdIso = "2026-10-01"
        ),
        VaultPlatformEntity(
            id = "vp-tiktok",
            platformName = "TikTok",
            websiteUrl = ActiveUrls.TIKTOK,
            categoryName = VaultConstants.CAT_SOCIAL_MEDIA,
            accountLabel = "@lukulurecordings",
            username = "@lukulurecordings",
            email = LabelReferenceData.PRIMARY_PORTAL_EMAIL,
            mfaEnabled = true,
            description = "Short-form sound discovery & AfroTech DJ clips",
            notes = "Check TikTok sound links match Symphonic delivery.",
            createdIso = "2026-10-01"
        ),
        VaultPlatformEntity(
            id = "vp-facebook",
            platformName = "Facebook",
            websiteUrl = ActiveUrls.FACEBOOK,
            categoryName = VaultConstants.CAT_SOCIAL_MEDIA,
            accountLabel = "Lukulu Recordings Page",
            username = "LukuluRecordings",
            email = LabelReferenceData.PRIMARY_PORTAL_EMAIL,
            mfaEnabled = true,
            description = "Community events, press shares & gig alerts",
            notes = "Linked with Meta Business Suite.",
            createdIso = "2026-10-01"
        ),
        VaultPlatformEntity(
            id = "vp-stripe",
            platformName = "Stripe Billing & Payouts",
            websiteUrl = ActiveUrls.STRIPE_DASHBOARD,
            categoryName = VaultConstants.CAT_OTHER_SERVICES,
            accountLabel = "Lukulu Academy & Label Invoices",
            username = "lukulu-finance",
            email = "lukulurecordings@gmail.com",
            mfaEnabled = true,
            description = "Hosted invoices, store payments & financial reconciliation",
            notes = "Never store Stripe secret keys on client devices.",
            createdIso = "2026-10-01"
        ),
        VaultPlatformEntity(
            id = "vp-github",
            platformName = "GitHub (Lukulu-office)",
            websiteUrl = ActiveUrls.GITHUB_REPO,
            categoryName = VaultConstants.CAT_OTHER_SERVICES,
            accountLabel = "DjNastor",
            username = "DjNastor",
            email = LabelReferenceData.PRIMARY_PORTAL_EMAIL,
            mfaEnabled = true,
            description = "Lukulu HQ source repository & automation issue tracker",
            notes = "Repo: DjNastor/Lukulu-office",
            createdIso = "2026-10-01"
        )
    )
}
