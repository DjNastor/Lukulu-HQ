export type AppRoute =
  | 'Dashboard'
  | 'Intelligence'
  | 'Catalog'
  | 'Calendar'
  | 'Forms'
  | 'Analytics'
  | 'PlatformVault'
  | 'DjPromotion'
  | 'RadioPlug'
  | 'PlaylistIntelligence'
  | 'ApprovalsReports'
  | 'ReleasePlanner'
  | 'SocialDesk'
  | 'InviteFollowUp'
  | 'RoyaltiesDeals'
  | 'EcosystemHub'
  | 'GoogleWorkspace';

export interface RouteMeta {
  id: AppRoute;
  label: string;
  shortLabel: string;
  topLevel: boolean;
  contextHint: string;
  group: 'Core' | 'Analytics & Security' | 'Release & Promo' | 'Business & Hub';
}

export const APP_ROUTES: RouteMeta[] = [
  { id: 'Dashboard', label: 'Dashboard', shortLabel: 'Home', topLevel: true, contextHint: 'Overview', group: 'Core' },
  { id: 'Intelligence', label: 'Lukulu Intelligence', shortLabel: 'Intelligence', topLevel: false, contextHint: 'Intelligence', group: 'Core' },
  { id: 'Catalog', label: 'Catalog', shortLabel: 'Catalog', topLevel: true, contextHint: 'Catalog', group: 'Core' },
  { id: 'Calendar', label: 'Calendar & Tasks', shortLabel: 'Calendar', topLevel: true, contextHint: 'Schedule', group: 'Core' },
  { id: 'Forms', label: 'Forms & Rights Desk', shortLabel: 'Forms', topLevel: true, contextHint: 'Rights', group: 'Core' },
  { id: 'Analytics', label: 'Analytics Dashboard', shortLabel: 'Analytics', topLevel: false, contextHint: 'Analytics', group: 'Analytics & Security' },
  { id: 'PlatformVault', label: 'Platform Access Vault', shortLabel: 'Vault', topLevel: false, contextHint: 'Vault', group: 'Analytics & Security' },
  { id: 'ReleasePlanner', label: 'Release Planner', shortLabel: 'Releases', topLevel: false, contextHint: 'Release', group: 'Release & Promo' },
  { id: 'DjPromotion', label: 'DJ Promotion & Promoly', shortLabel: 'DJ Promo', topLevel: false, contextHint: 'Promo', group: 'Release & Promo' },
  { id: 'RadioPlug', label: 'Radio Plug Desk', shortLabel: 'Radio', topLevel: false, contextHint: 'Radio', group: 'Release & Promo' },
  { id: 'PlaylistIntelligence', label: 'Playlist Intelligence', shortLabel: 'Playlists', topLevel: false, contextHint: 'Playlists', group: 'Release & Promo' },
  { id: 'SocialDesk', label: 'Social Desk', shortLabel: 'Social', topLevel: false, contextHint: 'Social', group: 'Release & Promo' },
  { id: 'ApprovalsReports', label: 'Approvals & Reports', shortLabel: 'Approvals', topLevel: false, contextHint: 'Approvals', group: 'Business & Hub' },
  { id: 'InviteFollowUp', label: 'Invite Follow-Up CRM', shortLabel: 'Invites', topLevel: false, contextHint: 'CRM', group: 'Business & Hub' },
  { id: 'RoyaltiesDeals', label: 'Royalties & Deals', shortLabel: 'Royalties', topLevel: false, contextHint: 'Royalties', group: 'Business & Hub' },
  { id: 'GoogleWorkspace', label: 'Google Workspace (Drive · Cal · Gmail · Tasks · Contacts)', shortLabel: 'Google', topLevel: false, contextHint: 'Workspace', group: 'Business & Hub' },
  { id: 'EcosystemHub', label: 'Ecosystem Hub', shortLabel: 'Hub', topLevel: false, contextHint: 'Ecosystem', group: 'Business & Hub' },
];

export interface WriterSplit {
  name: string;
  role: string;
  percentage: number;
}

export interface BackupEntry {
  id: string;
  kind: string;
  title?: string;
  artist?: string;
  isrc?: string;
  date?: string;
  genre?: string;
  upc?: string;
  stage?: string;
  splits?: WriterSplit[];
  registrations?: Record<string, string>;
  status?: string;
  owner?: string;
  source?: string;
  notes?: string;
  trackId?: string;
  generated?: boolean;
  autoCreate?: boolean;
}

export interface TrackEntity {
  id: string;
  title: string;
  artist: string;
  isrc: string;
  releaseDate: string;
  genre: string;
  upc: string;
  stage: string;
  splitsJson: string;
  registrationsJson: string;
  notes: string;
}

export interface TaskEntity {
  id: string;
  title: string;
  date: string;
  status: string;
  owner: string;
  source: string;
  notes: string;
  trackId: string;
  organization: string;
  generated: boolean;
}

export interface InviteEntity {
  id: string;
  name: string;
  platform: string;
  dateInvited: string;
  source: string;
  notes: string;
  status: string;
}

export interface BrandDealEntity {
  id: string;
  brand: string;
  description: string;
  status: string;
  actionNote: string;
  atRisk: boolean;
}

export interface SocialPostEntity {
  id: string;
  publishDate: string;
  platform: string;
  format: string;
  topic: string;
  copyBlueprint: string;
  variablesSource: string;
  completed: boolean;
}

export interface RoyaltyStatementEntity {
  id: string;
  carrier: string;
  amountLabel: string;
  period: string;
  note: string;
  progressPct: number;
}

export interface WorkspaceProfileEntity {
  id: string;
  title: string;
  autoCreate: boolean;
  plannedRatePerDay: number;
  sprintStartDate: string;
  sprintEndDate: string;
  frequency: string;
  selectedOrgsCsv: string;
  checklistCsv: string;
  portalLoginEmail: string;
  vaultMasterHash: string;
  vaultAutoLockMinutes: number;
  vaultRole: string;
}

export interface ResearchCitation {
  title: string;
  uri: string;
  domain: string;
}

export interface ResearchReportEntity {
  id: string;
  topic: string;
  category: string;
  status: string;
  summaryMarkdown: string;
  citationsJson: string;
  queriesJson: string;
  createdAtEpochMs: number;
}

export interface DecisionAuditEntity {
  id: string;
  batchType: string;
  targetId: string;
  targetTitle: string;
  score: number;
  verdict: 'PASS' | 'REVIEW' | 'BLOCKED' | string;
  rationale: string;
  recommendedAction: string;
  applied: boolean;
  createdAtEpochMs: number;
}

export interface RadioPitchEntity {
  id: string;
  track: string;
  outlet: string;
  recipientEmail: string;
  status: string;
  followUpDate: string;
  notes: string;
  confirmationRef?: string;
  submittedAtIso?: string;
  evidenceUrl?: string;
  checklistJson?: string;
}

export interface ApprovalItemEntity {
  id: string;
  title: string;
  area: string;
  owner: string;
  dueDate: string;
  status: string;
}

export interface IntegrationConnectionEntity {
  id: string;
  name: string;
  category: string;
  summary: string;
  endpointUrl: string;
  actionType: string;
  targetHandle: string;
  status: string;
  latencyMs: number;
  lastCheckedIso: string;
  liveDetail: string;
  accountHint: string;
  sessionVerified: boolean;
}

export interface VaultCategoryEntity {
  id: string;
  name: string;
  description: string;
  iconKey: string;
  isCustom: boolean;
  sortOrder: number;
}

export interface VaultPlatformEntity {
  id: string;
  platformName: string;
  websiteUrl: string;
  categoryName: string;
  accountLabel: string;
  username: string;
  email: string;
  encryptedPassword: string;
  passwordFingerprint: string;
  passwordStrength: string;
  mfaEnabled: boolean;
  description: string;
  notes: string;
  accountRef: string;
  isFavorite: boolean;
  lastAccessedIso: string;
  passwordUpdatedIso: string;
  ownerUserId: string;
  createdIso: string;
}

export interface VaultAuditLogEntity {
  id: string;
  platformId: string;
  platformName: string;
  actionType: string;
  actorEmail: string;
  detail: string;
  timestampEpochMs: number;
}

export interface DigitalRetroSingle {
  name: string;
  role: string;
  mixed: boolean;
  mastered: boolean;
  note: string;
}

export interface LabelRecommendation {
  number: string;
  title: string;
  description: string;
}

export interface LabelContact {
  name: string;
  role: string;
  detail: string;
  category: string;
}

export interface EcosystemNode {
  id: string;
  tier: string;
  title: string;
  subtitle: string;
  role: string;
  signals: string[];
  anchors: string;
}

export interface CorroboratedRelease {
  id: string;
  title: string;
  year: string;
  bpmKey: string;
  isrc: string;
  distributor: string;
  details: string;
}

export interface SmartMatchCandidate {
  key: string;
  entityType: 'track' | 'deal' | 'invite' | 'task' | 'radio';
  entityId: string;
  title: string;
  subtitle: string;
  similarityPct: number;
  reason: string;
  badges: string[];
}

export type IntelligenceMode = 'MATCH' | 'RESEARCH' | 'DECIDE';
export type MatchScope = 'ALL' | 'TRACKS' | 'DEALS' | 'CRM_TASKS';
export type DecisionBatchType = 'RELEASE_READINESS' | 'INVITE_CRM' | 'BACKLOG_URGENCY';
export type VaultFilterMode = 'ALL' | 'FAVORITES' | 'RECENT' | 'WITH_LOGIN';

export const ISRC_REGEX = /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/;

export function normalizeIsrc(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidIsrcFormat(raw: string): boolean {
  const clean = normalizeIsrc(raw);
  return clean === '' || ISRC_REGEX.test(clean);
}

export const ActiveUrls = {
  DRIVE_WORKSPACE: 'https://drive.google.com/drive/folders/16LVFypCvQ8MzEhLheVG7CZD805pCFZ8M',
  GITHUB_REPO: 'https://github.com/DjNastor/Lukulu-office',
  GITHUB_ISSUE_10: 'https://github.com/DjNastor/Lukulu-office/issues/10',
  GITHUB_API_REPO: 'https://api.github.com/repos/DjNastor/Lukulu-office',
  GITHUB_API_ISSUES: 'https://api.github.com/repos/DjNastor/Lukulu-office/issues?state=all&per_page=8',
  LOVABLE_PROJECT: 'https://lovable.dev/projects/834e651a-65b1-48bd-a853-3b05512790b0',
  SPOTIFY_ARTIST: 'https://open.spotify.com/search/Dj%20Nastor%20Lukulu',
  LABELRADAR: 'https://www.labelradar.com/labels/LukuluRecordings/profile',
  SYMPHONIC: 'https://www.symphonic.com',
  SAMRO: 'https://www.samro.org.za',
  CAPASSO: 'https://www.capasso.co.za',
  SAMPRA: 'https://www.sampra.org.za',
  METRICOOL: 'https://app.metricool.com',
  AIRTABLE: 'https://airtable.com',
  PARADISE_DIRECT: 'https://www.paradise-worldwide.com',
  LAR_MAIN_WEB: 'https://lar-main-self.vercel.app',
  LUKULU_WEB: 'https://lukulu-recordings.vercel.app',
  GOOGLE_PLAY_CONSOLE: 'https://play.google.com/console',
  YOUTUBE_STUDIO: 'https://studio.youtube.com',
  GOOGLE_ACCOUNTS: 'https://accounts.google.com',
  PUSH_PLAY_MUSIC: 'https://play.google.com/store/apps',
  GOOGLE_SIGNIN_PUSHPLAY: 'https://accounts.google.com/AccountChooser?Email=googlepushplaymusic%40gmail.com',
  GOOGLE_SIGNIN_PHUSHIPLAN: 'https://accounts.google.com/AccountChooser?Email=phushiplan%40gmail.com',
  PROMOLY: 'https://promoly.com',
  RISA: 'https://www.risa.org.za',
  META_BUSINESS_SUITE: 'https://business.facebook.com',
  SPOTIFY_FOR_ARTISTS: 'https://artists.spotify.com',
  APPLE_MUSIC_FOR_ARTISTS: 'https://artists.apple.com',
  FACEBOOK: 'https://www.facebook.com',
  INSTAGRAM: 'https://www.instagram.com',
  TIKTOK: 'https://www.tiktok.com',
  YOUTUBE: 'https://www.youtube.com',
  WHATSAPP_CHANNEL: 'https://whatsapp.com/channel/0029VbECoXDJUM2i3Dz9Tu3D',
  STRIPE_DASHBOARD: 'https://dashboard.stripe.com',
} as const;

export const VaultConstants = {
  CAT_DISTRIBUTION: 'Music Distribution',
  CAT_RADIO_PROMO: 'Radio & Music Promotion',
  CAT_RIGHTS_ROYALTIES: 'Music Rights & Royalties',
  CAT_MARKETING_ADS: 'Marketing & Advertising',
  CAT_STREAMING_ARTISTS: 'Streaming & Artist Profiles',
  CAT_SOCIAL_MEDIA: 'Social Media',
  CAT_OTHER_SERVICES: 'Other Services',
  roles: ['Admin', 'Operator', 'Viewer'] as const,
};

export const LabelReferenceData = {
  PRIMARY_PORTAL_EMAIL: 'googlepushplaymusic@gmail.com',
  PHUSHI_PLAN_EMAIL: 'phushiplan@gmail.com',
  linkedPortalAccounts: [
    'googlepushplaymusic@gmail.com',
    'phushiplan@gmail.com',
    'lukulurecordings@gmail.com',
    'nastor@expand.co.za',
  ],
  organizations: ['SAMRO Work', 'CAPASSO', 'SAMPRA', 'Sheer / Downtown'],
  todayChecklistLabels: [
    'Share hub with lukulurecordings@gmail.com + nastor@expand.co.za as Editor',
    'Re-upload Hollard 84 MP3s (expired WeTransfer) to 10 - Expand',
    'Master 3 completed mixes: Find A Way, Ngyamthanda, Amandla',
    'Generate ISRCs for 13 tracks (currently TBC)',
    'Invoice R0.01 royalties to sakhile@contentca.co.za',
  ],
  digitalRetroSingles: [
    { name: 'Find A Way', role: 'Lead Single', mixed: true, mastered: false, note: 'Ready to master' },
    { name: 'Amandla', role: 'Club single', mixed: true, mastered: false, note: '' },
    { name: 'Ngyamthanda', role: 'AfroTech single', mixed: true, mastered: false, note: 'Mix approved' },
    { name: 'Because I Love You', role: 'Romantic angle', mixed: false, mastered: false, note: 'Mix pending' },
  ] as DigitalRetroSingle[],
  recommendations: [
    {
      number: '01',
      title: 'Finish Digital Retro mastering → Symphonic upload → global DSPs',
      description: 'Master 3 mixes → upload to Symphonic → Spotify, Apple, Traxsource = worldwide reach. Unlocks ISRC royalties.',
    },
    {
      number: '02',
      title: 'Fix royalty pipeline → Invoice Content Connect → unlock MTN Zambia/Uganda/Telkom revenue',
      description: 'Bundle R0.01 + TBD invoices to exceed R1000 threshold. Email sakhile@contentca.co.za with template.',
    },
    {
      number: '03',
      title: 'Systemize Expand delivery → Create permanent Drive link (not WeTransfer)',
      description: 'Re-upload Hollard 84 MP3s to 10 - Expand folder. Permanent link for client warren@expand.co.za. Retain + upsell.',
    },
  ] as LabelRecommendation[],
  royaltyInvoiceTemplate: `To: sakhile@contentca.co.za
Subject: Invoice - MTN Zambia Royalties R0.01 (Mar-Aug 2025)

Hi Sakhile,

Please find bundled royalty invoice for MTN Zambia R0.01 + MTN Uganda TBD + Telkom/Vodacom CRBT.
Total below R1000 threshold - requesting bundle payout.
Tracks: Digital Retro rollout attached.
Bank: Lukulu Recordings

Thanks,
Dj Nastor`,
  contacts: [
    { name: 'DJ Nastor (Phushi Plan)', role: 'Founder / Producer / A&R', detail: 'phushiplan@gmail.com • +27 73 093 3554 • Durban / JHB', category: 'Owner' },
    { name: 'Push Play Music (Google Hub)', role: 'Primary Google & Linked Portals Login', detail: 'googlepushplaymusic@gmail.com • Play / YouTube / Drive / OAuth Portals', category: 'Google Login' },
    { name: 'Lukulu Recordings Desk', role: 'Label Operations & Master Hub', detail: "lukulurecordings@gmail.com • 11 Martha's Vineyard, 75 Paul Smit St, Boksburg", category: 'Label' },
    { name: 'Warren (Expand)', role: 'Brand Jingles Client', detail: 'warren@expand.co.za • nastor@expand.co.za • 10 - Expand folder', category: 'Brand' },
    { name: 'Sakhile (Content Connect)', role: 'Aggregator / CRBT Royalties', detail: 'sakhile@contentca.co.za • R1000 payout threshold', category: 'Royalties' },
    { name: 'Symphonic Distribution', role: 'Global DSP Delivery', detail: 'Spotify, Apple Music, Beatport, Traxsource', category: 'Distribution' },
    { name: 'LabelRadar Intake', role: 'Demo Submission Portal', detail: 'labelradar.com/labels/LukuluRecordings • MP3/WAV', category: 'A&R' },
  ] as LabelContact[],
  ecosystemNodes: [
    {
      id: 'lukulu-office',
      tier: 'Tier 1 • Confirmed Private Core',
      title: 'DjNastor/Lukulu-office • Full Automation HQ',
      subtitle: 'Repository ID: 1437394269 • Owner ID: 31492366',
      role: 'Private automation headquarters governing catalog metadata, PRO rights review scheduling, student CRM, Stripe invoice workflows, and curated catalog fallbacks.',
      signals: [
        '1,336 catalog tracks & 4,016 automation tasks managed in shared JSON backup schema.',
        'Automated rights review scheduler across SAMRO Work, CAPASSO, SAMPRA, and Sheer / Downtown.',
        'Unified 14-folder Drive consolidation & Digital Retro 2026 rollout tracker.',
      ],
      anchors: '+27 73 093 3554 • lukulurecordings@gmail.com • phushiplan@gmail.com',
    },
    {
      id: 'lar-main',
      tier: 'Tier 2 • Live Web Property',
      title: 'lar-main-self.vercel.app',
      subtitle: 'Lukulu Academy & Recordings',
      role: 'Remote courses, Reason 14 certification, student login, Stripe checkout, and moderated /news discovery.',
      signals: [
        'Automated Google discovery candidate ingestion with mandatory human review gate.',
        'Negative-keyword shields excluding non-music Lukulu homonyms.',
      ],
      anchors: 'Stripe webhooks (whsec_) • Student portal',
    },
    {
      id: 'lukulu-vercel',
      tier: 'Tier 2 • Live Web Property',
      title: 'lukulu-recordings.vercel.app',
      subtitle: 'Primary Label & A&R Hub',
      role: '2026 catalog feed, curated fallback (16 Jul 2026), Beatport Greenroom & Traxsource showcase.',
      signals: [
        'Catalog feed normalized with ISRC, BPM, key, and Symphonic release dates.',
        'Routes electronic demo intake toward LabelRadar.',
      ],
      anchors: 'Afro House / AfroTech / Gqom • Durban & Johannesburg',
    },
    {
      id: 'commerce-dist',
      tier: 'Tier 3 • Commerce & Distribution',
      title: 'Stripe + Symphonic + Content Connect',
      subtitle: 'Payouts, Invoices & Global DSPs',
      role: 'Hosted invoice payments, global DSP catalog delivery (Beatport/Traxsource/Spotify), and telecom CRBT/MTN royalty aggregation.',
      signals: [
        'Digital Retro 3000x3000 Cover.jpg approved for Symphonic upload.',
        'Content Connect bundled payout strategy to clear R1000 threshold.',
      ],
      anchors: 'sakhile@contentca.co.za • nastor@expand.co.za',
    },
  ] as EcosystemNode[],
  corroboratedReleases: [
    { id: 'trooth', title: 'Trooth', year: '2026', bpmKey: '118 BPM • E♭m', isrc: 'QZTV326... / GBWUL2651894', distributor: 'Symphonic / Beatport', details: 'Afro House / AfroTech single anchoring 2026 rollout.' },
    { id: 'gqom', title: 'Gqom Files (Mahhala / eDurban / GQ150)', year: '2026', bpmKey: '126-150 BPM', isrc: 'QZTV32648438+', distributor: 'Symphonic', details: 'Da Cord, Dj Nastor, Dj Mngadi • 18-track Gqom release block (UPC 881453806605).' },
    { id: 'retro', title: 'Digital Retro', year: '2026', bpmKey: 'AfroTech LP', isrc: '13 ISRCs TBC', distributor: 'Symphonic (Pending)', details: '10-track rollout • 3/10 mixed (Find A Way, Amandla, Ngyamthanda) • Cover.jpg 4MB ready.' },
    { id: 'descendants', title: 'Descendants / uMoya / 26 Centuries', year: '2026', bpmKey: 'Afro Melodic / Afro House', isrc: 'QZTV32662078+', distributor: 'Symphonic', details: 'Dj Nastor solo & collaborative 2026 catalog cluster.' },
  ] as CorroboratedRelease[],
};

export const RESEARCH_PRESETS = [
  {
    id: 'PRO_RULES',
    title: 'SA PRO & Royalty Rules',
    category: 'PRO Rules',
    prompt: 'Research current SAMRO, CAPASSO, and SAMPRA registration requirements, split sheet rules, and South African CRBT / telecom royalty payout timelines for independent record labels in 2026.',
  },
  {
    id: 'CURATORS_RADIO',
    title: 'Compilers, Curators & Mail',
    category: 'Curators & Radio',
    prompt: 'Identify active South African & international Afro House, AfroTech, Amapiano, and Gqom radio station music compilers, show producers, daily playlist curators, and verified submission email addresses (mail) for Lukulu Recordings & Phushi Plan Music releases (including Metro FM, Gagasi FM, 5FM, Ukhozi FM, Kaya 959, YFM).',
  },
  {
    id: 'BRAND_SPONSORS',
    title: 'Hollard, FNB & SPAR',
    category: 'Brand Deals',
    prompt: 'Investigate 2026 South African brand campaign music licensing opportunities, agency procurement contacts, and sonic branding trends for Hollard, FNB, SPAR, and Hollywoodbets.',
  },
];

export const DECISION_BATCHES: Array<{ id: DecisionBatchType; title: string; subtitle: string }> = [
  {
    id: 'RELEASE_READINESS',
    title: 'Release & PRO Readiness',
    subtitle: 'Grade catalog releases for ISRC, UPC, 100% splits, and SAMRO/CAPASSO/SAMPRA evidence',
  },
  {
    id: 'INVITE_CRM',
    title: 'Invite CRM Priority',
    subtitle: 'Score Fan & DJ invites, detect 4-day overdue nudges, and assign DM urgency',
  },
  {
    id: 'BACKLOG_URGENCY',
    title: 'Backlog Task Urgency',
    subtitle: 'Audit open HQ actions by deadline risk, brand blockers, and royalty impact',
  },
];

// --- Master Platform Upgrade: Operations, Promo, Radio, Playlist & Intelligence ---

export type DjCampaignStatus =
  | 'Draft'
  | 'Ready for Approval'
  | 'Approved'
  | 'Scheduled'
  | 'Sent'
  | 'Active'
  | 'Completed'
  | 'Follow-up Required';

export const DJ_CAMPAIGN_STATUSES: DjCampaignStatus[] = [
  'Draft',
  'Ready for Approval',
  'Approved',
  'Scheduled',
  'Sent',
  'Active',
  'Completed',
  'Follow-up Required',
];

export interface ActivityLogEntry {
  atIso: string;
  actor: string;
  action: string;
  detail: string;
}

export interface DjPromoCampaignEntity {
  id: string;
  trackId: string;
  releaseTitle: string;
  artist: string;
  isrc: string;
  platform: 'Promoly' | 'Direct Email' | 'Manual Portal';
  status: DjCampaignStatus;
  targetSegment: string;
  recipientCount: number;
  recipientsCsv: string;
  promoPackageUrl: string;
  approvalRequired: boolean;
  approvedBy: string;
  approvedAtIso: string;
  scheduledDate: string;
  sentDate: string;
  followUpDate: string;
  opens: number;
  downloads: number;
  feedbackCount: number;
  activityLogJson: string;
  notes: string;
  createdAtIso: string;
}

export type RadioSubmissionStatus =
  | 'Not Started'
  | 'Preparing'
  | 'Ready for Review'
  | 'Approved'
  | 'Submitted'
  | 'Acknowledged'
  | 'Under Consideration'
  | 'Accepted'
  | 'Declined'
  | 'Follow-up Required';

export const RADIO_SUBMISSION_STATUSES: RadioSubmissionStatus[] = [
  'Not Started',
  'Preparing',
  'Ready for Review',
  'Approved',
  'Submitted',
  'Acknowledged',
  'Under Consideration',
  'Accepted',
  'Declined',
  'Follow-up Required',
];

export type RadioOutletType = 'SABC' | 'Independent' | 'Compiler' | 'Portal' | 'Desiree Workflow';

export interface RadioDirectoryEntryEntity {
  id: string;
  name: string;
  type: RadioOutletType;
  websiteUrl: string;
  submissionUrl: string;
  contactInfo: string;
  requirements: string;
  supportedFormats: string;
  genres: string;
  deadline: string;
  loginRef: string;
  lastSubmissionDate: string;
  status: 'Active' | 'Pending Verification' | 'Paused';
  notes: string;
}

export interface RadioChecklistItem {
  key:
    | 'audio'
    | 'cleanVersion'
    | 'artwork'
    | 'artistBio'
    | 'trackDescription'
    | 'genre'
    | 'releaseDate'
    | 'isrc'
    | 'explicitFlag'
    | 'contactDetails';
  label: string;
  checked: boolean;
}

export type PlaylistOpportunityStatus =
  | 'Discovered'
  | 'Preparing'
  | 'Submitted'
  | 'Confirmed Placement'
  | 'Declined'
  | 'Follow-up Required';

export const PLAYLIST_OPPORTUNITY_STATUSES: PlaylistOpportunityStatus[] = [
  'Discovered',
  'Preparing',
  'Submitted',
  'Confirmed Placement',
  'Declined',
  'Follow-up Required',
];

export interface PlaylistOpportunityEntity {
  id: string;
  name: string;
  platform: string;
  curator: string;
  contact: string;
  genre: string;
  territory: string;
  url: string;
  requirements: string;
  status: PlaylistOpportunityStatus;
  lastContact: string;
  followUpDate: string;
  linkedTrackId: string;
  submissionHistoryJson: string;
  notes: string;
}

export interface CompiledPlaylistEntity {
  id: string;
  name: string;
  genreFocus: string;
  description: string;
  trackIdsJson: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export type AutomationTriggerEvent =
  | 'NEW_RELEASE'
  | 'DJ_CAMPAIGN_SENT'
  | 'RADIO_SUBMITTED'
  | 'INCOMPLETE_REGISTRATION'
  | 'ROYALTY_IMPORTED';

export interface AutomationRuleEntity {
  id: string;
  name: string;
  description: string;
  triggerEvent: AutomationTriggerEvent;
  enabled: boolean;
  requiresApproval: boolean;
  autoTasksTemplate: string;
  lastTriggeredIso: string;
  runCount: number;
}

export type IntegrationHealthState =
  | 'Connected'
  | 'Disconnected'
  | 'Authentication Required'
  | 'Pending Configuration'
  | 'Unavailable'
  | 'Error';

export interface IntegrationAdapterSnapshot {
  id: string;
  name: string;
  category: string;
  status: IntegrationHealthState;
  authStatus: string;
  capabilities: string[];
  limitations: string;
  lastSyncIso: string;
  lastSuccessIso: string;
  lastError: string;
  availableActions: Array<{ label: string; route?: AppRoute; externalUrl?: string }>;
}

export type IntelligenceItemStatus =
  | 'Verified'
  | 'Suggested'
  | 'Pending Integration'
  | 'Failed'
  | 'Completed';

