package com.example.cloud

import com.example.ai.LukuluAiService
import com.example.ai.VerifiedEmailLead
import com.example.data.BrandDealEntity
import com.example.data.InviteEntity
import com.example.data.LukuluRepository
import com.example.data.RadioPitchEntity
import com.example.data.ResearchReportEntity
import kotlinx.coroutines.CancellationException
import java.time.LocalDate
import java.util.UUID

data class ResearchSyncSummary(
    val reportId: String,
    val compilersUpserted: Int,
    val curatorsScheduled: Int,
    val verifiedEmailsCount: Int,
    val brandDealsUpdated: Int,
    val tasksQueued: Int,
    val firestoreSyncedCount: Int,
    val firestoreErrors: Int,
    val headline: String
)

/**
 * Automated Firestore & Room synchronization module that extracts radio station compiler contacts,
 * daily curator schedules, verified email addresses, brand deals, and mail tasks from Deep Research outputs.
 */
class ResearchFirestoreSyncModule(
    private val aiService: LukuluAiService,
    private val repository: LukuluRepository,
    private val cloudRepository: FirestoreSyncRepository
) {
    private val emailRegex = Regex("^[A-Za-z0-9._%+\\-]+@[A-Za-z0-9.\\-]+\\.[A-Za-z]{2,}$")
    private val inlineEmailFinder = Regex("[A-Za-z0-9._%+\\-]+@[A-Za-z0-9.\\-]+\\.[A-Za-z]{2,}")
    private val blockedEmailDomains = setOf(
        "example.com", "example.org", "example.net", "test.com", "placeholder.com", "domain.com", "email.com"
    )
    private val blockedLocalParts = setOf("example", "test", "yourname", "username", "name", "someone", "user")

    /**
     * Verifies an extracted email address against RFC syntax, placeholder filters, and grounded presence
     * in the deep research report output (never accepting fabricated placeholders).
     */
    fun verifyGroundedEmail(rawEmail: String, reportMarkdown: String): String {
        val clean = rawEmail.trim().trimEnd('.', ',', ';', ')', ']')
        if (clean.isBlank() || !emailRegex.matches(clean)) return ""
        val atIdx = clean.indexOf('@')
        val local = clean.substring(0, atIdx).lowercase()
        val domain = clean.substring(atIdx + 1).lowercase()
        if (domain in blockedEmailDomains || local in blockedLocalParts) return ""
        if (reportMarkdown.isNotBlank() && !reportMarkdown.contains(clean, ignoreCase = true)) {
            return ""
        }
        return clean
    }

    private fun extractFallbackGroundedEmails(reportMarkdown: String): List<String> {
        return inlineEmailFinder.findAll(reportMarkdown)
            .map { verifyGroundedEmail(it.value, reportMarkdown) }
            .filter { it.isNotBlank() }
            .distinctBy { it.lowercase() }
            .toList()
    }

    private fun deterministicSlug(prefix: String, key: String): String {
        val norm = key.lowercase()
            .replace(Regex("[^a-z0-9]+"), "-")
            .trim('-')
            .take(56)
            .ifBlank { UUID.randomUUID().toString().take(8) }
        return "$prefix-$norm"
    }

    suspend fun extractAndSync(report: ResearchReportEntity): ResearchSyncSummary {
        val tracks = repository.getTracksSnapshot()
        val trackTitles = (tracks.filter {
            it.title.contains("Aba", true) ||
                it.title.contains("LOST", true) ||
                it.title.contains("Amalangabi", true) ||
                it.title.contains("Find A Way", true) ||
                it.title.contains("Trooth", true) ||
                it.stage.equals("Scheduled", true) ||
                it.stage.equals("Released", true)
        }.take(10) + tracks.take(10))
            .map { it.title }
            .distinct()
            .take(15)

        val extracted = aiService.extractDatabaseRecordsFromResearch(
            topic = report.topic,
            category = report.category,
            reportMarkdown = report.summaryMarkdown,
            trackTitles = trackTitles
        )

        // Build verified email lookup grounded in the research markdown
        val verifiedEmailLeads = ArrayList<VerifiedEmailLead>()
        val seenEmails = HashSet<String>()
        extracted.verifiedEmails.forEach { lead ->
            val verified = verifyGroundedEmail(lead.email, report.summaryMarkdown)
            if (verified.isNotBlank() && seenEmails.add(verified.lowercase())) {
                verifiedEmailLeads.add(lead.copy(email = verified))
            }
        }
        extractFallbackGroundedEmails(report.summaryMarkdown).forEach { addr ->
            if (seenEmails.add(addr.lowercase())) {
                verifiedEmailLeads.add(
                    VerifiedEmailLead(
                        email = addr,
                        ownerName = "",
                        organization = "",
                        role = "Verified Contact"
                    )
                )
            }
        }

        val today = LocalDate.now()
        var compilersUpserted = 0
        var curatorsScheduled = 0
        var brandDealsUpdated = 0
        var tasksQueued = 0
        var firestoreSynced = 0
        var firestoreErrors = 0

        // 1. Radio Station Compiler Contacts -> Room radio_pitches + Firestore radioPitches
        val existingPitches = repository.getRadioPitchesSnapshot().toMutableList()
        extracted.radioCompilers.forEachIndexed { idx, compiler ->
            val stationName = compiler.station.trim()
            if (stationName.isBlank()) return@forEachIndexed

            val outletDisplay = listOf(stationName, compiler.compilerOrShow.trim())
                .filter { it.isNotBlank() }
                .joinToString(" — ")

            var verifiedEmail = verifyGroundedEmail(compiler.email, report.summaryMarkdown)
            if (verifiedEmail.isBlank()) {
                val matchedLead = verifiedEmailLeads.firstOrNull { lead ->
                    (lead.organization.isNotBlank() && stationName.contains(lead.organization, true)) ||
                        (lead.ownerName.isNotBlank() && compiler.compilerOrShow.contains(lead.ownerName, true)) ||
                        lead.email.contains(stationName.substringBefore(" ").lowercase(), ignoreCase = true)
                }
                if (matchedLead != null) {
                    verifiedEmail = matchedLead.email
                }
            }

            val suggestedTrack = compiler.trackSuggestion.ifBlank {
                trackTitles.firstOrNull() ?: "Aba'Belive"
            }

            val existing = existingPitches.firstOrNull { pitch ->
                pitch.outlet.contains(stationName, ignoreCase = true) ||
                    (verifiedEmail.isNotBlank() && pitch.recipientEmail.equals(verifiedEmail, ignoreCase = true))
            }

            val scheduleDate = today.plusDays((idx % 5 + 1).toLong()).toString()
            val enrichedNotes = listOfNotNull(
                compiler.followUpNotes.takeIf { it.isNotBlank() },
                if (verifiedEmail.isNotBlank()) "Verified Mail: $verifiedEmail" else null,
                "Research: ${report.category}"
            ).joinToString(" • ")

            val targetPitch = if (existing != null) {
                val updatedEmail = existing.recipientEmail.ifBlank { verifiedEmail }
                existing.copy(
                    outlet = if (existing.outlet.length < outletDisplay.length) outletDisplay else existing.outlet,
                    recipientEmail = updatedEmail,
                    status = if (existing.status == "Draft" && updatedEmail.isNotBlank()) "Approved to send" else existing.status,
                    notes = if (existing.notes.contains(enrichedNotes.take(24), ignoreCase = true)) {
                        existing.notes
                    } else {
                        listOf(existing.notes, enrichedNotes).filter { it.isNotBlank() }.joinToString(" | ").take(480)
                    }
                )
            } else {
                RadioPitchEntity(
                    id = deterministicSlug("res-rp", stationName),
                    track = suggestedTrack,
                    outlet = outletDisplay,
                    recipientEmail = verifiedEmail,
                    status = if (verifiedEmail.isNotBlank()) "Approved to send" else "Draft",
                    followUpDate = scheduleDate,
                    notes = enrichedNotes.take(480)
                )
            }

            repository.upsertRadioPitch(targetPitch)
            val idxExisting = existingPitches.indexOfFirst { it.id == targetPitch.id }
            if (idxExisting >= 0) existingPitches[idxExisting] = targetPitch else existingPitches.add(targetPitch)
            compilersUpserted++

            cloudRepository.upsertRadioPitch(targetPitch)
                .onSuccess { firestoreSynced++ }
                .onFailure { firestoreErrors++ }
        }

        // 2. Daily Curator Schedules -> Room invites + Firestore invites
        val existingInvites = repository.getInvitesSnapshot().toMutableList()
        extracted.dailyCurators.forEachIndexed { idx, curator ->
            val cleanName = curator.name.trim()
            if (cleanName.isBlank()) return@forEachIndexed

            var contactVal = verifyGroundedEmail(curator.emailOrHandle, report.summaryMarkdown)
                .ifBlank { curator.emailOrHandle.trim() }

            if (!contactVal.contains("@")) {
                val matchedLead = verifiedEmailLeads.firstOrNull { lead ->
                    (lead.ownerName.isNotBlank() && cleanName.contains(lead.ownerName, true)) ||
                        (lead.organization.isNotBlank() && curator.source.contains(lead.organization, true))
                }
                if (matchedLead != null) {
                    contactVal = listOf(matchedLead.email, contactVal).filter { it.isNotBlank() }.joinToString(" / ")
                }
            }

            val scheduleDate = today.plusDays((idx % 7).toLong()).toString()
            val scheduleLabel = curator.scheduleSlot.ifBlank { "Daily Pitch Window ($scheduleDate)" }
            val sourceDisplay = listOf(
                curator.source.ifBlank { "Daily Curator" },
                scheduleLabel
            ).distinct().joinToString(" • ").take(190)

            val noteText = listOfNotNull(
                contactVal.takeIf { it.isNotBlank() }?.let { "Mail/Handle: $it" },
                "Schedule: $scheduleLabel",
                curator.notes.takeIf { it.isNotBlank() }
            ).joinToString(" • ").take(480)

            val existing = existingInvites.firstOrNull { inv ->
                inv.name.equals(cleanName, ignoreCase = true) ||
                    (contactVal.contains("@") && inv.notes.contains(contactVal.substringBefore(" "), ignoreCase = true))
            }

            val targetInvite = if (existing != null) {
                existing.copy(
                    platform = existing.platform.ifBlank { curator.platform },
                    source = if (existing.source.isBlank()) sourceDisplay else existing.source,
                    notes = if (existing.notes.contains(scheduleLabel, ignoreCase = true)) {
                        existing.notes
                    } else {
                        listOf(existing.notes, noteText).filter { it.isNotBlank() }.joinToString(" | ").take(480)
                    }
                )
            } else {
                InviteEntity(
                    id = deterministicSlug("res-cur", "${cleanName}_${curator.platform}"),
                    name = cleanName,
                    platform = curator.platform.ifBlank { "Playlist" },
                    dateInvited = scheduleDate,
                    source = sourceDisplay,
                    notes = noteText,
                    status = "Invited"
                )
            }

            repository.upsertInvite(targetInvite)
            val idxExisting = existingInvites.indexOfFirst { it.id == targetInvite.id }
            if (idxExisting >= 0) existingInvites[idxExisting] = targetInvite else existingInvites.add(targetInvite)
            curatorsScheduled++

            cloudRepository.upsertInvite(targetInvite)
                .onSuccess { firestoreSynced++ }
                .onFailure { firestoreErrors++ }
        }

        // 3. Brand Sponsor Leads -> Room brand_deals + Firestore brandDeals
        val existingDeals = repository.getBrandDealsSnapshot().toMutableList()
        extracted.brandLeads.forEach { lead ->
            val brandName = lead.brand.trim()
            if (brandName.isBlank()) return@forEach

            val existing = existingDeals.firstOrNull {
                it.brand.equals(brandName, ignoreCase = true) ||
                    it.brand.contains(brandName, ignoreCase = true) ||
                    brandName.contains(it.brand, ignoreCase = true)
            }

            val verifiedBrandEmail = verifyGroundedEmail(lead.contactInfo, report.summaryMarkdown)
            val contactDetail = verifiedBrandEmail.ifBlank { lead.contactInfo }
            val actionMerged = listOfNotNull(
                contactDetail.takeIf { it.isNotBlank() },
                lead.actionNote.takeIf { it.isNotBlank() }
            ).joinToString(" • ").take(230)

            val targetDeal = if (existing != null) {
                existing.copy(
                    actionNote = if (actionMerged.isNotBlank() && !existing.actionNote.contains(actionMerged.take(20), true)) {
                        listOf(existing.actionNote, actionMerged).filter { it.isNotBlank() }.joinToString(" | ").take(230)
                    } else existing.actionNote
                )
            } else {
                BrandDealEntity(
                    id = deterministicSlug("res-deal", brandName),
                    brand = brandName,
                    description = lead.description.ifBlank { "Research licensing lead" }.take(280),
                    status = "Brief received",
                    actionNote = actionMerged.ifBlank { "Send Lukulu sync reel & EPK" },
                    atRisk = false
                )
            }

            repository.upsertBrandDeal(targetDeal)
            val idxExisting = existingDeals.indexOfFirst { it.id == targetDeal.id }
            if (idxExisting >= 0) existingDeals[idxExisting] = targetDeal else existingDeals.add(targetDeal)
            brandDealsUpdated++

            cloudRepository.upsertBrandDeal(targetDeal)
                .onSuccess { firestoreSynced++ }
                .onFailure { firestoreErrors++ }
        }

        // 4. Follow-Up Mail & Submission Tasks -> Room tasks (deduplicated)
        val existingTaskTitles = repository.getAllTasksSnapshot()
            .map { it.title.trim().lowercase() }
            .toMutableSet()

        extracted.followUpTasks.take(4).forEachIndexed { idx, task ->
            val cleanTitle = task.title.trim()
            if (cleanTitle.isNotBlank() && existingTaskTitles.add(cleanTitle.lowercase())) {
                repository.addTask(
                    title = cleanTitle,
                    date = today.plusDays((idx + 1).toLong()).toString(),
                    owner = "DJ Nastor",
                    notes = task.notes.ifBlank { "Auto-populated from Deep Research (${report.category})" },
                    organization = task.organization.ifBlank { report.category }
                )
                tasksQueued++
            }
        }

        // Also ensure any remaining standalone verified emails get captured in a Radio Pitch or Mail Task if not yet used
        val usedEmails = (existingPitches.map { it.recipientEmail.lowercase() } +
            existingInvites.map { it.notes.lowercase() }).toSet()
        verifiedEmailLeads.filter { lead ->
            val lower = lead.email.lowercase()
            lower !in usedEmails && usedEmails.none { it.contains(lower) }
        }.take(4).forEach { lead ->
            val orgLabel = lead.organization.ifBlank { lead.ownerName.ifBlank { report.category } }
            val pitch = RadioPitchEntity(
                id = deterministicSlug("res-mail", "${orgLabel}_${lead.email}"),
                track = trackTitles.firstOrNull() ?: "Aba'Belive",
                outlet = listOf(orgLabel, lead.role).filter { it.isNotBlank() }.joinToString(" — "),
                recipientEmail = lead.email,
                status = "Approved to send",
                followUpDate = today.plusDays(1).toString(),
                notes = "Verified email extracted from Deep Research: ${lead.email} (${lead.ownerName})"
            )
            repository.upsertRadioPitch(pitch)
            compilersUpserted++
            cloudRepository.upsertRadioPitch(pitch)
                .onSuccess { firestoreSynced++ }
                .onFailure { firestoreErrors++ }
        }

        val summaryHeadline = buildString {
            append("Synced ")
            append("$compilersUpserted compilers")
            append(", $curatorsScheduled curator schedules")
            append(", ${verifiedEmailLeads.size} verified emails")
            if (brandDealsUpdated > 0) append(", $brandDealsUpdated brand leads")
            if (tasksQueued > 0) append(", $tasksQueued tasks")
            append(" • Cloud Firestore: $firestoreSynced synced")
            if (firestoreErrors > 0) append(" ($firestoreErrors pending auth/network)")
        }

        return ResearchSyncSummary(
            reportId = report.id,
            compilersUpserted = compilersUpserted,
            curatorsScheduled = curatorsScheduled,
            verifiedEmailsCount = verifiedEmailLeads.size,
            brandDealsUpdated = brandDealsUpdated,
            tasksQueued = tasksQueued,
            firestoreSyncedCount = firestoreSynced,
            firestoreErrors = firestoreErrors,
            headline = summaryHeadline
        )
    }
}
