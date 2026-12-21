import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ActivityLogEntry,
  AutomationRuleEntity,
  AutomationTriggerEvent,
  CompiledPlaylistEntity,
  DjCampaignStatus,
  DjPromoCampaignEntity,
  PlaylistOpportunityEntity,
  RadioChecklistItem,
  RadioDirectoryEntryEntity,
} from '../types/models';
import { dbDelete, dbGetAll, dbPut, dbPutMany } from '../data/db';
import { useLukulu } from './LukuluContext';

export function defaultRadioChecklist(): RadioChecklistItem[] {
  return [
    { key: 'audio', label: 'Master WAV / High-Bitrate MP3 ready', checked: false },
    { key: 'cleanVersion', label: 'Radio / Clean edit verified', checked: false },
    { key: 'artwork', label: '3000×3000 JPG cover artwork ready', checked: false },
    { key: 'artistBio', label: 'Artist biography & press kit attached', checked: false },
    { key: 'trackDescription', label: 'Track description & hook summary ready', checked: false },
    { key: 'genre', label: 'Primary & sub-genre clearly stated', checked: false },
    { key: 'releaseDate', label: 'Official release date confirmed', checked: false },
    { key: 'isrc', label: '12-character ISRC verified', checked: false },
    { key: 'explicitFlag', label: 'Explicit / Clean content flag set', checked: false },
    { key: 'contactDetails', label: 'Label / A&R contact details included', checked: false },
  ];
}

function defaultRadioDirectory(): RadioDirectoryEntryEntity[] {
  return [
    {
      id: 'rd-desiree',
      name: 'Desiree Submission Workflow',
      type: 'Desiree Workflow',
      websiteUrl: '',
      submissionUrl: '',
      contactInfo: 'Verify direct contact in Google Contacts / CRM before sending',
      requirements: 'Complete 10-item release checklist before submission.',
      supportedFormats: 'WAV / 320kbps MP3',
      genres: 'Afro House, Afro Tech, Deep House, Amapiano',
      deadline: 'Rolling',
      loginRef: 'Manual email / portal workflow',
      lastSubmissionDate: '',
      status: 'Pending Verification',
      notes: 'Preserve existing Desiree submission workflow. Log confirmation reference after manual send.',
    },
    {
      id: 'rd-metro',
      name: 'Metro FM (SABC)',
      type: 'SABC',
      websiteUrl: 'https://www.metrofm.co.za',
      submissionUrl: 'https://www.metrofm.co.za',
      contactInfo: 'Confirm current music compiler via official station portal',
      requirements: 'Broadcast master, clean version, SAMRO/SAMPRA metadata, ISRC, bio.',
      supportedFormats: 'MP3 320kbps / WAV',
      genres: 'Afro House, Deep House, Amapiano, Soulful House',
      deadline: 'Check official SABC playlist cycle',
      loginRef: 'No public API — manual submission',
      lastSubmissionDate: '',
      status: 'Pending Verification',
      notes: 'Verify active submission form/email before dispatching.',
    },
    {
      id: 'rd-5fm',
      name: '5FM (SABC)',
      type: 'SABC',
      websiteUrl: 'https://www.5fm.co.za',
      submissionUrl: 'https://www.5fm.co.za',
      contactInfo: 'Use official 5FM music submission channel',
      requirements: 'Clean edit, high-res artwork, press note, ISRC.',
      supportedFormats: 'MP3 320kbps / Streaming Link',
      genres: 'Electronic, Afro Tech, Afro House, Dance',
      deadline: 'Check weekly playlist intake',
      loginRef: 'No public API — manual submission',
      lastSubmissionDate: '',
      status: 'Pending Verification',
      notes: 'Best fit for club-ready crossover singles and Afro Tech.',
    },
    {
      id: 'rd-ukhozi',
      name: 'Ukhozi FM (SABC)',
      type: 'SABC',
      websiteUrl: 'https://www.ukhozifm.co.za',
      submissionUrl: 'https://www.ukhozifm.co.za',
      contactInfo: 'Verify music committee contact via official portal',
      requirements: 'SAMRO-cleared metadata, clean edit, bio, ISRC.',
      supportedFormats: 'WAV / MP3 320kbps',
      genres: 'Afro House, Gqom, Amapiano, Maskandi fusion',
      deadline: 'Rolling intake',
      loginRef: 'No public API — manual submission',
      lastSubmissionDate: '',
      status: 'Pending Verification',
      notes: 'Strong KZN / Durban regional relevance for Lukulu Recordings.',
    },
    {
      id: 'rd-gagasi',
      name: 'Gagasi FM',
      type: 'Independent',
      websiteUrl: 'https://www.gagasi995.co.za',
      submissionUrl: 'https://www.gagasi995.co.za',
      contactInfo: 'Verify music compiler via official website',
      requirements: 'Clean edit, press kit, ISRC, KZN connection note.',
      supportedFormats: 'MP3 320kbps / WAV',
      genres: 'Afro House, Gqom, Deep House, Amapiano',
      deadline: 'Rolling intake',
      loginRef: 'Manual submission',
      lastSubmissionDate: '',
      status: 'Pending Verification',
      notes: 'Key Durban commercial radio target.',
    },
    {
      id: 'rd-kaya',
      name: 'Kaya 959',
      type: 'Independent',
      websiteUrl: 'https://www.kaya959.co.za',
      submissionUrl: 'https://www.kaya959.co.za',
      contactInfo: 'Verify music department contact via official website',
      requirements: 'Broadcast edit, cover art, bio, ISRC.',
      supportedFormats: 'MP3 320kbps / WAV',
      genres: 'Soulful House, Deep House, Afro House',
      deadline: 'Rolling intake',
      loginRef: 'Manual submission',
      lastSubmissionDate: '',
      status: 'Pending Verification',
      notes: 'Ideal for deeper soulful & melodic catalog singles.',
    },
    {
      id: 'rd-yfm',
      name: 'YFM',
      type: 'Independent',
      websiteUrl: 'https://www.yfm.co.za',
      submissionUrl: 'https://www.yfm.co.za',
      contactInfo: 'Verify official music submission route on yfm.co.za',
      requirements: 'Clean edit, artist bio, artwork, ISRC.',
      supportedFormats: 'MP3 320kbps / Link',
      genres: 'Amapiano, Afro Tech, Afro House, Dance',
      deadline: 'Rolling intake',
      loginRef: 'Manual submission',
      lastSubmissionDate: '',
      status: 'Pending Verification',
      notes: 'Youth-focused Gauteng electronic & urban audience.',
    },
    {
      id: 'rd-promoly-portal',
      name: 'Promoly DJ Promo Portal',
      type: 'Portal',
      websiteUrl: 'https://promoly.com',
      submissionUrl: 'https://promoly.com',
      contactInfo: 'Account managed manually inside Promoly',
      requirements: 'Audio, artwork, recipient CSV list, approved promo copy.',
      supportedFormats: 'WAV / MP3 320kbps',
      genres: 'Afro House, Afro Tech, Deep House, Electronic',
      deadline: 'Per campaign launch',
      loginRef: 'Manual portal (no public API)',
      lastSubmissionDate: '',
      status: 'Active',
      notes: 'Build campaign package inside DJ Promotion & Promoly before uploading manually.',
    },
  ];
}

function defaultAutomationRules(): AutomationRuleEntity[] {
  return [
    {
      id: 'rule-new-release',
      name: 'New Release Readiness Workflow',
      description: 'Automatically queues metadata verification, split sheet review, and promo preparation when a new release is added.',
      triggerEvent: 'NEW_RELEASE',
      enabled: true,
      requiresApproval: false,
      autoTasksTemplate: 'Verify ISRC/UPC, confirm 100% splits, queue PRO & DJ promo prep',
      lastTriggeredIso: '',
      runCount: 0,
    },
    {
      id: 'rule-dj-sent',
      name: 'DJ Promo Follow-Up Generator',
      description: 'Schedules a 7-day follow-up & engagement logging task whenever an approved DJ campaign is marked Sent.',
      triggerEvent: 'DJ_CAMPAIGN_SENT',
      enabled: true,
      requiresApproval: true,
      autoTasksTemplate: 'Log DJ opens, downloads & feedback; follow up key tastemakers (+7 days)',
      lastTriggeredIso: '',
      runCount: 0,
    },
    {
      id: 'rule-radio-submitted',
      name: 'Radio Submission Follow-Up Generator',
      description: 'Creates a 10-day follow-up check when a radio submission is logged as Submitted with confirmation reference.',
      triggerEvent: 'RADIO_SUBMITTED',
      enabled: true,
      requiresApproval: false,
      autoTasksTemplate: 'Follow up station music compiler & update pitch status (+10 days)',
      lastTriggeredIso: '',
      runCount: 0,
    },
    {
      id: 'rule-incomplete-reg',
      name: 'Incomplete PRO Registration Alert',
      description: 'Creates a high-priority task for tracks lacking SAMRO / CAPASSO / SAMPRA submission evidence.',
      triggerEvent: 'INCOMPLETE_REGISTRATION',
      enabled: true,
      requiresApproval: false,
      autoTasksTemplate: 'Complete PRO registration evidence in Forms & Rights Desk',
      lastTriggeredIso: '',
      runCount: 0,
    },
    {
      id: 'rule-royalty-imported',
      name: 'Royalty Reconciliation Review',
      description: 'Generates a reconciliation review task when royalty statement items are added or flagged below 100%.',
      triggerEvent: 'ROYALTY_IMPORTED',
      enabled: false,
      requiresApproval: true,
      autoTasksTemplate: 'Verify payout threshold & prepare distributor invoice',
      lastTriggeredIso: '',
      runCount: 0,
    },
  ];
}

export function parseActivityLog(json: string): ActivityLogEntry[] {
  try {
    const arr = JSON.parse(json || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function appendActivityLog(
  json: string,
  action: string,
  detail: string,
  actor = 'DJ Nastor'
): string {
  const existing = parseActivityLog(json);
  const next: ActivityLogEntry[] = [
    { atIso: new Date().toISOString(), actor, action, detail },
    ...existing,
  ].slice(0, 50);
  return JSON.stringify(next);
}

interface OperationsContextValue {
  opsLoading: boolean;
  djCampaigns: DjPromoCampaignEntity[];
  radioDirectory: RadioDirectoryEntryEntity[];
  playlistOpportunities: PlaylistOpportunityEntity[];
  compiledPlaylists: CompiledPlaylistEntity[];
  automationRules: AutomationRuleEntity[];

  // DJ Campaigns
  saveDjCampaign: (campaign: DjPromoCampaignEntity) => Promise<void>;
  deleteDjCampaign: (id: string) => Promise<void>;
  transitionDjCampaignStatus: (
    campaign: DjPromoCampaignEntity,
    nextStatus: DjCampaignStatus,
    note?: string
  ) => Promise<{ ok: boolean; error?: string }>;

  // Radio Directory
  saveRadioDirectoryEntry: (entry: RadioDirectoryEntryEntity) => Promise<void>;
  deleteRadioDirectoryEntry: (id: string) => Promise<void>;

  // Playlist Opportunities
  savePlaylistOpportunity: (opp: PlaylistOpportunityEntity) => Promise<void>;
  deletePlaylistOpportunity: (id: string) => Promise<void>;

  // Compiled Playlists
  saveCompiledPlaylist: (pl: CompiledPlaylistEntity) => Promise<void>;
  deleteCompiledPlaylist: (id: string) => Promise<void>;

  // Automation Rules
  toggleAutomationRule: (id: string) => Promise<void>;
  triggerEventAutomation: (
    event: AutomationTriggerEvent,
    contextLabel: string,
    trackId?: string
  ) => Promise<boolean>;
}

const OperationsContext = createContext<OperationsContextValue | null>(null);

export const OperationsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { addTask, addApproval, notify } = useLukulu();
  const [opsLoading, setOpsLoading] = useState(true);
  const [djCampaigns, setDjCampaigns] = useState<DjPromoCampaignEntity[]>([]);
  const [radioDirectory, setRadioDirectory] = useState<RadioDirectoryEntryEntity[]>([]);
  const [playlistOpportunities, setPlaylistOpportunities] = useState<PlaylistOpportunityEntity[]>([]);
  const [compiledPlaylists, setCompiledPlaylists] = useState<CompiledPlaylistEntity[]>([]);
  const [automationRules, setAutomationRules] = useState<AutomationRuleEntity[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [storedDj, storedRd, storedPlOpp, storedPl, storedRules] = await Promise.all([
          dbGetAll<DjPromoCampaignEntity>('djCampaigns'),
          dbGetAll<RadioDirectoryEntryEntity>('radioDirectory'),
          dbGetAll<PlaylistOpportunityEntity>('playlistOpportunities'),
          dbGetAll<CompiledPlaylistEntity>('compiledPlaylists'),
          dbGetAll<AutomationRuleEntity>('automationRules'),
        ]);
        if (cancelled) return;

        const activeRd = storedRd.length > 0 ? storedRd : defaultRadioDirectory();
        if (storedRd.length === 0) await dbPutMany('radioDirectory', activeRd);

        const activeRules = storedRules.length > 0 ? storedRules : defaultAutomationRules();
        if (storedRules.length === 0) await dbPutMany('automationRules', activeRules);

        setDjCampaigns(storedDj.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso)));
        setRadioDirectory(activeRd);
        setPlaylistOpportunities(storedPlOpp);
        setCompiledPlaylists(storedPl);
        setAutomationRules(activeRules);
      } finally {
        if (!cancelled) setOpsLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const triggerEventAutomation = useCallback(
    async (event: AutomationTriggerEvent, contextLabel: string, trackId = ''): Promise<boolean> => {
      const rule = automationRules.find((r) => r.triggerEvent === event && r.enabled);
      if (!rule) return false;

      const offsetDays = event === 'DJ_CAMPAIGN_SENT' ? 7 : event === 'RADIO_SUBMITTED' ? 10 : 2;
      const dueDate = new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10);

      await addTask({
        title: `[Auto] ${rule.name}: ${contextLabel}`,
        date: dueDate,
        status: 'Open',
        owner: 'DJ Nastor',
        source: `automation:${event.toLowerCase()}`,
        notes: rule.autoTasksTemplate,
        trackId,
        organization: 'Operations',
        generated: true,
      });

      const updated: AutomationRuleEntity = {
        ...rule,
        lastTriggeredIso: new Date().toISOString().slice(0, 10),
        runCount: rule.runCount + 1,
      };
      setAutomationRules((prev) => prev.map((r) => (r.id === rule.id ? updated : r)));
      await dbPut('automationRules', updated);
      return true;
    },
    [automationRules, addTask]
  );

  // --- DJ Campaigns ---
  const saveDjCampaign = useCallback(
    async (campaign: DjPromoCampaignEntity) => {
      const exists = djCampaigns.some((c) => c.id === campaign.id);
      setDjCampaigns((prev) =>
        exists ? prev.map((c) => (c.id === campaign.id ? campaign : c)) : [campaign, ...prev]
      );
      await dbPut('djCampaigns', campaign);
      notify(exists ? `Updated campaign "${campaign.releaseTitle}".` : `Created Draft campaign "${campaign.releaseTitle}".`, 'success');
    },
    [djCampaigns, notify]
  );

  const deleteDjCampaign = useCallback(
    async (id: string) => {
      setDjCampaigns((prev) => prev.filter((c) => c.id !== id));
      await dbDelete('djCampaigns', id);
      notify('DJ campaign removed.', 'info');
    },
    [notify]
  );

  const transitionDjCampaignStatus = useCallback(
    async (
      campaign: DjPromoCampaignEntity,
      nextStatus: DjCampaignStatus,
      note = ''
    ): Promise<{ ok: boolean; error?: string }> => {
      // Explicit approval gate before dispatch
      if (
        (nextStatus === 'Sent' || nextStatus === 'Active') &&
        campaign.approvalRequired &&
        !campaign.approvedBy &&
        !['Approved', 'Scheduled', 'Sent', 'Active'].includes(campaign.status)
      ) {
        return {
          ok: false,
          error: 'Explicit approval is required before a campaign can be marked Sent or Active.',
        };
      }

      const nowIso = new Date().toISOString();
      const today = nowIso.slice(0, 10);
      const updated: DjPromoCampaignEntity = {
        ...campaign,
        status: nextStatus,
        approvedBy: nextStatus === 'Approved' ? 'DJ Nastor' : campaign.approvedBy,
        approvedAtIso: nextStatus === 'Approved' ? nowIso : campaign.approvedAtIso,
        sentDate: nextStatus === 'Sent' && !campaign.sentDate ? today : campaign.sentDate,
        followUpDate:
          nextStatus === 'Sent' && !campaign.followUpDate
            ? new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
            : campaign.followUpDate,
        activityLogJson: appendActivityLog(
          campaign.activityLogJson,
          `Status → ${nextStatus}`,
          note || `Transitioned from ${campaign.status} to ${nextStatus}`
        ),
      };

      setDjCampaigns((prev) => prev.map((c) => (c.id === campaign.id ? updated : c)));
      await dbPut('djCampaigns', updated);

      if (nextStatus === 'Ready for Approval') {
        await addApproval({
          title: `DJ Promo Approval: ${campaign.releaseTitle}`,
          area: 'DJ Promotion',
          owner: 'DJ Nastor',
          dueDate: campaign.scheduledDate || today,
          status: 'Pending',
        });
      } else if (nextStatus === 'Sent') {
        await triggerEventAutomation('DJ_CAMPAIGN_SENT', campaign.releaseTitle, campaign.trackId);
      }

      notify(`Campaign "${campaign.releaseTitle}" moved to ${nextStatus}.`, 'success');
      return { ok: true };
    },
    [addApproval, triggerEventAutomation, notify]
  );

  // --- Radio Directory ---
  const saveRadioDirectoryEntry = useCallback(
    async (entry: RadioDirectoryEntryEntity) => {
      const exists = radioDirectory.some((r) => r.id === entry.id);
      setRadioDirectory((prev) =>
        exists ? prev.map((r) => (r.id === entry.id ? entry : r)) : [entry, ...prev]
      );
      await dbPut('radioDirectory', entry);
      notify(exists ? `Updated "${entry.name}".` : `Added "${entry.name}" to Radio Directory.`, 'success');
    },
    [radioDirectory, notify]
  );

  const deleteRadioDirectoryEntry = useCallback(
    async (id: string) => {
      setRadioDirectory((prev) => prev.filter((r) => r.id !== id));
      await dbDelete('radioDirectory', id);
      notify('Directory entry removed.', 'info');
    },
    [notify]
  );

  // --- Playlist Opportunities ---
  const savePlaylistOpportunity = useCallback(
    async (opp: PlaylistOpportunityEntity) => {
      const exists = playlistOpportunities.some((p) => p.id === opp.id);
      setPlaylistOpportunities((prev) =>
        exists ? prev.map((p) => (p.id === opp.id ? opp : p)) : [opp, ...prev]
      );
      await dbPut('playlistOpportunities', opp);
      notify(exists ? `Updated "${opp.name}".` : `Saved opportunity "${opp.name}".`, 'success');
    },
    [playlistOpportunities, notify]
  );

  const deletePlaylistOpportunity = useCallback(
    async (id: string) => {
      setPlaylistOpportunities((prev) => prev.filter((p) => p.id !== id));
      await dbDelete('playlistOpportunities', id);
      notify('Playlist opportunity removed.', 'info');
    },
    [notify]
  );

  // --- Compiled Playlists ---
  const saveCompiledPlaylist = useCallback(
    async (pl: CompiledPlaylistEntity) => {
      const exists = compiledPlaylists.some((p) => p.id === pl.id);
      setCompiledPlaylists((prev) =>
        exists ? prev.map((p) => (p.id === pl.id ? pl : p)) : [pl, ...prev]
      );
      await dbPut('compiledPlaylists', pl);
      notify(exists ? `Updated playlist "${pl.name}".` : `Created playlist "${pl.name}".`, 'success');
    },
    [compiledPlaylists, notify]
  );

  const deleteCompiledPlaylist = useCallback(
    async (id: string) => {
      setCompiledPlaylists((prev) => prev.filter((p) => p.id !== id));
      await dbDelete('compiledPlaylists', id);
      notify('Compiled playlist removed.', 'info');
    },
    [notify]
  );

  // --- Automation Rules ---
  const toggleAutomationRule = useCallback(
    async (id: string) => {
      const found = automationRules.find((r) => r.id === id);
      if (!found) return;
      const updated = { ...found, enabled: !found.enabled };
      setAutomationRules((prev) => prev.map((r) => (r.id === id ? updated : r)));
      await dbPut('automationRules', updated);
      notify(`Automation rule "${found.name}" ${updated.enabled ? 'enabled' : 'paused'}.`, 'info');
    },
    [automationRules, notify]
  );

  return (
    <OperationsContext.Provider
      value={{
        opsLoading,
        djCampaigns,
        radioDirectory,
        playlistOpportunities,
        compiledPlaylists,
        automationRules,
        saveDjCampaign,
        deleteDjCampaign,
        transitionDjCampaignStatus,
        saveRadioDirectoryEntry,
        deleteRadioDirectoryEntry,
        savePlaylistOpportunity,
        deletePlaylistOpportunity,
        saveCompiledPlaylist,
        deleteCompiledPlaylist,
        toggleAutomationRule,
        triggerEventAutomation,
      }}
    >
      {children}
    </OperationsContext.Provider>
  );
};

export function useOperations() {
  const ctx = useContext(OperationsContext);
  if (!ctx) throw new Error('useOperations must be used inside OperationsProvider');
  return ctx;
}
