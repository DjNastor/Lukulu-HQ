package com.example.ui

import android.content.Context
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.ai.DecisionInputItem
import com.example.ai.LukuluAiService
import com.example.cloud.FirestoreSyncRepository
import com.example.cloud.ResearchFirestoreSyncModule
import com.example.cloud.ResearchSyncSummary
import com.example.data.DecisionAuditEntity
import com.example.data.DecisionBatchType
import com.example.data.IntelligenceMode
import com.example.data.LukuluRepository
import com.example.data.MatchScope
import com.example.data.ResearchCitation
import com.example.data.ResearchPreset
import com.example.data.ResearchReportEntity
import com.example.data.SmartMatchCandidate
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import java.time.LocalDate
import java.time.temporal.ChronoUnit
import java.util.UUID

private const val TAG = "IntelligenceVM"

sealed interface MatchUiState {
    data object Idle : MatchUiState
    data class Loading(val stage: String) : MatchUiState
    data class Success(
        val intentSummary: String,
        val results: List<SmartMatchCandidate>
    ) : MatchUiState
    data class Error(val message: String) : MatchUiState
}

sealed interface ResearchUiState {
    data object Idle : ResearchUiState
    data class Running(
        val topic: String,
        val category: String,
        val stage: String,
        val partialMarkdown: String,
        val citations: List<ResearchCitation>,
        val searchQueries: List<String>
    ) : ResearchUiState
    data class Success(val report: ResearchReportEntity) : ResearchUiState
    data class Error(val message: String) : ResearchUiState
}

sealed interface DecideUiState {
    data object Idle : DecideUiState
    data class Loading(val batchType: DecisionBatchType) : DecideUiState
    data class Success(
        val batchType: DecisionBatchType,
        val audits: List<DecisionAuditEntity>
    ) : DecideUiState
    data class Error(val message: String) : DecideUiState
}

class IntelligenceViewModel(
    private val repository: LukuluRepository,
    private val cloudRepository: FirestoreSyncRepository,
    private val aiService: LukuluAiService
) : ViewModel() {

    private val json = Json { ignoreUnknownKeys = true }
    private val researchSyncModule = ResearchFirestoreSyncModule(aiService, repository, cloudRepository)

    private val _sheetOpen = MutableStateFlow(false)
    val sheetOpen: StateFlow<Boolean> = _sheetOpen.asStateFlow()

    private val _activeMode = MutableStateFlow(IntelligenceMode.MATCH)
    val activeMode: StateFlow<IntelligenceMode> = _activeMode.asStateFlow()

    private val _contextHint = MutableStateFlow("Overview HQ")
    val contextHint: StateFlow<String> = _contextHint.asStateFlow()

    private val _statusMessages = MutableSharedFlow<String>()
    val statusMessages: SharedFlow<String> = _statusMessages.asSharedFlow()

    // Smart Match State
    val matchScope = MutableStateFlow(MatchScope.ALL)
    val matchQuery = MutableStateFlow("")
    private val _attachedBitmap = MutableStateFlow<Bitmap?>(null)
    val attachedBitmap: StateFlow<Bitmap?> = _attachedBitmap.asStateFlow()

    private val _matchState = MutableStateFlow<MatchUiState>(MatchUiState.Idle)
    val matchState: StateFlow<MatchUiState> = _matchState.asStateFlow()

    // Deep Research State
    val researchCategory = MutableStateFlow(ResearchPreset.CURATORS_RADIO.category)
    val researchPrompt = MutableStateFlow(ResearchPreset.CURATORS_RADIO.prompt)
    private val _researchState = MutableStateFlow<ResearchUiState>(ResearchUiState.Idle)
    val researchState: StateFlow<ResearchUiState> = _researchState.asStateFlow()
    private val _researchSyncSummaries = MutableStateFlow<Map<String, ResearchSyncSummary>>(emptyMap())
    val researchSyncSummaries: StateFlow<Map<String, ResearchSyncSummary>> = _researchSyncSummaries.asStateFlow()
    private val _isSyncingResearchDb = MutableStateFlow(false)
    val isSyncingResearchDb: StateFlow<Boolean> = _isSyncingResearchDb.asStateFlow()
    private var researchJob: Job? = null

    val savedReports: StateFlow<List<ResearchReportEntity>> = repository.researchReports
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    // Decision State
    val selectedBatch = MutableStateFlow(DecisionBatchType.RELEASE_READINESS)
    private val _decideState = MutableStateFlow<DecideUiState>(DecideUiState.Idle)
    val decideState: StateFlow<DecideUiState> = _decideState.asStateFlow()

    val savedAudits: StateFlow<List<DecisionAuditEntity>> = repository.decisionAudits
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    fun openLauncher(routeContext: String) {
        _contextHint.value = routeContext
        when {
            routeContext.contains("Catalog", ignoreCase = true) -> {
                _activeMode.value = IntelligenceMode.MATCH
                matchScope.value = MatchScope.TRACKS
            }
            routeContext.contains("Calendar", ignoreCase = true) -> {
                _activeMode.value = IntelligenceMode.DECIDE
                selectedBatch.value = DecisionBatchType.BACKLOG_URGENCY
            }
            routeContext.contains("Forms", ignoreCase = true) || routeContext.contains("Release", ignoreCase = true) -> {
                _activeMode.value = IntelligenceMode.DECIDE
                selectedBatch.value = DecisionBatchType.RELEASE_READINESS
            }
            routeContext.contains("Invite", ignoreCase = true) -> {
                _activeMode.value = IntelligenceMode.DECIDE
                selectedBatch.value = DecisionBatchType.INVITE_CRM
            }
            routeContext.contains("Radio", ignoreCase = true) -> {
                _activeMode.value = IntelligenceMode.RESEARCH
                researchCategory.value = ResearchPreset.CURATORS_RADIO.category
                researchPrompt.value = ResearchPreset.CURATORS_RADIO.prompt
            }
            routeContext.contains("Royalties", ignoreCase = true) -> {
                _activeMode.value = IntelligenceMode.RESEARCH
                researchCategory.value = ResearchPreset.BRAND_SPONSORS.category
                researchPrompt.value = ResearchPreset.BRAND_SPONSORS.prompt
            }
        }
        _sheetOpen.value = true
    }

    fun closeLauncher() {
        _sheetOpen.value = false
    }

    fun selectMode(mode: IntelligenceMode) {
        _activeMode.value = mode
    }

    fun attachImageUri(context: Context, uri: Uri?) {
        if (uri == null) return
        viewModelScope.launch {
            val bmp = withContext(Dispatchers.IO) {
                runCatching {
                    val raw = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                        val src = ImageDecoder.createSource(context.contentResolver, uri)
                        ImageDecoder.decodeBitmap(src) { decoder, _, _ ->
                            decoder.isMutableRequired = false
                        }
                    } else {
                        @Suppress("DEPRECATION")
                        MediaStore.Images.Media.getBitmap(context.contentResolver, uri)
                    }
                    scaleDownBitmap(raw, maxSide = 1024)
                }.getOrNull()
            }
            if (bmp != null) {
                _attachedBitmap.value = bmp
                _statusMessages.emit("Cover art attached for multimodal matching")
            } else {
                _statusMessages.emit("Could not decode selected image")
            }
        }
    }

    fun clearAttachment() {
        _attachedBitmap.value = null
    }

    fun runSmartMatch(customQuery: String? = null, customScope: MatchScope? = null) {
        val q = (customQuery ?: matchQuery.value).trim()
        val sc = customScope ?: matchScope.value
        val bmp = _attachedBitmap.value
        if (q.isBlank() && bmp == null) {
            _matchState.value = MatchUiState.Error("Enter a search phrase or attach a cover image to match.")
            return
        }
        if (customQuery != null) matchQuery.value = q
        if (customScope != null) matchScope.value = sc

        viewModelScope.launch {
            _matchState.value = MatchUiState.Loading("Interpreting semantic & multimodal intent...")
            try {
                val expansion = aiService.expandQueryAndMedia(q, sc, bmp)
                val expandedText = (listOf(q, expansion.intentSummary) + expansion.expandedKeywords)
                    .filter { it.isNotBlank() }
                    .joinToString(" ")

                _matchState.value = MatchUiState.Loading("Scoring vectors across Lukulu HQ records...")
                val cosineCandidates = repository.searchSemanticCandidates(expandedText, sc, limit = 24)
                if (cosineCandidates.isEmpty()) {
                    _matchState.value = MatchUiState.Success(expansion.intentSummary, emptyList())
                    return@launch
                }

                _matchState.value = MatchUiState.Loading("Ranking top semantic matches...")
                val reranked = aiService.rerankCandidates(q.ifBlank { expansion.intentSummary }, expansion.intentSummary, cosineCandidates)
                val byKey = cosineCandidates.associate { it.first.key to it }
                val mapped = reranked.mapNotNull { out ->
                    val hit = byKey[out.key]?.first ?: return@mapNotNull null
                    SmartMatchCandidate(
                        key = hit.key,
                        entityType = hit.entityType,
                        entityId = hit.entityId,
                        title = hit.displayTitle,
                        subtitle = hit.subtitle,
                        similarityPct = out.similarityPct,
                        reason = out.reason,
                        badges = listOf(hit.entityType.uppercase(), "${out.similarityPct}% MATCH")
                    )
                }.ifEmpty {
                    cosineCandidates.take(8).map { (hit, cos) ->
                        val pct = (cos * 100).toInt().coerceIn(15, 99)
                        SmartMatchCandidate(
                            key = hit.key,
                            entityType = hit.entityType,
                            entityId = hit.entityId,
                            title = hit.displayTitle,
                            subtitle = hit.subtitle,
                            similarityPct = pct,
                            reason = "Matched vector signature for ${expansion.expandedKeywords.take(3).joinToString(", ")}",
                            badges = listOf(hit.entityType.uppercase(), "$pct% VECTOR")
                        )
                    }
                }
                _matchState.value = MatchUiState.Success(expansion.intentSummary, mapped)
            } catch (e: TimeoutCancellationException) {
                Log.e(TAG, "Smart match timed out", e)
                _matchState.value = MatchUiState.Error("Smart match timed out. Check connection and retry.")
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.e(TAG, "Smart match failed: ${aiService.readableAiErrorMessage(e)}", e)
                _matchState.value = MatchUiState.Error(aiService.readableAiErrorMessage(e))
            }
        }
    }

    fun selectResearchPreset(preset: ResearchPreset) {
        researchCategory.value = preset.category
        researchPrompt.value = preset.prompt
    }

    fun startDeepResearch(topicOverride: String? = null, categoryOverride: String? = null) {
        val topic = (topicOverride ?: researchPrompt.value).trim()
        val category = (categoryOverride ?: researchCategory.value).trim().ifBlank { "Custom" }
        if (topic.isBlank()) {
            _researchState.value = ResearchUiState.Error("Enter a research brief or select a label preset.")
            return
        }
        researchPrompt.value = topic
        researchCategory.value = category
        researchJob?.cancel()

        researchJob = viewModelScope.launch {
            try {
                aiService.streamDeepResearch(topic, category).collect { evt ->
                    if (!evt.completed) {
                        _researchState.value = ResearchUiState.Running(
                            topic = topic,
                            category = category,
                            stage = evt.stage,
                            partialMarkdown = evt.partialMarkdown,
                            citations = evt.citations,
                            searchQueries = evt.searchQueries
                        )
                    } else {
                        val entity = ResearchReportEntity(
                            id = "res-${UUID.randomUUID().toString().take(8)}",
                            topic = topic,
                            category = category,
                            status = "Completed",
                            summaryMarkdown = evt.partialMarkdown,
                            citationsJson = json.encodeToString(evt.citations),
                            queriesJson = json.encodeToString(evt.searchQueries),
                            createdAtEpochMs = System.currentTimeMillis()
                        )
                        repository.saveResearchReport(entity)
                        _researchState.value = ResearchUiState.Running(
                            topic = topic,
                            category = category,
                            stage = "Extracting radio compilers, curator schedules & verified emails -> Firestore...",
                            partialMarkdown = evt.partialMarkdown,
                            citations = evt.citations,
                            searchQueries = evt.searchQueries
                        )
                        syncReportInternal(entity)
                        _researchState.value = ResearchUiState.Success(entity)
                    }
                }
            } catch (e: TimeoutCancellationException) {
                Log.e(TAG, "Deep research timed out", e)
                _researchState.value = ResearchUiState.Error("Deep research timed out. Narrow the brief and retry.")
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.e(TAG, "Deep research failed: ${aiService.readableAiErrorMessage(e)}", e)
                _researchState.value = ResearchUiState.Error(aiService.readableAiErrorMessage(e))
            }
        }
    }

    fun syncReportToDatabase(report: ResearchReportEntity) {
        viewModelScope.launch {
            syncReportInternal(report)
        }
    }

    private suspend fun syncReportInternal(report: ResearchReportEntity) {
        _isSyncingResearchDb.value = true
        try {
            val summary = researchSyncModule.extractAndSync(report)
            _researchSyncSummaries.value = _researchSyncSummaries.value + (report.id to summary)
            _statusMessages.emit(summary.headline)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e(TAG, "Research Firestore auto-sync failed: ${aiService.readableAiErrorMessage(e)}", e)
            _statusMessages.emit("Saved report; DB sync note: ${aiService.readableAiErrorMessage(e)}")
        } finally {
            _isSyncingResearchDb.value = false
        }
    }

    fun openSavedReport(report: ResearchReportEntity) {
        _researchState.value = ResearchUiState.Success(report)
    }

    fun deleteResearchReport(id: String) {
        viewModelScope.launch {
            repository.deleteResearchReport(id)
            val current = _researchState.value
            if (current is ResearchUiState.Success && current.report.id == id) {
                _researchState.value = ResearchUiState.Idle
            }
        }
    }

    fun createTaskFromResearch(report: ResearchReportEntity) {
        viewModelScope.launch {
            repository.addTask(
                title = "Follow up research: ${report.topic.take(48)}",
                date = LocalDate.now().plusDays(1).toString(),
                owner = "DJ Nastor",
                notes = report.summaryMarkdown.take(260),
                organization = report.category
            )
            _statusMessages.emit("Created HQ follow-up task from research brief")
        }
    }

    fun parseCitations(citationsJson: String): List<ResearchCitation> =
        runCatching { json.decodeFromString<List<ResearchCitation>>(citationsJson) }.getOrDefault(emptyList())

    fun runDecisionBatch(batchType: DecisionBatchType) {
        selectedBatch.value = batchType
        viewModelScope.launch {
            _decideState.value = DecideUiState.Loading(batchType)
            try {
                val inputs = buildDecisionInputs(batchType)
                if (inputs.isEmpty()) {
                    _decideState.value = DecideUiState.Error("No records available in this queue to evaluate.")
                    return@launch
                }
                val outputs = aiService.evaluateDecisionBatch(batchType, inputs)
                val byId = inputs.associateBy { it.id }
                val now = System.currentTimeMillis()
                val entities = outputs.map { out ->
                    DecisionAuditEntity(
                        id = "${batchType.name}-${out.targetId}",
                        batchType = batchType.name,
                        targetId = out.targetId,
                        targetTitle = byId[out.targetId]?.title ?: out.targetId,
                        score = out.score,
                        verdict = out.verdict,
                        rationale = out.rationale,
                        recommendedAction = out.recommendedAction,
                        applied = false,
                        createdAtEpochMs = now
                    )
                }.sortedBy { it.score }

                repository.saveDecisionAudits(batchType.name, entities)
                _decideState.value = DecideUiState.Success(batchType, entities)
            } catch (e: TimeoutCancellationException) {
                Log.e(TAG, "Decision batch timed out", e)
                _decideState.value = DecideUiState.Error("Scoring batch timed out. Please retry.")
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.e(TAG, "Decision batch failed: ${aiService.readableAiErrorMessage(e)}", e)
                _decideState.value = DecideUiState.Error(aiService.readableAiErrorMessage(e))
            }
        }
    }

    fun applyDecisionAudit(audit: DecisionAuditEntity) {
        viewModelScope.launch {
            when (audit.batchType) {
                DecisionBatchType.INVITE_CRM.name -> {
                    repository.updateInviteStatus(audit.targetId, "Followed Up")
                    repository.markDecisionApplied(audit)
                    _statusMessages.emit("Marked ${audit.targetTitle} as Followed Up")
                }
                DecisionBatchType.RELEASE_READINESS.name -> {
                    repository.addTask(
                        title = "PRO/Meta fix: ${audit.targetTitle}",
                        date = LocalDate.now().toString(),
                        owner = "DJ Nastor",
                        notes = "${audit.rationale} -> ${audit.recommendedAction}",
                        organization = "SAMRO Work",
                        trackId = audit.targetId
                    )
                    repository.markDecisionApplied(audit)
                    _statusMessages.emit("Queued readiness action for ${audit.targetTitle}")
                }
                DecisionBatchType.BACKLOG_URGENCY.name -> {
                    repository.addTask(
                        title = "PRIORITY TODAY: ${audit.targetTitle}",
                        date = LocalDate.now().toString(),
                        owner = "DJ Nastor",
                        notes = audit.recommendedAction,
                        organization = "Urgent"
                    )
                    repository.markDecisionApplied(audit)
                    _statusMessages.emit("Promoted ${audit.targetTitle} to today's priority")
                }
            }
            val current = _decideState.value
            if (current is DecideUiState.Success) {
                _decideState.value = current.copy(
                    audits = current.audits.map { if (it.id == audit.id) it.copy(applied = true) else it }
                )
            }
        }
    }

    private suspend fun buildDecisionInputs(batchType: DecisionBatchType): List<DecisionInputItem> =
        when (batchType) {
            DecisionBatchType.RELEASE_READINESS -> {
                val tracks = repository.getTracksSnapshot()
                val sample = (tracks.filter { it.isrc.isBlank() || it.upc.isBlank() || it.splitsJson == "[]" }.take(6) +
                    tracks.take(4)).distinctBy { it.id }.take(10)
                sample.map { t ->
                    DecisionInputItem(
                        id = t.id,
                        title = "${t.title} (${t.artist.ifBlank { "DJ Nastor" }})",
                        summary = "Stage=${t.stage} | Genre=${t.genre.ifBlank { "MISSING" }} | Date=${t.releaseDate.ifBlank { "MISSING" }} | ISRC=${t.isrc.ifBlank { "MISSING" }} | UPC=${t.upc.ifBlank { "MISSING" }} | Splits=${t.splitsJson.take(180)} | Regs=${t.registrationsJson.take(180)}"
                    )
                }
            }
            DecisionBatchType.INVITE_CRM -> {
                val today = LocalDate.now()
                repository.getInvitesSnapshot().take(15).map { inv ->
                    val daysAgo = runCatching {
                        ChronoUnit.DAYS.between(LocalDate.parse(inv.dateInvited), today)
                    }.getOrDefault(0L)
                    DecisionInputItem(
                        id = inv.id,
                        title = "${inv.name} (${inv.platform})",
                        summary = "Status=${inv.status} | DaysSinceInvite=$daysAgo | Source=${inv.source} | Notes=${inv.notes}"
                    )
                }
            }
            DecisionBatchType.BACKLOG_URGENCY -> {
                repository.getOpenTasksSnapshot().take(12).map { tk ->
                    DecisionInputItem(
                        id = tk.id,
                        title = tk.title,
                        summary = "Date=${tk.date} | Org=${tk.organization.ifBlank { "General" }} | Owner=${tk.owner} | Notes=${tk.notes}"
                    )
                }
            }
        }

    private fun scaleDownBitmap(src: Bitmap, maxSide: Int): Bitmap {
        val w = src.width
        val h = src.height
        if (w <= maxSide && h <= maxSide) return src
        val ratio = maxSide.toFloat() / maxOf(w, h).toFloat()
        val nw = (w * ratio).toInt().coerceAtLeast(1)
        val nh = (h * ratio).toInt().coerceAtLeast(1)
        return Bitmap.createScaledBitmap(src, nw, nh, true)
    }

    class Factory(
        private val repository: LukuluRepository,
        private val cloudRepository: FirestoreSyncRepository,
        private val aiService: LukuluAiService
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return IntelligenceViewModel(repository, cloudRepository, aiService) as T
        }
    }
}
