package com.example.data

import android.content.Context
import com.example.ai.SemanticVectorEngine
import com.example.security.VaultCryptoManager
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

class LukuluRepository(
    private val context: Context,
    private val db: LukuluDatabase
) {
    private val json = Json {
        prettyPrint = true
        ignoreUnknownKeys = true
    }

    val tracks: Flow<List<TrackEntity>> = db.trackDao().observeAll()
    val trackCount: Flow<Int> = db.trackDao().observeCount()
    val tasks: Flow<List<TaskEntity>> = db.taskDao().observeAll()
    val openTasksPreview: Flow<List<TaskEntity>> = db.taskDao().observeOpenPreview(40)
    val openTaskCount: Flow<Int> = db.taskDao().observeOpenCount()
    val doneTaskCount: Flow<Int> = db.taskDao().observeDoneCount()
    val invites: Flow<List<InviteEntity>> = db.inviteDao().observeAll()
    val brandDeals: Flow<List<BrandDealEntity>> = db.brandDealDao().observeAll()
    val socialPosts: Flow<List<SocialPostEntity>> = db.socialPostDao().observeAll()
    val royaltyStatements: Flow<List<RoyaltyStatementEntity>> = db.royaltyStatementDao().observeAll()
    val profile: Flow<WorkspaceProfileEntity> = db.workspaceProfileDao().observeProfile()
        .map { it ?: WorkspaceProfileEntity() }
    val researchReports: Flow<List<ResearchReportEntity>> = db.researchReportDao().observeAll()
    val decisionAudits: Flow<List<DecisionAuditEntity>> = db.decisionAuditDao().observeAll()
    val radioPitches: Flow<List<RadioPitchEntity>> = db.radioPitchDao().observeAll()
    val approvals: Flow<List<ApprovalItemEntity>> = db.approvalDao().observeAll()
    val integrations: Flow<List<IntegrationConnectionEntity>> = db.integrationConnectionDao().observeAll()
    val vaultCategories: Flow<List<VaultCategoryEntity>> = db.vaultCategoryDao().observeAll()
    val vaultPlatforms: Flow<List<VaultPlatformEntity>> = db.vaultPlatformDao().observeAll()
    val vaultAuditLogs: Flow<List<VaultAuditLogEntity>> = db.vaultAuditLogDao().observeRecent()

    suspend fun initialize() {
        SeedDataManager.ensureSeeded(context, db)
    }

    suspend fun upsertTrack(track: TrackEntity, autoCreateTasks: Boolean = true) {
        db.trackDao().upsert(track)
        if (autoCreateTasks) {
            val existing = db.taskDao().getForTrack(track.id)
            if (existing.isEmpty()) {
                val missingFields = buildList {
                    if (track.isrc.isBlank()) add("ISRC")
                    if (track.upc.isBlank()) add("UPC")
                    if (track.genre.isBlank()) add("genre")
                    if (track.releaseDate.isBlank()) add("release date")
                }
                if (missingFields.isNotEmpty()) {
                    db.taskDao().upsert(
                        TaskEntity(
                            id = "auto-metadata-${track.id}",
                            title = "Complete metadata: ${track.title}",
                            date = LocalDate.now().toString(),
                            status = "Open",
                            owner = "DJ Nastor",
                            source = "metadata-${track.id}",
                            notes = "Missing ${missingFields.joinToString(", ")}.",
                            trackId = track.id,
                            organization = "Metadata",
                            generated = true
                        )
                    )
                }
            }
        }
    }

    suspend fun deleteTrack(trackId: String) {
        db.trackDao().deleteById(trackId)
    }

    suspend fun toggleTaskStatus(task: TaskEntity) {
        val next = if (task.status == "Open") "Done" else "Open"
        db.taskDao().updateStatus(task.id, next)
    }

    suspend fun addTask(title: String, date: String, owner: String, notes: String, organization: String, trackId: String = "") {
        db.taskDao().upsert(
            TaskEntity(
                id = "manual-${UUID.randomUUID()}",
                title = title.trim(),
                date = date.ifBlank { LocalDate.now().toString() },
                status = "Open",
                owner = owner.ifBlank { "DJ Nastor" },
                source = "manual",
                notes = notes.trim(),
                trackId = trackId,
                organization = organization,
                generated = false
            )
        )
    }

    suspend fun markTasksDone(ids: List<String>) {
        if (ids.isNotEmpty()) db.taskDao().markAllDone(ids)
    }

    suspend fun deleteTask(taskId: String) {
        db.taskDao().deleteById(taskId)
    }

    suspend fun generateReviewSchedule(
        selectedOrgs: List<String>,
        frequency: String,
        startDateStr: String,
        endDateStr: String
    ): Int = withContext(Dispatchers.IO) {
        val start = runCatching { LocalDate.parse(startDateStr) }.getOrElse { LocalDate.now() }
        val end = runCatching { LocalDate.parse(endDateStr) }.getOrElse { start.plusDays(13) }
        val safeEnd = if (end.isBefore(start)) start else end

        val validDates = buildList {
            var d = start
            while (!d.isAfter(safeEnd)) {
                val isWeekend = d.dayOfWeek == DayOfWeek.SATURDAY || d.dayOfWeek == DayOfWeek.SUNDAY
                if (frequency != "Weekdays" || !isWeekend) {
                    add(d.toString())
                }
                d = d.plusDays(1)
            }
        }.ifEmpty { listOf(start.toString()) }

        val orgs = selectedOrgs.ifEmpty { listOf("SAMRO Work", "CAPASSO") }
        val openTasks = db.taskDao().getAllSnapshot().filter { it.status == "Open" }

        val updatedTasks = openTasks.mapIndexed { idx, task ->
            val assignedDate = validDates[idx % validDates.size]
            val org = if (task.organization.isBlank() || task.organization in LabelReferenceData.organizations) {
                orgs[idx % orgs.size]
            } else {
                task.organization
            }
            task.copy(date = assignedDate, organization = org)
        }
        updatedTasks.chunked(500).forEach { db.taskDao().insertAll(it) }

        val daysCount = validDates.size
        val rate = if (daysCount > 0) kotlin.math.ceil(openTasks.size.toDouble() / daysCount).toInt() else 0

        val currentProfile = db.workspaceProfileDao().getProfile() ?: WorkspaceProfileEntity()
        db.workspaceProfileDao().upsert(
            currentProfile.copy(
                plannedRatePerDay = rate,
                sprintStartDate = start.toString(),
                sprintEndDate = safeEnd.toString(),
                frequency = frequency,
                selectedOrgsCsv = orgs.joinToString(",")
            )
        )
        updatedTasks.size
    }

    suspend fun updateProfile(profile: WorkspaceProfileEntity) {
        db.workspaceProfileDao().upsert(profile)
    }

    suspend fun upsertInvite(invite: InviteEntity) {
        db.inviteDao().upsert(invite)
    }

    suspend fun updateInviteStatus(id: String, status: String) {
        db.inviteDao().updateStatus(id, status)
    }

    suspend fun markInvitesFollowedUp(ids: List<String>) {
        if (ids.isNotEmpty()) db.inviteDao().markFollowedUp(ids)
    }

    suspend fun deleteInvite(id: String) {
        db.inviteDao().deleteById(id)
    }

    suspend fun upsertBrandDeal(deal: BrandDealEntity) {
        db.brandDealDao().upsert(deal)
    }

    suspend fun deleteBrandDeal(id: String) {
        db.brandDealDao().deleteById(id)
    }

    suspend fun toggleSocialPost(id: String, completed: Boolean) {
        db.socialPostDao().setCompleted(id, completed)
    }

    suspend fun upsertSocialPost(post: SocialPostEntity) {
        db.socialPostDao().upsert(post)
    }

    suspend fun upsertRoyaltyStatement(statement: RoyaltyStatementEntity) {
        db.royaltyStatementDao().upsert(statement)
    }

    suspend fun exportFullBackupJson(): String = withContext(Dispatchers.IO) {
        val tracksList = db.trackDao().getAllSnapshot().map { t ->
            BackupEntry(
                id = t.id,
                kind = "track",
                title = t.title,
                artist = t.artist,
                isrc = t.isrc,
                date = t.releaseDate,
                genre = t.genre,
                upc = t.upc,
                stage = t.stage,
                splits = runCatching { json.decodeFromString<List<WriterSplit>>(t.splitsJson) }.getOrDefault(emptyList()),
                registrations = runCatching { json.decodeFromString<Map<String, String>>(t.registrationsJson) }.getOrDefault(emptyMap())
            )
        }
        val tasksList = db.taskDao().getAllSnapshot().map { tk ->
            BackupEntry(
                id = tk.id,
                kind = "task",
                title = tk.title,
                date = tk.date,
                status = tk.status,
                owner = tk.owner,
                source = tk.source,
                notes = tk.notes,
                trackId = tk.trackId,
                generated = tk.generated
            )
        }
        val prof = db.workspaceProfileDao().getProfile() ?: WorkspaceProfileEntity()
        val profEntry = BackupEntry(
            id = prof.id,
            kind = "profile",
            title = prof.title,
            autoCreate = prof.autoCreate
        )
        json.encodeToString(tracksList + listOf(profEntry) + tasksList)
    }

    suspend fun restoreBackupJson(raw: String): Pair<Int, Int> = withContext(Dispatchers.IO) {
        SeedDataManager.importBackupJson(db, raw, replaceExisting = true)
    }

    suspend fun exportTasksIcs(): String = withContext(Dispatchers.IO) {
        val openTasks = db.taskDao().getAllSnapshot().filter { it.status == "Open" }.take(250)
        buildString {
            appendLine("BEGIN:VCALENDAR")
            appendLine("VERSION:2.0")
            appendLine("PRODID:-//Lukulu Recordings//Full Automation HQ//EN")
            for (t in openTasks) {
                val dateCompact = t.date.replace("-", "").takeIf { it.length == 8 } ?: "20261129"
                appendLine("BEGIN:VEVENT")
                appendLine("UID:${t.id}@lukuluhq")
                appendLine("DTSTART;VALUE=DATE:$dateCompact")
                appendLine("SUMMARY:${t.title.replace("\n", " ")}")
                appendLine("DESCRIPTION:Owner: ${t.owner} | Org: ${t.organization} | ${t.notes.replace("\n", " ")}")
                appendLine("END:VEVENT")
            }
            appendLine("END:VCALENDAR")
        }
    }

    suspend fun exportInvitesCsv(): String = withContext(Dispatchers.IO) {
        val list = db.inviteDao().getAllSnapshot()
        buildString {
            appendLine("Name,Platform,Date Invited,Status,Source,Notes")
            for (inv in list) {
                val escapedNotes = inv.notes.replace("\"", "\"\"")
                appendLine("\"${inv.name}\",\"${inv.platform}\",\"${inv.dateInvited}\",\"${inv.status}\",\"${inv.source}\",\"$escapedNotes\"")
            }
        }
    }

    suspend fun exportInvitesJson(): String = withContext(Dispatchers.IO) {
        val list = db.inviteDao().getAllSnapshot()
        val mapped = list.map {
            mapOf(
                "id" to it.id,
                "name" to it.name,
                "platform" to it.platform,
                "dateInvited" to it.dateInvited,
                "source" to it.source,
                "notes" to it.notes,
                "status" to it.status
            )
        }
        json.encodeToString(mapped)
    }

    suspend fun ensureSemanticIndexSynced(): Int = withContext(Dispatchers.IO) {
        val existingHashes = db.semanticIndexDao().getAllSnapshot().associate { it.key to it.contentHash }
        val toUpsert = ArrayList<SemanticIndexEntity>()

        db.trackDao().getAllSnapshot().forEach { t ->
            val searchable = listOf(t.title, t.artist, t.genre, t.stage, t.isrc, t.upc, t.releaseDate, t.notes, t.registrationsJson)
                .filter { it.isNotBlank() }
                .joinToString(" • ")
            val hash = searchable.hashCode()
            val key = "track:${t.id}"
            if (existingHashes[key] != hash) {
                val vec = SemanticVectorEngine.embedText(searchable)
                toUpsert.add(
                    SemanticIndexEntity(
                        key = key,
                        entityType = "track",
                        entityId = t.id,
                        displayTitle = t.title,
                        subtitle = "${t.artist.ifBlank { "DJ Nastor" }} • ${t.genre.ifBlank { "AfroTech" }} • ${t.stage}",
                        searchableText = searchable,
                        vectorCsv = SemanticVectorEngine.encodeToCsv(vec),
                        contentHash = hash
                    )
                )
            }
        }

        db.brandDealDao().getAllSnapshot().forEach { d ->
            val searchable = "${d.brand} ${d.description} ${d.status} ${d.actionNote} brand sync deal campaign ad"
            val hash = searchable.hashCode()
            val key = "deal:${d.id}"
            if (existingHashes[key] != hash) {
                val vec = SemanticVectorEngine.embedText(searchable)
                toUpsert.add(
                    SemanticIndexEntity(
                        key = key,
                        entityType = "deal",
                        entityId = d.id,
                        displayTitle = "${d.brand} • ${d.description}",
                        subtitle = "${d.status} • ${d.actionNote}",
                        searchableText = searchable,
                        vectorCsv = SemanticVectorEngine.encodeToCsv(vec),
                        contentHash = hash
                    )
                )
            }
        }

        db.inviteDao().getAllSnapshot().forEach { inv ->
            val searchable = "${inv.name} ${inv.platform} ${inv.source} ${inv.notes} ${inv.status} curator dj contact"
            val hash = searchable.hashCode()
            val key = "invite:${inv.id}"
            if (existingHashes[key] != hash) {
                val vec = SemanticVectorEngine.embedText(searchable)
                toUpsert.add(
                    SemanticIndexEntity(
                        key = key,
                        entityType = "invite",
                        entityId = inv.id,
                        displayTitle = inv.name,
                        subtitle = "${inv.platform} • ${inv.status} • ${inv.source}",
                        searchableText = searchable,
                        vectorCsv = SemanticVectorEngine.encodeToCsv(vec),
                        contentHash = hash
                    )
                )
            }
        }

        LabelReferenceData.contacts.forEachIndexed { idx, c ->
            val searchable = "${c.name} ${c.role} ${c.detail} ${c.category} contact directory"
            val hash = searchable.hashCode()
            val key = "contact:$idx"
            if (existingHashes[key] != hash) {
                val vec = SemanticVectorEngine.embedText(searchable)
                toUpsert.add(
                    SemanticIndexEntity(
                        key = key,
                        entityType = "contact",
                        entityId = idx.toString(),
                        displayTitle = c.name,
                        subtitle = "${c.role} • ${c.detail}",
                        searchableText = searchable,
                        vectorCsv = SemanticVectorEngine.encodeToCsv(vec),
                        contentHash = hash
                    )
                )
            }
        }

        db.taskDao().getAllSnapshot().filter { it.status == "Open" }.take(350).forEach { tk ->
            val searchable = "${tk.title} ${tk.organization} ${tk.notes} ${tk.owner} ${tk.date} task overdue open"
            val hash = searchable.hashCode()
            val key = "task:${tk.id}"
            if (existingHashes[key] != hash) {
                val vec = SemanticVectorEngine.embedText(searchable)
                toUpsert.add(
                    SemanticIndexEntity(
                        key = key,
                        entityType = "task",
                        entityId = tk.id,
                        displayTitle = tk.title,
                        subtitle = "${tk.date} • ${tk.organization.ifBlank { tk.owner }}",
                        searchableText = searchable,
                        vectorCsv = SemanticVectorEngine.encodeToCsv(vec),
                        contentHash = hash
                    )
                )
            }
        }

        toUpsert.chunked(400).forEach { db.semanticIndexDao().insertAll(it) }
        db.semanticIndexDao().count()
    }

    suspend fun searchSemanticCandidates(
        expandedQueryText: String,
        scope: MatchScope,
        limit: Int = 24
    ): List<Pair<SemanticIndexEntity, Float>> = withContext(Dispatchers.IO) {
        ensureSemanticIndexSynced()
        val types = when (scope) {
            MatchScope.ALL -> listOf("track", "deal", "invite", "contact", "task")
            MatchScope.TRACKS -> listOf("track")
            MatchScope.DEALS -> listOf("track", "deal")
            MatchScope.CRM_TASKS -> listOf("invite", "contact", "task")
        }
        val queryVec = SemanticVectorEngine.embedText(expandedQueryText)
        val tokens = expandedQueryText.lowercase().split(Regex("\\s+")).filter { it.length >= 3 }
        val pool = db.semanticIndexDao().getByTypesSnapshot(types)
        pool.map { item ->
            val vec = SemanticVectorEngine.decodeFromCsv(item.vectorCsv)
            val cos = SemanticVectorEngine.cosineSimilarity(queryVec, vec)
            val lower = item.searchableText.lowercase()
            val lexicalBoost = if (tokens.isEmpty()) 0f else {
                val hits = tokens.count { lower.contains(it) }
                (hits.toFloat() / tokens.size) * 0.25f
            }
            item to (cos + lexicalBoost).coerceIn(0f, 1f)
        }
            .sortedByDescending { it.second }
            .take(limit)
    }

    suspend fun saveResearchReport(report: ResearchReportEntity) {
        db.researchReportDao().upsert(report)
    }

    suspend fun deleteResearchReport(id: String) {
        db.researchReportDao().deleteById(id)
    }

    suspend fun saveDecisionAudits(batchType: String, items: List<DecisionAuditEntity>) {
        db.decisionAuditDao().clearBatch(batchType)
        if (items.isNotEmpty()) {
            db.decisionAuditDao().insertAll(items)
        }
    }

    suspend fun markDecisionApplied(audit: DecisionAuditEntity) {
        db.decisionAuditDao().markApplied(audit.id)
    }

    suspend fun getTracksSnapshot(): List<TrackEntity> = withContext(Dispatchers.IO) {
        db.trackDao().getAllSnapshot()
    }

    suspend fun getInvitesSnapshot(): List<InviteEntity> = withContext(Dispatchers.IO) {
        db.inviteDao().getAllSnapshot()
    }

    suspend fun getRadioPitchesSnapshot(): List<RadioPitchEntity> = withContext(Dispatchers.IO) {
        db.radioPitchDao().getAllSnapshot()
    }

    suspend fun getBrandDealsSnapshot(): List<BrandDealEntity> = withContext(Dispatchers.IO) {
        db.brandDealDao().getAllSnapshot()
    }

    suspend fun getAllTasksSnapshot(): List<TaskEntity> = withContext(Dispatchers.IO) {
        db.taskDao().getAllSnapshot()
    }

    suspend fun getOpenTasksSnapshot(): List<TaskEntity> = withContext(Dispatchers.IO) {
        db.taskDao().getAllSnapshot().filter { it.status == "Open" }
    }

    suspend fun findDuplicateIsrc(isrc: String, excludeTrackId: String?): TrackEntity? = withContext(Dispatchers.IO) {
        val norm = IsrcValidator.normalize(isrc)
        if (norm.isBlank()) return@withContext null
        db.trackDao().getAllSnapshot().firstOrNull {
            IsrcValidator.normalize(it.isrc) == norm && it.id != excludeTrackId
        }
    }

    suspend fun exportTracksCsv(): String = withContext(Dispatchers.IO) {
        val all = db.trackDao().getAllSnapshot()
        buildString {
            appendLine("Title,Artist,ISRC,UPC,Genre,ReleaseDate,Stage,Notes")
            for (t in all) {
                val escTitle = t.title.replace("\"", "\"\"")
                val escArtist = t.artist.replace("\"", "\"\"")
                val escNotes = t.notes.replace("\"", "\"\"")
                appendLine("\"$escTitle\",\"$escArtist\",\"${t.isrc}\",\"${t.upc}\",\"${t.genre}\",\"${t.releaseDate}\",\"${t.stage}\",\"$escNotes\"")
            }
        }
    }

    suspend fun importTracksCsv(csvText: String): Pair<Int, Int> = withContext(Dispatchers.IO) {
        val lines = csvText.lines().map { it.trim() }.filter { it.isNotEmpty() }
        if (lines.size <= 1) return@withContext 0 to 0

        val headerCols = SeedDataManager.parseCsvRow(lines.first()).map { it.trim().lowercase() }
        val isSymphonic = ("song name" in headerCols && "isrc" in headerCols) || "label name" in headerCols

        val existingTracks = db.trackDao().getAllSnapshot()
        val existingByIsrc = existingTracks
            .filter { it.isrc.isNotBlank() }
            .associateBy { IsrcValidator.normalize(it.isrc) }
            .toMutableMap()
        val existingByTitleArtist = existingTracks
            .associateBy { "${it.title.trim().lowercase()}|${it.artist.trim().lowercase()}" }
            .toMutableMap()

        val imported = ArrayList<TrackEntity>()
        var skipped = 0
        for ((rowIdx, line) in lines.drop(1).withIndex()) {
            val cols = SeedDataManager.parseCsvRow(line)
            val parsed = if (isSymphonic) {
                SeedDataManager.trackFromSymphonicRow(headerCols, cols, rowIdx)
            } else {
                val title = cols.getOrNull(0).orEmpty().trim()
                if (title.isBlank()) null else TrackEntity(
                    id = "csv-${UUID.randomUUID().toString().take(8)}",
                    title = title,
                    artist = cols.getOrNull(1).orEmpty().trim().ifBlank { "DJ Nastor" },
                    isrc = IsrcValidator.normalize(cols.getOrNull(2).orEmpty()),
                    upc = cols.getOrNull(3).orEmpty().trim(),
                    genre = cols.getOrNull(4).orEmpty().trim().ifBlank { "AfroTech" },
                    releaseDate = cols.getOrNull(5).orEmpty().trim().ifBlank { LocalDate.now().toString() },
                    stage = cols.getOrNull(6).orEmpty().trim().ifBlank { "Planning" },
                    notes = cols.getOrNull(7).orEmpty().trim()
                )
            }

            if (parsed == null || parsed.title.isBlank()) {
                skipped++
                continue
            }

            val normIsrc = IsrcValidator.normalize(parsed.isrc)
            if (normIsrc.isNotBlank() && !IsrcValidator.isValidFormat(normIsrc)) {
                skipped++
                continue
            }

            val keyTa = "${parsed.title.trim().lowercase()}|${parsed.artist.trim().lowercase()}"
            val matchedExisting = (if (normIsrc.isNotBlank()) existingByIsrc[normIsrc] else null)
                ?: existingByTitleArtist[keyTa]

            if (matchedExisting != null) {
                val needsEnrich = matchedExisting.isrc.isBlank() ||
                    matchedExisting.isrc.equals("TBC", ignoreCase = true) ||
                    matchedExisting.upc.isBlank() ||
                    matchedExisting.genre.isBlank() ||
                    matchedExisting.releaseDate.isBlank()
                if (needsEnrich) {
                    val enriched = matchedExisting.copy(
                        isrc = matchedExisting.isrc.takeIf { it.isNotBlank() && !it.equals("TBC", ignoreCase = true) } ?: normIsrc,
                        upc = matchedExisting.upc.ifBlank { parsed.upc },
                        genre = matchedExisting.genre.ifBlank { parsed.genre },
                        releaseDate = matchedExisting.releaseDate.ifBlank { parsed.releaseDate },
                        stage = if (matchedExisting.stage.isBlank() || matchedExisting.stage == "Planning") parsed.stage else matchedExisting.stage,
                        notes = matchedExisting.notes.ifBlank { parsed.notes }
                    )
                    imported.add(enriched)
                    if (normIsrc.isNotBlank()) existingByIsrc[normIsrc] = enriched
                    existingByTitleArtist[keyTa] = enriched
                } else {
                    skipped++
                }
            } else {
                val finalTrack = parsed.copy(isrc = normIsrc)
                imported.add(finalTrack)
                if (normIsrc.isNotBlank()) existingByIsrc[normIsrc] = finalTrack
                existingByTitleArtist[keyTa] = finalTrack
            }
        }
        imported.chunked(200).forEach { db.trackDao().insertAll(it) }
        imported.size to skipped
    }

    suspend fun upsertRadioPitch(pitch: RadioPitchEntity) {
        db.radioPitchDao().upsert(pitch)
    }

    suspend fun updateRadioPitchStatus(id: String, status: String) {
        db.radioPitchDao().updateStatus(id, status)
    }

    suspend fun deleteRadioPitch(id: String) {
        db.radioPitchDao().deleteById(id)
    }

    suspend fun upsertApproval(item: ApprovalItemEntity) {
        db.approvalDao().upsert(item)
    }

    suspend fun updateApprovalStatus(id: String, status: String) {
        db.approvalDao().updateStatus(id, status)
    }

    suspend fun deleteApproval(id: String) {
        db.approvalDao().deleteById(id)
    }

    suspend fun getIntegrationsSnapshot(): List<IntegrationConnectionEntity> = withContext(Dispatchers.IO) {
        db.integrationConnectionDao().getAllSnapshot()
    }

    suspend fun upsertIntegration(item: IntegrationConnectionEntity) {
        db.integrationConnectionDao().upsert(item)
    }

    // Platform Access Vault Repository APIs
    suspend fun getVaultCategoriesSnapshot(): List<VaultCategoryEntity> = withContext(Dispatchers.IO) {
        db.vaultCategoryDao().getAllSnapshot()
    }

    suspend fun upsertVaultCategory(category: VaultCategoryEntity) {
        db.vaultCategoryDao().upsert(category)
    }

    suspend fun deleteCustomVaultCategory(id: String) {
        db.vaultCategoryDao().deleteCustomById(id)
    }

    suspend fun getVaultPlatformsSnapshot(): List<VaultPlatformEntity> = withContext(Dispatchers.IO) {
        db.vaultPlatformDao().getAllSnapshot()
    }

    suspend fun getVaultPlatformById(id: String): VaultPlatformEntity? = withContext(Dispatchers.IO) {
        db.vaultPlatformDao().getById(id)
    }

    suspend fun upsertVaultPlatform(platform: VaultPlatformEntity) {
        db.vaultPlatformDao().upsert(platform)
    }

    suspend fun setVaultPlatformFavorite(id: String, favorite: Boolean) {
        db.vaultPlatformDao().setFavorite(id, favorite)
    }

    suspend fun markVaultPlatformAccessed(id: String, accessedIso: String) {
        db.vaultPlatformDao().updateLastAccessed(id, accessedIso)
    }

    suspend fun deleteVaultPlatform(id: String) {
        db.vaultPlatformDao().deleteById(id)
    }

    suspend fun recordVaultAudit(
        platformId: String,
        platformName: String,
        actionType: String,
        actorEmail: String,
        detail: String
    ): VaultAuditLogEntity {
        val log = VaultAuditLogEntity(
            id = "val-${System.currentTimeMillis()}-${UUID.randomUUID().toString().take(6)}",
            platformId = platformId,
            platformName = platformName,
            actionType = actionType,
            actorEmail = actorEmail,
            detail = detail,
            timestampEpochMs = System.currentTimeMillis()
        )
        db.vaultAuditLogDao().insert(log)
        return log
    }

    suspend fun upsertVaultAuditRemoteCopy(log: VaultAuditLogEntity) {
        db.vaultAuditLogDao().insert(log)
    }

    suspend fun exportEncryptedVaultBackup(
        crypto: VaultCryptoManager,
        passphrase: String,
        includeCredentials: Boolean
    ): String = withContext(Dispatchers.IO) {
        val cats = db.vaultCategoryDao().getAllSnapshot().map { it.name }
        val entries = db.vaultPlatformDao().getAllSnapshot().map { p ->
            val decrypted = if (includeCredentials && p.encryptedPassword.isNotBlank()) {
                runCatching { crypto.decryptPassword(p.encryptedPassword) }.getOrDefault("")
            } else {
                ""
            }
            VaultBackupEntry(
                id = p.id,
                platformName = p.platformName,
                websiteUrl = p.websiteUrl,
                categoryName = p.categoryName,
                accountLabel = p.accountLabel,
                username = p.username,
                email = p.email,
                passwordPlainForWrappedEnvelope = decrypted,
                mfaEnabled = p.mfaEnabled,
                description = p.description,
                notes = p.notes,
                accountRef = p.accountRef,
                isFavorite = p.isFavorite,
                lastAccessedIso = p.lastAccessedIso,
                passwordUpdatedIso = p.passwordUpdatedIso
            )
        }
        val payload = VaultBackupPayload(
            exportedIso = Instant.now().toString().take(19),
            includeCredentials = includeCredentials,
            categories = cats,
            platforms = entries
        )
        val rawJson = json.encodeToString(payload)
        crypto.encryptBackupEnvelope(rawJson, passphrase)
    }

    suspend fun restoreEncryptedVaultBackup(
        crypto: VaultCryptoManager,
        envelope: String,
        passphrase: String,
        ownerUserId: String
    ): Int = withContext(Dispatchers.IO) {
        val rawJson = crypto.decryptBackupEnvelope(envelope, passphrase)
        val payload = json.decodeFromString<VaultBackupPayload>(rawJson)
        val existingCats = db.vaultCategoryDao().getAllSnapshot().map { it.name.lowercase() }.toSet()
        payload.categories.forEachIndexed { idx, catName ->
            val clean = catName.trim()
            if (clean.isNotBlank() && clean.lowercase() !in existingCats) {
                db.vaultCategoryDao().upsert(
                    VaultCategoryEntity(
                        id = "cat-restored-${clean.lowercase().replace(Regex("[^a-z0-9]"), "-")}",
                        name = clean,
                        description = "Restored category",
                        iconKey = "other",
                        isCustom = true,
                        sortOrder = 100 + idx
                    )
                )
            }
        }
        var restored = 0
        payload.platforms.forEach { entry ->
            val safeUrl = VaultCryptoManager.sanitizeLaunchUrl(entry.websiteUrl) ?: return@forEach
            val plain = entry.passwordPlainForWrappedEnvelope
            val encrypted = if (plain.isNotBlank()) crypto.encryptPassword(plain) else ""
            val fp = if (plain.isNotBlank()) crypto.passwordFingerprint(plain) else ""
            val strength = crypto.evaluateStrength(plain)
            db.vaultPlatformDao().upsert(
                VaultPlatformEntity(
                    id = entry.id.ifBlank { "vp-${UUID.randomUUID().toString().take(8)}" },
                    platformName = entry.platformName,
                    websiteUrl = safeUrl,
                    categoryName = entry.categoryName.ifBlank { VaultConstants.CAT_OTHER_SERVICES },
                    accountLabel = entry.accountLabel.ifBlank { "Primary Account" },
                    username = entry.username,
                    email = entry.email,
                    encryptedPassword = encrypted,
                    passwordFingerprint = fp,
                    passwordStrength = strength,
                    mfaEnabled = entry.mfaEnabled,
                    description = entry.description,
                    notes = entry.notes,
                    accountRef = entry.accountRef,
                    isFavorite = entry.isFavorite,
                    lastAccessedIso = entry.lastAccessedIso,
                    passwordUpdatedIso = entry.passwordUpdatedIso,
                    ownerUserId = ownerUserId,
                    createdIso = LocalDate.now().toString()
                )
            )
            restored++
        }
        restored
    }
}
