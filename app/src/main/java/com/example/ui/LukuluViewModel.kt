package com.example.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.ai.LukuluAiService
import com.example.cloud.FirestoreSyncRepository
import com.example.connections.ConnectionEngine
import com.example.connections.GitHubSyncResult
import com.example.data.ApprovalItemEntity
import com.example.data.BrandDealEntity
import com.example.data.IntegrationConnectionEntity
import com.example.data.InviteEntity
import com.example.data.IsrcValidator
import com.example.data.LabelReferenceData
import com.example.data.LukuluRepository
import com.example.data.RadioPitchEntity
import com.example.data.RoyaltyStatementEntity
import com.example.data.SocialPostEntity
import com.example.data.TaskEntity
import com.example.data.TrackEntity
import com.example.data.WorkspaceProfileEntity
import com.example.data.WriterSplit
import com.example.ui.analytics.AnalyticsAggregator
import com.example.ui.analytics.AnalyticsTimeframe
import com.example.ui.analytics.LukuluAnalyticsSnapshot
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.serialization.json.Json
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

sealed interface ExportShareEvent {
    data class ShareFile(val fileName: String, val mimeType: String, val content: String) : ExportShareEvent
    data class ToastMessage(val text: String) : ExportShareEvent
}

sealed interface CloudSyncStatus {
    data object Connecting : CloudSyncStatus
    data class Synced(val syncedItemsCount: Int) : CloudSyncStatus
    data class Error(val message: String) : CloudSyncStatus
}

sealed interface OpsBriefUiState {
    data object Idle : OpsBriefUiState
    data object Loading : OpsBriefUiState
    data class Ready(val text: String) : OpsBriefUiState
    data class Error(val message: String) : OpsBriefUiState
}

class LukuluViewModel(
    private val repository: LukuluRepository,
    private val cloudRepository: FirestoreSyncRepository,
    private val aiService: LukuluAiService,
    private val currentUserId: String,
    private val currentUserEmail: String
) : ViewModel() {

    private val json = Json { ignoreUnknownKeys = true }

    private val _isLoading = MutableStateFlow(true)
    val isLoading: StateFlow<Boolean> = _isLoading.asStateFlow()

    private val _exportEvents = MutableSharedFlow<ExportShareEvent>()
    val exportEvents: SharedFlow<ExportShareEvent> = _exportEvents.asSharedFlow()

    private val _cloudSyncStatus = MutableStateFlow<CloudSyncStatus>(CloudSyncStatus.Connecting)
    val cloudSyncStatus: StateFlow<CloudSyncStatus> = _cloudSyncStatus.asStateFlow()

    private val _gitHubSync = MutableStateFlow<GitHubSyncResult?>(null)
    val gitHubSync: StateFlow<GitHubSyncResult?> = _gitHubSync.asStateFlow()

    private val _isCheckingConnections = MutableStateFlow(false)
    val isCheckingConnections: StateFlow<Boolean> = _isCheckingConnections.asStateFlow()

    private val _aiDraftBusy = MutableStateFlow(false)
    val aiDraftBusy: StateFlow<Boolean> = _aiDraftBusy.asStateFlow()

    private val _opsBriefState = MutableStateFlow<OpsBriefUiState>(OpsBriefUiState.Idle)
    val opsBriefState: StateFlow<OpsBriefUiState> = _opsBriefState.asStateFlow()

    val tracks: StateFlow<List<TrackEntity>> = repository.tracks
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val trackCount: StateFlow<Int> = repository.trackCount
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    val tasks: StateFlow<List<TaskEntity>> = repository.tasks
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val openTasksPreview: StateFlow<List<TaskEntity>> = repository.openTasksPreview
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val openTaskCount: StateFlow<Int> = repository.openTaskCount
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    val doneTaskCount: StateFlow<Int> = repository.doneTaskCount
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    val invites: StateFlow<List<InviteEntity>> = repository.invites
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val brandDeals: StateFlow<List<BrandDealEntity>> = repository.brandDeals
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val socialPosts: StateFlow<List<SocialPostEntity>> = repository.socialPosts
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val royaltyStatements: StateFlow<List<RoyaltyStatementEntity>> = repository.royaltyStatements
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val radioPitches: StateFlow<List<RadioPitchEntity>> = repository.radioPitches
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val approvals: StateFlow<List<ApprovalItemEntity>> = repository.approvals
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val integrations: StateFlow<List<IntegrationConnectionEntity>> = repository.integrations
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val profile: StateFlow<WorkspaceProfileEntity> = repository.profile
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), WorkspaceProfileEntity())

    // Catalog filters
    val catalogSearch = MutableStateFlow("")
    val catalogStageFilter = MutableStateFlow("All")
    val catalogMissingOnly = MutableStateFlow(false)

    val filteredTracks: StateFlow<List<TrackEntity>> = combine(
        tracks,
        catalogSearch,
        catalogStageFilter,
        catalogMissingOnly
    ) { all, query, stage, missingOnly ->
        val q = query.trim().lowercase()
        all.filter { t ->
            val matchesQ = q.isEmpty() ||
                t.title.lowercase().contains(q) ||
                t.artist.lowercase().contains(q) ||
                t.isrc.lowercase().contains(q) ||
                t.upc.lowercase().contains(q) ||
                t.genre.lowercase().contains(q)
            val matchesStage = stage == "All" || t.stage.equals(stage, ignoreCase = true)
            val isMissing = t.isrc.isBlank() || t.upc.isBlank() || t.genre.isBlank()
            val matchesMissing = !missingOnly || isMissing
            matchesQ && matchesStage && matchesMissing
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    // Task Calendar filters
    val taskSearch = MutableStateFlow("")
    val taskStatusFilter = MutableStateFlow("Open")
    val taskOrgFilter = MutableStateFlow("All")

    val filteredTasks: StateFlow<List<TaskEntity>> = combine(
        tasks,
        taskSearch,
        taskStatusFilter,
        taskOrgFilter
    ) { all, query, status, org ->
        val q = query.trim().lowercase()
        all.filter { tk ->
            val matchesQ = q.isEmpty() ||
                tk.title.lowercase().contains(q) ||
                tk.notes.lowercase().contains(q) ||
                tk.owner.lowercase().contains(q)
            val matchesStatus = status == "All" || tk.status.equals(status, ignoreCase = true)
            val matchesOrg = org == "All" || tk.organization.equals(org, ignoreCase = true)
            matchesQ && matchesStatus && matchesOrg
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    // Comprehensive Analytics Dashboard filters & derived snapshot
    val analyticsTimeframe = MutableStateFlow(AnalyticsTimeframe.SIX_MONTHS)
    val analyticsGenreFilter = MutableStateFlow("All")

    private val analyticsCatalogAndRevenue = combine(
        tracks,
        royaltyStatements,
        radioPitches,
        socialPosts
    ) { t, r, rp, sp -> AnalyticsCoreInputs(t, r, rp, sp) }

    private val analyticsOutreachAndFilters = combine(
        invites,
        brandDeals,
        integrations,
        analyticsTimeframe,
        analyticsGenreFilter
    ) { inv, bd, intg, tf, genre -> AnalyticsFilterInputs(inv, bd, intg, tf, genre) }

    val analyticsSnapshot: StateFlow<LukuluAnalyticsSnapshot> = combine(
        analyticsCatalogAndRevenue,
        analyticsOutreachAndFilters
    ) { core, ext ->
        AnalyticsAggregator.buildSnapshot(
            tracks = core.tracks,
            royaltyStatements = core.statements,
            radioPitches = core.pitches,
            socialPosts = core.posts,
            invites = ext.invites,
            brandDeals = ext.deals,
            integrations = ext.integrations,
            timeframe = ext.timeframe,
            selectedGenre = ext.genre
        )
    }.stateIn(
        viewModelScope,
        SharingStarted.WhileSubscribed(5000),
        AnalyticsAggregator.buildSnapshot(
            tracks = emptyList(),
            royaltyStatements = emptyList(),
            radioPitches = emptyList(),
            socialPosts = emptyList(),
            invites = emptyList(),
            brandDeals = emptyList(),
            integrations = emptyList()
        )
    )

    init {
        viewModelScope.launch {
            repository.initialize()
            _isLoading.value = false
            startCloudSyncListeners()
        }
    }

    private fun startCloudSyncListeners() {
        if (currentUserId.isBlank()) return

        // Ensure workspace profile doc exists in Firestore
        viewModelScope.launch {
            cloudRepository.upsertWorkspaceProfile(profile.value, currentUserEmail)
                .onSuccess {
                    if (_cloudSyncStatus.value is CloudSyncStatus.Connecting) {
                        _cloudSyncStatus.value = CloudSyncStatus.Synced(0)
                    }
                }
                .onFailure { err ->
                    _cloudSyncStatus.value = CloudSyncStatus.Error(err.localizedMessage ?: "Cloud sync unavailable")
                }
        }

        viewModelScope.launch {
            cloudRepository.observeRadioPitches(currentUserId)
                .catch { e ->
                    if (e is CancellationException) throw e
                    _cloudSyncStatus.value = CloudSyncStatus.Error(e.localizedMessage ?: "Radio pitch sync error")
                }
                .collect { cloudList ->
                    cloudList.forEach { item ->
                        repository.upsertRadioPitch(
                            RadioPitchEntity(
                                id = item.id,
                                track = item.track,
                                outlet = item.outlet,
                                recipientEmail = item.recipientEmail,
                                status = item.status,
                                followUpDate = item.followUpDate,
                                notes = item.notes
                            )
                        )
                    }
                    _cloudSyncStatus.value = CloudSyncStatus.Synced(cloudList.size)
                }
        }

        viewModelScope.launch {
            cloudRepository.observeApprovals(currentUserId)
                .catch { e ->
                    if (e is CancellationException) throw e
                    _cloudSyncStatus.value = CloudSyncStatus.Error(e.localizedMessage ?: "Approvals sync error")
                }
                .collect { cloudList ->
                    cloudList.forEach { item ->
                        repository.upsertApproval(
                            ApprovalItemEntity(
                                id = item.id,
                                title = item.title,
                                area = item.area,
                                owner = item.owner,
                                dueDate = item.dueDate,
                                status = item.status
                            )
                        )
                    }
                    _cloudSyncStatus.value = CloudSyncStatus.Synced(cloudList.size)
                }
        }

        viewModelScope.launch {
            cloudRepository.observeBrandDeals(currentUserId)
                .catch { e ->
                    if (e is CancellationException) throw e
                }
                .collect { cloudList ->
                    cloudList.forEach { item ->
                        repository.upsertBrandDeal(
                            BrandDealEntity(
                                id = item.id,
                                brand = item.brand,
                                description = item.description,
                                status = item.status,
                                actionNote = item.actionNote,
                                atRisk = item.atRiskFlag
                            )
                        )
                    }
                }
        }

        viewModelScope.launch {
            cloudRepository.observeTracks(currentUserId)
                .catch { e ->
                    if (e is CancellationException) throw e
                }
                .collect { cloudList ->
                    cloudList.forEach { item ->
                        repository.upsertTrack(
                            TrackEntity(
                                id = item.id,
                                title = item.title,
                                artist = item.artist,
                                isrc = item.isrc,
                                releaseDate = item.releaseDate,
                                genre = item.genre,
                                upc = item.upc,
                                stage = item.stage,
                                notes = item.notes
                            ),
                            autoCreateTasks = false
                        )
                    }
                }
        }

        viewModelScope.launch {
            cloudRepository.observeInvites(currentUserId)
                .catch { e ->
                    if (e is CancellationException) throw e
                }
                .collect { cloudList ->
                    cloudList.forEach { item ->
                        repository.upsertInvite(
                            InviteEntity(
                                id = item.id,
                                name = item.name,
                                platform = item.platform,
                                dateInvited = item.dateInvited,
                                source = item.source,
                                notes = item.notes,
                                status = item.status
                            )
                        )
                    }
                }
        }
    }

    fun saveTrack(
        existingId: String?,
        title: String,
        artist: String,
        isrc: String,
        upc: String,
        genre: String,
        releaseDate: String,
        stage: String,
        splits: List<WriterSplit> = emptyList(),
        registrations: Map<String, String> = emptyMap(),
        notes: String = ""
    ) {
        if (title.isBlank()) return
        val normalizedIsrc = IsrcValidator.normalize(isrc)
        viewModelScope.launch {
            if (normalizedIsrc.isNotBlank()) {
                if (!IsrcValidator.isValidFormat(normalizedIsrc)) {
                    _exportEvents.emit(ExportShareEvent.ToastMessage("Invalid ISRC format (expected e.g. ZALUK2600001)"))
                    return@launch
                }
                val dup = repository.findDuplicateIsrc(normalizedIsrc, existingId)
                if (dup != null) {
                    _exportEvents.emit(ExportShareEvent.ToastMessage("Duplicate ISRC already used by \"${dup.title}\""))
                    return@launch
                }
            }

            val id = existingId ?: UUID.randomUUID().toString()
            val track = TrackEntity(
                id = id,
                title = title.trim(),
                artist = artist.trim(),
                isrc = normalizedIsrc,
                releaseDate = releaseDate.ifBlank { LocalDate.now().toString() },
                genre = genre.trim(),
                upc = upc.trim(),
                stage = stage.ifBlank { "Planning" },
                splitsJson = json.encodeToString(splits),
                registrationsJson = json.encodeToString(registrations),
                notes = notes.trim()
            )
            repository.upsertTrack(track, autoCreateTasks = profile.value.autoCreate)
            cloudRepository.upsertTrack(track).onFailure { err ->
                _exportEvents.emit(ExportShareEvent.ToastMessage("Saved locally; cloud sync pending (${err.localizedMessage})"))
                return@launch
            }
            _exportEvents.emit(ExportShareEvent.ToastMessage("Saved & synced track: ${track.title}"))
        }
    }

    fun deleteTrack(trackId: String) {
        viewModelScope.launch {
            repository.deleteTrack(trackId)
            cloudRepository.deleteTrack(trackId)
            _exportEvents.emit(ExportShareEvent.ToastMessage("Track removed from catalog"))
        }
    }

    fun saveTrackSplitsAndRegistrations(
        track: TrackEntity,
        splits: List<WriterSplit>,
        registrations: Map<String, String>
    ) {
        viewModelScope.launch {
            val updated = track.copy(
                splitsJson = json.encodeToString(splits),
                registrationsJson = json.encodeToString(registrations)
            )
            repository.upsertTrack(updated, autoCreateTasks = false)
            cloudRepository.upsertTrack(updated)
            _exportEvents.emit(ExportShareEvent.ToastMessage("Updated splits & PRO registrations for ${track.title}"))
        }
    }

    fun parseSplits(splitsJson: String): List<WriterSplit> =
        runCatching { json.decodeFromString<List<WriterSplit>>(splitsJson) }.getOrDefault(emptyList())

    fun parseRegistrations(regJson: String): Map<String, String> =
        runCatching { json.decodeFromString<Map<String, String>>(regJson) }.getOrDefault(emptyMap())

    fun toggleTask(task: TaskEntity) {
        viewModelScope.launch {
            repository.toggleTaskStatus(task)
        }
    }

    fun addManualTask(title: String, date: String, owner: String, notes: String, organization: String) {
        if (title.isBlank()) return
        viewModelScope.launch {
            repository.addTask(title, date, owner, notes, organization)
            _exportEvents.emit(ExportShareEvent.ToastMessage("Task added to queue"))
        }
    }

    fun deleteTask(taskId: String) {
        viewModelScope.launch {
            repository.deleteTask(taskId)
        }
    }

    fun markVisibleTasksDone(visibleIds: List<String>) {
        viewModelScope.launch {
            repository.markTasksDone(visibleIds.take(100))
            _exportEvents.emit(ExportShareEvent.ToastMessage("Marked ${minOf(visibleIds.size, 100)} tasks Done"))
        }
    }

    fun generateReviewSchedule(
        selectedOrgs: List<String>,
        frequency: String,
        startDate: String,
        endDate: String
    ) {
        viewModelScope.launch {
            val count = repository.generateReviewSchedule(selectedOrgs, frequency, startDate, endDate)
            val current = profile.value
            cloudRepository.upsertWorkspaceProfile(current, currentUserEmail)
            _exportEvents.emit(
                ExportShareEvent.ToastMessage("Scheduled $count open review tasks ($frequency)")
            )
        }
    }

    fun toggleChecklistItem(index: Int) {
        viewModelScope.launch {
            val current = profile.value
            val flags = current.checklistCsv.split(",").map { it.toBoolean() }.toMutableList()
            while (flags.size < LabelReferenceData.todayChecklistLabels.size) flags.add(false)
            if (index in flags.indices) {
                flags[index] = !flags[index]
                repository.updateProfile(current.copy(checklistCsv = flags.joinToString(",")))
            }
        }
    }

    fun toggleAutoCreate(enabled: Boolean) {
        viewModelScope.launch {
            val updated = profile.value.copy(autoCreate = enabled)
            repository.updateProfile(updated)
            cloudRepository.upsertWorkspaceProfile(updated, currentUserEmail)
        }
    }

    // Invites CRM + Cloud Sync
    fun addInvite(name: String, platform: String, dateInvited: String, source: String, notes: String) {
        if (name.isBlank()) return
        viewModelScope.launch {
            val invite = InviteEntity(
                id = UUID.randomUUID().toString().take(8),
                name = name.trim(),
                platform = platform,
                dateInvited = dateInvited.ifBlank { LocalDate.now().toString() },
                source = source.trim(),
                notes = notes.trim(),
                status = "Invited"
            )
            repository.upsertInvite(invite)
            cloudRepository.upsertInvite(invite)
            _exportEvents.emit(ExportShareEvent.ToastMessage("Invite logged & synced for ${invite.name}"))
        }
    }

    fun updateInviteStatus(id: String, status: String) {
        viewModelScope.launch {
            repository.updateInviteStatus(id, status)
            repository.getInvitesSnapshot().firstOrNull { it.id == id }?.let {
                cloudRepository.upsertInvite(it)
            }
        }
    }

    fun markInvitesFollowedUp(ids: List<String>) {
        viewModelScope.launch {
            repository.markInvitesFollowedUp(ids)
            val idSet = ids.toSet()
            repository.getInvitesSnapshot().filter { it.id in idSet }.forEach {
                cloudRepository.upsertInvite(it)
            }
            _exportEvents.emit(ExportShareEvent.ToastMessage("Marked ${ids.size} invites Followed Up & synced"))
        }
    }

    fun deleteInvite(id: String) {
        viewModelScope.launch {
            repository.deleteInvite(id)
            cloudRepository.deleteInvite(id)
        }
    }

    // Brand deals & Social & Royalties
    fun upsertBrandDeal(deal: BrandDealEntity) {
        viewModelScope.launch {
            repository.upsertBrandDeal(deal)
            cloudRepository.upsertBrandDeal(deal)
            _exportEvents.emit(ExportShareEvent.ToastMessage("Saved & synced deal: ${deal.brand}"))
        }
    }

    fun toggleSocialPost(post: SocialPostEntity) {
        viewModelScope.launch {
            repository.toggleSocialPost(post.id, !post.completed)
        }
    }

    fun addSocialPost(publishDate: String, platform: String, format: String, topic: String, copy: String, vars: String) {
        if (topic.isBlank()) return
        viewModelScope.launch {
            repository.upsertSocialPost(
                SocialPostEntity(
                    id = "soc-${UUID.randomUUID().toString().take(8)}",
                    publishDate = publishDate.ifBlank { LocalDate.now().toString() },
                    platform = platform,
                    format = format,
                    topic = topic.trim(),
                    copyBlueprint = copy.trim(),
                    variablesSource = vars.trim(),
                    completed = false
                )
            )
            _exportEvents.emit(ExportShareEvent.ToastMessage("Social post scheduled"))
        }
    }

    fun upsertRoyaltyStatement(statement: RoyaltyStatementEntity) {
        viewModelScope.launch {
            repository.upsertRoyaltyStatement(statement)
            _exportEvents.emit(ExportShareEvent.ToastMessage("Updated ${statement.carrier} statement"))
        }
    }

    // Radio Plug CRUD + Cloud Sync
    fun upsertRadioPitch(
        existingId: String?,
        track: String,
        outlet: String,
        recipientEmail: String,
        status: String,
        followUpDate: String,
        notes: String
    ) {
        if (track.isBlank() || outlet.isBlank()) return
        viewModelScope.launch {
            val pitch = RadioPitchEntity(
                id = existingId ?: "rp-${UUID.randomUUID().toString().take(8)}",
                track = track.trim(),
                outlet = outlet.trim(),
                recipientEmail = recipientEmail.trim(),
                status = status.ifBlank { "Draft" },
                followUpDate = followUpDate.ifBlank { LocalDate.now().plusDays(4).toString() },
                notes = notes.trim()
            )
            repository.upsertRadioPitch(pitch)
            cloudRepository.upsertRadioPitch(pitch)
            _exportEvents.emit(ExportShareEvent.ToastMessage("Saved & synced radio pitch: ${pitch.outlet}"))
        }
    }

    fun updateRadioPitchStatus(pitch: RadioPitchEntity, nextStatus: String) {
        viewModelScope.launch {
            val updated = pitch.copy(status = nextStatus)
            repository.upsertRadioPitch(updated)
            cloudRepository.upsertRadioPitch(updated)
        }
    }

    fun deleteRadioPitch(id: String) {
        viewModelScope.launch {
            repository.deleteRadioPitch(id)
            cloudRepository.deleteRadioPitch(id)
            _exportEvents.emit(ExportShareEvent.ToastMessage("Radio pitch removed"))
        }
    }

    // Approvals CRUD + Cloud Sync
    fun addApproval(title: String, area: String, owner: String, dueDate: String) {
        if (title.isBlank()) return
        viewModelScope.launch {
            val item = ApprovalItemEntity(
                id = "ap-${UUID.randomUUID().toString().take(8)}",
                title = title.trim(),
                area = area.ifBlank { "Rights" },
                owner = owner.ifBlank { "DJ Nastor" },
                dueDate = dueDate.ifBlank { LocalDate.now().plusDays(3).toString() },
                status = "Pending"
            )
            repository.upsertApproval(item)
            cloudRepository.upsertApproval(item)
            _exportEvents.emit(ExportShareEvent.ToastMessage("Approval item logged: ${item.title}"))
        }
    }

    fun updateApprovalStatus(item: ApprovalItemEntity, status: String) {
        viewModelScope.launch {
            val updated = item.copy(status = status)
            repository.upsertApproval(updated)
            cloudRepository.upsertApproval(updated)
            _exportEvents.emit(ExportShareEvent.ToastMessage("${item.title} -> $status"))
        }
    }

    fun deleteApproval(id: String) {
        viewModelScope.launch {
            repository.deleteApproval(id)
            cloudRepository.deleteApproval(id)
        }
    }

    // Active HTTP + GitHub Live Connectors
    fun verifySingleConnection(item: IntegrationConnectionEntity) {
        viewModelScope.launch {
            _isCheckingConnections.value = true
            val res = ConnectionEngine.verifyEndpoint(item.endpointUrl)
            val stamp = Instant.now().toString().take(19)
            val matchedGoogleSession = res.reachable &&
                item.accountHint.equals(currentUserEmail, ignoreCase = true)
            repository.upsertIntegration(
                item.copy(
                    status = if (res.reachable) "LIVE" else "OFFLINE",
                    latencyMs = res.latencyMs,
                    lastCheckedIso = stamp,
                    liveDetail = res.detail,
                    sessionVerified = item.sessionVerified || matchedGoogleSession
                )
            )
            _isCheckingConnections.value = false
            _exportEvents.emit(ExportShareEvent.ToastMessage("${item.name}: ${res.detail}"))
        }
    }

    fun verifyAllConnections() {
        viewModelScope.launch {
            _isCheckingConnections.value = true
            val currentList = repository.getIntegrationsSnapshot()
            val stamp = Instant.now().toString().take(19)
            coroutineScope {
                val probes = currentList.map { item ->
                    async {
                        val res = ConnectionEngine.verifyEndpoint(item.endpointUrl)
                        val matchedGoogleSession = res.reachable &&
                            item.accountHint.equals(currentUserEmail, ignoreCase = true)
                        item.copy(
                            status = if (res.reachable) "LIVE" else "OFFLINE",
                            latencyMs = res.latencyMs,
                            lastCheckedIso = stamp,
                            liveDetail = res.detail,
                            sessionVerified = item.sessionVerified || matchedGoogleSession
                        )
                    }
                }
                probes.awaitAll().forEach { repository.upsertIntegration(it) }
            }
            val gh = ConnectionEngine.fetchGitHubRepoAndIssues()
            _gitHubSync.value = gh
            _isCheckingConnections.value = false
            val snapshot = repository.getIntegrationsSnapshot()
            val liveCount = snapshot.count { it.status == "LIVE" }
            val loggedInCount = snapshot.count { it.sessionVerified }
            _exportEvents.emit(
                ExportShareEvent.ToastMessage("Verified $liveCount/${currentList.size} live • $loggedInCount logged in" + if (gh.ok) " • GitHub synced" else "")
            )
        }
    }

    fun togglePortalSessionVerified(item: IntegrationConnectionEntity) {
        viewModelScope.launch {
            val nextVerified = !item.sessionVerified
            val stamp = Instant.now().toString().take(19)
            repository.upsertIntegration(
                item.copy(
                    sessionVerified = nextVerified,
                    lastCheckedIso = stamp,
                    liveDetail = if (nextVerified) {
                        "Logged in verified (${item.accountHint})"
                    } else {
                        "Session verification cleared"
                    }
                )
            )
            _exportEvents.emit(
                ExportShareEvent.ToastMessage(
                    if (nextVerified) "${item.name}: Logged in verified ✓" else "${item.name}: Marked sign-in needed"
                )
            )
        }
    }

    fun setPortalLoginEmail(email: String) {
        val clean = email.trim()
        if (clean.isBlank()) return
        viewModelScope.launch {
            val current = profile.value
            val updated = current.copy(portalLoginEmail = clean)
            repository.updateProfile(updated)
            _exportEvents.emit(ExportShareEvent.ToastMessage("Active portal login set to $clean"))
        }
    }

    fun syncGitHubRepo() {
        viewModelScope.launch {
            _isCheckingConnections.value = true
            val gh = ConnectionEngine.fetchGitHubRepoAndIssues()
            _gitHubSync.value = gh
            val ghConn = repository.getIntegrationsSnapshot().firstOrNull { it.id == "int-github" }
            if (ghConn != null) {
                repository.upsertIntegration(
                    ghConn.copy(
                        status = if (gh.ok) "LIVE" else "OFFLINE",
                        latencyMs = gh.latencyMs,
                        lastCheckedIso = Instant.now().toString().take(19),
                        liveDetail = if (gh.ok) "${gh.stars}★ • ${gh.openIssuesCount} open issues • branch ${gh.defaultBranch}" else (gh.error ?: "Error")
                    )
                )
            }
            _isCheckingConnections.value = false
            _exportEvents.emit(
                ExportShareEvent.ToastMessage(
                    if (gh.ok) "GitHub synced (${gh.recentIssues.size} issues fetched)" else "GitHub sync error: ${gh.error}"
                )
            )
        }
    }

    // AI Writing & Intelligence Helpers
    fun draftRadioPitchWithAi(pitch: RadioPitchEntity, onDraftReady: (String) -> Unit) {
        viewModelScope.launch {
            _aiDraftBusy.value = true
            runCatching {
                aiService.draftRadioPitch(
                    track = pitch.track,
                    outlet = pitch.outlet,
                    recipientEmail = pitch.recipientEmail,
                    notes = pitch.notes
                )
            }.onSuccess { text ->
                onDraftReady(text)
            }.onFailure { err ->
                if (err is CancellationException) throw err
                _exportEvents.emit(ExportShareEvent.ToastMessage("AI pitch draft failed: ${aiService.readableAiErrorMessage(err)}"))
            }
            _aiDraftBusy.value = false
        }
    }

    fun draftSocialCopyWithAi(post: SocialPostEntity, onDraftReady: (String) -> Unit) {
        viewModelScope.launch {
            _aiDraftBusy.value = true
            runCatching {
                aiService.draftSocialCopy(
                    topic = post.topic,
                    platform = post.platform,
                    format = post.format,
                    vars = post.variablesSource
                )
            }.onSuccess { text ->
                repository.upsertSocialPost(post.copy(copyBlueprint = text))
                onDraftReady(text)
                _exportEvents.emit(ExportShareEvent.ToastMessage("AI copy updated for ${post.topic}"))
            }.onFailure { err ->
                if (err is CancellationException) throw err
                _exportEvents.emit(ExportShareEvent.ToastMessage("AI rewrite failed: ${aiService.readableAiErrorMessage(err)}"))
            }
            _aiDraftBusy.value = false
        }
    }

    fun generateOpsBriefWithAi() {
        viewModelScope.launch {
            _opsBriefState.value = OpsBriefUiState.Loading
            val allTracks = tracks.value
            val validIsrcs = allTracks.count { it.isrc.isNotBlank() && IsrcValidator.isValidFormat(it.isrc) }
            val missingMeta = allTracks.count { it.isrc.isBlank() || it.upc.isBlank() || it.genre.isBlank() }
            val pendingApprovals = approvals.value.count { it.status == "Pending" }
            val sentPitches = radioPitches.value.count { it.status == "Sent" || it.status == "Replied" }
            val dueInvites = invites.value.count { it.status == "Invited" }
            val atRiskDeals = brandDeals.value.count { it.atRisk }
            val stats = """
                Catalog Tracks: ${allTracks.size} (Valid ISRCs: $validIsrcs, Missing Meta: $missingMeta)
                Open Queue Tasks: ${openTaskCount.value} | Done: ${doneTaskCount.value}
                Pending Approvals: $pendingApprovals / ${approvals.value.size}
                Radio Pitches: ${radioPitches.value.size} total ($sentPitches sent/replied)
                Expand Brand Deals: ${brandDeals.value.size} ($atRiskDeals at-risk blockers)
                Invite CRM: ${invites.value.size} total ($dueInvites awaiting follow-up)
            """.trimIndent()
            runCatching { aiService.generateOpsBrief(stats) }
                .onSuccess { brief -> _opsBriefState.value = OpsBriefUiState.Ready(brief) }
                .onFailure { err ->
                    if (err is CancellationException) throw err
                    _opsBriefState.value = OpsBriefUiState.Error(aiService.readableAiErrorMessage(err))
                }
        }
    }

    // Exports & Restore & Catalog CSV
    fun exportFullBackup() {
        viewModelScope.launch {
            val data = repository.exportFullBackupJson()
            val stamp = LocalDate.now().toString()
            _exportEvents.emit(ExportShareEvent.ShareFile("lukulu-hq-backup-$stamp.json", "application/json", data))
        }
    }

    fun restoreFullBackup(rawJson: String) {
        viewModelScope.launch {
            runCatching { repository.restoreBackupJson(rawJson) }
                .onSuccess { (tCount, kCount) ->
                    _exportEvents.emit(ExportShareEvent.ToastMessage("Restored $tCount tracks and $kCount tasks"))
                }
                .onFailure {
                    _exportEvents.emit(ExportShareEvent.ToastMessage("Invalid backup JSON format"))
                }
        }
    }

    fun exportTracksCsv() {
        viewModelScope.launch {
            val csv = repository.exportTracksCsv()
            val stamp = LocalDate.now().toString()
            _exportEvents.emit(ExportShareEvent.ShareFile("lukulu-catalog-$stamp.csv", "text/csv", csv))
        }
    }

    fun importTracksCsv(rawCsv: String) {
        viewModelScope.launch {
            runCatching { repository.importTracksCsv(rawCsv) }
                .onSuccess { (added, skipped) ->
                    _exportEvents.emit(ExportShareEvent.ToastMessage("Imported $added tracks ($skipped skipped/invalid ISRC)"))
                }
                .onFailure {
                    _exportEvents.emit(ExportShareEvent.ToastMessage("CSV import failed: invalid format"))
                }
        }
    }

    fun exportTasksIcs() {
        viewModelScope.launch {
            val ics = repository.exportTasksIcs()
            val stamp = LocalDate.now().toString()
            _exportEvents.emit(ExportShareEvent.ShareFile("lukulu-schedule-$stamp.ics", "text/calendar", ics))
        }
    }

    fun exportInvitesCsv() {
        viewModelScope.launch {
            val csv = repository.exportInvitesCsv()
            val stamp = LocalDate.now().toString()
            _exportEvents.emit(ExportShareEvent.ShareFile("lukulu-invites-$stamp.csv", "text/csv", csv))
        }
    }

    fun exportInvitesJson() {
        viewModelScope.launch {
            val data = repository.exportInvitesJson()
            val stamp = LocalDate.now().toString()
            _exportEvents.emit(ExportShareEvent.ShareFile("lukulu-invites-$stamp.json", "application/json", data))
        }
    }

    fun exportAnalyticsCsv() {
        viewModelScope.launch {
            val csv = AnalyticsAggregator.buildAnalyticsReportCsv(analyticsSnapshot.value)
            val stamp = LocalDate.now().toString()
            _exportEvents.emit(ExportShareEvent.ShareFile("lukulu-analytics-$stamp.csv", "text/csv", csv))
        }
    }

    private data class AnalyticsCoreInputs(
        val tracks: List<TrackEntity>,
        val statements: List<RoyaltyStatementEntity>,
        val pitches: List<RadioPitchEntity>,
        val posts: List<SocialPostEntity>
    )

    private data class AnalyticsFilterInputs(
        val invites: List<InviteEntity>,
        val deals: List<BrandDealEntity>,
        val integrations: List<IntegrationConnectionEntity>,
        val timeframe: AnalyticsTimeframe,
        val genre: String
    )

    class Factory(
        private val repository: LukuluRepository,
        private val cloudRepository: FirestoreSyncRepository,
        private val aiService: LukuluAiService,
        private val currentUserId: String,
        private val currentUserEmail: String
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return LukuluViewModel(
                repository = repository,
                cloudRepository = cloudRepository,
                aiService = aiService,
                currentUserId = currentUserId,
                currentUserEmail = currentUserEmail
            ) as T
        }
    }
}
