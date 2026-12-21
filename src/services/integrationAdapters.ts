import {
  ActiveUrls,
  IntegrationAdapterSnapshot,
  IntegrationConnectionEntity,
} from '../types/models';

export interface AdapterInputs {
  workspaceConnected: boolean;
  workspaceUserEmail?: string;
  tracksCount: number;
  consolidatedCount: number;
  radioDirectoryCount: number;
  radioPitchesCount: number;
  playlistOppCount: number;
  royaltyCount: number;
  djCampaignCount: number;
  existingIntegrations: IntegrationConnectionEntity[];
}

export function buildIntegrationAdapters(inputs: AdapterInputs): IntegrationAdapterSnapshot[] {
  const wsStatus = inputs.workspaceConnected ? 'Connected' : 'Authentication Required';
  const wsAuth = inputs.workspaceConnected
    ? `Authenticated (${inputs.workspaceUserEmail || 'Google OAuth'})`
    : 'In-memory OAuth session required';

  const symphonic = inputs.existingIntegrations.find((i) =>
    i.name.toLowerCase().includes('symphonic')
  );

  return [
    {
      id: 'adapter-promoly',
      name: 'Promoly (DJ Promo Platform)',
      category: 'DJ Promotion',
      status: 'Pending Configuration',
      authStatus: 'No public self-serve OAuth/REST API available',
      capabilities: [
        'Guided promo campaign package builder',
        'Recipient CSV export for manual upload',
        'External portal launch (promoly.com)',
        'Manual engagement, open, download & feedback logging',
      ],
      limitations:
        'Promoly does not publish a public self-serve REST API or open OAuth developer portal. Direct API sync requires private enterprise approval from Promoly.',
      lastSyncIso: '',
      lastSuccessIso: '',
      lastError: '',
      availableActions: [
        { label: 'Open DJ Promo Desk', route: 'DjPromotion' },
        { label: 'Open Promoly Portal', externalUrl: ActiveUrls.PROMOLY },
      ],
    },
    {
      id: 'adapter-gmail',
      name: 'Gmail',
      category: 'Communications',
      status: wsStatus,
      authStatus: wsAuth,
      capabilities: [
        'Create and send label outreach drafts',
        'Prefill DJ & radio submission emails',
        'Track thread handoffs from Radio & Promo desks',
      ],
      limitations: inputs.workspaceConnected
        ? 'Requires explicit human confirmation before sending outreach.'
        : 'Connect Google Workspace to enable live Gmail actions.',
      lastSyncIso: inputs.workspaceConnected ? new Date().toISOString().slice(0, 10) : '',
      lastSuccessIso: inputs.workspaceConnected ? new Date().toISOString().slice(0, 10) : '',
      lastError: '',
      availableActions: [{ label: 'Open Google Workspace', route: 'GoogleWorkspace' }],
    },
    {
      id: 'adapter-gcal',
      name: 'Google Calendar',
      category: 'Scheduling',
      status: wsStatus,
      authStatus: wsAuth,
      capabilities: [
        'Sync release milestones & PRO sprints',
        'Export .ics batch schedules',
        'Create follow-up reminders',
      ],
      limitations: inputs.workspaceConnected
        ? 'Token held strictly in memory for the current session.'
        : 'Sign in with Google to push events directly to Calendar.',
      lastSyncIso: inputs.workspaceConnected ? new Date().toISOString().slice(0, 10) : '',
      lastSuccessIso: inputs.workspaceConnected ? new Date().toISOString().slice(0, 10) : '',
      lastError: '',
      availableActions: [
        { label: 'Open Calendar & Tasks', route: 'Calendar' },
        { label: 'Open Google Workspace', route: 'GoogleWorkspace' },
      ],
    },
    {
      id: 'adapter-gdrive',
      name: 'Google Drive',
      category: 'Asset Storage',
      status: wsStatus,
      authStatus: wsAuth,
      capabilities: [
        'Browse 14-folder Lukulu master structure',
        'Attach promo packs & press assets by URL',
      ],
      limitations: inputs.workspaceConnected
        ? 'Direct file uploads require Drive scope consent.'
        : 'Connect Google Workspace to browse live Drive files.',
      lastSyncIso: inputs.workspaceConnected ? new Date().toISOString().slice(0, 10) : '',
      lastSuccessIso: inputs.workspaceConnected ? new Date().toISOString().slice(0, 10) : '',
      lastError: '',
      availableActions: [
        { label: 'Open Drive Hub', externalUrl: ActiveUrls.DRIVE_WORKSPACE },
        { label: 'Open Google Workspace', route: 'GoogleWorkspace' },
      ],
    },
    {
      id: 'adapter-gcontacts',
      name: 'Google Contacts',
      category: 'CRM & Directory',
      status: wsStatus,
      authStatus: wsAuth,
      capabilities: [
        'Read DJ, radio & industry contacts via People API',
        'Use verified contacts in promo workflows',
      ],
      limitations: inputs.workspaceConnected
        ? 'Read/sync follows granted OAuth People scopes.'
        : 'Authorize Google Contacts in Workspace to pull live contacts.',
      lastSyncIso: inputs.workspaceConnected ? new Date().toISOString().slice(0, 10) : '',
      lastSuccessIso: inputs.workspaceConnected ? new Date().toISOString().slice(0, 10) : '',
      lastError: '',
      availableActions: [{ label: 'Open Google Workspace', route: 'GoogleWorkspace' }],
    },
    {
      id: 'adapter-catalog',
      name: 'Music Catalog & Symphonic CSV',
      category: 'Catalog',
      status: inputs.tracksCount > 0 ? 'Connected' : 'Disconnected',
      authStatus: 'Local IndexedDB + bundled CSV sync',
      capabilities: [
        `${inputs.tracksCount} operational tracks loaded`,
        `${inputs.consolidatedCount} deduplicated ISRC records in PRO HQ`,
        '19-column Symphonic delivery CSV export',
      ],
      limitations:
        symphonic?.liveDetail || 'Manual CSV upload required for Symphonic portal updates.',
      lastSyncIso: symphonic?.lastCheckedIso || '',
      lastSuccessIso: inputs.tracksCount > 0 ? new Date().toISOString().slice(0, 10) : '',
      lastError: '',
      availableActions: [{ label: 'Open Catalog', route: 'Catalog' }],
    },
    {
      id: 'adapter-radio',
      name: 'Radio Portals & SABC Submissions',
      category: 'Radio',
      status: 'Pending Configuration',
      authStatus: 'Manual portal submission workflow',
      capabilities: [
        `${inputs.radioDirectoryCount} stations/portals indexed`,
        `${inputs.radioPitchesCount} active pitches tracked`,
        '10-item release submission checklist & confirmation refs',
      ],
      limitations:
        'Broadcast portals (SABC, Desiree workflow, independent stations) do not expose public submission APIs. Submissions must be completed on official portals and logged with confirmation evidence.',
      lastSyncIso: '',
      lastSuccessIso: '',
      lastError: '',
      availableActions: [{ label: 'Open Radio Plug Desk', route: 'RadioPlug' }],
    },
    {
      id: 'adapter-playlists',
      name: 'Playlist Discovery & Compiler',
      category: 'Playlists',
      status: 'Connected',
      authStatus: 'Local real-catalog engine',
      capabilities: [
        `${inputs.playlistOppCount} curator opportunities tracked`,
        'Intelligent catalog matching (genre, artist, BPM cues)',
        'Curated playlist compiler using verified catalog tracks only',
      ],
      limitations: 'External DSP pitch submission APIs (Spotify for Artists, Apple) remain manual.',
      lastSyncIso: new Date().toISOString().slice(0, 10),
      lastSuccessIso: new Date().toISOString().slice(0, 10),
      lastError: '',
      availableActions: [
        { label: 'Open Playlist Intelligence', route: 'PlaylistIntelligence' },
        { label: 'Spotify for Artists', externalUrl: ActiveUrls.SPOTIFY_FOR_ARTISTS },
      ],
    },
    {
      id: 'adapter-royalties',
      name: 'Royalties & PRO Rights HQ',
      category: 'Rights & Finance',
      status: inputs.royaltyCount > 0 ? 'Connected' : 'Pending Configuration',
      authStatus: 'Local PRO ledger + manual portal filings',
      capabilities: [
        `${inputs.royaltyCount} royalty statements tracked`,
        'SAMRO, CAPASSO, SAMPRA submission prep',
        'Bundled payout & invoice email generator',
      ],
      limitations: 'Live royalty settlement imports from PRO portals require manual CSV/PDF upload.',
      lastSyncIso: '',
      lastSuccessIso: '',
      lastError: '',
      availableActions: [
        { label: 'Open Forms & Rights Desk', route: 'Forms' },
        { label: 'Open Royalties & Deals', route: 'RoyaltiesDeals' },
      ],
    },
  ];
}
