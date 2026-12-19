package com.example.data

import kotlinx.serialization.Serializable

@Serializable
data class WriterSplit(
    val name: String,
    val role: String = "Composer / Producer",
    val percentage: Int = 100
)

@Serializable
data class BackupEntry(
    val id: String,
    val kind: String,
    val title: String = "",
    val artist: String = "",
    val isrc: String = "",
    val date: String = "",
    val genre: String = "",
    val upc: String = "",
    val stage: String = "Planning",
    val splits: List<WriterSplit> = emptyList(),
    val registrations: Map<String, String> = emptyMap(),
    val status: String = "Open",
    val owner: String = "DJ Nastor",
    val source: String = "",
    val notes: String = "",
    val trackId: String = "",
    val generated: Boolean = false,
    val autoCreate: Boolean = true
)

data class DigitalRetroSingle(
    val name: String,
    val role: String,
    val mixed: Boolean,
    val mastered: Boolean,
    val note: String = ""
)

data class LabelRecommendation(
    val number: String,
    val title: String,
    val description: String
)

data class LabelContact(
    val name: String,
    val role: String,
    val detail: String,
    val category: String
)

data class EcosystemNode(
    val id: String,
    val tier: String,
    val title: String,
    val subtitle: String,
    val role: String,
    val signals: List<String>,
    val anchors: String
)

data class CorroboratedRelease(
    val id: String,
    val title: String,
    val year: String,
    val bpmKey: String,
    val isrc: String,
    val distributor: String,
    val details: String
)

object IsrcValidator {
    val REGEX = Regex("^[A-Z]{2}[A-Z0-9]{3}\\d{7}$")
    fun normalize(raw: String): String = raw.trim().uppercase()
    fun isValidFormat(raw: String): Boolean {
        val clean = normalize(raw)
        return clean.isBlank() || REGEX.matches(clean)
    }
}

object ActiveUrls {
    const val DRIVE_WORKSPACE = "https://drive.google.com/drive/folders/16LVFypCvQ8MzEhLheVG7CZD805pCFZ8M"
    const val GITHUB_REPO = "https://github.com/DjNastor/Lukulu-office"
    const val GITHUB_ISSUE_10 = "https://github.com/DjNastor/Lukulu-office/issues/10"
    const val GITHUB_API_REPO = "https://api.github.com/repos/DjNastor/Lukulu-office"
    const val GITHUB_API_ISSUES = "https://api.github.com/repos/DjNastor/Lukulu-office/issues?state=all&per_page=8"
    const val LOVABLE_PROJECT = "https://lovable.dev/projects/834e651a-65b1-48bd-a853-3b05512790b0"
    const val SPOTIFY_ARTIST = "https://open.spotify.com/search/Dj%20Nastor%20Lukulu"
    const val LABELRADAR = "https://www.labelradar.com/labels/LukuluRecordings/profile"
    const val SYMPHONIC = "https://www.symphonic.com"
    const val SAMRO = "https://www.samro.org.za"
    const val CAPASSO = "https://www.capasso.co.za"
    const val SAMPRA = "https://www.sampra.org.za"
    const val METRICOOL = "https://app.metricool.com"
    const val AIRTABLE = "https://airtable.com"
    const val PARADISE_DIRECT = "https://www.paradise-worldwide.com"
    const val LAR_MAIN_WEB = "https://lar-main-self.vercel.app"
    const val LUKULU_WEB = "https://lukulu-recordings.vercel.app"
    const val GOOGLE_PLAY_CONSOLE = "https://play.google.com/console"
    const val YOUTUBE_STUDIO = "https://studio.youtube.com"
    const val GOOGLE_ACCOUNTS = "https://accounts.google.com"
    const val PUSH_PLAY_MUSIC = "https://play.google.com/store/apps"
    const val GOOGLE_SIGNIN_PUSHPLAY = "https://accounts.google.com/AccountChooser?Email=googlepushplaymusic%40gmail.com"
    const val GOOGLE_SIGNIN_PHUSHIPLAN = "https://accounts.google.com/AccountChooser?Email=phushiplan%40gmail.com"
    const val PROMOLY = "https://promoly.com"
    const val RISA = "https://www.risa.org.za"
    const val META_BUSINESS_SUITE = "https://business.facebook.com"
    const val SPOTIFY_FOR_ARTISTS = "https://artists.spotify.com"
    const val APPLE_MUSIC_FOR_ARTISTS = "https://artists.apple.com"
    const val FACEBOOK = "https://www.facebook.com"
    const val INSTAGRAM = "https://www.instagram.com"
    const val TIKTOK = "https://www.tiktok.com"
    const val YOUTUBE = "https://www.youtube.com"
    const val STRIPE_DASHBOARD = "https://dashboard.stripe.com"
}

object VaultConstants {
    const val CAT_DISTRIBUTION = "Music Distribution"
    const val CAT_RADIO_PROMO = "Radio & Music Promotion"
    const val CAT_RIGHTS_ROYALTIES = "Music Rights & Royalties"
    const val CAT_MARKETING_ADS = "Marketing & Advertising"
    const val CAT_STREAMING_ARTISTS = "Streaming & Artist Profiles"
    const val CAT_SOCIAL_MEDIA = "Social Media"
    const val CAT_OTHER_SERVICES = "Other Services"

    val predefinedCategoryNames = listOf(
        CAT_DISTRIBUTION,
        CAT_RADIO_PROMO,
        CAT_RIGHTS_ROYALTIES,
        CAT_MARKETING_ADS,
        CAT_STREAMING_ARTISTS,
        CAT_SOCIAL_MEDIA,
        CAT_OTHER_SERVICES
    )

    val roles = listOf("Admin", "Operator", "Viewer")
}

@Serializable
data class VaultBackupEntry(
    val id: String,
    val platformName: String,
    val websiteUrl: String,
    val categoryName: String,
    val accountLabel: String = "Primary Account",
    val username: String = "",
    val email: String = "",
    val passwordPlainForWrappedEnvelope: String = "",
    val mfaEnabled: Boolean = false,
    val description: String = "",
    val notes: String = "",
    val accountRef: String = "",
    val isFavorite: Boolean = false,
    val lastAccessedIso: String = "",
    val passwordUpdatedIso: String = ""
)

@Serializable
data class VaultBackupPayload(
    val exportedIso: String,
    val includeCredentials: Boolean,
    val categories: List<String> = emptyList(),
    val platforms: List<VaultBackupEntry> = emptyList()
)

object LabelReferenceData {
    const val PRIMARY_PORTAL_EMAIL = "googlepushplaymusic@gmail.com"
    const val PHUSHI_PLAN_EMAIL = "phushiplan@gmail.com"
    val linkedPortalAccounts = listOf(
        "googlepushplaymusic@gmail.com",
        "phushiplan@gmail.com",
        "lukulurecordings@gmail.com",
        "nastor@expand.co.za"
    )
    val organizations = listOf("SAMRO Work", "CAPASSO", "SAMPRA", "Sheer / Downtown")

    val todayChecklistLabels = listOf(
        "Share hub with lukulurecordings@gmail.com + nastor@expand.co.za as Editor",
        "Re-upload Hollard 84 MP3s (expired WeTransfer) to 10 - Expand",
        "Master 3 completed mixes: Find A Way, Ngyamthanda, Amandla",
        "Generate ISRCs for 13 tracks (currently TBC)",
        "Invoice R0.01 royalties to sakhile@contentca.co.za"
    )

    val digitalRetroSingles = listOf(
        DigitalRetroSingle("Find A Way", "Lead Single", mixed = true, mastered = false, note = "Ready to master"),
        DigitalRetroSingle("Amandla", "Club single", mixed = true, mastered = false, note = ""),
        DigitalRetroSingle("Ngyamthanda", "AfroTech single", mixed = true, mastered = false, note = "Mix approved"),
        DigitalRetroSingle("Because I Love You", "Romantic angle", mixed = false, mastered = false, note = "Mix pending")
    )

    val recommendations = listOf(
        LabelRecommendation(
            "01",
            "Finish Digital Retro mastering → Symphonic upload → global DSPs",
            "Master 3 mixes → upload to Symphonic → Spotify, Apple, Traxsource = worldwide reach. Unlocks ISRC royalties."
        ),
        LabelRecommendation(
            "02",
            "Fix royalty pipeline → Invoice Content Connect → unlock MTN Zambia/Uganda/Telkom revenue",
            "Bundle R0.01 + TBD invoices to exceed R1000 threshold. Email sakhile@contentca.co.za with template."
        ),
        LabelRecommendation(
            "03",
            "Systemize Expand delivery → Create permanent Drive link (not WeTransfer)",
            "Re-upload Hollard 84 MP3s to 10 - Expand folder. Permanent link for client warren@expand.co.za. Retain + upsell."
        )
    )

    val royaltyInvoiceTemplate = """To: sakhile@contentca.co.za
Subject: Invoice - MTN Zambia Royalties R0.01 (Mar-Aug 2025)

Hi Sakhile,

Please find bundled royalty invoice for MTN Zambia R0.01 + MTN Uganda TBD + Telkom/Vodacom CRBT.
Total below R1000 threshold - requesting bundle payout.
Tracks: Digital Retro rollout attached.
Bank: Lukulu Recordings

Thanks,
Dj Nastor"""

    val contacts = listOf(
        LabelContact("DJ Nastor (Phushi Plan)", "Founder / Producer / A&R", "phushiplan@gmail.com • +27 73 093 3554 • Durban / JHB", "Owner"),
        LabelContact("Push Play Music (Google Hub)", "Primary Google & Linked Portals Login", "googlepushplaymusic@gmail.com • Play / YouTube / Drive / OAuth Portals", "Google Login"),
        LabelContact("Lukulu Recordings Desk", "Label Operations & Master Hub", "lukulurecordings@gmail.com • 11 Martha's Vineyard, 75 Paul Smit St, Boksburg", "Label"),
        LabelContact("Warren (Expand)", "Brand Jingles Client", "warren@expand.co.za • nastor@expand.co.za • 10 - Expand folder", "Brand"),
        LabelContact("Sakhile (Content Connect)", "Aggregator / CRBT Royalties", "sakhile@contentca.co.za • R1000 payout threshold", "Royalties"),
        LabelContact("Symphonic Distribution", "Global DSP Delivery", "Spotify, Apple Music, Beatport, Traxsource", "Distribution"),
        LabelContact("LabelRadar Intake", "Demo Submission Portal", "labelradar.com/labels/LukuluRecordings • MP3/WAV", "A&R")
    )

    val ecosystemNodes = listOf(
        EcosystemNode(
            id = "lukulu-office",
            tier = "Tier 1 • Confirmed Private Core",
            title = "DjNastor/Lukulu-office • Full Automation HQ",
            subtitle = "Repository ID: 1437394269 • Owner ID: 31492366",
            role = "Private automation headquarters governing catalog metadata, PRO rights review scheduling, student CRM, Stripe invoice workflows, and curated catalog fallbacks.",
            signals = listOf(
                "1,336 catalog tracks & 4,016 automation tasks managed in shared JSON backup schema.",
                "Automated rights review scheduler across SAMRO Work, CAPASSO, SAMPRA, and Sheer / Downtown.",
                "Unified 14-folder Drive consolidation & Digital Retro 2026 rollout tracker."
            ),
            anchors = "+27 73 093 3554 • lukulurecordings@gmail.com • phushiplan@gmail.com"
        ),
        EcosystemNode(
            id = "lar-main",
            tier = "Tier 2 • Live Web Property",
            title = "lar-main-self.vercel.app",
            subtitle = "Lukulu Academy & Recordings",
            role = "Remote courses, Reason 14 certification, student login, Stripe checkout, and moderated /news discovery.",
            signals = listOf(
                "Automated Google discovery candidate ingestion with mandatory human review gate.",
                "Negative-keyword shields excluding non-music Lukulu homonyms."
            ),
            anchors = "Stripe webhooks (whsec_) • Student portal"
        ),
        EcosystemNode(
            id = "lukulu-vercel",
            tier = "Tier 2 • Live Web Property",
            title = "lukulu-recordings.vercel.app",
            subtitle = "Primary Label & A&R Hub",
            role = "2026 catalog feed, curated fallback (16 Jul 2026), Beatport Greenroom & Traxsource showcase.",
            signals = listOf(
                "Catalog feed normalized with ISRC, BPM, key, and Symphonic release dates.",
                "Routes electronic demo intake toward LabelRadar."
            ),
            anchors = "Afro House / AfroTech / Gqom • Durban & Johannesburg"
        ),
        EcosystemNode(
            id = "commerce-dist",
            tier = "Tier 3 • Commerce & Distribution",
            title = "Stripe + Symphonic + Content Connect",
            subtitle = "Payouts, Invoices & Global DSPs",
            role = "Hosted invoice payments, global DSP catalog delivery (Beatport/Traxsource/Spotify), and telecom CRBT/MTN royalty aggregation.",
            signals = listOf(
                "Digital Retro 3000x3000 Cover.jpg approved for Symphonic upload.",
                "Content Connect bundled payout strategy to clear R1000 threshold."
            ),
            anchors = "sakhile@contentca.co.za • nastor@expand.co.za"
        )
    )

    val corroboratedReleases = listOf(
        CorroboratedRelease("trooth", "Trooth", "2026", "118 BPM • E♭m", "QZTV326... / GBWUL2651894", "Symphonic / Beatport", "Afro House / AfroTech single anchoring 2026 rollout."),
        CorroboratedRelease("gqom", "Gqom Files (Mahhala / eDurban / GQ150)", "2026", "126-150 BPM", "QZTV32648438+", "Symphonic", "Da Cord, Dj Nastor, Dj Mngadi • 18-track Gqom release block (UPC 881453806605)."),
        CorroboratedRelease("retro", "Digital Retro", "2026", "AfroTech LP", "13 ISRCs TBC", "Symphonic (Pending)", "10-track rollout • 3/10 mixed (Find A Way, Amandla, Ngyamthanda) • Cover.jpg 4MB ready."),
        CorroboratedRelease("descendants", "Descendants / uMoya / 26 Centuries", "2026", "Afro Melodic / Afro House", "QZTV32662078+", "Symphonic", "Dj Nastor solo & collaborative 2026 catalog cluster.")
    )
}

@Serializable
data class ResearchCitation(
    val title: String,
    val uri: String,
    val domain: String = ""
)

enum class IntelligenceMode(val title: String) {
    MATCH("Smart Match"),
    RESEARCH("Deep Research"),
    DECIDE("Score & Decide")
}

enum class MatchScope(val label: String) {
    ALL("All HQ"),
    TRACKS("Tracks"),
    DEALS("Sync & Deals"),
    CRM_TASKS("CRM & Tasks")
}

enum class ResearchPreset(
    val title: String,
    val category: String,
    val prompt: String
) {
    PRO_RULES(
        title = "SA PRO & Royalty Rules",
        category = "PRO Rules",
        prompt = "Research current SAMRO, CAPASSO, and SAMPRA registration requirements, split sheet rules, and South African CRBT / telecom royalty payout timelines for independent record labels in 2026."
    ),
    CURATORS_RADIO(
        title = "Compilers, Curators & Mail",
        category = "Curators & Radio",
        prompt = "Identify active South African & international Afro House, AfroTech, Amapiano, and Gqom radio station music compilers, show producers, daily playlist curators, and verified submission email addresses (mail) for Lukulu Recordings & Phushi Plan Music releases (including Metro FM, Gagasi FM, 5FM, Ukhozi FM, Kaya 959, YFM)."
    ),
    BRAND_SPONSORS(
        title = "Hollard, FNB & SPAR",
        category = "Brand Deals",
        prompt = "Investigate 2026 South African brand campaign music licensing opportunities, agency procurement contacts, and sonic branding trends for Hollard, FNB, SPAR, and Hollywoodbets."
    )
}

enum class DecisionBatchType(
    val title: String,
    val subtitle: String
) {
    RELEASE_READINESS(
        title = "Release & PRO Readiness",
        subtitle = "Grade catalog releases for ISRC, UPC, 100% splits, and SAMRO/CAPASSO/SAMPRA evidence"
    ),
    INVITE_CRM(
        title = "Invite CRM Priority",
        subtitle = "Score Fan & DJ invites, detect 4-day overdue nudges, and assign DM urgency"
    ),
    BACKLOG_URGENCY(
        title = "Backlog Task Urgency",
        subtitle = "Audit open HQ actions by deadline risk, brand blockers, and royalty impact"
    )
}

data class SmartMatchCandidate(
    val key: String,
    val entityType: String,
    val entityId: String,
    val title: String,
    val subtitle: String,
    val similarityPct: Int,
    val reason: String,
    val badges: List<String> = emptyList()
)

