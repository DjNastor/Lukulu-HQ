import {
  ActiveUrls,
  ApprovalItemEntity,
  BackupEntry,
  BrandDealEntity,
  IntegrationConnectionEntity,
  InviteEntity,
  LabelReferenceData,
  RadioPitchEntity,
  RoyaltyStatementEntity,
  SocialPostEntity,
  TaskEntity,
  TrackEntity,
  VaultCategoryEntity,
  VaultConstants,
  VaultPlatformEntity,
  WorkspaceProfileEntity,
  normalizeIsrc,
} from '../types/models';

export function defaultWorkspaceProfile(): WorkspaceProfileEntity {
  return {
    id: 'automation-settings',
    title: 'Label automation preferences',
    autoCreate: true,
    plannedRatePerDay: 0,
    sprintStartDate: '2026-11-29',
    sprintEndDate: '',
    frequency: 'Daily',
    selectedOrgsCsv: 'SAMRO Work,CAPASSO',
    checklistCsv: 'true,false,false,false,false',
    portalLoginEmail: LabelReferenceData.PRIMARY_PORTAL_EMAIL,
    vaultMasterHash: '',
    vaultAutoLockMinutes: 2,
    vaultRole: 'Admin',
  };
}

export function defaultInvites(): InviteEntity[] {
  return [
    { id: '1', name: 'Thandi Mbeki', platform: 'Facebook', dateInvited: '2026-05-06', source: 'Event: Deep House JHB', notes: "Loves AfroTech, met at Kitchener's", status: 'Invited' },
    { id: '2', name: 'Lerato Khumalo', platform: 'Instagram', dateInvited: '2026-05-05', source: 'Friend list', notes: '', status: 'Accepted' },
    { id: '3', name: 'Marcus de Souza', platform: 'Facebook', dateInvited: '2026-05-04', source: 'Beatport followers', notes: 'Producer, Soulful house', status: 'Followed Up' },
    { id: '4', name: 'Amahle Ndlovu', platform: 'Facebook', dateInvited: '2026-05-03', source: 'Traxsource comment', notes: 'DJ at Truth', status: 'Invited' },
    { id: '5', name: 'James Okafor', platform: 'Instagram', dateInvited: '2026-05-01', source: 'Friend list', notes: 'Runs Amapiano playlist', status: 'Declined' },
    { id: '6', name: 'Zara Patel', platform: 'Facebook', dateInvited: '2026-04-29', source: 'Event: Afro House Sundays', notes: 'Promoter', status: 'Accepted' },
  ];
}

export function defaultBrandDeals(): BrandDealEntity[] {
  return [
    { id: 'deal-hollard', brand: 'Hollard', description: '84 mp3 60sec trim', status: 'EXPIRED WeTransfer', actionNote: 'Re-upload urgent to 10 - Expand', atRisk: true },
    { id: 'deal-fnb', brand: 'FNB', description: 'Rev Nu mastered 4.74MB', status: 'Delivered', actionNote: 'Client happy', atRisk: false },
    { id: 'deal-hollywoodbets', brand: 'Hollywoodbets', description: 'Q1-Q7 quiz + soundtrack', status: 'Brief received', actionNote: 'In queue', atRisk: false },
    { id: 'deal-spar', brand: 'SPAR', description: 'Loyalty song', status: 'In progress', actionNote: 'Mixing', atRisk: false },
  ];
}

export function defaultSocialPosts(): SocialPostEntity[] {
  return [
    {
      id: 'soc-1',
      publishDate: '2026-10-22',
      platform: 'Instagram',
      format: 'Reel',
      topic: "New Single Teaser - Abe'Belive",
      copyBlueprint: 'Hook: {track} is still doing numbers 🔥 | Body: 30sec studio loop + {visual} | CTA: Drop {emoji} if spinning | Tags: @djnastor @lukulurecordings @dubnakave | Hashtags: #AbeBelive #AfroTech',
      variablesSource: "track=Abe'Belive, visual=soulful vocal overlay, emoji=💿, link=ffm.to/abelive",
      completed: false,
    },
    {
      id: 'soc-2',
      publishDate: '2026-10-23',
      platform: 'Facebook',
      format: 'Video',
      topic: 'Press Repurpose - iPLUG style',
      copyBlueprint: 'Hook: ICYMI: {press} covered {release} | Body: Top format from history - {likes} likes | CTA: Full article in comments | Tags: @lukulurecordings',
      variablesSource: 'press=Local press, release=THE RYTHM, likes=41',
      completed: false,
    },
    {
      id: 'soc-3',
      publishDate: '2026-10-25',
      platform: 'Instagram',
      format: 'Carousel',
      topic: 'Label Story - Lukulu Blueprint',
      copyBlueprint: 'Slide1: Origin: Lukulu 2020-2026 | Slide2: Stats: {catalog} releases | Slide3: Next: Presave | CTA: Swipe 👉',
      variablesSource: 'catalog=Maputo to Jozi, Ralf Gum blueprint',
      completed: false,
    },
    {
      id: 'soc-4',
      publishDate: '2026-10-27',
      platform: 'Instagram',
      format: 'Post',
      topic: 'Artist Portrait',
      copyBlueprint: 'Visual: Red bucket hat + gold chain | Caption: New heat loading. Which cover vibe? | CTA: Comment 1/2/3',
      variablesSource: 'Cover options: charcoal, gold, desert',
      completed: false,
    },
    {
      id: 'soc-5',
      publishDate: '2026-10-29',
      platform: 'Instagram',
      format: 'Reel',
      topic: 'Live Clip - Knysna/Fourways',
      copyBlueprint: 'Hook: Crowd reaction from {venue} | Body: 15sec drop | CTA: Stream + share fave moment',
      variablesSource: 'venue=Fourways, track=LOST in a dream',
      completed: false,
    },
    {
      id: 'soc-6',
      publishDate: '2026-10-30',
      platform: 'Facebook',
      format: 'Post',
      topic: 'Studio Late Night',
      copyBlueprint: 'Visual: Silhouette DAW | Caption: What time do you create best? | CTA: Comment 🌙',
      variablesSource: 'Reason 14 / Durban studio session',
      completed: false,
    },
    {
      id: 'soc-7',
      publishDate: '2026-11-01',
      platform: 'Instagram',
      format: 'Post',
      topic: 'Thank You - Spotify',
      copyBlueprint: 'Hook: Thank you for streaming @spotifyafrica | Body: {streams} thank yous | CTA: Add to playlist link in bio',
      variablesSource: 'streams=22 likes last thank you',
      completed: false,
    },
    {
      id: 'soc-8',
      publishDate: '2026-11-03',
      platform: 'Instagram',
      format: 'Reel',
      topic: 'Gig Alert',
      copyBlueprint: "Hook: Catch us {location} | Body: {collab} | CTA: Who's pulling up?",
      variablesSource: 'location=Knysna this weekend, collab=@harrisoncrump @djmjilo',
      completed: false,
    },
  ];
}

export function defaultRoyaltyStatements(): RoyaltyStatementEntity[] {
  return [
    { id: 'roy-mtn-zm', carrier: 'MTN Zambia', amountLabel: 'R0.01', period: 'Mar-Aug 2025', note: 'Very low - review', progressPct: 4 },
    { id: 'roy-mtn-ug', carrier: 'MTN Uganda', amountLabel: 'TBD', period: 'Need check', note: 'Await statement', progressPct: 15 },
    { id: 'roy-telkom', carrier: 'Telkom / Vodacom CRBT', amountLabel: 'TBD', period: '—', note: 'CRBT pending', progressPct: 10 },
  ];
}

export function defaultRadioPitches(): RadioPitchEntity[] {
  return [
    {
      id: 'rp-1',
      track: 'iPatte',
      outlet: 'Metro FM Urban Beat',
      recipientEmail: 'submissions@metrofm.co.za',
      status: 'QC pending',
      followUpDate: '2026-10-20',
      notes: 'AfroTech single — verify clean WAV & 30sec radio drop',
    },
    {
      id: 'rp-2',
      track: 'Find A Way (Digital Retro)',
      outlet: 'Gagasi FM Night Mix',
      recipientEmail: 'music@gagasifm.co.za',
      status: 'Approved to send',
      followUpDate: '2026-10-24',
      notes: 'Lead single from Digital Retro LP • Durban home station',
    },
    {
      id: 'rp-3',
      track: 'Trooth',
      outlet: '5FM Dance & Afro House',
      recipientEmail: 'music@5fm.co.za',
      status: 'Sent',
      followUpDate: '2026-10-18',
      notes: 'ISRC GBWUL2651894 • 118 BPM E♭m',
    },
  ];
}

export function defaultApprovals(): ApprovalItemEntity[] {
  return [
    { id: 'ap-1', title: 'iPatte metadata & PRO registration review', area: 'Rights', owner: 'DJ Nastor', dueDate: '2026-10-14', status: 'Pending' },
    { id: 'ap-2', title: 'Digital Retro 3000x3000 Cover.jpg Symphonic sign-off', area: 'Release', owner: 'DJ Nastor', dueDate: '2026-10-16', status: 'Approved' },
    { id: 'ap-3', title: 'Hollard 84 MP3 60s trim re-upload to 10 - Expand', area: 'Brand Deal', owner: 'Warren / Expand', dueDate: '2026-10-13', status: 'Pending' },
  ];
}

export function defaultIntegrations(): IntegrationConnectionEntity[] {
  const base = (
    id: string,
    name: string,
    category: string,
    summary: string,
    endpointUrl: string,
    actionType: string,
    targetHandle: string,
    liveDetail = '',
    accountHint: string = LabelReferenceData.PRIMARY_PORTAL_EMAIL
  ): IntegrationConnectionEntity => ({
    id,
    name,
    category,
    summary,
    endpointUrl,
    actionType,
    targetHandle,
    status: 'Active',
    latencyMs: 0,
    lastCheckedIso: '',
    liveDetail,
    accountHint,
    sessionVerified: false,
  });

  return [
    base('int-google-pushplay', 'Push Play Music / Google Hub', 'Google Login', 'Primary Google OAuth account linked across Play, YouTube & portals', ActiveUrls.GOOGLE_ACCOUNTS, 'GOOGLE_PUSHPLAY', LabelReferenceData.PRIMARY_PORTAL_EMAIL, 'Primary sign-in: googlepushplaymusic@gmail.com'),
    base('int-google-phushiplan', 'Phushi Plan Google Account', 'Google Login', 'Founder & publishing Google account (phushiplan@gmail.com)', ActiveUrls.GOOGLE_ACCOUNTS, 'GOOGLE_PHUSHIPLAN', LabelReferenceData.PHUSHI_PLAN_EMAIL, 'Linked founder login: phushiplan@gmail.com', LabelReferenceData.PHUSHI_PLAN_EMAIL),
    base('int-play-console', 'Google Play / Push Play Console', 'Google Login', 'App distribution & linked Google Play developer/music account', ActiveUrls.GOOGLE_PLAY_CONSOLE, 'OPEN_URL', LabelReferenceData.PRIMARY_PORTAL_EMAIL, 'Sign in with googlepushplaymusic@gmail.com'),
    base('int-youtube-studio', 'YouTube Studio & Content ID', 'Distribution', 'Official artist channel, Content ID & music video uploads', ActiveUrls.YOUTUBE_STUDIO, 'OPEN_URL', LabelReferenceData.PRIMARY_PORTAL_EMAIL, 'Linked via googlepushplaymusic@gmail.com'),
    base('int-github', 'GitHub (DjNastor/Lukulu-office)', 'Workspace', 'Source repo, backup schema & Issue #10 tracker', ActiveUrls.GITHUB_API_REPO, 'GITHUB_SYNC', ActiveUrls.GITHUB_ISSUE_10, 'Tap Verify or Sync GitHub for live repo & issues'),
    base('int-drive', 'Google Drive (Lukulu Label Ops)', 'Workspace', '14-folder master archive, 10 - Expand & 3000x3000 cover art', ActiveUrls.DRIVE_WORKSPACE, 'OPEN_URL', ActiveUrls.DRIVE_WORKSPACE, 'Permanent shared Drive workspace link'),
    base('int-gmail-label', 'Gmail • Lukulu Label Desk', 'Comms', 'Direct label & editor dispatch (lukulurecordings@gmail.com)', '', 'EMAIL', 'lukulurecordings@gmail.com', 'Opens email composer with pre-filled brief', 'lukulurecordings@gmail.com'),
    base('int-gmail-sakhile', 'Content Connect Royalties', 'Royalties', 'MTN Zambia / Uganda / CRBT invoice bundle (sakhile@contentca.co.za)', '', 'EMAIL', 'sakhile@contentca.co.za', 'Direct invoice email composer ready', 'lukulurecordings@gmail.com'),
    base('int-gmail-warren', 'Expand Brand Jingles', 'Commercial', 'Hollard, FNB, Hollywoodbets & SPAR delivery (warren@expand.co.za)', '', 'EMAIL', 'warren@expand.co.za', 'Direct client email + Drive handoff', 'nastor@expand.co.za'),
    base('int-calendar', 'Google Calendar Export', 'Workspace', 'Export release dates, radio follow-ups & PRO sprint events (.ics)', '', 'CALENDAR', 'Lukulu HQ Schedule', 'Downloads .ics calendar invite'),
    base('int-contacts', 'Google Contacts (vCard)', 'Comms', 'Save curators, collaborators & brand leads as .vcf contact card', '', 'CONTACTS', 'DJ Nastor / Lukulu Contacts', 'Downloads vCard (.vcf) contact'),
    base('int-symphonic', 'Symphonic Distribution', 'Distribution', 'Global DSP delivery (Spotify, Apple, Beatport, Traxsource)', ActiveUrls.SYMPHONIC, 'OPEN_URL', ActiveUrls.SYMPHONIC),
    base('int-spotify', 'Spotify for Artists / Catalog', 'Distribution', 'Dj Nastor & Lukulu Recordings live streaming profiles', ActiveUrls.SPOTIFY_ARTIST, 'OPEN_URL', ActiveUrls.SPOTIFY_ARTIST),
    base('int-labelradar', 'LabelRadar Demo Intake', 'A&R', 'MP3/WAV Afro House & AfroTech submission funnel', ActiveUrls.LABELRADAR, 'OPEN_URL', ActiveUrls.LABELRADAR),
    base('int-samro', 'SAMRO Portal', 'Rights', 'Performance rights & composer work registrations', ActiveUrls.SAMRO, 'OPEN_URL', ActiveUrls.SAMRO, '', 'lukulurecordings@gmail.com'),
    base('int-capasso', 'CAPASSO Portal', 'Rights', 'Mechanical & digital licensing registrations', ActiveUrls.CAPASSO, 'OPEN_URL', ActiveUrls.CAPASSO, '', 'lukulurecordings@gmail.com'),
    base('int-sampra', 'SAMPRA Portal', 'Rights', 'Needletime master recording royalties', ActiveUrls.SAMPRA, 'OPEN_URL', ActiveUrls.SAMPRA, '', 'lukulurecordings@gmail.com'),
    base('int-metricool', 'Metricool Social Desk', 'Comms', 'IG/FB reels & carousel scheduling analytics', ActiveUrls.METRICOOL, 'OPEN_URL', ActiveUrls.METRICOOL),
    base('int-airtable', 'Airtable Base', 'Workspace', 'Structured promo & label spreadsheet sync', ActiveUrls.AIRTABLE, 'OPEN_URL', ActiveUrls.AIRTABLE),
    base('int-paradise', 'Paradise Direct Pro', 'Distribution', 'Electronic music distribution & catalog tools', ActiveUrls.PARADISE_DIRECT, 'OPEN_URL', ActiveUrls.PARADISE_DIRECT, '', 'lukulurecordings@gmail.com'),
    base('int-lar-web', 'Lukulu Academy Web (lar-main)', 'Workspace', 'Student courses, Reason 14 certification & Stripe portal', ActiveUrls.LAR_MAIN_WEB, 'OPEN_URL', ActiveUrls.LAR_MAIN_WEB),
    base('int-lukulu-web', 'Lukulu Recordings Web', 'Distribution', 'Primary web A&R & 2026 catalog feed', ActiveUrls.LUKULU_WEB, 'OPEN_URL', ActiveUrls.LUKULU_WEB),
    base('int-lovable', 'Lovable Workspace Project', 'Workspace', 'Linked web prototype (834e651a-65b1-48bd-a853-3b05512790b0)', ActiveUrls.LOVABLE_PROJECT, 'OPEN_URL', ActiveUrls.LOVABLE_PROJECT),
  ];
}

export function defaultVaultCategories(): VaultCategoryEntity[] {
  return [
    { id: 'cat-distribution', name: VaultConstants.CAT_DISTRIBUTION, description: 'Symphonic Distribution, Paradise Direct, music delivery & release management', iconKey: 'distribution', isCustom: false, sortOrder: 1 },
    { id: 'cat-radio-promo', name: VaultConstants.CAT_RADIO_PROMO, description: 'Promoly, radio submission portals, DJ promotion & music pitching services', iconKey: 'radio', isCustom: false, sortOrder: 2 },
    { id: 'cat-rights-royalties', name: VaultConstants.CAT_RIGHTS_ROYALTIES, description: 'SAMPRA, CAPASSO, RISA, SAMRO and music rights & royalty organisations', iconKey: 'rights', isCustom: false, sortOrder: 3 },
    { id: 'cat-marketing-ads', name: VaultConstants.CAT_MARKETING_ADS, description: 'Meta Business Suite, advertising platforms & campaign management services', iconKey: 'marketing', isCustom: false, sortOrder: 4 },
    { id: 'cat-streaming-artists', name: VaultConstants.CAT_STREAMING_ARTISTS, description: 'Spotify for Artists, Apple Music for Artists, YouTube Studio & DSP profiles', iconKey: 'streaming', isCustom: false, sortOrder: 5 },
    { id: 'cat-social-media', name: VaultConstants.CAT_SOCIAL_MEDIA, description: 'Facebook, Instagram, TikTok, YouTube & artist social channels', iconKey: 'social', isCustom: false, sortOrder: 6 },
    { id: 'cat-other-services', name: VaultConstants.CAT_OTHER_SERVICES, description: 'Google Drive, GitHub, Stripe payments, custom label & production tools', iconKey: 'other', isCustom: false, sortOrder: 7 },
  ];
}

export function defaultVaultPlatforms(): VaultPlatformEntity[] {
  const mk = (partial: Partial<VaultPlatformEntity> & Pick<VaultPlatformEntity, 'id' | 'platformName' | 'websiteUrl' | 'categoryName'>): VaultPlatformEntity => ({
    accountLabel: 'Primary Account',
    username: '',
    email: '',
    encryptedPassword: '',
    passwordFingerprint: '',
    passwordStrength: 'Unset',
    mfaEnabled: false,
    description: '',
    notes: '',
    accountRef: '',
    isFavorite: false,
    lastAccessedIso: '',
    passwordUpdatedIso: '',
    ownerUserId: '',
    createdIso: '2026-10-01',
    ...partial,
  });

  return [
    mk({ id: 'vp-promoly', platformName: 'Promoly', websiteUrl: ActiveUrls.PROMOLY, categoryName: VaultConstants.CAT_RADIO_PROMO, accountLabel: 'Lukulu Label Promo', username: 'lukulurecordings', email: 'lukulurecordings@gmail.com', description: 'DJ & radio promo distribution, stream tracking and EPK campaigns', notes: 'Use for Afro House & AfroTech radio/DJ mailouts. Open Website to sign in directly.', accountRef: 'PROMO-LUKULU', isFavorite: true }),
    mk({ id: 'vp-symphonic', platformName: 'Symphonic Distribution', websiteUrl: ActiveUrls.SYMPHONIC, categoryName: VaultConstants.CAT_DISTRIBUTION, accountLabel: 'Lukulu Recordings Master Account', username: 'LukuluRecordings', email: LabelReferenceData.PRIMARY_PORTAL_EMAIL, mfaEnabled: true, description: 'Global DSP release delivery, ISRC/UPC tracking & royalty statements', notes: 'Primary distributor for Digital Retro LP & Trooth rollout.', accountRef: 'SYM-LUKULU', isFavorite: true }),
    mk({ id: 'vp-paradise', platformName: 'Paradise Direct Pro', websiteUrl: ActiveUrls.PARADISE_DIRECT, categoryName: VaultConstants.CAT_DISTRIBUTION, accountLabel: 'Lukulu Electronic Catalog', username: 'lukulu-direct', email: 'lukulurecordings@gmail.com', description: 'Electronic music catalog distribution & Beatport/Traxsource tools', notes: 'Track electronic back-catalog releases.' }),
    mk({ id: 'vp-sampra', platformName: 'SAMPRA', websiteUrl: ActiveUrls.SAMPRA, categoryName: VaultConstants.CAT_RIGHTS_ROYALTIES, accountLabel: 'Lukulu Recordings Label Member', username: 'lukulu_sampra', email: 'lukulurecordings@gmail.com', description: 'South African Music Performance Rights Association (needletime master royalties)', notes: 'Submit sound recording declarations and track royalty schedules.', accountRef: 'SAMPRA-LABEL', isFavorite: true }),
    mk({ id: 'vp-capasso', platformName: 'CAPASSO', websiteUrl: ActiveUrls.CAPASSO, categoryName: VaultConstants.CAT_RIGHTS_ROYALTIES, accountLabel: 'Phushi Plan Music Publishing', username: 'phushiplan', email: LabelReferenceData.PHUSHI_PLAN_EMAIL, description: 'Composers, Authors and Publishers Association — mechanical & digital licensing', notes: 'Verify 100% split sheets before registering Digital Retro tracks.', accountRef: 'CAPASSO-PUB', isFavorite: true }),
    mk({ id: 'vp-risa', platformName: 'RISA', websiteUrl: ActiveUrls.RISA, categoryName: VaultConstants.CAT_RIGHTS_ROYALTIES, accountLabel: 'Lukulu Recordings ISRC Registrant', username: 'lukulurecordings', email: 'lukulurecordings@gmail.com', description: 'Recording Industry of South Africa — label membership & ISRC allocation', notes: 'Use for ZA- prefix ISRC allocation & anti-piracy governance.', accountRef: 'RISA-ISRC' }),
    mk({ id: 'vp-samro', platformName: 'SAMRO', websiteUrl: ActiveUrls.SAMRO, categoryName: VaultConstants.CAT_RIGHTS_ROYALTIES, accountLabel: 'DJ Nastor / Phushi Plan', username: 'djnastor', email: LabelReferenceData.PHUSHI_PLAN_EMAIL, description: 'Southern African Music Rights Organisation — performing rights & cue sheets', notes: 'Register composer works and radio/TV cue sheets.', accountRef: 'SAMRO-WRITER' }),
    mk({ id: 'vp-meta-biz', platformName: 'Meta Business Suite', websiteUrl: ActiveUrls.META_BUSINESS_SUITE, categoryName: VaultConstants.CAT_MARKETING_ADS, accountLabel: 'Lukulu Recordings Ads & Pages', username: 'lukulurecordings', email: LabelReferenceData.PRIMARY_PORTAL_EMAIL, mfaEnabled: true, description: 'Facebook & Instagram ad campaigns, Reels scheduling & Pixel attribution', notes: 'Manage paid boost campaigns for single releases and gigs.', accountRef: 'META-BIZ', isFavorite: true }),
    mk({ id: 'vp-spotify-artists', platformName: 'Spotify for Artists', websiteUrl: ActiveUrls.SPOTIFY_FOR_ARTISTS, categoryName: VaultConstants.CAT_STREAMING_ARTISTS, accountLabel: 'DJ Nastor Official Profile', username: 'djnastor', email: LabelReferenceData.PRIMARY_PORTAL_EMAIL, mfaEnabled: true, description: 'Editorial playlist pitching, listener analytics & Canvas uploads', notes: 'Pitch unreleased tracks 21+ days ahead of Symphonic release date.', accountRef: 'S4A-NASTOR', isFavorite: true }),
    mk({ id: 'vp-apple-artists', platformName: 'Apple Music for Artists', websiteUrl: ActiveUrls.APPLE_MUSIC_FOR_ARTISTS, categoryName: VaultConstants.CAT_STREAMING_ARTISTS, accountLabel: 'DJ Nastor / Lukulu Roster', username: 'djnastor', email: LabelReferenceData.PRIMARY_PORTAL_EMAIL, mfaEnabled: true, description: 'Shazam insights, Apple Music listener analytics & artist branding', notes: 'Monitor Shazam spikes from South African radio play.' }),
    mk({ id: 'vp-youtube-studio', platformName: 'YouTube Studio', websiteUrl: ActiveUrls.YOUTUBE_STUDIO, categoryName: VaultConstants.CAT_STREAMING_ARTISTS, accountLabel: 'Push Play / Lukulu Channel', username: 'lukulurecordings', email: LabelReferenceData.PRIMARY_PORTAL_EMAIL, mfaEnabled: true, description: 'Official Artist Channel analytics, Content ID & premieres', notes: 'Linked via googlepushplaymusic@gmail.com.' }),
    mk({ id: 'vp-instagram', platformName: 'Instagram', websiteUrl: ActiveUrls.INSTAGRAM, categoryName: VaultConstants.CAT_SOCIAL_MEDIA, accountLabel: '@lukulurecordings', username: '@lukulurecordings', email: LabelReferenceData.PRIMARY_PORTAL_EMAIL, mfaEnabled: true, description: 'Label announcements, artist reels & promo teasers', notes: 'Also manage @djnastor artist handle.' }),
    mk({ id: 'vp-tiktok', platformName: 'TikTok', websiteUrl: ActiveUrls.TIKTOK, categoryName: VaultConstants.CAT_SOCIAL_MEDIA, accountLabel: '@lukulurecordings', username: '@lukulurecordings', email: LabelReferenceData.PRIMARY_PORTAL_EMAIL, mfaEnabled: true, description: 'Short-form sound discovery & AfroTech DJ clips', notes: 'Check TikTok sound links match Symphonic delivery.' }),
    mk({ id: 'vp-facebook', platformName: 'Facebook', websiteUrl: ActiveUrls.FACEBOOK, categoryName: VaultConstants.CAT_SOCIAL_MEDIA, accountLabel: 'Lukulu Recordings Page', username: 'LukuluRecordings', email: LabelReferenceData.PRIMARY_PORTAL_EMAIL, mfaEnabled: true, description: 'Community events, press shares & gig alerts', notes: 'Linked with Meta Business Suite.' }),
    mk({ id: 'vp-stripe', platformName: 'Stripe Billing & Payouts', websiteUrl: ActiveUrls.STRIPE_DASHBOARD, categoryName: VaultConstants.CAT_OTHER_SERVICES, accountLabel: 'Lukulu Academy & Label Invoices', username: 'lukulu-finance', email: 'lukulurecordings@gmail.com', mfaEnabled: true, description: 'Hosted invoices, store payments & financial reconciliation', notes: 'Never store Stripe secret keys on client devices.' }),
    mk({ id: 'vp-github', platformName: 'GitHub (Lukulu-office)', websiteUrl: ActiveUrls.GITHUB_REPO, categoryName: VaultConstants.CAT_OTHER_SERVICES, accountLabel: 'DjNastor', username: 'DjNastor', email: LabelReferenceData.PRIMARY_PORTAL_EMAIL, mfaEnabled: true, description: 'Lukulu HQ source repository & automation issue tracker', notes: 'Repo: DjNastor/Lukulu-office' }),
  ];
}

export function parseBackupEntries(rawEntries: BackupEntry[]): {
  tracks: TrackEntity[];
  tasks: TaskEntity[];
  profilePatch: Partial<WorkspaceProfileEntity> | null;
} {
  const tracks: TrackEntity[] = [];
  const tasks: TaskEntity[] = [];
  let profilePatch: Partial<WorkspaceProfileEntity> | null = null;

  for (const entry of rawEntries) {
    if (entry.kind === 'track') {
      tracks.push({
        id: entry.id,
        title: entry.title || '',
        artist: entry.artist || '',
        isrc: normalizeIsrc(entry.isrc || ''),
        releaseDate: entry.date || '',
        genre: entry.genre || '',
        upc: entry.upc || '',
        stage: entry.stage || 'Planning',
        splitsJson: JSON.stringify(entry.splits ?? []),
        registrationsJson: JSON.stringify(entry.registrations ?? {}),
        notes: entry.notes || '',
      });
    } else if (entry.kind === 'task') {
      const src = entry.source || '';
      let inferredOrg = '';
      if (src.startsWith('rights')) inferredOrg = 'SAMRO Work';
      else if (src.startsWith('splits')) inferredOrg = 'CAPASSO';
      else if (src.startsWith('metadata')) inferredOrg = 'Metadata';
      else if (src.startsWith('links')) inferredOrg = 'Links';

      tasks.push({
        id: entry.id,
        title: entry.title || '',
        date: entry.date || '',
        status: entry.status || 'Open',
        owner: entry.owner || 'DJ Nastor',
        source: src,
        notes: entry.notes || '',
        trackId: entry.trackId || '',
        organization: inferredOrg,
        generated: Boolean(entry.generated),
      });
    } else if (entry.kind === 'profile') {
      profilePatch = {
        title: entry.title || 'Label automation preferences',
        autoCreate: entry.autoCreate ?? true,
      };
    }
  }

  return { tracks, tasks, profilePatch };
}

export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

export function mergeSymphonicCatalogCsv(existingTracks: TrackEntity[], csvText: string): {
  merged: TrackEntity[];
  added: number;
  updated: number;
} {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return { merged: existingTracks, added: 0, updated: 0 };

  const header = rows[0].map((h) => h.toLowerCase());
  const col = (names: string[]) => header.findIndex((h) => names.some((n) => h === n || h.includes(n)));

  const isSymphonic = col(['song name', 'isrc']) >= 0 && col(['release name', 'upc']) >= 0;

  const byIsrc = new Map<string, number>();
  const byTitleArtist = new Map<string, number>();
  const result = [...existingTracks];

  const keyTA = (title: string, artist: string) =>
    `${title.trim().toLowerCase()}|${artist.trim().toLowerCase()}`;

  result.forEach((t, idx) => {
    const clean = normalizeIsrc(t.isrc);
    if (clean) byIsrc.set(clean, idx);
    byTitleArtist.set(keyTA(t.title, t.artist), idx);
  });

  let added = 0;
  let updated = 0;

  for (let r = 1; r < rows.length; r++) {
    const cols = rows[r];
    if (cols.length < 2) continue;

    let title = '';
    let artist = '';
    let isrc = '';
    let releaseDate = '';
    let genre = '';
    let upc = '';
    let stage = 'Released';
    let notes = '';

    if (isSymphonic) {
      const idxSong = col(['song name']);
      const idxMix = col(['mix version']);
      const idxPrimary = col(['primary artists']);
      const idxRelArtist = col(['release artist']);
      const idxIsrc = col(['isrc']);
      const idxDate = col(['release date']);
      const idxSongGenre = col(['song genre']);
      const idxRelGenre = col(['release genre']);
      const idxUpc = col(['upc']);
      const idxCat = col(['catalog #']);
      const idxRelName = col(['release name']);

      const baseTitle = idxSong >= 0 ? cols[idxSong] || '' : '';
      const mix = idxMix >= 0 ? cols[idxMix] || '' : '';
      title = mix && !baseTitle.toLowerCase().includes(mix.toLowerCase()) ? `${baseTitle} (${mix})` : baseTitle;
      artist = (idxPrimary >= 0 ? cols[idxPrimary] : '') || (idxRelArtist >= 0 ? cols[idxRelArtist] : '') || 'Lukulu Recordings';
      isrc = normalizeIsrc(idxIsrc >= 0 ? cols[idxIsrc] || '' : '');
      releaseDate = idxDate >= 0 ? cols[idxDate] || '' : '';
      genre = (idxSongGenre >= 0 ? cols[idxSongGenre] : '') || (idxRelGenre >= 0 ? cols[idxRelGenre] : '') || '';
      upc = idxUpc >= 0 ? cols[idxUpc] || '' : '';
      const cat = idxCat >= 0 ? cols[idxCat] || '' : '';
      const rel = idxRelName >= 0 ? cols[idxRelName] || '' : '';
      notes = [rel ? `Release: ${rel}` : '', cat ? `Cat: ${cat}` : '', 'Symphonic CSV'].filter(Boolean).join(' • ');
      stage = 'Released';
    } else {
      const idxTitle = col(['title', 'track', 'song']);
      const idxArtist = col(['artist']);
      const idxIsrc = col(['isrc']);
      const idxDate = col(['date', 'release']);
      const idxGenre = col(['genre']);
      const idxUpc = col(['upc']);
      const idxStage = col(['stage', 'status']);
      const idxNotes = col(['notes']);

      title = (idxTitle >= 0 ? cols[idxTitle] : cols[0]) || '';
      artist = (idxArtist >= 0 ? cols[idxArtist] : cols[1]) || '';
      isrc = normalizeIsrc((idxIsrc >= 0 ? cols[idxIsrc] : cols[2]) || '');
      releaseDate = (idxDate >= 0 ? cols[idxDate] : cols[3]) || '';
      genre = (idxGenre >= 0 ? cols[idxGenre] : cols[4]) || '';
      upc = (idxUpc >= 0 ? cols[idxUpc] : cols[5]) || '';
      stage = (idxStage >= 0 ? cols[idxStage] : cols[6]) || 'Planning';
      notes = (idxNotes >= 0 ? cols[idxNotes] : cols[7]) || '';
    }

    if (!title.trim()) continue;

    const existingIdx = (isrc && byIsrc.has(isrc) ? byIsrc.get(isrc) : undefined) ?? byTitleArtist.get(keyTA(title, artist));

    if (existingIdx !== undefined) {
      const cur = result[existingIdx];
      const next: TrackEntity = {
        ...cur,
        isrc: cur.isrc || isrc,
        upc: cur.upc || upc,
        genre: cur.genre || genre,
        releaseDate: cur.releaseDate || releaseDate,
        stage: cur.stage === 'Planning' && isSymphonic ? 'Released' : cur.stage,
        notes: cur.notes || notes,
      };
      if (
        next.isrc !== cur.isrc ||
        next.upc !== cur.upc ||
        next.genre !== cur.genre ||
        next.releaseDate !== cur.releaseDate ||
        next.stage !== cur.stage
      ) {
        result[existingIdx] = next;
        updated++;
      }
    } else {
      const id = isrc ? `sym-${isrc}` : `csv-${Date.now()}-${r}`;
      const newTrack: TrackEntity = {
        id,
        title: title.trim(),
        artist: artist.trim(),
        isrc,
        releaseDate: releaseDate.trim(),
        genre: genre.trim(),
        upc: upc.trim(),
        stage: stage.trim() || 'Planning',
        splitsJson: '[]',
        registrationsJson: '{}',
        notes: notes.trim(),
      };
      const newIdx = result.length;
      result.push(newTrack);
      if (isrc) byIsrc.set(isrc, newIdx);
      byTitleArtist.set(keyTA(newTrack.title, newTrack.artist), newIdx);
      added++;
    }
  }

  return { merged: result, added, updated };
}
