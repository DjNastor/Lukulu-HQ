import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppRoute,
  ApprovalItemEntity,
  BackupEntry,
  BrandDealEntity,
  DecisionAuditEntity,
  IntegrationConnectionEntity,
  InviteEntity,
  LabelReferenceData,
  RadioPitchEntity,
  ResearchReportEntity,
  RoyaltyStatementEntity,
  SocialPostEntity,
  TaskEntity,
  TrackEntity,
  VaultAuditLogEntity,
  VaultCategoryEntity,
  VaultPlatformEntity,
  WorkspaceProfileEntity,
  isValidIsrcFormat,
  normalizeIsrc,
} from '../types/models';
import {
  defaultApprovals,
  defaultBrandDeals,
  defaultIntegrations,
  defaultInvites,
  defaultRadioPitches,
  defaultRoyaltyStatements,
  defaultSocialPosts,
  defaultVaultCategories,
  defaultVaultPlatforms,
  defaultWorkspaceProfile,
  mergeSymphonicCatalogCsv,
  parseBackupEntries,
} from '../data/seedData';
import { dbDelete, dbGet, dbGetAll, dbPut, dbPutMany, dbReplaceAll } from '../data/db';
import {
  buildIcsBatch,
  copyTextToClipboard,
  csvEscape,
  downloadTextFile,
  openExternalUrl,
  sanitizeLaunchUrl,
} from '../utils/browserActions';
import {
  computePasswordFingerprint,
  decryptBackupEnvelope,
  decryptLocalSecret,
  encryptBackupEnvelope,
  encryptLocalSecret,
  evaluatePasswordStrength,
  hashPasscode,
  verifyPasscode,
} from '../utils/vaultCrypto';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}

export interface GithubSyncInfo {
  fullName: string;
  description: string;
  stars: number;
  openIssues: number;
  defaultBranch: string;
  pushedAt: string;
  htmlUrl: string;
  issues: Array<{ number: number; title: string; url: string; state: string }>;
}

interface LukuluContextValue {
  loading: boolean;
  route: AppRoute;
  setRoute: (route: AppRoute) => void;
  intelligenceOpen: boolean;
  setIntelligenceOpen: (open: boolean) => void;
  toasts: ToastItem[];
  notify: (message: string, tone?: 'info' | 'success' | 'error') => void;
  dismissToast: (id: string) => void;

  // Entities
  profile: WorkspaceProfileEntity;
  tracks: TrackEntity[];
  tasks: TaskEntity[];
  invites: InviteEntity[];
  brandDeals: BrandDealEntity[];
  socialPosts: SocialPostEntity[];
  royaltyStatements: RoyaltyStatementEntity[];
  radioPitches: RadioPitchEntity[];
  approvals: ApprovalItemEntity[];
  integrations: IntegrationConnectionEntity[];
  vaultCategories: VaultCategoryEntity[];
  vaultPlatforms: VaultPlatformEntity[];
  vaultAuditLogs: VaultAuditLogEntity[];
  researchReports: ResearchReportEntity[];
  decisionAudits: DecisionAuditEntity[];

  // Vault security state
  vaultUnlocked: boolean;
  hasMasterPasscode: boolean;
  autoLockRemainingSeconds: number;
  clipboardClearRemainingSeconds: number;
  lockoutSeconds: number;
  lockVault: () => void;
  unlockVaultWithPasscode: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  setupOrChangePasscode: (newPasscode: string, currentPasscode?: string) => Promise<{ ok: boolean; error?: string }>;
  unlockVaultWithSession: () => void;
  setVaultRole: (role: string) => void;
  setAutoLockMinutes: (minutes: number) => void;
  decryptVaultPassword: (platform: VaultPlatformEntity) => Promise<string | null>;
  copyVaultPassword: (platform: VaultPlatformEntity) => Promise<void>;
  recordVaultEvent: (platformId: string, platformName: string, actionType: string, detail: string) => Promise<void>;
  saveVaultPlatform: (params: {
    existingId?: string | null;
    platformName: string;
    websiteUrl: string;
    categoryName: string;
    accountLabel: string;
    username: string;
    email: string;
    plainPassword: string;
    keepExistingWhenBlank: boolean;
    mfaEnabled: boolean;
    description: string;
    notes: string;
    accountRef: string;
    isFavorite: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  deleteVaultPlatform: (platform: VaultPlatformEntity) => Promise<void>;
  toggleVaultFavorite: (platform: VaultPlatformEntity) => Promise<void>;
  openVaultWebsite: (platform: VaultPlatformEntity) => Promise<void>;
  createVaultCategory: (name: string, description: string) => Promise<{ ok: boolean; error?: string }>;
  exportEncryptedVaultBackup: (passphrase: string, includeCredentials: boolean) => Promise<void>;
  importEncryptedVaultBackup: (rawEnvelope: string, passphrase: string) => Promise<{ ok: boolean; message: string }>;

  // Profile / Settings
  updateProfile: (patch: Partial<WorkspaceProfileEntity>) => Promise<void>;
  toggleChecklistItem: (index: number) => Promise<void>;

  // Tracks CRUD
  saveTrack: (track: TrackEntity) => Promise<{ ok: boolean; error?: string }>;
  deleteTrack: (id: string) => Promise<void>;
  importCatalogCsv: (csvText: string) => Promise<{ added: number; updated: number }>;
  reSyncSymphonicCatalog: () => Promise<{ added: number; updated: number }>;
  exportCatalogCsv: () => void;
  exportSymphonicCsv: () => void;

  // Tasks CRUD
  addTask: (task: Omit<TaskEntity, 'id'>) => Promise<void>;
  toggleTaskStatus: (task: TaskEntity) => Promise<void>;
  markTasksDone: (taskIds: string[]) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  generateReviewSchedule: (opts: {
    startDate: string;
    endDate: string;
    frequency: 'Daily' | 'Weekdays';
    orgs: string[];
  }) => Promise<number>;
  exportTasksIcs: (subset?: TaskEntity[]) => void;

  // Invites CRUD
  addInvite: (invite: Omit<InviteEntity, 'id'>) => Promise<void>;
  updateInviteStatus: (id: string, status: string) => Promise<void>;
  bulkUpdateInviteStatus: (ids: string[], status: string) => Promise<void>;
  deleteInvite: (id: string) => Promise<void>;
  exportInvitesCsv: () => void;
  exportInvitesJson: () => void;

  // Brand Deals
  addBrandDeal: (deal: Omit<BrandDealEntity, 'id'>) => Promise<void>;
  updateBrandDeal: (deal: BrandDealEntity) => Promise<void>;
  deleteBrandDeal: (id: string) => Promise<void>;

  // Social Desk
  addSocialPost: (post: Omit<SocialPostEntity, 'id'>) => Promise<void>;
  updateSocialPost: (post: SocialPostEntity) => Promise<void>;
  toggleSocialPosted: (post: SocialPostEntity) => Promise<void>;
  deleteSocialPost: (id: string) => Promise<void>;
  exportSocialCsv: () => void;

  // Royalties
  saveRoyaltyStatement: (st: RoyaltyStatementEntity) => Promise<void>;
  deleteRoyaltyStatement: (id: string) => Promise<void>;

  // Radio Pitches
  addRadioPitch: (pitch: Omit<RadioPitchEntity, 'id'>) => Promise<void>;
  updateRadioPitch: (pitch: RadioPitchEntity) => Promise<void>;
  deleteRadioPitch: (id: string) => Promise<void>;

  // Approvals
  addApproval: (item: Omit<ApprovalItemEntity, 'id'>) => Promise<void>;
  updateApprovalStatus: (id: string, status: string) => Promise<void>;
  deleteApproval: (id: string) => Promise<void>;

  // Integrations & GitHub
  githubInfo: GithubSyncInfo | null;
  verifyingAll: boolean;
  verifyAllIntegrations: () => Promise<void>;
  verifyIntegration: (conn: IntegrationConnectionEntity) => Promise<void>;
  toggleIntegrationSessionVerified: (id: string) => Promise<void>;
  syncGithubRepo: () => Promise<void>;

  // Intelligence persistence
  saveResearchReport: (report: ResearchReportEntity) => Promise<void>;
  deleteResearchReport: (id: string) => Promise<void>;
  saveDecisionAudits: (audits: DecisionAuditEntity[]) => Promise<void>;
  markDecisionAuditApplied: (id: string) => Promise<void>;

  // Full backup
  exportFullBackupJson: () => void;
  importFullBackupJson: (jsonText: string, replaceExisting: boolean) => Promise<{ tracks: number; tasks: number }>;

  // Catalog target shortcut
  catalogHighlightTrackId: string | null;
  setCatalogHighlightTrackId: (id: string | null) => void;
}

const LukuluContext = createContext<LukuluContextValue | null>(null);

export const LukuluProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [route, setRoute] = useState<AppRoute>('Dashboard');
  const [intelligenceOpen, setIntelligenceOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [catalogHighlightTrackId, setCatalogHighlightTrackId] = useState<string | null>(null);

  const [profile, setProfile] = useState<WorkspaceProfileEntity>(defaultWorkspaceProfile);
  const [tracks, setTracks] = useState<TrackEntity[]>([]);
  const [tasks, setTasks] = useState<TaskEntity[]>([]);
  const [invites, setInvites] = useState<InviteEntity[]>([]);
  const [brandDeals, setBrandDeals] = useState<BrandDealEntity[]>([]);
  const [socialPosts, setSocialPosts] = useState<SocialPostEntity[]>([]);
  const [royaltyStatements, setRoyaltyStatements] = useState<RoyaltyStatementEntity[]>([]);
  const [radioPitches, setRadioPitches] = useState<RadioPitchEntity[]>([]);
  const [approvals, setApprovals] = useState<ApprovalItemEntity[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationConnectionEntity[]>([]);
  const [vaultCategories, setVaultCategories] = useState<VaultCategoryEntity[]>([]);
  const [vaultPlatforms, setVaultPlatforms] = useState<VaultPlatformEntity[]>([]);
  const [vaultAuditLogs, setVaultAuditLogs] = useState<VaultAuditLogEntity[]>([]);
  const [researchReports, setResearchReports] = useState<ResearchReportEntity[]>([]);
  const [decisionAudits, setDecisionAudits] = useState<DecisionAuditEntity[]>([]);

  // Vault security state
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const [autoLockRemainingSeconds, setAutoLockRemainingSeconds] = useState(0);
  const [clipboardClearRemainingSeconds, setClipboardClearRemainingSeconds] = useState(0);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const failedAttemptsRef = useRef(0);

  // Hub state
  const [githubInfo, setGithubInfo] = useState<GithubSyncInfo | null>(null);
  const [verifyingAll, setVerifyingAll] = useState(false);

  const notify = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Initial load & seed from bundled public/data files
  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const [
          storedProfile,
          storedTracks,
          storedTasks,
          storedInvites,
          storedDeals,
          storedSocial,
          storedRoyalties,
          storedPitches,
          storedApprovals,
          storedIntegrations,
          storedVaultCats,
          storedVaultPlats,
          storedVaultLogs,
          storedReports,
          storedAudits,
        ] = await Promise.all([
          dbGet<WorkspaceProfileEntity>('profile', 'automation-settings'),
          dbGetAll<TrackEntity>('tracks'),
          dbGetAll<TaskEntity>('tasks'),
          dbGetAll<InviteEntity>('invites'),
          dbGetAll<BrandDealEntity>('brandDeals'),
          dbGetAll<SocialPostEntity>('socialPosts'),
          dbGetAll<RoyaltyStatementEntity>('royaltyStatements'),
          dbGetAll<RadioPitchEntity>('radioPitches'),
          dbGetAll<ApprovalItemEntity>('approvals'),
          dbGetAll<IntegrationConnectionEntity>('integrations'),
          dbGetAll<VaultCategoryEntity>('vaultCategories'),
          dbGetAll<VaultPlatformEntity>('vaultPlatforms'),
          dbGetAll<VaultAuditLogEntity>('vaultAuditLogs'),
          dbGetAll<ResearchReportEntity>('researchReports'),
          dbGetAll<DecisionAuditEntity>('decisionAudits'),
        ]);

        if (cancelled) return;

        let activeProfile = storedProfile ?? defaultWorkspaceProfile();
        if (!storedProfile) await dbPut('profile', activeProfile);

        let activeTracks = storedTracks;
        let activeTasks = storedTasks;
        if (storedTracks.length === 0) {
          try {
            const [backupRes, csvRes] = await Promise.all([
              fetch('/data/lukulu_hq_backup.json'),
              fetch('/data/symphonic_catalog.csv'),
            ]);
            if (backupRes.ok) {
              const rawEntries = (await backupRes.json()) as BackupEntry[];
              const parsed = parseBackupEntries(rawEntries);
              activeTracks = parsed.tracks;
              activeTasks = parsed.tasks;
              if (parsed.profilePatch) {
                activeProfile = { ...activeProfile, ...parsed.profilePatch };
                await dbPut('profile', activeProfile);
              }
            }
            if (csvRes.ok) {
              const csvText = await csvRes.text();
              const merged = mergeSymphonicCatalogCsv(activeTracks, csvText);
              activeTracks = merged.merged;
            }
            if (activeTracks.length > 0) await dbPutMany('tracks', activeTracks);
            if (activeTasks.length > 0) await dbPutMany('tasks', activeTasks);
          } catch {
            // Seed empty gracefully if static assets unavailable
          }
        }

        const activeInvites = storedInvites.length > 0 ? storedInvites : defaultInvites();
        if (storedInvites.length === 0) await dbPutMany('invites', activeInvites);

        const activeDeals = storedDeals.length > 0 ? storedDeals : defaultBrandDeals();
        if (storedDeals.length === 0) await dbPutMany('brandDeals', activeDeals);

        const activeSocial = storedSocial.length > 0 ? storedSocial : defaultSocialPosts();
        if (storedSocial.length === 0) await dbPutMany('socialPosts', activeSocial);

        const activeRoyalties = storedRoyalties.length > 0 ? storedRoyalties : defaultRoyaltyStatements();
        if (storedRoyalties.length === 0) await dbPutMany('royaltyStatements', activeRoyalties);

        const activePitches = storedPitches.length > 0 ? storedPitches : defaultRadioPitches();
        if (storedPitches.length === 0) await dbPutMany('radioPitches', activePitches);

        const activeApprovals = storedApprovals.length > 0 ? storedApprovals : defaultApprovals();
        if (storedApprovals.length === 0) await dbPutMany('approvals', activeApprovals);

        const activeIntegrations = storedIntegrations.length > 0 ? storedIntegrations : defaultIntegrations();
        if (storedIntegrations.length === 0) await dbPutMany('integrations', activeIntegrations);

        const activeVaultCats = storedVaultCats.length > 0 ? storedVaultCats : defaultVaultCategories();
        if (storedVaultCats.length === 0) await dbPutMany('vaultCategories', activeVaultCats);

        const activeVaultPlats = storedVaultPlats.length > 0 ? storedVaultPlats : defaultVaultPlatforms();
        if (storedVaultPlats.length === 0) await dbPutMany('vaultPlatforms', activeVaultPlats);

        if (cancelled) return;
        setProfile(activeProfile);
        setTracks(activeTracks);
        setTasks(activeTasks);
        setInvites(activeInvites);
        setBrandDeals(activeDeals);
        setSocialPosts(activeSocial);
        setRoyaltyStatements(activeRoyalties);
        setRadioPitches(activePitches);
        setApprovals(activeApprovals);
        setIntegrations(activeIntegrations);
        setVaultCategories([...activeVaultCats].sort((a, b) => a.sortOrder - b.sortOrder));
        setVaultPlatforms(activeVaultPlats);
        setVaultAuditLogs([...storedVaultLogs].sort((a, b) => b.timestampEpochMs - a.timestampEpochMs));
        setResearchReports([...storedReports].sort((a, b) => b.createdAtEpochMs - a.createdAtEpochMs));
        setDecisionAudits([...storedAudits].sort((a, b) => b.createdAtEpochMs - a.createdAtEpochMs));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  // Countdown timers for Vault auto-lock, clipboard auto-clear, and lockout
  useEffect(() => {
    const id = setInterval(() => {
      setAutoLockRemainingSeconds((prev) => {
        if (prev <= 1) {
          if (prev === 1) setVaultUnlocked(false);
          return 0;
        }
        return prev - 1;
      });
      setClipboardClearRemainingSeconds((prev) => {
        if (prev <= 1) {
          if (prev === 1) {
            copyTextToClipboard('').catch(() => {});
          }
          return 0;
        }
        return prev - 1;
      });
      setLockoutSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const updateProfile = useCallback(async (patch: Partial<WorkspaceProfileEntity>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      dbPut('profile', next).catch(() => {});
      return next;
    });
  }, []);

  const toggleChecklistItem = useCallback(async (index: number) => {
    setProfile((prev) => {
      const parts = prev.checklistCsv.split(',').map((s) => s.trim() === 'true');
      while (parts.length < LabelReferenceData.todayChecklistLabels.length) parts.push(false);
      parts[index] = !parts[index];
      const next = { ...prev, checklistCsv: parts.join(',') };
      dbPut('profile', next).catch(() => {});
      return next;
    });
  }, []);

  // --- Vault ---
  const recordVaultEvent = useCallback(
    async (platformId: string, platformName: string, actionType: string, detail: string) => {
      const entry: VaultAuditLogEntity = {
        id: `vlog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        platformId,
        platformName,
        actionType,
        actorEmail: profile.portalLoginEmail,
        detail,
        timestampEpochMs: Date.now(),
      };
      setVaultAuditLogs((prev) => [entry, ...prev].slice(0, 200));
      await dbPut('vaultAuditLogs', entry);
    },
    [profile.portalLoginEmail]
  );

  const lockVault = useCallback(() => {
    setVaultUnlocked(false);
    setAutoLockRemainingSeconds(0);
    notify('Platform Access Vault locked.', 'info');
  }, [notify]);

  const unlockVaultWithSession = useCallback(() => {
    setVaultUnlocked(true);
    setAutoLockRemainingSeconds(Math.max(60, profile.vaultAutoLockMinutes * 60));
    recordVaultEvent('', 'Vault', 'UNLOCK', 'Unlocked via active workspace session').catch(() => {});
    notify('Vault unlocked.', 'success');
  }, [profile.vaultAutoLockMinutes, recordVaultEvent, notify]);

  const unlockVaultWithPasscode = useCallback(
    async (passcode: string): Promise<{ ok: boolean; error?: string }> => {
      if (lockoutSeconds > 0) {
        return { ok: false, error: `Locked out. Try again in ${lockoutSeconds}s.` };
      }
      if (!profile.vaultMasterHash) {
        unlockVaultWithSession();
        return { ok: true };
      }
      const valid = await verifyPasscode(passcode, profile.vaultMasterHash);
      if (valid) {
        failedAttemptsRef.current = 0;
        setVaultUnlocked(true);
        setAutoLockRemainingSeconds(Math.max(60, profile.vaultAutoLockMinutes * 60));
        await recordVaultEvent('', 'Vault', 'UNLOCK', 'Unlocked via master passcode');
        return { ok: true };
      }
      failedAttemptsRef.current += 1;
      if (failedAttemptsRef.current >= 5) {
        failedAttemptsRef.current = 0;
        setLockoutSeconds(30);
        return { ok: false, error: 'Too many attempts. Vault locked for 30s.' };
      }
      return { ok: false, error: `Incorrect passcode (${5 - failedAttemptsRef.current} tries left).` };
    },
    [lockoutSeconds, profile.vaultMasterHash, profile.vaultAutoLockMinutes, unlockVaultWithSession, recordVaultEvent]
  );

  const setupOrChangePasscode = useCallback(
    async (newPasscode: string, currentPasscode?: string): Promise<{ ok: boolean; error?: string }> => {
      if (newPasscode.length < 6) {
        return { ok: false, error: 'Master passcode must be at least 6 characters.' };
      }
      if (profile.vaultMasterHash) {
        const ok = await verifyPasscode(currentPasscode || '', profile.vaultMasterHash);
        if (!ok) return { ok: false, error: 'Current passcode is incorrect.' };
      }
      const hash = await hashPasscode(newPasscode);
      await updateProfile({ vaultMasterHash: hash });
      setVaultUnlocked(true);
      setAutoLockRemainingSeconds(Math.max(60, profile.vaultAutoLockMinutes * 60));
      await recordVaultEvent('', 'Vault', 'PASSCODE_UPDATE', 'Master passcode updated (PBKDF2-SHA256)');
      notify('Vault master passcode saved.', 'success');
      return { ok: true };
    },
    [profile.vaultMasterHash, profile.vaultAutoLockMinutes, updateProfile, recordVaultEvent, notify]
  );

  const setVaultRole = useCallback(
    (role: string) => {
      updateProfile({ vaultRole: role });
      notify(`Vault role set to ${role}.`, 'info');
    },
    [updateProfile, notify]
  );

  const setAutoLockMinutes = useCallback(
    (minutes: number) => {
      const clamped = Math.max(1, Math.min(30, minutes));
      updateProfile({ vaultAutoLockMinutes: clamped });
      if (vaultUnlocked) setAutoLockRemainingSeconds(clamped * 60);
    },
    [updateProfile, vaultUnlocked]
  );

  const decryptVaultPassword = useCallback(
    async (platform: VaultPlatformEntity): Promise<string | null> => {
      if (!vaultUnlocked || !platform.encryptedPassword) return null;
      return decryptLocalSecret(platform.encryptedPassword);
    },
    [vaultUnlocked]
  );

  const copyVaultPassword = useCallback(
    async (platform: VaultPlatformEntity) => {
      if (!vaultUnlocked) {
        notify('Unlock the Vault first to copy passwords.', 'error');
        return;
      }
      const plain = await decryptLocalSecret(platform.encryptedPassword);
      if (!plain) {
        notify('No saved password or unable to decrypt.', 'error');
        return;
      }
      await copyTextToClipboard(plain);
      setClipboardClearRemainingSeconds(30);
      await recordVaultEvent(platform.id, platform.platformName, 'COPY_PASSWORD', 'Copied password (30s auto-clear)');
      notify(`Password copied for ${platform.platformName}. Auto-clears in 30s.`, 'success');
    },
    [vaultUnlocked, notify, recordVaultEvent]
  );

  const openVaultWebsite = useCallback(
    async (platform: VaultPlatformEntity) => {
      const ok = openExternalUrl(platform.websiteUrl);
      if (!ok) {
        notify('Invalid or unsafe platform URL.', 'error');
        return;
      }
      const nowIso = new Date().toISOString().slice(0, 10);
      const updated = { ...platform, lastAccessedIso: nowIso };
      setVaultPlatforms((prev) => prev.map((p) => (p.id === platform.id ? updated : p)));
      await dbPut('vaultPlatforms', updated);
      await recordVaultEvent(platform.id, platform.platformName, 'OPEN_SITE', platform.websiteUrl);
    },
    [notify, recordVaultEvent]
  );

  const toggleVaultFavorite = useCallback(async (platform: VaultPlatformEntity) => {
    const updated = { ...platform, isFavorite: !platform.isFavorite };
    setVaultPlatforms((prev) => prev.map((p) => (p.id === platform.id ? updated : p)));
    await dbPut('vaultPlatforms', updated);
  }, []);

  const saveVaultPlatform = useCallback(
    async (params: {
      existingId?: string | null;
      platformName: string;
      websiteUrl: string;
      categoryName: string;
      accountLabel: string;
      username: string;
      email: string;
      plainPassword: string;
      keepExistingWhenBlank: boolean;
      mfaEnabled: boolean;
      description: string;
      notes: string;
      accountRef: string;
      isFavorite: boolean;
    }): Promise<{ ok: boolean; error?: string }> => {
      if (!params.platformName.trim()) return { ok: false, error: 'Platform name is required.' };
      const safeUrl = sanitizeLaunchUrl(params.websiteUrl);
      if (!safeUrl) return { ok: false, error: 'Valid http/https website URL is required.' };

      const existing = params.existingId ? vaultPlatforms.find((p) => p.id === params.existingId) : undefined;
      let encryptedPassword = existing?.encryptedPassword ?? '';
      let passwordFingerprint = existing?.passwordFingerprint ?? '';
      let passwordStrength = existing?.passwordStrength ?? 'Unset';
      let passwordUpdatedIso = existing?.passwordUpdatedIso ?? '';

      if (params.plainPassword.length > 0) {
        encryptedPassword = await encryptLocalSecret(params.plainPassword);
        passwordFingerprint = await computePasswordFingerprint(params.plainPassword);
        passwordStrength = evaluatePasswordStrength(params.plainPassword);
        passwordUpdatedIso = new Date().toISOString().slice(0, 10);
      } else if (!params.keepExistingWhenBlank) {
        encryptedPassword = '';
        passwordFingerprint = '';
        passwordStrength = 'Unset';
      }

      const entity: VaultPlatformEntity = {
        id: existing?.id ?? `vp-${Date.now()}`,
        platformName: params.platformName.trim(),
        websiteUrl: safeUrl,
        categoryName: params.categoryName || 'Other Services',
        accountLabel: params.accountLabel.trim() || 'Primary Account',
        username: params.username.trim(),
        email: params.email.trim(),
        encryptedPassword,
        passwordFingerprint,
        passwordStrength,
        mfaEnabled: params.mfaEnabled,
        description: params.description.trim(),
        notes: params.notes.trim(),
        accountRef: params.accountRef.trim(),
        isFavorite: params.isFavorite,
        lastAccessedIso: existing?.lastAccessedIso ?? '',
        passwordUpdatedIso,
        ownerUserId: profile.portalLoginEmail,
        createdIso: existing?.createdIso ?? new Date().toISOString().slice(0, 10),
      };

      setVaultPlatforms((prev) =>
        existing ? prev.map((p) => (p.id === entity.id ? entity : p)) : [entity, ...prev]
      );
      await dbPut('vaultPlatforms', entity);
      await recordVaultEvent(
        entity.id,
        entity.platformName,
        existing ? 'UPDATE' : 'CREATE',
        `Saved in ${entity.categoryName}`
      );
      notify(`${entity.platformName} saved to Vault.`, 'success');
      return { ok: true };
    },
    [vaultPlatforms, profile.portalLoginEmail, recordVaultEvent, notify]
  );

  const deleteVaultPlatform = useCallback(
    async (platform: VaultPlatformEntity) => {
      setVaultPlatforms((prev) => prev.filter((p) => p.id !== platform.id));
      await dbDelete('vaultPlatforms', platform.id);
      await recordVaultEvent(platform.id, platform.platformName, 'DELETE', 'Removed from Vault');
      notify(`Deleted ${platform.platformName}.`, 'info');
    },
    [recordVaultEvent, notify]
  );

  const createVaultCategory = useCallback(
    async (name: string, description: string): Promise<{ ok: boolean; error?: string }> => {
      const clean = name.trim();
      if (!clean) return { ok: false, error: 'Category name required.' };
      if (vaultCategories.some((c) => c.name.toLowerCase() === clean.toLowerCase())) {
        return { ok: false, error: 'Category already exists.' };
      }
      const entity: VaultCategoryEntity = {
        id: `cat-custom-${Date.now()}`,
        name: clean,
        description: description.trim() || 'Custom platform category',
        iconKey: 'other',
        isCustom: true,
        sortOrder: 100 + vaultCategories.length,
      };
      setVaultCategories((prev) => [...prev, entity]);
      await dbPut('vaultCategories', entity);
      notify(`Category "${clean}" created.`, 'success');
      return { ok: true };
    },
    [vaultCategories, notify]
  );

  const exportEncryptedVaultBackup = useCallback(
    async (passphrase: string, includeCredentials: boolean) => {
      try {
        const platforms = await Promise.all(
          vaultPlatforms.map(async (p) => {
            const plain = includeCredentials && p.encryptedPassword ? (await decryptLocalSecret(p.encryptedPassword)) || '' : '';
            return {
              id: p.id,
              platformName: p.platformName,
              websiteUrl: p.websiteUrl,
              categoryName: p.categoryName,
              accountLabel: p.accountLabel,
              username: p.username,
              email: p.email,
              passwordPlainForWrappedEnvelope: plain,
              mfaEnabled: p.mfaEnabled,
              description: p.description,
              notes: p.notes,
              accountRef: p.accountRef,
              isFavorite: p.isFavorite,
              lastAccessedIso: p.lastAccessedIso,
              passwordUpdatedIso: p.passwordUpdatedIso,
            };
          })
        );
        const payload = JSON.stringify({
          exportedIso: new Date().toISOString(),
          includeCredentials,
          categories: vaultCategories.filter((c) => c.isCustom).map((c) => c.name),
          platforms,
        });
        const envelope = await encryptBackupEnvelope(payload, passphrase);
        downloadTextFile(
          envelope,
          `lukulu-vault-backup-${new Date().toISOString().slice(0, 10)}.lvault`,
          'application/octet-stream'
        );
        await recordVaultEvent('', 'Vault', 'EXPORT_BACKUP', `Exported ${platforms.length} entries (creds=${includeCredentials})`);
        notify('Encrypted .lvault backup downloaded.', 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Vault export failed.', 'error');
      }
    },
    [vaultPlatforms, vaultCategories, recordVaultEvent, notify]
  );

  const importEncryptedVaultBackup = useCallback(
    async (rawEnvelope: string, passphrase: string): Promise<{ ok: boolean; message: string }> => {
      try {
        const jsonText = await decryptBackupEnvelope(rawEnvelope, passphrase);
        const parsed = JSON.parse(jsonText) as {
          categories?: string[];
          platforms?: Array<Record<string, unknown>>;
        };
        const importedCats = Array.isArray(parsed.categories) ? parsed.categories : [];
        for (const catName of importedCats) {
          if (catName && !vaultCategories.some((c) => c.name.toLowerCase() === catName.toLowerCase())) {
            await createVaultCategory(catName, 'Imported custom category');
          }
        }
        const importedPlatforms = Array.isArray(parsed.platforms) ? parsed.platforms : [];
        const newEntities: VaultPlatformEntity[] = [];
        for (const row of importedPlatforms) {
          const plain = String(row.passwordPlainForWrappedEnvelope || '');
          const enc = plain ? await encryptLocalSecret(plain) : '';
          const fp = plain ? await computePasswordFingerprint(plain) : '';
          const strength = plain ? evaluatePasswordStrength(plain) : 'Unset';
          newEntities.push({
            id: String(row.id || `vp-imp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`),
            platformName: String(row.platformName || ''),
            websiteUrl: sanitizeLaunchUrl(String(row.websiteUrl || '')) || 'https://example.com',
            categoryName: String(row.categoryName || 'Other Services'),
            accountLabel: String(row.accountLabel || 'Primary Account'),
            username: String(row.username || ''),
            email: String(row.email || ''),
            encryptedPassword: enc,
            passwordFingerprint: fp,
            passwordStrength: strength,
            mfaEnabled: Boolean(row.mfaEnabled),
            description: String(row.description || ''),
            notes: String(row.notes || ''),
            accountRef: String(row.accountRef || ''),
            isFavorite: Boolean(row.isFavorite),
            lastAccessedIso: String(row.lastAccessedIso || ''),
            passwordUpdatedIso: String(row.passwordUpdatedIso || ''),
            ownerUserId: profile.portalLoginEmail,
            createdIso: new Date().toISOString().slice(0, 10),
          });
        }
        if (newEntities.length > 0) {
          setVaultPlatforms((prev) => {
            const map = new Map(prev.map((p) => [p.id, p]));
            for (const item of newEntities) map.set(item.id, item);
            return Array.from(map.values());
          });
          await dbPutMany('vaultPlatforms', newEntities);
        }
        await recordVaultEvent('', 'Vault', 'IMPORT_BACKUP', `Imported ${newEntities.length} entries`);
        notify(`Imported ${newEntities.length} vault platforms.`, 'success');
        return { ok: true, message: `Imported ${newEntities.length} platforms.` };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Invalid passphrase or corrupted .lvault file.';
        notify(msg, 'error');
        return { ok: false, message: msg };
      }
    },
    [vaultCategories, createVaultCategory, profile.portalLoginEmail, recordVaultEvent, notify]
  );

  // --- Tracks ---
  const saveTrack = useCallback(
    async (track: TrackEntity): Promise<{ ok: boolean; error?: string }> => {
      if (!track.title.trim()) return { ok: false, error: 'Track title is required.' };
      const cleanIsrc = normalizeIsrc(track.isrc);
      if (!isValidIsrcFormat(cleanIsrc)) {
        return { ok: false, error: 'Invalid ISRC format (expected 12 chars like ZAA012345678).' };
      }
      if (cleanIsrc) {
        const dup = tracks.find((t) => t.id !== track.id && normalizeIsrc(t.isrc) === cleanIsrc);
        if (dup) {
          return { ok: false, error: `Duplicate ISRC already assigned to "${dup.title}".` };
        }
      }
      const entity: TrackEntity = { ...track, isrc: cleanIsrc };
      const isNew = !tracks.some((t) => t.id === entity.id);
      setTracks((prev) => (isNew ? [entity, ...prev] : prev.map((t) => (t.id === entity.id ? entity : t))));
      await dbPut('tracks', entity);

      // Auto-create metadata task if enabled and missing ISRC/UPC
      if (isNew && profile.autoCreate && (!entity.isrc || !entity.upc)) {
        const autoTask: TaskEntity = {
          id: `task-meta-${Date.now()}`,
          title: `Complete metadata (ISRC/UPC) for ${entity.title}`,
          date: new Date().toISOString().slice(0, 10),
          status: 'Open',
          owner: 'DJ Nastor',
          source: 'metadata-auto',
          notes: `Missing ${[!entity.isrc ? 'ISRC' : '', !entity.upc ? 'UPC' : ''].filter(Boolean).join(' & ')}`,
          trackId: entity.id,
          organization: 'Metadata',
          generated: true,
        };
        setTasks((prev) => [autoTask, ...prev]);
        await dbPut('tasks', autoTask);
      }

      notify(isNew ? `Added "${entity.title}".` : `Updated "${entity.title}".`, 'success');
      return { ok: true };
    },
    [tracks, profile.autoCreate, notify]
  );

  const deleteTrack = useCallback(
    async (id: string) => {
      setTracks((prev) => prev.filter((t) => t.id !== id));
      await dbDelete('tracks', id);
      notify('Track removed from catalog.', 'info');
    },
    [notify]
  );

  const importCatalogCsv = useCallback(
    async (csvText: string) => {
      const { merged, added, updated } = mergeSymphonicCatalogCsv(tracks, csvText);
      setTracks(merged);
      await dbReplaceAll('tracks', merged);
      notify(`CSV merged: ${added} added, ${updated} updated.`, 'success');
      return { added, updated };
    },
    [tracks, notify]
  );

  const reSyncSymphonicCatalog = useCallback(async () => {
    try {
      const res = await fetch('/data/symphonic_catalog.csv');
      if (!res.ok) throw new Error('Could not read bundled symphonic_catalog.csv');
      const csvText = await res.text();
      const { merged, added, updated } = mergeSymphonicCatalogCsv(tracks, csvText);
      setTracks(merged);
      await dbReplaceAll('tracks', merged);
      notify(`Symphonic catalog synced: ${added} added, ${updated} updated.`, 'success');
      return { added, updated };
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Symphonic sync failed.', 'error');
      return { added: 0, updated: 0 };
    }
  }, [tracks, notify]);

  const exportCatalogCsv = useCallback(() => {
    const header = ['Title', 'Artist', 'ISRC', 'Release Date', 'Genre', 'UPC', 'Stage', 'Notes'];
    const lines = [
      header.join(','),
      ...tracks.map((t) =>
        [t.title, t.artist, t.isrc, t.releaseDate, t.genre, t.upc, t.stage, t.notes].map(csvEscape).join(',')
      ),
    ];
    downloadTextFile(lines.join('\r\n'), `lukulu-catalog-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8');
    notify(`Exported ${tracks.length} tracks to CSV.`, 'success');
  }, [tracks, notify]);

  const exportSymphonicCsv = useCallback(() => {
    const header = [
      'Label Name',
      'Catalog #',
      'UPC',
      'Release Name',
      'Release Version',
      'Release Artist',
      'Release Date',
      'Release Genre',
      'Release Subgenre',
      'Track',
      'ISRC',
      'Song Name',
      'Mix Version',
      'Primary Artists',
      'Featuring Artists',
      'Remixers',
      'Track Length',
      'Song Genre',
      'Song Subgenre',
    ];
    const lines = [
      header.map(csvEscape).join(','),
      ...tracks.map((t, idx) => {
        const genreParts = (t.genre || 'Electronic').split(/[•/]/).map((s) => s.trim());
        const mainGenre = genreParts[0] || 'Electronic';
        const subGenre = genreParts[1] || (mainGenre.toLowerCase().includes('afro') ? 'Afro House' : 'Electronic');
        const mixMatch = t.title.match(/\(([^)]+)\)\s*$/);
        const songName = mixMatch ? t.title.replace(/\s*\([^)]+\)\s*$/, '').trim() : t.title;
        const mixVersion = mixMatch ? mixMatch[1] : 'Original Mix';
        const catNum = `LR-${String(idx + 1).padStart(4, '0')}`;
        return [
          'Lukulu Recordings',
          catNum,
          t.upc,
          songName,
          '',
          t.artist || 'Lukulu Recordings',
          t.releaseDate,
          mainGenre,
          subGenre,
          1,
          t.isrc,
          songName,
          mixVersion,
          t.artist || 'Lukulu Recordings',
          '',
          '',
          '',
          mainGenre,
          subGenre,
        ]
          .map(csvEscape)
          .join(',');
      }),
    ];
    downloadTextFile(
      lines.join('\r\n'),
      `lukulu-symphonic-delivery-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8'
    );
    notify(`Exported ${tracks.length} tracks in 19-column Symphonic delivery CSV.`, 'success');
  }, [tracks, notify]);

  // --- Tasks ---
  const addTask = useCallback(
    async (task: Omit<TaskEntity, 'id'>) => {
      const entity: TaskEntity = { id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, ...task };
      setTasks((prev) => [entity, ...prev]);
      await dbPut('tasks', entity);
      notify('Task added to queue.', 'success');
    },
    [notify]
  );

  const toggleTaskStatus = useCallback(async (task: TaskEntity) => {
    const nextStatus = task.status === 'Done' ? 'Open' : 'Done';
    const updated = { ...task, status: nextStatus };
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    await dbPut('tasks', updated);
  }, []);

  const markTasksDone = useCallback(
    async (taskIds: string[]) => {
      if (taskIds.length === 0) return;
      const setIds = new Set(taskIds);
      const updatedRows: TaskEntity[] = [];
      setTasks((prev) =>
        prev.map((t) => {
          if (setIds.has(t.id) && t.status !== 'Done') {
            const next = { ...t, status: 'Done' };
            updatedRows.push(next);
            return next;
          }
          return t;
        })
      );
      if (updatedRows.length > 0) await dbPutMany('tasks', updatedRows);
      notify(`Marked ${updatedRows.length} tasks Done.`, 'success');
    },
    [notify]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      setTasks((prev) => prev.filter((t) => t.id !== id));
      await dbDelete('tasks', id);
      notify('Task deleted.', 'info');
    },
    [notify]
  );

  const generateReviewSchedule = useCallback(
    async (opts: { startDate: string; endDate: string; frequency: 'Daily' | 'Weekdays'; orgs: string[] }) => {
      const start = new Date(opts.startDate || new Date().toISOString().slice(0, 10));
      const end = new Date(opts.endDate || new Date(start.getTime() + 13 * 86400000).toISOString().slice(0, 10));
      const dates: string[] = [];
      for (let d = new Date(start); d <= end && dates.length < 90; d.setDate(d.getDate() + 1)) {
        const dow = d.getDay();
        if (opts.frequency === 'Weekdays' && (dow === 0 || dow === 6)) continue;
        dates.push(d.toISOString().slice(0, 10));
      }
      if (dates.length === 0) return 0;

      const selectedOrgs = opts.orgs.length > 0 ? opts.orgs : ['SAMRO Work', 'CAPASSO'];
      const targetTracks = tracks.slice(0, dates.length * 2);
      const newTasks: TaskEntity[] = [];
      dates.forEach((date, idx) => {
        const org = selectedOrgs[idx % selectedOrgs.length];
        const track = targetTracks[idx % Math.max(1, targetTracks.length)];
        newTasks.push({
          id: `sched-${date}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
          title: track ? `${org} Review: ${track.title}` : `${org} Catalog Rights Audit`,
          date,
          status: 'Open',
          owner: 'DJ Nastor',
          source: `rights-sprint-${org.toLowerCase().replace(/\s+/g, '-')}`,
          notes: `Automated ${opts.frequency.toLowerCase()} sprint review (${org})`,
          trackId: track?.id ?? '',
          organization: org,
          generated: true,
        });
      });

      setTasks((prev) => [...newTasks, ...prev]);
      await dbPutMany('tasks', newTasks);
      await updateProfile({
        sprintStartDate: opts.startDate,
        sprintEndDate: opts.endDate,
        frequency: opts.frequency,
        selectedOrgsCsv: selectedOrgs.join(','),
        plannedRatePerDay: 1,
      });
      notify(`Generated ${newTasks.length} scheduled review tasks.`, 'success');
      return newTasks.length;
    },
    [tracks, updateProfile, notify]
  );

  const exportTasksIcs = useCallback(
    (subset?: TaskEntity[]) => {
      const target = (subset ?? tasks.filter((t) => t.status !== 'Done')).slice(0, 100);
      const ics = buildIcsBatch(
        target.map((t) => ({
          id: t.id,
          summary: t.title,
          description: `${t.organization ? `[${t.organization}] ` : ''}${t.notes || t.source}`,
          date: t.date || new Date().toISOString().slice(0, 10),
        }))
      );
      downloadTextFile(ics, `lukulu-tasks-${new Date().toISOString().slice(0, 10)}.ics`, 'text/calendar;charset=utf-8');
      notify(`Exported ${target.length} tasks to .ics calendar file.`, 'success');
    },
    [tasks, notify]
  );

  // --- Invites ---
  const addInvite = useCallback(
    async (invite: Omit<InviteEntity, 'id'>) => {
      const entity: InviteEntity = { id: `inv-${Date.now()}`, ...invite };
      setInvites((prev) => [entity, ...prev]);
      await dbPut('invites', entity);
      notify(`Invite logged for ${entity.name}.`, 'success');
    },
    [notify]
  );

  const updateInviteStatus = useCallback(async (id: string, status: string) => {
    setInvites((prev) => {
      const next = prev.map((i) => (i.id === id ? { ...i, status } : i));
      const found = next.find((i) => i.id === id);
      if (found) dbPut('invites', found).catch(() => {});
      return next;
    });
  }, []);

  const bulkUpdateInviteStatus = useCallback(
    async (ids: string[], status: string) => {
      const setIds = new Set(ids);
      const updated: InviteEntity[] = [];
      setInvites((prev) =>
        prev.map((i) => {
          if (setIds.has(i.id)) {
            const next = { ...i, status };
            updated.push(next);
            return next;
          }
          return i;
        })
      );
      if (updated.length > 0) await dbPutMany('invites', updated);
      notify(`Updated ${updated.length} invites to "${status}".`, 'success');
    },
    [notify]
  );

  const deleteInvite = useCallback(
    async (id: string) => {
      setInvites((prev) => prev.filter((i) => i.id !== id));
      await dbDelete('invites', id);
      notify('Invite removed.', 'info');
    },
    [notify]
  );

  const exportInvitesCsv = useCallback(() => {
    const lines = [
      ['Name', 'Platform', 'Date Invited', 'Source', 'Status', 'Notes'].join(','),
      ...invites.map((i) => [i.name, i.platform, i.dateInvited, i.source, i.status, i.notes].map(csvEscape).join(',')),
    ];
    downloadTextFile(lines.join('\r\n'), `lukulu-invites-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8');
    notify('Invites CSV exported.', 'success');
  }, [invites, notify]);

  const exportInvitesJson = useCallback(() => {
    downloadTextFile(JSON.stringify(invites, null, 2), `lukulu-invites-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
    notify('Invites JSON exported.', 'success');
  }, [invites, notify]);

  // --- Brand Deals ---
  const addBrandDeal = useCallback(
    async (deal: Omit<BrandDealEntity, 'id'>) => {
      const entity: BrandDealEntity = { id: `deal-${Date.now()}`, ...deal };
      setBrandDeals((prev) => [entity, ...prev]);
      await dbPut('brandDeals', entity);
      notify(`Added brand deal: ${entity.brand}.`, 'success');
    },
    [notify]
  );

  const updateBrandDeal = useCallback(async (deal: BrandDealEntity) => {
    setBrandDeals((prev) => prev.map((d) => (d.id === deal.id ? deal : d)));
    await dbPut('brandDeals', deal);
  }, []);

  const deleteBrandDeal = useCallback(
    async (id: string) => {
      setBrandDeals((prev) => prev.filter((d) => d.id !== id));
      await dbDelete('brandDeals', id);
    },
    []
  );

  // --- Social Posts ---
  const addSocialPost = useCallback(
    async (post: Omit<SocialPostEntity, 'id'>) => {
      const entity: SocialPostEntity = { id: `soc-${Date.now()}`, ...post };
      setSocialPosts((prev) => [entity, ...prev]);
      await dbPut('socialPosts', entity);
      notify('Post scheduled.', 'success');
    },
    [notify]
  );

  const updateSocialPost = useCallback(async (post: SocialPostEntity) => {
    setSocialPosts((prev) => prev.map((p) => (p.id === post.id ? post : p)));
    await dbPut('socialPosts', post);
  }, []);

  const toggleSocialPosted = useCallback(async (post: SocialPostEntity) => {
    const updated = { ...post, completed: !post.completed };
    setSocialPosts((prev) => prev.map((p) => (p.id === post.id ? updated : p)));
    await dbPut('socialPosts', updated);
  }, []);

  const deleteSocialPost = useCallback(
    async (id: string) => {
      setSocialPosts((prev) => prev.filter((p) => p.id !== id));
      await dbDelete('socialPosts', id);
    },
    []
  );

  const exportSocialCsv = useCallback(() => {
    const interpolate = (blueprint: string, vars: string) => {
      let out = blueprint;
      for (const pair of vars.split(',')) {
        const eqIdx = pair.indexOf('=');
        if (eqIdx > 0) {
          const k = pair.slice(0, eqIdx).trim();
          const v = pair.slice(eqIdx + 1).trim();
          if (k) out = out.replace(new RegExp(`\\{${k}\\}`, 'gi'), v);
        }
      }
      return out;
    };
    const header = ['Publish Date', 'Platform', 'Format', 'Topic', 'Rendered Caption', 'Variables', 'Posted'];
    const lines = [
      header.join(','),
      ...socialPosts.map((p) =>
        [
          p.publishDate,
          p.platform,
          p.format,
          p.topic,
          interpolate(p.copyBlueprint, p.variablesSource),
          p.variablesSource,
          p.completed ? 'Posted' : 'Scheduled',
        ]
          .map(csvEscape)
          .join(',')
      ),
    ];
    downloadTextFile(
      lines.join('\r\n'),
      `lukulu-social-schedule-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8'
    );
    notify(`Exported ${socialPosts.length} social posts to CSV.`, 'success');
  }, [socialPosts, notify]);

  // --- Royalties ---
  const saveRoyaltyStatement = useCallback(
    async (st: RoyaltyStatementEntity) => {
      setRoyaltyStatements((prev) => {
        const exists = prev.some((r) => r.id === st.id);
        return exists ? prev.map((r) => (r.id === st.id ? st : r)) : [st, ...prev];
      });
      await dbPut('royaltyStatements', st);
      notify(`Saved royalty statement: ${st.carrier}.`, 'success');
    },
    [notify]
  );

  const deleteRoyaltyStatement = useCallback(
    async (id: string) => {
      setRoyaltyStatements((prev) => prev.filter((r) => r.id !== id));
      await dbDelete('royaltyStatements', id);
    },
    []
  );

  // --- Radio Pitches ---
  const addRadioPitch = useCallback(
    async (pitch: Omit<RadioPitchEntity, 'id'>) => {
      const entity: RadioPitchEntity = { id: `rp-${Date.now()}`, ...pitch };
      setRadioPitches((prev) => [entity, ...prev]);
      await dbPut('radioPitches', entity);
      notify(`Added pitch for ${entity.outlet}.`, 'success');
    },
    [notify]
  );

  const updateRadioPitch = useCallback(async (pitch: RadioPitchEntity) => {
    setRadioPitches((prev) => prev.map((p) => (p.id === pitch.id ? pitch : p)));
    await dbPut('radioPitches', pitch);
  }, []);

  const deleteRadioPitch = useCallback(
    async (id: string) => {
      setRadioPitches((prev) => prev.filter((p) => p.id !== id));
      await dbDelete('radioPitches', id);
    },
    []
  );

  // --- Approvals ---
  const addApproval = useCallback(
    async (item: Omit<ApprovalItemEntity, 'id'>) => {
      const entity: ApprovalItemEntity = { id: `ap-${Date.now()}`, ...item };
      setApprovals((prev) => [entity, ...prev]);
      await dbPut('approvals', entity);
      notify('Approval gate logged.', 'success');
    },
    [notify]
  );

  const updateApprovalStatus = useCallback(async (id: string, status: string) => {
    setApprovals((prev) => {
      const next = prev.map((a) => (a.id === id ? { ...a, status } : a));
      const found = next.find((a) => a.id === id);
      if (found) dbPut('approvals', found).catch(() => {});
      return next;
    });
  }, []);

  const deleteApproval = useCallback(
    async (id: string) => {
      setApprovals((prev) => prev.filter((a) => a.id !== id));
      await dbDelete('approvals', id);
    },
    []
  );

  // --- Integrations & GitHub ---
  const verifyIntegration = useCallback(
    async (conn: IntegrationConnectionEntity) => {
      const nowIso = new Date().toISOString().slice(11, 16);
      if (!conn.endpointUrl) {
        const updated = {
          ...conn,
          status: 'Active',
          lastCheckedIso: nowIso,
          liveDetail: conn.liveDetail || 'Local browser action ready',
        };
        setIntegrations((prev) => prev.map((i) => (i.id === conn.id ? updated : i)));
        await dbPut('integrations', updated);
        return;
      }
      try {
        const res = await fetch('/api/probe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: conn.endpointUrl }),
        });
        const data = (await res.json()) as {
          reachable: boolean;
          statusCode: number;
          latencyMs?: number;
          message: string;
        };
        const updated: IntegrationConnectionEntity = {
          ...conn,
          status: data.reachable ? 'Active' : 'Offline',
          latencyMs: data.latencyMs ?? 0,
          lastCheckedIso: nowIso,
          liveDetail: data.message,
        };
        setIntegrations((prev) => prev.map((i) => (i.id === conn.id ? updated : i)));
        await dbPut('integrations', updated);
      } catch {
        const updated = { ...conn, status: 'Check', lastCheckedIso: nowIso, liveDetail: 'Probe failed' };
        setIntegrations((prev) => prev.map((i) => (i.id === conn.id ? updated : i)));
        await dbPut('integrations', updated);
      }
    },
    []
  );

  const verifyAllIntegrations = useCallback(async () => {
    setVerifyingAll(true);
    try {
      const urlTargets = integrations.filter((i) => Boolean(i.endpointUrl));
      await Promise.all(urlTargets.map((i) => verifyIntegration(i)));
      notify(`Verified ${urlTargets.length} portal endpoints.`, 'success');
    } finally {
      setVerifyingAll(false);
    }
  }, [integrations, verifyIntegration, notify]);

  const toggleIntegrationSessionVerified = useCallback(async (id: string) => {
    setIntegrations((prev) => {
      const next = prev.map((i) => (i.id === id ? { ...i, sessionVerified: !i.sessionVerified } : i));
      const found = next.find((i) => i.id === id);
      if (found) dbPut('integrations', found).catch(() => {});
      return next;
    });
  }, []);

  const syncGithubRepo = useCallback(async () => {
    try {
      const res = await fetch('/api/github');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'GitHub sync failed.');
      setGithubInfo(data as GithubSyncInfo);
      notify(`Synced ${data.fullName} (${data.openIssues} open issues).`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'GitHub sync failed.', 'error');
    }
  }, [notify]);

  // Automatic background startup connectivity verification for key portals & GitHub repo
  const startupVerifiedRef = useRef(false);
  useEffect(() => {
    if (loading || startupVerifiedRef.current || integrations.length === 0) return;
    startupVerifiedRef.current = true;
    const priorityIds = new Set([
      'int-lukulu-web',
      'int-lar-web',
      'int-symphonic',
      'int-spotify',
      'int-metricool',
      'int-samro',
    ]);
    const targets = integrations.filter((i) => priorityIds.has(i.id) && i.endpointUrl);
    Promise.all(targets.map((i) => verifyIntegration(i))).catch(() => {});
    fetch('/api/github')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.fullName) setGithubInfo(data as GithubSyncInfo);
      })
      .catch(() => {});
  }, [loading, integrations, verifyIntegration]);

  // --- Intelligence ---
  const saveResearchReport = useCallback(async (report: ResearchReportEntity) => {
    setResearchReports((prev) => [report, ...prev.filter((r) => r.id !== report.id)]);
    await dbPut('researchReports', report);
  }, []);

  const deleteResearchReport = useCallback(async (id: string) => {
    setResearchReports((prev) => prev.filter((r) => r.id !== id));
    await dbDelete('researchReports', id);
  }, []);

  const saveDecisionAudits = useCallback(async (audits: DecisionAuditEntity[]) => {
    setDecisionAudits((prev) => [...audits, ...prev].slice(0, 120));
    await dbPutMany('decisionAudits', audits);
  }, []);

  const markDecisionAuditApplied = useCallback(async (id: string) => {
    setDecisionAudits((prev) => {
      const next = prev.map((a) => (a.id === id ? { ...a, applied: true } : a));
      const found = next.find((a) => a.id === id);
      if (found) dbPut('decisionAudits', found).catch(() => {});
      return next;
    });
  }, []);

  // --- Full Backup ---
  const exportFullBackupJson = useCallback(() => {
    const entries: BackupEntry[] = [
      { id: profile.id, kind: 'profile', title: profile.title, autoCreate: profile.autoCreate },
      ...tracks.map((t) => ({
        id: t.id,
        kind: 'track',
        title: t.title,
        artist: t.artist,
        isrc: t.isrc,
        date: t.releaseDate,
        genre: t.genre,
        upc: t.upc,
        stage: t.stage,
        splits: JSON.parse(t.splitsJson || '[]'),
        registrations: JSON.parse(t.registrationsJson || '{}'),
        notes: t.notes,
      })),
      ...tasks.map((t) => ({
        id: t.id,
        kind: 'task',
        title: t.title,
        date: t.date,
        status: t.status,
        owner: t.owner,
        source: t.source,
        notes: t.notes,
        trackId: t.trackId,
        generated: t.generated,
      })),
    ];
    downloadTextFile(
      JSON.stringify(entries, null, 2),
      `lukulu-hq-backup-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
    notify(`Backup exported (${tracks.length} tracks, ${tasks.length} tasks).`, 'success');
  }, [profile, tracks, tasks, notify]);

  const importFullBackupJson = useCallback(
    async (jsonText: string, replaceExisting: boolean) => {
      const rawEntries = JSON.parse(jsonText) as BackupEntry[];
      const parsed = parseBackupEntries(rawEntries);
      if (replaceExisting) {
        setTracks(parsed.tracks);
        setTasks(parsed.tasks);
        await dbReplaceAll('tracks', parsed.tracks);
        await dbReplaceAll('tasks', parsed.tasks);
      } else {
        setTracks((prev) => {
          const map = new Map(prev.map((t) => [t.id, t]));
          for (const t of parsed.tracks) map.set(t.id, t);
          return Array.from(map.values());
        });
        setTasks((prev) => {
          const map = new Map(prev.map((t) => [t.id, t]));
          for (const t of parsed.tasks) map.set(t.id, t);
          return Array.from(map.values());
        });
        await dbPutMany('tracks', parsed.tracks);
        await dbPutMany('tasks', parsed.tasks);
      }
      if (parsed.profilePatch) await updateProfile(parsed.profilePatch);
      notify(`Imported ${parsed.tracks.length} tracks and ${parsed.tasks.length} tasks.`, 'success');
      return { tracks: parsed.tracks.length, tasks: parsed.tasks.length };
    },
    [updateProfile, notify]
  );

  const value = useMemo<LukuluContextValue>(
    () => ({
      loading,
      route,
      setRoute,
      intelligenceOpen,
      setIntelligenceOpen,
      toasts,
      notify,
      dismissToast,
      profile,
      tracks,
      tasks,
      invites,
      brandDeals,
      socialPosts,
      royaltyStatements,
      radioPitches,
      approvals,
      integrations,
      vaultCategories,
      vaultPlatforms,
      vaultAuditLogs,
      researchReports,
      decisionAudits,
      vaultUnlocked,
      hasMasterPasscode: Boolean(profile.vaultMasterHash),
      autoLockRemainingSeconds,
      clipboardClearRemainingSeconds,
      lockoutSeconds,
      lockVault,
      unlockVaultWithPasscode,
      setupOrChangePasscode,
      unlockVaultWithSession,
      setVaultRole,
      setAutoLockMinutes,
      decryptVaultPassword,
      copyVaultPassword,
      recordVaultEvent,
      saveVaultPlatform,
      deleteVaultPlatform,
      toggleVaultFavorite,
      openVaultWebsite,
      createVaultCategory,
      exportEncryptedVaultBackup,
      importEncryptedVaultBackup,
      updateProfile,
      toggleChecklistItem,
      saveTrack,
      deleteTrack,
      importCatalogCsv,
      reSyncSymphonicCatalog,
      exportCatalogCsv,
      exportSymphonicCsv,
      addTask,
      toggleTaskStatus,
      markTasksDone,
      deleteTask,
      generateReviewSchedule,
      exportTasksIcs,
      addInvite,
      updateInviteStatus,
      bulkUpdateInviteStatus,
      deleteInvite,
      exportInvitesCsv,
      exportInvitesJson,
      addBrandDeal,
      updateBrandDeal,
      deleteBrandDeal,
      addSocialPost,
      updateSocialPost,
      toggleSocialPosted,
      deleteSocialPost,
      exportSocialCsv,
      saveRoyaltyStatement,
      deleteRoyaltyStatement,
      addRadioPitch,
      updateRadioPitch,
      deleteRadioPitch,
      addApproval,
      updateApprovalStatus,
      deleteApproval,
      githubInfo,
      verifyingAll,
      verifyAllIntegrations,
      verifyIntegration,
      toggleIntegrationSessionVerified,
      syncGithubRepo,
      saveResearchReport,
      deleteResearchReport,
      saveDecisionAudits,
      markDecisionAuditApplied,
      exportFullBackupJson,
      importFullBackupJson,
      catalogHighlightTrackId,
      setCatalogHighlightTrackId,
    }),
    [
      loading, route, intelligenceOpen, toasts, notify, dismissToast,
      profile, tracks, tasks, invites, brandDeals, socialPosts, royaltyStatements,
      radioPitches, approvals, integrations, vaultCategories, vaultPlatforms,
      vaultAuditLogs, researchReports, decisionAudits,
      vaultUnlocked, autoLockRemainingSeconds, clipboardClearRemainingSeconds, lockoutSeconds,
      lockVault, unlockVaultWithPasscode, setupOrChangePasscode, unlockVaultWithSession,
      setVaultRole, setAutoLockMinutes, decryptVaultPassword, copyVaultPassword,
      recordVaultEvent, saveVaultPlatform, deleteVaultPlatform, toggleVaultFavorite,
      openVaultWebsite, createVaultCategory, exportEncryptedVaultBackup, importEncryptedVaultBackup,
      updateProfile, toggleChecklistItem, saveTrack, deleteTrack, importCatalogCsv, reSyncSymphonicCatalog,
      exportCatalogCsv, exportSymphonicCsv,
      addTask, toggleTaskStatus, markTasksDone, deleteTask, generateReviewSchedule, exportTasksIcs,
      addInvite, updateInviteStatus, bulkUpdateInviteStatus, deleteInvite, exportInvitesCsv, exportInvitesJson,
      addBrandDeal, updateBrandDeal, deleteBrandDeal, addSocialPost, updateSocialPost, toggleSocialPosted,
      deleteSocialPost, exportSocialCsv,
      saveRoyaltyStatement, deleteRoyaltyStatement, addRadioPitch, updateRadioPitch, deleteRadioPitch,
      addApproval, updateApprovalStatus, deleteApproval, githubInfo, verifyingAll,
      verifyAllIntegrations, verifyIntegration, toggleIntegrationSessionVerified, syncGithubRepo,
      saveResearchReport, deleteResearchReport, saveDecisionAudits, markDecisionAuditApplied,
      exportFullBackupJson, importFullBackupJson, catalogHighlightTrackId,
    ]
  );

  return <LukuluContext.Provider value={value}>{children}</LukuluContext.Provider>;
};

export function useLukulu(): LukuluContextValue {
  const ctx = useContext(LukuluContext);
  if (!ctx) throw new Error('useLukulu must be used inside LukuluProvider');
  return ctx;
}
