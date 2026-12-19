import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  Check,
  Disc3,
  ExternalLink,
  HardDrive,
  Loader2,
  PlusCircle,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { AppRoute } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  DriveAnalyticsSnapshot,
  fetchDriveAnalytics,
  formatStorageBytes,
} from '../services/googleDriveAnalytics';
import { WorkspaceAuthError } from '../services/googleWorkspaceAuth';
import { CONTENT_CONNECT_THRESHOLD_ZAR, computeAnalyticsSnapshot, formatZar } from '../utils/analytics';
import { openExternalUrl } from '../utils/browserActions';
import { GoogleSignInButton } from './GoogleSignInButton';
import { SelectablePill, StatusPill } from './LukuluUI';

export type LabelPresetId = 'OVERVIEW' | 'DISTRIBUTION' | 'REVENUE' | 'INTERACTION' | 'DRIVE';

interface PlaybookTechnique {
  title: string;
  pillar: string;
  impact: string;
  skillNote: string;
  taskTitle: string;
  targetRoute: string;
}

interface PlaybookResponse {
  headline: string;
  techniques: PlaybookTechnique[];
  rawMarkdown?: string;
  citations?: Array<{ title: string; url: string }>;
}

const PRESETS: Array<{ id: LabelPresetId; label: string; subtitle: string }> = [
  { id: 'OVERVIEW', label: 'Overview', subtitle: 'Balanced label pulse' },
  { id: 'DISTRIBUTION', label: 'Distribution', subtitle: 'Masters, ISRC & DSP queue' },
  { id: 'REVENUE', label: 'Revenue & Rights', subtitle: 'Royalties, deals & splits' },
  { id: 'INTERACTION', label: 'Interaction & Reach', subtitle: 'Social, radio & CRM momentum' },
  { id: 'DRIVE', label: 'Google Drive Hub', subtitle: 'Storage, assets & activity' },
];

const PRESET_STORAGE_KEY = 'lukulu_hq_calm_preset_v1';

function loadInitialPreset(): LabelPresetId {
  try {
    const saved = localStorage.getItem(PRESET_STORAGE_KEY) as LabelPresetId | null;
    if (saved && PRESETS.some((p) => p.id === saved)) return saved;
  } catch {
    // Ignore storage restriction
  }
  return 'OVERVIEW';
}

export const LabelPresetSquare: React.FC = () => {
  const {
    tracks,
    tasks,
    royaltyStatements,
    socialPosts,
    radioPitches,
    invites,
    brandDeals,
    addTask,
    setRoute,
    notify,
  } = useLukulu();

  const { needsAuth, isLoggingIn, handleLogin, markAuthExpired, setActiveTab } = useWorkspace();

  const [preset, setPreset] = useState<LabelPresetId>(loadInitialPreset);
  const [driveSnapshot, setDriveSnapshot] = useState<DriveAnalyticsSnapshot | null>(null);
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveErr, setDriveErr] = useState<string | null>(null);

  const [playbookOpen, setPlaybookOpen] = useState(false);
  const [playbookLoading, setPlaybookLoading] = useState(false);
  const [playbook, setPlaybook] = useState<PlaybookResponse | null>(null);
  const [addedTasks, setAddedTasks] = useState<Record<string, boolean>>({});

  const selectPreset = (next: LabelPresetId) => {
    setPreset(next);
    try {
      localStorage.setItem(PRESET_STORAGE_KEY, next);
    } catch {
      // Ignore storage restriction
    }
  };

  const loadDriveStats = useCallback(async () => {
    if (needsAuth) return;
    setDriveLoading(true);
    setDriveErr(null);
    try {
      const snap = await fetchDriveAnalytics();
      setDriveSnapshot(snap);
    } catch (err) {
      if (err instanceof WorkspaceAuthError) {
        markAuthExpired(err.message);
      }
      setDriveErr(err instanceof Error ? err.message : 'Unable to load Google Drive analytics.');
    } finally {
      setDriveLoading(false);
    }
  }, [needsAuth, markAuthExpired]);

  useEffect(() => {
    if (!needsAuth && (preset === 'DRIVE' || preset === 'OVERVIEW')) {
      void loadDriveStats();
    }
  }, [needsAuth, preset, loadDriveStats]);

  const analytics = useMemo(
    () =>
      computeAnalyticsSnapshot({
        tracks,
        royaltyStatements,
        socialPosts,
        radioPitches,
        invites,
        timeframe: 'ALL',
        selectedGenre: 'All',
      }),
    [tracks, royaltyStatements, socialPosts, radioPitches, invites]
  );

  const openTasksCount = useMemo(() => tasks.filter((t) => t.status !== 'Done').length, [tasks]);
  const doneTasksCount = tasks.length - openTasksCount;
  const activeDealsCount = useMemo(
    () => brandDeals.filter((d) => d.status !== 'Delivered').length,
    [brandDeals]
  );
  const socialPublishedCount = useMemo(
    () => socialPosts.filter((p) => p.completed).length,
    [socialPosts]
  );
  const radioSentOrReplied = useMemo(
    () => radioPitches.filter((p) => p.status === 'Sent' || p.status === 'Replied').length,
    [radioPitches]
  );
  const missingMetaCount = useMemo(
    () => tracks.filter((t) => !t.isrc.trim() || !t.upc.trim()).length,
    [tracks]
  );

  const generateLivePlaybook = async () => {
    setPlaybookOpen(true);
    setPlaybookLoading(true);
    try {
      const presetLabel = PRESETS.find((p) => p.id === preset)?.label || preset;
      const res = await fetch('/api/ai/growth-playbook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          presetFocus: presetLabel,
          totalTracks: tracks.length,
          releasedTracks: analytics.distribution.releasedCount,
          missingMetaCount,
          socialScheduled: socialPosts.length,
          radioPitches: radioPitches.length,
          invitesCount: invites.length,
          reportedZar: analytics.royalty.totalReportedZar,
          activeDeals: activeDealsCount,
        }),
      });
      const data = (await res.json()) as PlaybookResponse & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not generate growth playbook.');
      setPlaybook(data);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Growth playbook error.', 'error');
    } finally {
      setPlaybookLoading(false);
    }
  };

  const handleSaveSkillAsTask = async (tech: PlaybookTechnique) => {
    const today = new Date().toISOString().slice(0, 10);
    await addTask({
      title: tech.taskTitle || tech.title,
      organization: tech.pillar === 'REVENUE' ? 'Royalties & Deals' : tech.pillar === 'INTERACTION' ? 'Social & Promo' : 'Catalog Ops',
      date: today,
      notes: `${tech.impact} — ${tech.skillNote}`,
      status: 'Open',
      owner: 'DJ Nastor',
      source: 'Live Growth Playbook',
      trackId: '',
      generated: true,
    });
    setAddedTasks((prev) => ({ ...prev, [tech.title]: true }));
    notify(`Saved "${tech.taskTitle || tech.title}" to Lukulu HQ tasks.`, 'success');
  };

  const currentPresetMeta = PRESETS.find((p) => p.id === preset) || PRESETS[0];

  return (
    <section className="rounded-[20px] border border-[#2e221b] bg-[#16100c] p-5 sm:p-6">
      {/* Header & Preset Selector */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#2e221b] pb-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e8863c]">
              Calm Label Preset Square
            </span>
            <StatusPill text={currentPresetMeta.subtitle} tone="gold" className="!py-0 !text-[9px]" />
          </div>
          <h2 className="mt-1 font-display text-lg font-bold text-[#f4eae0]">
            PERFORMANCE &amp; DRIVE COMMAND
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void generateLivePlaybook()}
            disabled={playbookLoading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#e8863c] px-3.5 py-2 text-xs font-bold text-[#120d0a] hover:bg-[#f29d5b] disabled:opacity-60 cursor-pointer"
          >
            {playbookLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Live Growth &amp; Revenue Skills
          </button>
          <button
            type="button"
            onClick={() => setRoute('Analytics')}
            className="inline-flex items-center gap-1 rounded-xl border border-[#463327] bg-[#211813] px-3 py-2 text-xs font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[#d8b165]" /> Full Analytics
          </button>
        </div>
      </div>

      {/* Preset Filter Bar */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <SelectablePill
            key={p.id}
            label={p.label}
            selected={preset === p.id}
            onClick={() => selectPreset(p.id)}
          />
        ))}
      </div>

      {/* ONE SQUARE: Balanced 2x2 Calm Grid */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {preset === 'OVERVIEW' && (
          <>
            <SquareTile
              icon={Disc3}
              title="Catalog & DSP Readiness"
              metric={`${analytics.distribution.dspReadyRatePct}%`}
              detail={`${analytics.distribution.releasedCount} released · ${tracks.length} total tracks`}
              progress={analytics.distribution.dspReadyRatePct}
              toneColor="bg-[#e8863c]"
              actionLabel="Catalog"
              onAction={() => setRoute('Catalog')}
            />
            <SquareTile
              icon={Wallet}
              title="Royalties & Deals"
              metric={formatZar(analytics.royalty.totalReportedZar)}
              detail={`${analytics.royalty.thresholdProgressPct}% of R${CONTENT_CONNECT_THRESHOLD_ZAR.toLocaleString()} min · ${activeDealsCount} deals`}
              progress={analytics.royalty.thresholdProgressPct}
              toneColor="bg-[#d8b165]"
              actionLabel="Royalties"
              onAction={() => setRoute('RoyaltiesDeals')}
            />
            <SquareTile
              icon={Users}
              title="Interaction & Reach"
              metric={`${analytics.campaignReach.overallExecutionPct}%`}
              detail={`${socialPublishedCount}/${socialPosts.length} posts · ${radioSentOrReplied}/${radioPitches.length} pitches`}
              progress={analytics.campaignReach.overallExecutionPct}
              toneColor="bg-[#4ade80]"
              actionLabel="Social & CRM"
              onAction={() => setRoute('SocialDesk')}
            />
            <DriveSquareTile
              needsAuth={needsAuth}
              isLoggingIn={isLoggingIn}
              driveSnapshot={driveSnapshot}
              driveLoading={driveLoading}
              onLogin={() => handleLogin()}
              onOpenDrive={() => {
                setActiveTab('DRIVE');
                setRoute('GoogleWorkspace');
              }}
            />
          </>
        )}

        {preset === 'DISTRIBUTION' && (
          <>
            <SquareTile
              icon={Disc3}
              title="Released Tracks"
              metric={`${analytics.distribution.releasedCount}`}
              detail={`of ${tracks.length} tracks live on Symphonic & DSPs`}
              progress={tracks.length ? Math.round((analytics.distribution.releasedCount / tracks.length) * 100) : 0}
              toneColor="bg-[#4ade80]"
              actionLabel="Open Catalog"
              onAction={() => setRoute('Catalog')}
            />
            <SquareTile
              icon={TrendingUp}
              title="Metadata Health (ISRC + UPC)"
              metric={`${analytics.distribution.metadataHealthPct}%`}
              detail={`${missingMetaCount} tracks still need ISRC or UPC`}
              progress={analytics.distribution.metadataHealthPct}
              toneColor="bg-[#e8863c]"
              actionLabel="Fix Missing"
              onAction={() => setRoute('Catalog')}
            />
            <SquareTile
              icon={BarChart3}
              title="Release Pipeline Queue"
              metric={`${tracks.length - analytics.distribution.releasedCount}`}
              detail="Ready, mastering & planning queue for 2026"
              progress={analytics.distribution.dspReadyRatePct}
              toneColor="bg-[#64B5F6]"
              actionLabel="Release Planner"
              onAction={() => setRoute('ReleasePlanner')}
            />
            <DriveSquareTile
              needsAuth={needsAuth}
              isLoggingIn={isLoggingIn}
              driveSnapshot={driveSnapshot}
              driveLoading={driveLoading}
              onLogin={() => handleLogin()}
              onOpenDrive={() => {
                setActiveTab('DRIVE');
                setRoute('GoogleWorkspace');
              }}
            />
          </>
        )}

        {preset === 'REVENUE' && (
          <>
            <SquareTile
              icon={Wallet}
              title="Reported Payout Progress"
              metric={formatZar(analytics.royalty.totalReportedZar)}
              detail={`${analytics.royalty.thresholdProgressPct}% toward R1,000 minimum threshold`}
              progress={analytics.royalty.thresholdProgressPct}
              toneColor="bg-[#d8b165]"
              actionLabel="Statements"
              onAction={() => setRoute('RoyaltiesDeals')}
            />
            <SquareTile
              icon={TrendingUp}
              title="Active Brand Deals"
              metric={`${activeDealsCount}`}
              detail={`${brandDeals.length} total campaigns tracked`}
              progress={brandDeals.length ? Math.round((activeDealsCount / brandDeals.length) * 100) : 0}
              toneColor="bg-[#4ade80]"
              actionLabel="Deals Desk"
              onAction={() => setRoute('RoyaltiesDeals')}
            />
            <SquareTile
              icon={BarChart3}
              title="Pending / TBD Statements"
              metric={`${analytics.royalty.pendingTbdCount}`}
              detail={`across ${analytics.royalty.statementCount} carrier reports`}
              progress={Math.max(12, 100 - analytics.royalty.pendingTbdCount * 15)}
              toneColor="bg-[#e8863c]"
              actionLabel="Log Payout"
              onAction={() => setRoute('Analytics')}
            />
            <SquareTile
              icon={Disc3}
              title="Rights & Split Compliance"
              metric={`${doneTasksCount}/${tasks.length}`}
              detail="SAMRO, CAPASSO, SAMPRA & RISA tasks cleared"
              progress={tasks.length ? Math.round((doneTasksCount / tasks.length) * 100) : 0}
              toneColor="bg-[#7aa8ff]"
              actionLabel="Forms Desk"
              onAction={() => setRoute('Forms')}
            />
          </>
        )}

        {preset === 'INTERACTION' && (
          <>
            <SquareTile
              icon={Users}
              title="Social Campaign Execution"
              metric={`${socialPublishedCount}/${socialPosts.length}`}
              detail="Published vs scheduled campaigns across IG / FB / TikTok"
              progress={socialPosts.length ? Math.round((socialPublishedCount / socialPosts.length) * 100) : 0}
              toneColor="bg-[#ff8ab5]"
              actionLabel="Social Desk"
              onAction={() => setRoute('SocialDesk')}
            />
            <SquareTile
              icon={TrendingUp}
              title="Radio Plug Outreach"
              metric={`${radioSentOrReplied}/${radioPitches.length}`}
              detail="Pitches dispatched or replied across SA & global stations"
              progress={radioPitches.length ? Math.round((radioSentOrReplied / radioPitches.length) * 100) : 0}
              toneColor="bg-[#e8863c]"
              actionLabel="Radio Desk"
              onAction={() => setRoute('RadioPlug')}
            />
            <SquareTile
              icon={BarChart3}
              title="Invite CRM Conversion"
              metric={`${analytics.campaignReach.inviteConversionPct}%`}
              detail={`${invites.length} warm invites + 4,100+ Global Music CRM contacts`}
              progress={analytics.campaignReach.inviteConversionPct}
              toneColor="bg-[#4ade80]"
              actionLabel="Open CRM"
              onAction={() => setRoute('InviteFollowUp')}
            />
            <SquareTile
              icon={Sparkles}
              title="Overall Promo Cadence"
              metric={`${analytics.campaignReach.overallExecutionPct}%`}
              detail="Combined social, radio & fan interaction execution"
              progress={analytics.campaignReach.overallExecutionPct}
              toneColor="bg-[#d8b165]"
              actionLabel="Approvals"
              onAction={() => setRoute('ApprovalsReports')}
            />
          </>
        )}

        {preset === 'DRIVE' && (
          <>
            {needsAuth ? (
              <div className="col-span-1 rounded-2xl border border-[#c87a32]/40 bg-[#120d0a] p-5 text-center sm:col-span-2">
                <HardDrive className="mx-auto h-6 w-6 text-[#e8863c]" />
                <div className="mt-2 font-display text-sm font-bold text-[#f4eae0]">
                  Connect Google Drive for Live Storage &amp; Activity Analytics
                </div>
                <p className="mx-auto mt-1 max-w-md text-xs text-[#cbb8a4]">
                  Sign in with Google to inspect Drive storage usage, master audio files, splits, and real-time folder activity.
                </p>
                <div className="mt-4 flex justify-center">
                  <GoogleSignInButton onClick={() => handleLogin()} loading={isLoggingIn} />
                </div>
              </div>
            ) : driveLoading && !driveSnapshot ? (
              <div className="col-span-1 rounded-2xl border border-[#2e221b] bg-[#120d0a] py-10 text-center text-xs text-[#e8863c] sm:col-span-2">
                <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" /> Loading live Google Drive analytics...
              </div>
            ) : driveErr && !driveSnapshot ? (
              <div className="col-span-1 flex items-center justify-between rounded-2xl border border-[#ff6b5a]/40 bg-[#ff6b5a]/10 p-4 text-xs text-[#ffb0a6] sm:col-span-2">
                <span>{driveErr}</span>
                <button type="button" onClick={() => void loadDriveStats()} className="font-bold underline cursor-pointer">
                  Retry
                </button>
              </div>
            ) : driveSnapshot ? (
              <>
                <SquareTile
                  icon={HardDrive}
                  title="Google Drive Storage"
                  metric={formatStorageBytes(driveSnapshot.storage.usageBytes)}
                  detail={
                    driveSnapshot.storage.limitBytes > 0
                      ? `${driveSnapshot.storage.usagePct}% of ${formatStorageBytes(driveSnapshot.storage.limitBytes)} (${driveSnapshot.storage.ownerEmail})`
                      : driveSnapshot.storage.ownerEmail || 'Google Drive connected'
                  }
                  progress={driveSnapshot.storage.usagePct}
                  toneColor="bg-[#7aa8ff]"
                  actionLabel="Open Drive"
                  onAction={() => {
                    setActiveTab('DRIVE');
                    setRoute('GoogleWorkspace');
                  }}
                />
                <SquareTile
                  icon={Disc3}
                  title="Masters, Audio & Stems"
                  metric={`${driveSnapshot.assets.audioMasters}`}
                  detail={`${driveSnapshot.assets.artworkAndMedia} artwork/video · ${driveSnapshot.assets.folders} folders`}
                  progress={
                    driveSnapshot.assets.totalFiles > 0
                      ? Math.round((driveSnapshot.assets.audioMasters / driveSnapshot.assets.totalFiles) * 100)
                      : 0
                  }
                  toneColor="bg-[#4ade80]"
                  actionLabel="Browse Files"
                  onAction={() => {
                    setActiveTab('DRIVE');
                    setRoute('GoogleWorkspace');
                  }}
                />
                <SquareTile
                  icon={BarChart3}
                  title="Docs, Split Sheets & CSVs"
                  metric={`${driveSnapshot.assets.docsAndSheets}`}
                  detail={`of ${driveSnapshot.assets.totalFiles} recent files across Workspace`}
                  progress={
                    driveSnapshot.assets.totalFiles > 0
                      ? Math.round((driveSnapshot.assets.docsAndSheets / driveSnapshot.assets.totalFiles) * 100)
                      : 0
                  }
                  toneColor="bg-[#d8b165]"
                  actionLabel="Manage"
                  onAction={() => {
                    setActiveTab('DRIVE');
                    setRoute('GoogleWorkspace');
                  }}
                />
                <div className="flex flex-col justify-between rounded-2xl border border-[#2e221b] bg-[#120d0a] p-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-[#b5a699]">Latest Drive Activity</span>
                      <button
                        type="button"
                        onClick={() => void loadDriveStats()}
                        className="text-[#9c8774] hover:text-[#e8863c] cursor-pointer"
                        title="Refresh Drive Activity"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${driveLoading ? 'animate-spin' : ''}`} />
                      </button>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {driveSnapshot.recentActivities.slice(0, 3).map((act) => (
                        <div key={act.id} className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="truncate font-semibold text-[#f4eae0]">{act.title}</span>
                          <span className="shrink-0 font-tech text-[10px] text-[#e8863c]">{act.action}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('DRIVE');
                      setRoute('GoogleWorkspace');
                    }}
                    className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#e8863c] hover:underline cursor-pointer"
                  >
                    View Full Drive Activity <ArrowUpRight className="h-3 w-3" />
                  </button>
                </div>
              </>
            ) : null}
          </>
        )}
      </div>

      {/* Online Grounded Skills & Techniques Panel */}
      {playbookOpen && (
        <div className="mt-4 rounded-2xl border border-[#c87a32]/35 bg-[#120d0a] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#4ade80]">
                Live Search-Grounded Strategy
              </div>
              <h3 className="font-display text-sm font-bold text-[#f4eae0]">
                {playbook?.headline || `Generating 2026 ${currentPresetMeta.label} Skills & Techniques...`}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setPlaybookOpen(false)}
              className="rounded-lg border border-[#2e221b] px-2.5 py-1 text-[10px] text-[#cbb8a4] hover:border-[#e8863c] cursor-pointer"
            >
              Collapse
            </button>
          </div>

          {playbookLoading ? (
            <div className="flex items-center gap-2 py-6 text-xs text-[#e8863c]">
              <Loader2 className="h-4 w-4 animate-spin" /> Researching 2026 music revenue &amp; fan interaction tactics...
            </div>
          ) : playbook?.techniques && playbook.techniques.length > 0 ? (
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {playbook.techniques.map((tech) => {
                const isAdded = Boolean(addedTasks[tech.title]);
                return (
                  <div
                    key={tech.title}
                    className="flex flex-col justify-between rounded-xl border border-[#2e221b] bg-[#18120e] p-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <StatusPill
                          text={tech.pillar}
                          tone={tech.pillar === 'REVENUE' ? 'gold' : tech.pillar === 'INTERACTION' ? 'green' : 'amber'}
                        />
                        <span className="font-tech text-[10px] text-[#4ade80]">{tech.impact}</span>
                      </div>
                      <div className="mt-1.5 font-display text-xs font-bold text-[#f4eae0]">{tech.title}</div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#b5a699]">{tech.skillNote}</p>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1.5 pt-2 border-t border-[#241a14]">
                      <button
                        type="button"
                        disabled={isAdded}
                        onClick={() => void handleSaveSkillAsTask(tech)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                          isAdded
                            ? 'border border-[#4ade80]/40 bg-[#4ade80]/10 text-[#4ade80]'
                            : 'bg-[#e8863c] text-[#120d0a] hover:bg-[#f29d5b]'
                        }`}
                      >
                        {isAdded ? <Check className="h-3 w-3" /> : <PlusCircle className="h-3 w-3" />}
                        {isAdded ? 'Saved to Tasks' : 'Add to Label Tasks'}
                      </button>
                      {tech.targetRoute && (
                        <button
                          type="button"
                          onClick={() => setRoute(tech.targetRoute as AppRoute)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#3a2a20] bg-[#211813] px-2.5 py-1 text-[10px] font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
                        >
                          Open {tech.targetRoute} <ArrowUpRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : playbook?.rawMarkdown ? (
            <div className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-[#f4eae0]">
              {playbook.rawMarkdown}
            </div>
          ) : null}

          {playbook?.citations && playbook.citations.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#241a14] pt-2.5">
              {playbook.citations.slice(0, 4).map((c) => (
                <button
                  key={c.url}
                  type="button"
                  onClick={() => openExternalUrl(c.url)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#2e221b] bg-[#18120e] px-2 py-0.5 text-[10px] text-[#b5a699] hover:border-[#e8863c] hover:text-[#f4eae0] cursor-pointer"
                >
                  <ExternalLink className="h-2.5 w-2.5" /> {c.title}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

const SquareTile: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  metric: string;
  detail: string;
  progress: number;
  toneColor: string;
  actionLabel: string;
  onAction: () => void;
}> = ({ icon: Icon, title, metric, detail, progress, toneColor, actionLabel, onAction }) => (
  <div className="flex flex-col justify-between rounded-2xl border border-[#2e221b] bg-[#120d0a] p-4">
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[#b5a699]">{title}</span>
        <Icon className="h-4 w-4 text-[#e8863c]" />
      </div>
      <div className="font-tech mt-2 text-2xl font-extrabold text-[#f4eae0]">{metric}</div>
      <div className="mt-1 text-[11px] text-[#9c8774]">{detail}</div>
    </div>

    <div className="mt-3 space-y-2">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#2e221b]">
        <div style={{ width: `${Math.max(0, Math.min(100, progress))}%` }} className={`h-full rounded-full ${toneColor}`} />
      </div>
      <button
        type="button"
        onClick={onAction}
        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#e8863c] hover:underline cursor-pointer"
      >
        Open {actionLabel} <ArrowUpRight className="h-3 w-3" />
      </button>
    </div>
  </div>
);

const DriveSquareTile: React.FC<{
  needsAuth: boolean;
  isLoggingIn: boolean;
  driveSnapshot: DriveAnalyticsSnapshot | null;
  driveLoading: boolean;
  onLogin: () => void;
  onOpenDrive: () => void;
}> = ({ needsAuth, isLoggingIn, driveSnapshot, driveLoading, onLogin, onOpenDrive }) => {
  if (needsAuth) {
    return (
      <div className="flex flex-col justify-between rounded-2xl border border-[#2e221b] bg-[#120d0a] p-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#b5a699]">Google Drive Cloud Hub</span>
            <HardDrive className="h-4 w-4 text-[#7aa8ff]" />
          </div>
          <div className="mt-2 font-display text-sm font-bold text-[#f4eae0]">Drive Not Connected</div>
          <div className="mt-1 text-[11px] text-[#9c8774]">
            Connect Google Drive to sync master audio, split sheets &amp; live storage stats.
          </div>
        </div>
        <div className="mt-3">
          <GoogleSignInButton onClick={onLogin} loading={isLoggingIn} />
        </div>
      </div>
    );
  }

  return (
    <SquareTile
      icon={HardDrive}
      title="Google Drive Cloud Hub"
      metric={
        driveLoading && !driveSnapshot
          ? 'Syncing…'
          : driveSnapshot
            ? formatStorageBytes(driveSnapshot.storage.usageBytes)
            : 'Connected'
      }
      detail={
        driveSnapshot
          ? `${driveSnapshot.assets.audioMasters} audio · ${driveSnapshot.assets.docsAndSheets} docs · ${driveSnapshot.assets.folders} folders`
          : 'Reading live Google Drive storage & recent activity'
      }
      progress={driveSnapshot?.storage.usagePct ?? 0}
      toneColor="bg-[#7aa8ff]"
      actionLabel="Google Drive"
      onAction={onOpenDrive}
    />
  );
};
