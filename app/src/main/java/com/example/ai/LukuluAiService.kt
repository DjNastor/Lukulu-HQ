package com.example.ai

import android.graphics.Bitmap
import android.util.Log
import com.example.data.DecisionBatchType
import com.example.data.MatchScope
import com.example.data.ResearchCitation
import com.example.data.SemanticIndexEntity
import com.google.firebase.Firebase
import com.google.firebase.ai.GenerativeModel
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.QuotaExceededException
import com.google.firebase.ai.type.RequestTimeoutException
import com.google.firebase.ai.type.Schema
import com.google.firebase.ai.type.ServerException
import com.google.firebase.ai.type.ThinkingLevel
import com.google.firebase.ai.type.Tool
import com.google.firebase.ai.type.UnknownException
import com.google.firebase.ai.type.content
import com.google.firebase.ai.type.generationConfig
import com.google.firebase.ai.type.thinkingConfig
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import java.io.IOException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.withTimeout
import org.json.JSONObject

private const val TAG = "LukuluAiService"
private const val PRIMARY_TIMEOUT_MS = 25_000L
private const val FALLBACK_TIMEOUT_MS = 35_000L

private val TRANSIENT_HTTP_STATUS_REGEX = Regex("\\b(?:429|503|504)\\b")
private val NON_TRANSIENT_HTTP_STATUS_REGEX = Regex("\\b(?:400|401|403)\\b")
private val TRANSIENT_SERVER_ERROR_PHRASES = listOf(
    "unavailable",
    "overloaded",
    "high demand",
    "resource exhausted",
    "resource_exhausted",
    "quota",
    "rate limit",
    "too many requests",
    "deadline exceeded"
)

data class QueryExpansionResult(
    val intentSummary: String,
    val expandedKeywords: List<String>
)

data class RerankedMatchOutput(
    val key: String,
    val similarityPct: Int,
    val reason: String
)

data class ResearchProgressEvent(
    val stage: String,
    val partialMarkdown: String,
    val citations: List<ResearchCitation>,
    val searchQueries: List<String>,
    val completed: Boolean = false
)

data class DecisionInputItem(
    val id: String,
    val title: String,
    val summary: String
)

data class DecisionOutputItem(
    val targetId: String,
    val score: Int,
    val verdict: String,
    val rationale: String,
    val recommendedAction: String
)

data class RadioCompilerLead(
    val station: String,
    val compilerOrShow: String,
    val email: String,
    val trackSuggestion: String,
    val followUpNotes: String
)

data class DailyCuratorLead(
    val name: String,
    val platform: String,
    val scheduleSlot: String,
    val emailOrHandle: String,
    val source: String,
    val notes: String
)

data class VerifiedEmailLead(
    val email: String,
    val ownerName: String,
    val organization: String,
    val role: String
)

data class ResearchBrandLead(
    val brand: String,
    val contactInfo: String,
    val description: String,
    val actionNote: String
)

data class ResearchActionTask(
    val title: String,
    val organization: String,
    val notes: String
)

data class ResearchDatabaseExtractionResult(
    val radioCompilers: List<RadioCompilerLead> = emptyList(),
    val dailyCurators: List<DailyCuratorLead> = emptyList(),
    val verifiedEmails: List<VerifiedEmailLead> = emptyList(),
    val brandLeads: List<ResearchBrandLead> = emptyList(),
    val followUpTasks: List<ResearchActionTask> = emptyList()
)

class LukuluAiService {

    private val querySchema = Schema.obj(
        properties = mapOf(
            "intentSummary" to Schema.string(description = "1-sentence interpretation of what the label user is looking for"),
            "expandedKeywords" to Schema.array(
                items = Schema.string(),
                description = "8 to 14 musical, sync, PRO, or CRM search keywords"
            )
        )
    )

    private val rerankSchema = Schema.obj(
        properties = mapOf(
            "matches" to Schema.array(
                items = Schema.obj(
                    properties = mapOf(
                        "key" to Schema.string(description = "Exact key from the candidate list"),
                        "similarityPct" to Schema.integer(description = "Match percentage 0 to 100"),
                        "reason" to Schema.string(description = "Concise 1-sentence reason why this fits")
                    )
                )
            )
        )
    )

    private val decisionSchema = Schema.obj(
        properties = mapOf(
            "results" to Schema.array(
                items = Schema.obj(
                    properties = mapOf(
                        "targetId" to Schema.string(description = "Exact targetId from input"),
                        "score" to Schema.integer(description = "Calibrated score 0 to 100"),
                        "verdict" to Schema.enumeration(
                            values = listOf("PASS", "REVIEW", "BLOCKED"),
                            description = "PASS >= 80, REVIEW 50..79, BLOCKED < 50"
                        ),
                        "rationale" to Schema.string(description = "Concise evidence-based reason"),
                        "recommendedAction" to Schema.string(description = "Specific next step for DJ Nastor / Lukulu HQ")
                    )
                )
            )
        )
    )

    private val labelSystemPrompt = content {
        text(
            "You are Lukulu HQ Intelligence for Lukulu Recordings / Phushi Plan Music (South Africa, DJ Nastor). " +
                "Genres include AfroTech, Afro House, Amapiano, and Gqom. Organizations include SAMRO, CAPASSO, SAMPRA, Sheer/Downtown, Symphonic, Content Connect, and Expand (Hollard, FNB, Hollywoodbets, SPAR). " +
                "Be concise, factual, and strictly ground answers in provided catalog/CRM records or live web search citations."
        )
    }

    private fun buildStructuredModel(modelName: String, level: ThinkingLevel, schema: Schema, maxTokens: Int = 4096): GenerativeModel =
        Firebase.ai.generativeModel(
            modelName = modelName,
            systemInstruction = labelSystemPrompt,
            generationConfig = generationConfig {
                responseMimeType = "application/json"
                responseSchema = schema
                maxOutputTokens = maxTokens
                thinkingConfig = thinkingConfig {
                    thinkingLevel = level
                }
            }
        )

    private fun buildResearchModel(modelName: String, level: ThinkingLevel): GenerativeModel =
        Firebase.ai.generativeModel(
            modelName = modelName,
            systemInstruction = labelSystemPrompt,
            tools = listOf(Tool.googleSearch()),
            generationConfig = generationConfig {
                maxOutputTokens = 4096
                thinkingConfig = thinkingConfig {
                    thinkingLevel = level
                }
            }
        )

    private val databaseSyncSchema = Schema.obj(
        properties = mapOf(
            "radioCompilers" to Schema.array(
                items = Schema.obj(
                    properties = mapOf(
                        "station" to Schema.string(description = "Radio station or broadcast outlet name"),
                        "compilerOrShow" to Schema.string(description = "Music compiler name, show title, or music desk"),
                        "email" to Schema.string(description = "Verified submission email from the brief, or empty string if none explicitly verified"),
                        "trackSuggestion" to Schema.string(description = "Best-matching Lukulu track title from the supplied catalog"),
                        "followUpNotes" to Schema.string(description = "Submission format, schedule window, or show notes")
                    )
                )
            ),
            "dailyCurators" to Schema.array(
                items = Schema.obj(
                    properties = mapOf(
                        "name" to Schema.string(description = "Curator, DJ, or playlist editor name"),
                        "platform" to Schema.string(description = "Spotify, Apple Music, YouTube, Instagram, Facebook, or TikTok"),
                        "scheduleSlot" to Schema.string(description = "Daily/weekly pitch schedule window e.g. Mon-Fri 10:00 or Weekly Friday"),
                        "emailOrHandle" to Schema.string(description = "Verified email or social handle from the brief"),
                        "source" to Schema.string(description = "Playlist, radio show, or community group source"),
                        "notes" to Schema.string(description = "Genre focus and submission requirements")
                    )
                )
            ),
            "verifiedEmails" to Schema.array(
                items = Schema.obj(
                    properties = mapOf(
                        "email" to Schema.string(description = "Exact email address present in the research text"),
                        "ownerName" to Schema.string(description = "Person or desk owning this email"),
                        "organization" to Schema.string(description = "Station, playlist, PRO, or brand"),
                        "role" to Schema.string(description = "Music Compiler, Daily Curator, Brand Buyer, or PRO Desk")
                    )
                )
            ),
            "brandLeads" to Schema.array(
                items = Schema.obj(
                    properties = mapOf(
                        "brand" to Schema.string(description = "Brand or agency name"),
                        "contactInfo" to Schema.string(description = "Verified email, contact person, or procurement portal"),
                        "description" to Schema.string(description = "Brief or licensing scope"),
                        "actionNote" to Schema.string(description = "Recommended next step")
                    )
                )
            ),
            "followUpTasks" to Schema.array(
                items = Schema.obj(
                    properties = mapOf(
                        "title" to Schema.string(description = "Concrete outreach or email task title"),
                        "organization" to Schema.string(description = "Target station, curator, PRO, or brand"),
                        "notes" to Schema.string(description = "Exact email/submission action details")
                    )
                )
            )
        )
    )

    private val primaryQueryModel by lazy { buildStructuredModel("gemini-4-hydrogen", ThinkingLevel.LOW, querySchema) }
    private val fallbackQueryModel by lazy { buildStructuredModel("gemini-3.5-flash-lite", ThinkingLevel.MINIMAL, querySchema) }

    private val primaryRerankModel by lazy { buildStructuredModel("gemini-4-hydrogen", ThinkingLevel.LOW, rerankSchema, maxTokens = 4096) }
    private val fallbackRerankModel by lazy { buildStructuredModel("gemini-3.5-flash-lite", ThinkingLevel.MINIMAL, rerankSchema, maxTokens = 4096) }

    private val primaryDecisionModel by lazy { buildStructuredModel("gemini-4-hydrogen", ThinkingLevel.LOW, decisionSchema, maxTokens = 8192) }
    private val fallbackDecisionModel by lazy { buildStructuredModel("gemini-3.5-flash-lite", ThinkingLevel.MINIMAL, decisionSchema, maxTokens = 8192) }

    private val primaryExtractModel by lazy { buildStructuredModel("gemini-4-hydrogen", ThinkingLevel.LOW, databaseSyncSchema, maxTokens = 8192) }
    private val fallbackExtractModel by lazy { buildStructuredModel("gemini-3.5-flash-lite", ThinkingLevel.MINIMAL, databaseSyncSchema, maxTokens = 8192) }

    private val primaryResearchModel by lazy { buildResearchModel("gemini-4-hydrogen", ThinkingLevel.LOW) }
    private val fallbackResearchModel by lazy { buildResearchModel("gemini-3.5-flash-lite", ThinkingLevel.MINIMAL) }

    private fun buildTextModel(modelName: String, level: ThinkingLevel): GenerativeModel =
        Firebase.ai.generativeModel(
            modelName = modelName,
            systemInstruction = labelSystemPrompt,
            generationConfig = generationConfig {
                maxOutputTokens = 1024
                thinkingConfig = thinkingConfig {
                    thinkingLevel = level
                }
            }
        )

    private val primaryTextModel by lazy { buildTextModel("gemini-4-hydrogen", ThinkingLevel.LOW) }
    private val fallbackTextModel by lazy { buildTextModel("gemini-3.5-flash-lite", ThinkingLevel.MINIMAL) }

    suspend fun draftRadioPitch(
        track: String,
        outlet: String,
        recipientEmail: String,
        notes: String
    ): String {
        val prompt = """
            Draft a crisp, professional South African radio & curator pitch email body (120 words max) from DJ Nastor / Lukulu Recordings.
            Track: $track
            Station/Show: $outlet
            Recipient: $recipientEmail
            Context/Notes: ${notes.ifBlank { "AfroTech / Afro House release, clean WAV & 30s radio drop attached" }}
            Include a clear call to action for playlist spin consideration and Symphonic DSP metadata readiness. Output body text only.
        """.trimIndent()
        return runWithFallback(primaryTextModel, fallbackTextModel) { model ->
            collectTextStreamOrUnary(model, prompt).trim()
        }
    }

    suspend fun draftSocialCopy(
        topic: String,
        platform: String,
        format: String,
        vars: String
    ): String {
        val prompt = """
            Write punchy, high-engagement $platform $format copy (under 80 words) for Lukulu Recordings (DJ Nastor, Durban/JHB).
            Topic: $topic
            Variables: $vars
            Include 1 strong hook, 1 CTA, and 4 relevant hashtags (#AfroTech #AfroHouse #LukuluRecordings). Plain text only.
        """.trimIndent()
        return runWithFallback(primaryTextModel, fallbackTextModel) { model ->
            collectTextStreamOrUnary(model, prompt).trim()
        }
    }

    suspend fun generateOpsBrief(statsSummary: String): String {
        val prompt = """
            Analyze these live Lukulu Recordings HQ operations metrics and output:
            1. 2-sentence Operational Health Summary
            2. Top 3 Immediate Priority Moves for today
            Metrics:
            $statsSummary
        """.trimIndent()
        return runWithFallback(primaryTextModel, fallbackTextModel) { model ->
            collectTextStreamOrUnary(model, prompt).trim()
        }
    }

    fun readableAiErrorMessage(e: Throwable): String {
        val cause = generateSequence(e) { it.cause }.drop(1).firstOrNull()
        val rawMsg = e.localizedMessage ?: e.message ?: "AI request failed."
        if (e is UnknownException && cause != null) {
            val causeDetail = cause.localizedMessage ?: cause.message ?: cause.javaClass.simpleName
            return "$causeDetail (${cause.javaClass.simpleName})"
        }
        return if (cause != null && rawMsg == "Something unexpected happened.") {
            "${cause.javaClass.simpleName}: ${cause.localizedMessage ?: cause.message}"
        } else {
            rawMsg
        }
    }

    private fun isNonTransientClientFailure(e: Throwable): Boolean {
        val combined = generateSequence(e) { it.cause }
            .mapNotNull { it.message }
            .joinToString(" ")
            .lowercase()
        return "app check" in combined || NON_TRANSIENT_HTTP_STATUS_REGEX.containsMatchIn(combined)
    }

    private fun isTransientAiFailure(e: Exception): Boolean {
        if (e is RequestTimeoutException || e is QuotaExceededException) {
            return true
        }
        if (isNonTransientClientFailure(e)) {
            return false
        }
        if (e is ServerException) {
            val message = e.message.orEmpty().lowercase()
            return TRANSIENT_HTTP_STATUS_REGEX.containsMatchIn(message) ||
                TRANSIENT_SERVER_ERROR_PHRASES.any { phrase -> phrase in message }
        }
        if (e is UnknownException) {
            val cause = e.cause
            Log.w(TAG, "UnknownException cause=${cause?.javaClass?.name}: ${cause?.message}", e)
            return cause is IOException ||
                cause?.javaClass?.name?.contains("ktor", ignoreCase = true) == true ||
                cause?.javaClass?.name?.contains("serial", ignoreCase = true) == true ||
                cause?.message?.contains("stream", ignoreCase = true) == true ||
                cause == null
        }
        return false
    }

    private suspend fun collectTextStreamOrUnary(model: GenerativeModel, prompt: String): String {
        return try {
            val buf = StringBuilder()
            model.generateContentStream(prompt).collect { chunk ->
                buf.append(chunk.text.orEmpty())
            }
            buf.toString()
        } catch (e: UnknownException) {
            if (isNonTransientClientFailure(e)) throw e
            Log.w(TAG, "Streaming failed with UnknownException; retrying unary generateContent", e)
            model.generateContent(prompt).text.orEmpty()
        }
    }

    private suspend fun collectContentStreamOrUnary(
        model: GenerativeModel,
        promptContent: com.google.firebase.ai.type.Content
    ): String {
        return try {
            val buf = StringBuilder()
            model.generateContentStream(promptContent).collect { chunk ->
                buf.append(chunk.text.orEmpty())
            }
            buf.toString()
        } catch (e: UnknownException) {
            if (isNonTransientClientFailure(e)) throw e
            Log.w(TAG, "Multimodal streaming failed with UnknownException; retrying unary generateContent", e)
            model.generateContent(promptContent).text.orEmpty()
        }
    }

    private suspend fun <T> runWithFallback(
        primary: GenerativeModel,
        fallback: GenerativeModel,
        block: suspend (GenerativeModel) -> T
    ): T {
        try {
            return withTimeout(PRIMARY_TIMEOUT_MS) { block(primary) }
        } catch (e: TimeoutCancellationException) {
            currentCoroutineContext().ensureActive()
            Log.w(TAG, "Primary model timed out after ${PRIMARY_TIMEOUT_MS}ms; falling back", e)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            if (!isTransientAiFailure(e)) {
                throw e
            }
            Log.w(TAG, "Primary model hit transient error; falling back", e)
        }
        return withTimeout(FALLBACK_TIMEOUT_MS) { block(fallback) }
    }

    suspend fun expandQueryAndMedia(
        query: String,
        scope: MatchScope,
        bitmap: Bitmap?
    ): QueryExpansionResult {
        val promptContent = content {
            if (bitmap != null) {
                image(bitmap)
            }
            text(
                "Scope: ${scope.label}. User search query: \"${query.ifBlank { "Analyze the attached cover artwork mood, tempo, and sync fit" }}\". " +
                    "Extract a 1-sentence intent summary and 10 high-signal keywords (genre, mood, BPM cues, PRO orgs, brand sync terms, or CRM status) to match Lukulu HQ records."
            )
        }

        val jsonText = runWithFallback(primaryQueryModel, fallbackQueryModel) { model ->
            collectContentStreamOrUnary(model, promptContent)
        }
        if (jsonText.isBlank()) error("Empty response while analyzing query")

        val obj = JSONObject(jsonText)
        val summary = obj.optString("intentSummary", query)
        val arr = obj.optJSONArray("expandedKeywords")
        val terms = buildList {
            if (arr != null) {
                for (i in 0 until arr.length()) {
                    val v = arr.optString(i).trim()
                    if (v.isNotEmpty()) add(v)
                }
            }
        }
        return QueryExpansionResult(summary, terms)
    }

    suspend fun rerankCandidates(
        query: String,
        intentSummary: String,
        candidates: List<Pair<SemanticIndexEntity, Float>>
    ): List<RerankedMatchOutput> {
        if (candidates.isEmpty()) return emptyList()
        val candidateLines = candidates.joinToString("\n") { (item, cosine) ->
            "key=${item.key} | type=${item.entityType} | cosine=${(cosine * 100).toInt()}% | title=${item.displayTitle} | detail=${item.subtitle} | text=${item.searchableText.take(180)}"
        }
        val prompt = """
            User query: "$query"
            Interpreted intent: "$intentSummary"
            Rank and return the top 8 most relevant items from the candidates below using their exact `key`.
            Calibrate `similarityPct` (10-99) based on semantic fit, genre/mood alignment, sync brief relevance, or task/CRM urgency.

            CANDIDATES:
            $candidateLines
        """.trimIndent()

        val jsonText = runWithFallback(primaryRerankModel, fallbackRerankModel) { model ->
            collectTextStreamOrUnary(model, prompt)
        }
        if (jsonText.isBlank()) error("Empty response while ranking matches")

        val obj = JSONObject(jsonText)
        val arr = obj.optJSONArray("matches") ?: return emptyList()
        return buildList {
            for (i in 0 until arr.length()) {
                val item = arr.optJSONObject(i) ?: continue
                val key = item.optString("key")
                if (key.isNotBlank()) {
                    add(
                        RerankedMatchOutput(
                            key = key,
                            similarityPct = item.optInt("similarityPct", 70).coerceIn(1, 100),
                            reason = item.optString("reason", "Semantic & metadata match")
                        )
                    )
                }
            }
        }
    }

    fun streamDeepResearch(topic: String, category: String): Flow<ResearchProgressEvent> = flow {
        emit(
            ResearchProgressEvent(
                stage = "Planning queries & activating web grounding...",
                partialMarkdown = "",
                citations = emptyList(),
                searchQueries = emptyList(),
                completed = false
            )
        )

        val prompt = """
            Conduct autonomous, thorough web research for Lukulu Recordings / Phushi Plan Music (South Africa) on:
            Category: $category
            Research Brief: $topic

            Structure the output cleanly with:
            1. Executive Summary (3 crisp takeaways)
            2. Radio Station Music Compilers, Shows & Submission Mail (explicitly list station name, compiler/producer or music desk, submission schedule/days, and verified submission email addresses or portal URLs)
            3. Daily Playlist Curators, DJs & Pitch Schedules (name, platform, daily/weekly curation cadence, genres, and verified contact email or social handle)
            4. Verified Facts, Rules, or Brand Leads (bulleted with specifics)
            5. Actionable Next Steps & Mail Drafts for Lukulu HQ (concrete items DJ Nastor can execute this week)
            Never invent or guess email addresses; only include emails verified in official live web sources.
        """.trimIndent()

        val finalBuffer = StringBuilder()
        val citationMap = LinkedHashMap<String, ResearchCitation>()
        val queriesSet = LinkedHashSet<String>()

        runWithFallback(primaryResearchModel, fallbackResearchModel) { model ->
            finalBuffer.clear()
            citationMap.clear()
            queriesSet.clear()
            model.generateContentStream(prompt).collect { chunk ->
                val delta = chunk.text
                if (!delta.isNullOrEmpty()) {
                    finalBuffer.append(delta)
                }
                val grounding = chunk.candidates.firstOrNull()?.groundingMetadata
                grounding?.webSearchQueries?.forEach { q ->
                    if (q.isNotBlank()) queriesSet.add(q)
                }
                grounding?.groundingChunks?.forEach { gc ->
                    val web = gc.web
                    if (web != null && !web.uri.isNullOrBlank()) {
                        val uri = web.uri.orEmpty()
                        citationMap[uri] = ResearchCitation(
                            title = web.title?.takeIf { it.isNotBlank() } ?: web.domain.orEmpty().ifBlank { "Web Source" },
                            uri = uri,
                            domain = web.domain.orEmpty()
                        )
                    }
                }
                if (finalBuffer.isNotEmpty() || queriesSet.isNotEmpty()) {
                    val stageLabel = when {
                        finalBuffer.isNotEmpty() && citationMap.isNotEmpty() ->
                            "Synthesizing brief (${citationMap.size} sources cited)..."
                        finalBuffer.isNotEmpty() ->
                            "Streaming research findings..."
                        else ->
                            "Scanning live web sources (${queriesSet.size} queries)..."
                    }
                    emit(
                        ResearchProgressEvent(
                            stage = stageLabel,
                            partialMarkdown = finalBuffer.toString(),
                            citations = citationMap.values.toList(),
                            searchQueries = queriesSet.toList(),
                            completed = false
                        )
                    )
                }
            }
        }

        val finalText = finalBuffer.toString()
        if (finalText.isBlank()) {
            error("Deep research returned an empty response.")
        }
        emit(
            ResearchProgressEvent(
                stage = "Completed (${citationMap.size} citations)",
                partialMarkdown = finalText,
                citations = citationMap.values.toList(),
                searchQueries = queriesSet.toList(),
                completed = true
            )
        )
    }

    suspend fun evaluateDecisionBatch(
        batchType: DecisionBatchType,
        items: List<DecisionInputItem>
    ): List<DecisionOutputItem> {
        if (items.isEmpty()) return emptyList()
        val rubric = when (batchType) {
            DecisionBatchType.RELEASE_READINESS ->
                "Grade music release readiness 0-100: +30 valid ISRC, +20 valid UPC, +20 genre & releaseDate, +15 splits totaling 100%, +15 SAMRO/CAPASSO/SAMPRA registrations present. BLOCKED < 50, REVIEW 50..79, PASS >= 80."
            DecisionBatchType.INVITE_CRM ->
                "Grade CRM follow-up priority 0-100 (higher = higher conversion value / action priority, or score 80+ for high-value active leads ready to close, 50-79 for 4-day DUE nudges needing DM, <50 for Declined/low-priority). Provide exact DM follow-up action."
            DecisionBatchType.BACKLOG_URGENCY ->
                "Score operational urgency 0-100 (higher = more urgent to execute immediately). Factor expired links (e.g., Hollard WeTransfer), revenue/royalty unlocks (Content Connect, Digital Retro mastering), and PRO deadlines. Verdict PASS=ready/low friction, REVIEW=schedule soon, BLOCKED=critical blocker."
        }
        val itemsBlock = items.joinToString("\n") { "targetId=${it.id} | title=${it.title} | details=${it.summary}" }
        val prompt = """
            Evaluate every item using this calibrated rubric:
            $rubric

            Return a JSON object with `results` covering each `targetId` below:
            $itemsBlock
        """.trimIndent()

        val jsonText = runWithFallback(primaryDecisionModel, fallbackDecisionModel) { model ->
            collectTextStreamOrUnary(model, prompt)
        }
        if (jsonText.isBlank()) error("Decision engine returned an empty response.")

        val obj = JSONObject(jsonText)
        val arr = obj.optJSONArray("results") ?: return emptyList()
        return buildList {
            for (i in 0 until arr.length()) {
                val item = arr.optJSONObject(i) ?: continue
                val id = item.optString("targetId")
                if (id.isNotBlank()) {
                    add(
                        DecisionOutputItem(
                            targetId = id,
                            score = item.optInt("score", 50).coerceIn(0, 100),
                            verdict = item.optString("verdict", "REVIEW"),
                            rationale = item.optString("rationale", ""),
                            recommendedAction = item.optString("recommendedAction", "Review item")
                        )
                    )
                }
            }
        }
    }

    suspend fun extractDatabaseRecordsFromResearch(
        topic: String,
        category: String,
        reportMarkdown: String,
        trackTitles: List<String>
    ): ResearchDatabaseExtractionResult {
        val tracksBlock = trackTitles.take(15).joinToString(", ").ifBlank { "Aba'Belive, LOST in a dream, Amalangabi, Find A Way, Trooth" }
        val prompt = """
            Extract structured CRM, Radio Compiler, Daily Curator Schedule, Verified Email, Brand Lead, and Follow-Up Mail Task records from the research report below for Lukulu Recordings / Phushi Plan Music.
            STRICT GROUNDING RULES:
            - Only extract email addresses that explicitly appear in the research report text. Leave `email` empty ("") if no verified email appears in the text—never fabricate or guess emails.
            - Suggest a matching track from Lukulu's catalog [$tracksBlock] for each radio compiler.
            - Limit followUpTasks to the top 4 highest-impact outreach or registration tasks.

            Topic: $topic
            Category: $category

            RESEARCH REPORT:
            ${reportMarkdown.take(10000)}
        """.trimIndent()

        val jsonText = runWithFallback(primaryExtractModel, fallbackExtractModel) { model ->
            collectTextStreamOrUnary(model, prompt)
        }
        if (jsonText.isBlank()) return ResearchDatabaseExtractionResult()

        val obj = JSONObject(jsonText)

        val compilersArr = obj.optJSONArray("radioCompilers")
        val compilers = buildList {
            if (compilersArr != null) {
                for (i in 0 until compilersArr.length()) {
                    val item = compilersArr.optJSONObject(i) ?: continue
                    val station = item.optString("station").trim()
                    if (station.isNotBlank()) {
                        add(
                            RadioCompilerLead(
                                station = station,
                                compilerOrShow = item.optString("compilerOrShow").trim(),
                                email = item.optString("email").trim(),
                                trackSuggestion = item.optString("trackSuggestion").trim(),
                                followUpNotes = item.optString("followUpNotes").trim()
                            )
                        )
                    }
                }
            }
        }

        val curatorsArr = obj.optJSONArray("dailyCurators")
        val curators = buildList {
            if (curatorsArr != null) {
                for (i in 0 until curatorsArr.length()) {
                    val item = curatorsArr.optJSONObject(i) ?: continue
                    val name = item.optString("name").trim()
                    if (name.isNotBlank()) {
                        add(
                            DailyCuratorLead(
                                name = name,
                                platform = item.optString("platform").trim().ifBlank { "Playlist" },
                                scheduleSlot = item.optString("scheduleSlot").trim(),
                                emailOrHandle = item.optString("emailOrHandle").trim(),
                                source = item.optString("source").trim(),
                                notes = item.optString("notes").trim()
                            )
                        )
                    }
                }
            }
        }

        val emailsArr = obj.optJSONArray("verifiedEmails")
        val emails = buildList {
            if (emailsArr != null) {
                for (i in 0 until emailsArr.length()) {
                    val item = emailsArr.optJSONObject(i) ?: continue
                    val addr = item.optString("email").trim()
                    if (addr.contains("@")) {
                        add(
                            VerifiedEmailLead(
                                email = addr,
                                ownerName = item.optString("ownerName").trim(),
                                organization = item.optString("organization").trim(),
                                role = item.optString("role").trim()
                            )
                        )
                    }
                }
            }
        }

        val brandsArr = obj.optJSONArray("brandLeads")
        val brands = buildList {
            if (brandsArr != null) {
                for (i in 0 until brandsArr.length()) {
                    val item = brandsArr.optJSONObject(i) ?: continue
                    val brand = item.optString("brand").trim()
                    if (brand.isNotBlank()) {
                        add(
                            ResearchBrandLead(
                                brand = brand,
                                contactInfo = item.optString("contactInfo").trim(),
                                description = item.optString("description").trim(),
                                actionNote = item.optString("actionNote").trim()
                            )
                        )
                    }
                }
            }
        }

        val tasksArr = obj.optJSONArray("followUpTasks")
        val tasks = buildList {
            if (tasksArr != null) {
                for (i in 0 until tasksArr.length()) {
                    val item = tasksArr.optJSONObject(i) ?: continue
                    val title = item.optString("title").trim()
                    if (title.isNotBlank()) {
                        add(
                            ResearchActionTask(
                                title = title,
                                organization = item.optString("organization").trim(),
                                notes = item.optString("notes").trim()
                            )
                        )
                    }
                }
            }
        }

        return ResearchDatabaseExtractionResult(
            radioCompilers = compilers,
            dailyCurators = curators,
            verifiedEmails = emails,
            brandLeads = brands,
            followUpTasks = tasks
        )
    }
}
