import {
  AppRoute,
  ApprovalItemEntity,
  BrandDealEntity,
  DjPromoCampaignEntity,
  IntelligenceItemStatus,
  InviteEntity,
  PlaylistOpportunityEntity,
  RadioPitchEntity,
  RoyaltyStatementEntity,
  TaskEntity,
  TrackEntity,
} from '../types/models';
import { CONSOLIDATED_CATALOG_STATS } from '../data/consolidatedCatalog464';
import { computeReleaseReadiness } from './releaseReadiness';

export interface IntelligenceSignal {
  id: string;
  title: string;
  detail: string;
  status: IntelligenceItemStatus;
  priority: 'Critical' | 'High' | 'Normal';
  route?: AppRoute;
  ctaLabel?: string;
}

export interface IntelligenceSnapshot {
  generatedAtIso: string;
  summary: {
    totalOpenTasks: number;
    overdueTasks: number;
    pendingApprovals: number;
    tracksMissingMetadata: number;
    djActiveCampaigns: number;
    djAwaitingApproval: number;
    radioOverdueFollowUps: number;
    radioPendingCount: number;
    playlistConfirmed: number;
    playlistOpen: number;
    unreconciledRoyalties: number;
    averageReadiness: number;
  };
  todaysPriorities: IntelligenceSignal[];
  outstandingActions: IntelligenceSignal[];
  pendingApprovals: IntelligenceSignal[];
  promotionStatus: IntelligenceSignal[];
  radioStatus: IntelligenceSignal[];
  playlistOpportunities: IntelligenceSignal[];
  catalogIssues: IntelligenceSignal[];
  upcomingDeadlines: IntelligenceSignal[];
  recommendedNextActions: IntelligenceSignal[];
}

export function buildLukuluIntelligenceSnapshot(data: {
  tracks: TrackEntity[];
  tasks: TaskEntity[];
  approvals: ApprovalItemEntity[];
  invites: InviteEntity[];
  brandDeals: BrandDealEntity[];
  royaltyStatements: RoyaltyStatementEntity[];
  radioPitches: RadioPitchEntity[];
  djCampaigns: DjPromoCampaignEntity[];
  playlistOpportunities: PlaylistOpportunityEntity[];
  workspaceConnected: boolean;
}): IntelligenceSnapshot {
  const today = new Date().toISOString().slice(0, 10);
  const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

  const openTasks = data.tasks.filter((t) => t.status !== 'Done');
  const overdueTasks = openTasks.filter((t) => t.date && t.date < today);
  const dueTodayTasks = openTasks.filter((t) => t.date === today);

  const pendingApprovalsList = data.approvals.filter(
    (a) => !['approved', 'done', 'completed'].includes(a.status.toLowerCase())
  );

  const readinessResults = data.tracks.map((track) => ({
    track,
    readiness: computeReleaseReadiness(track, {
      djCampaigns: data.djCampaigns,
      radioPitches: data.radioPitches,
      playlistOpportunities: data.playlistOpportunities,
    }),
  }));
  const averageReadiness =
    readinessResults.length > 0
      ? Math.round(
          readinessResults.reduce((sum, r) => sum + r.readiness.score, 0) / readinessResults.length
        )
      : 0;

  const missingIsrc = data.tracks.filter(
    (t) => !t.isrc.trim() || t.isrc.toUpperCase().includes('TBC')
  );
  const missingUpc = data.tracks.filter((t) => !t.upc.trim());
  const missingDate = data.tracks.filter((t) => !t.releaseDate.trim());
  const unreconciledRoyalties = data.royaltyStatements.filter((r) => r.progressPct < 100);

  const djAwaitingApproval = data.djCampaigns.filter((c) => c.status === 'Ready for Approval');
  const djFollowUp = data.djCampaigns.filter((c) => c.status === 'Follow-up Required');
  const djActive = data.djCampaigns.filter((c) =>
    ['Sent', 'Active', 'Scheduled'].includes(c.status)
  );

  const radioOverdue = data.radioPitches.filter(
    (r) =>
      r.followUpDate &&
      r.followUpDate < today &&
      !['accepted', 'declined', 'done', 'completed'].includes(r.status.toLowerCase())
  );
  const radioPending = data.radioPitches.filter(
    (r) => !['accepted', 'declined'].includes(r.status.toLowerCase())
  );

  const playlistConfirmed = data.playlistOpportunities.filter(
    (p) => p.status === 'Confirmed Placement'
  );
  const playlistOpen = data.playlistOpportunities.filter(
    (p) => !['Confirmed Placement', 'Declined'].includes(p.status)
  );

  const atRiskDeals = data.brandDeals.filter((d) => d.atRisk);
  const overdueInvites = data.invites.filter(
    (i) => i.status.toLowerCase() === 'invited' && i.dateInvited && i.dateInvited < today
  );

  // 1. Today's Priorities
  const todaysPriorities: IntelligenceSignal[] = [];
  if (overdueTasks.length > 0) {
    todaysPriorities.push({
      id: 'prio-overdue-tasks',
      title: `${overdueTasks.length} overdue operational task${overdueTasks.length === 1 ? '' : 's'}`,
      detail: `Oldest due: ${overdueTasks.map((t) => t.date).sort()[0]}. Open Calendar & Tasks to clear or reschedule.`,
      status: 'Verified',
      priority: 'Critical',
      route: 'Calendar',
      ctaLabel: 'Open Tasks',
    });
  }
  if (djAwaitingApproval.length > 0) {
    todaysPriorities.push({
      id: 'prio-dj-approval',
      title: `${djAwaitingApproval.length} DJ promo campaign${djAwaitingApproval.length === 1 ? '' : 's'} awaiting approval`,
      detail: 'Campaign dispatch is gated until explicit approval is granted.',
      status: 'Verified',
      priority: 'High',
      route: 'DjPromotion',
      ctaLabel: 'Review Campaigns',
    });
  }
  if (dueTodayTasks.length > 0) {
    todaysPriorities.push({
      id: 'prio-due-today',
      title: `${dueTodayTasks.length} task${dueTodayTasks.length === 1 ? '' : 's'} scheduled for today (${today})`,
      detail: dueTodayTasks
        .slice(0, 2)
        .map((t) => t.title)
        .join(' · '),
      status: 'Verified',
      priority: 'High',
      route: 'Calendar',
      ctaLabel: 'View Today',
    });
  }
  if (atRiskDeals.length > 0) {
    todaysPriorities.push({
      id: 'prio-at-risk-deals',
      title: `${atRiskDeals.length} brand deal${atRiskDeals.length === 1 ? '' : 's'} flagged at risk`,
      detail: atRiskDeals.map((d) => d.brand).join(', '),
      status: 'Verified',
      priority: 'Critical',
      route: 'RoyaltiesDeals',
      ctaLabel: 'Inspect Deals',
    });
  }
  if (todaysPriorities.length === 0) {
    todaysPriorities.push({
      id: 'prio-clear',
      title: 'No urgent overdue blockers detected today',
      detail: 'Focus on upcoming release readiness and PRO registration progress.',
      status: 'Completed',
      priority: 'Normal',
      route: 'Catalog',
      ctaLabel: 'Review Catalog',
    });
  }

  // 2. Outstanding Actions
  const outstandingActions: IntelligenceSignal[] = [];
  if (unreconciledRoyalties.length > 0) {
    outstandingActions.push({
      id: 'act-royalties',
      title: `${unreconciledRoyalties.length} royalty statement${unreconciledRoyalties.length === 1 ? '' : 's'} below 100% reconciliation`,
      detail: unreconciledRoyalties
        .slice(0, 3)
        .map((r) => `${r.carrier} (${r.progressPct}%)`)
        .join(' · '),
      status: 'Verified',
      priority: 'High',
      route: 'RoyaltiesDeals',
      ctaLabel: 'Reconcile',
    });
  }
  if (overdueInvites.length > 0) {
    outstandingActions.push({
      id: 'act-invites',
      title: `${overdueInvites.length} DJ/Fan invite${overdueInvites.length === 1 ? '' : 's'} waiting for follow-up`,
      detail: 'Contacts invited prior to today without a logged reply.',
      status: 'Suggested',
      priority: 'Normal',
      route: 'InviteFollowUp',
      ctaLabel: 'Follow Up',
    });
  }
  if (!data.workspaceConnected) {
    outstandingActions.push({
      id: 'act-ws-connect',
      title: 'Google Workspace session not connected',
      detail: 'Gmail, Calendar, Drive, and Contacts live sync require in-memory OAuth sign-in.',
      status: 'Pending Integration',
      priority: 'Normal',
      route: 'GoogleWorkspace',
      ctaLabel: 'Connect Google',
    });
  }

  // 3. Pending Approvals
  const pendingApprovals: IntelligenceSignal[] = [
    ...pendingApprovalsList.slice(0, 6).map((a) => ({
      id: `app-${a.id}`,
      title: a.title,
      detail: `${a.area} · Owner: ${a.owner}${a.dueDate ? ` · Due ${a.dueDate}` : ''}`,
      status: 'Verified' as IntelligenceItemStatus,
      priority: (a.dueDate && a.dueDate < today ? 'Critical' : 'High') as 'Critical' | 'High',
      route: 'ApprovalsReports' as AppRoute,
      ctaLabel: 'Approve',
    })),
    ...djAwaitingApproval.map((c) => ({
      id: `dj-app-${c.id}`,
      title: `DJ Campaign Approval: ${c.releaseTitle}`,
      detail: `${c.platform} · ${c.recipientCount} recipients · Approval required before launch`,
      status: 'Verified' as IntelligenceItemStatus,
      priority: 'High' as const,
      route: 'DjPromotion' as AppRoute,
      ctaLabel: 'Review',
    })),
  ];

  // 4. Promotion Campaign Status
  const promotionStatus: IntelligenceSignal[] = [
    {
      id: 'promo-promoly-state',
      title: 'Promoly adapter: Pending Configuration (manual workflow)',
      detail:
        'Promoly has no public self-serve REST API. Use the package builder, CSV export, and manual confirmation tracking.',
      status: 'Pending Integration',
      priority: 'Normal',
      route: 'DjPromotion',
      ctaLabel: 'Open DJ Promo',
    },
    {
      id: 'promo-counts',
      title: `${data.djCampaigns.length} DJ campaign${data.djCampaigns.length === 1 ? '' : 's'} tracked (${djActive.length} active/sent)`,
      detail: `${djAwaitingApproval.length} awaiting approval · ${djFollowUp.length} requiring follow-up`,
      status: 'Verified',
      priority: djFollowUp.length > 0 ? 'High' : 'Normal',
      route: 'DjPromotion',
      ctaLabel: 'Manage Campaigns',
    },
  ];

  // 5. Radio Submission Status
  const radioStatus: IntelligenceSignal[] = [
    {
      id: 'radio-overview',
      title: `${data.radioPitches.length} radio pitch${data.radioPitches.length === 1 ? '' : 'es'} logged (${radioPending.length} open)`,
      detail:
        radioOverdue.length > 0
          ? `${radioOverdue.length} overdue follow-up${radioOverdue.length === 1 ? '' : 's'} detected.`
          : 'No overdue radio follow-ups.',
      status: radioOverdue.length > 0 ? 'Failed' : 'Verified',
      priority: radioOverdue.length > 0 ? 'High' : 'Normal',
      route: 'RadioPlug',
      ctaLabel: 'Open Radio Desk',
    },
  ];
  if (radioOverdue.length > 0) {
    radioOverdue.slice(0, 3).forEach((r) => {
      radioStatus.push({
        id: `radio-od-${r.id}`,
        title: `Overdue follow-up: ${r.track} → ${r.outlet}`,
        detail: `Follow-up date was ${r.followUpDate} · Status: ${r.status}`,
        status: 'Suggested',
        priority: 'High',
        route: 'RadioPlug',
        ctaLabel: 'Follow Up',
      });
    });
  }

  // 6. Playlist Opportunities
  const playlistOpportunities: IntelligenceSignal[] = [
    {
      id: 'pl-summary',
      title: `${playlistConfirmed.length} confirmed placement${playlistConfirmed.length === 1 ? '' : 's'} · ${playlistOpen.length} open pitch opportunit${playlistOpen.length === 1 ? 'y' : 'ies'}`,
      detail: 'Discovered opportunities are strictly separated from confirmed placements.',
      status: 'Verified',
      priority: 'Normal',
      route: 'PlaylistIntelligence',
      ctaLabel: 'Open Playlists',
    },
  ];

  // 7. Catalog Issues (operational + 464 PRO HQ)
  const catalogIssues: IntelligenceSignal[] = [
    {
      id: 'cat-isrc',
      title: `${missingIsrc.length} catalog track${missingIsrc.length === 1 ? '' : 's'} missing verified ISRC`,
      detail:
        missingIsrc.length > 0
          ? missingIsrc
              .slice(0, 3)
              .map((t) => t.title)
              .join(', ')
          : 'All operational catalog tracks have ISRCs.',
      status: missingIsrc.length > 0 ? 'Verified' : 'Completed',
      priority: missingIsrc.length > 0 ? 'High' : 'Normal',
      route: 'Catalog',
      ctaLabel: 'Fix Metadata',
    },
    {
      id: 'cat-upc',
      title: `${missingUpc.length} track${missingUpc.length === 1 ? '' : 's'} missing UPC barcode`,
      detail: `${missingDate.length} track${missingDate.length === 1 ? '' : 's'} missing release date.`,
      status: missingUpc.length > 0 ? 'Verified' : 'Completed',
      priority: 'Normal',
      route: 'Catalog',
      ctaLabel: 'Inspect Catalog',
    },
    {
      id: 'cat-464',
      title: `PRO HQ (464 unique ISRCs): ${CONSOLIDATED_CATALOG_STATS.unique_isrc} tracks indexed`,
      detail: `Deduplicated from ${CONSOLIDATED_CATALOG_STATS.original_total} rows (${CONSOLIDATED_CATALOG_STATS.missing_genre_after_merge} missing genre, ${CONSOLIDATED_CATALOG_STATS.missing_date_after_merge} missing date) · Avg operational readiness ${averageReadiness}%.`,
      status: 'Verified',
      priority: 'Normal',
      route: 'Forms',
      ctaLabel: 'Open PRO HQ',
    },
  ];

  // 8. Upcoming Deadlines (next 7 days)
  const upcomingDeadlines: IntelligenceSignal[] = [];
  openTasks
    .filter((t) => t.date && t.date >= today && t.date <= nextWeek)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5)
    .forEach((t) => {
      upcomingDeadlines.push({
        id: `dl-task-${t.id}`,
        title: t.title,
        detail: `Task due ${t.date}${t.organization ? ` · ${t.organization}` : ''}`,
        status: 'Verified',
        priority: t.date === today ? 'High' : 'Normal',
        route: 'Calendar',
        ctaLabel: 'Open',
      });
    });
  data.djCampaigns
    .filter((c) => c.scheduledDate && c.scheduledDate >= today && c.scheduledDate <= nextWeek)
    .forEach((c) => {
      upcomingDeadlines.push({
        id: `dl-dj-${c.id}`,
        title: `DJ Campaign scheduled: ${c.releaseTitle}`,
        detail: `${c.scheduledDate} · ${c.platform} · ${c.status}`,
        status: 'Verified',
        priority: 'Normal',
        route: 'DjPromotion',
        ctaLabel: 'Open',
      });
    });

  // 9. Recommended Next Actions
  const recommendedNextActions: IntelligenceSignal[] = [];
  const lowestReadiness = [...readinessResults].sort(
    (a, b) => a.readiness.score - b.readiness.score
  )[0];
  if (lowestReadiness && lowestReadiness.readiness.score < 80) {
    recommendedNextActions.push({
      id: 'rec-readiness',
      title: `Raise readiness for "${lowestReadiness.track.title}" (${lowestReadiness.readiness.score}%)`,
      detail: `Missing: ${lowestReadiness.readiness.missingItems.slice(0, 3).join(', ')}`,
      status: 'Suggested',
      priority: 'High',
      route: 'Catalog',
      ctaLabel: 'Inspect Release',
    });
  }
  if (data.djCampaigns.length === 0) {
    recommendedNextActions.push({
      id: 'rec-first-dj',
      title: 'Prepare your first catalog-linked DJ promotion campaign',
      detail: 'Link a priority release and export a verified recipient pack for Promoly or Gmail.',
      status: 'Suggested',
      priority: 'Normal',
      route: 'DjPromotion',
      ctaLabel: 'Create Campaign',
    });
  }
  if (playlistOpen.length === 0) {
    recommendedNextActions.push({
      id: 'rec-playlist',
      title: 'Add curator opportunities to Playlist Intelligence',
      detail: 'Build real-catalog pitches across Afro House, Afro Tech, Deep House & Amapiano.',
      status: 'Suggested',
      priority: 'Normal',
      route: 'PlaylistIntelligence',
      ctaLabel: 'Add Opportunity',
    });
  }
  if (unreconciledRoyalties.length > 0) {
    recommendedNextActions.push({
      id: 'rec-royalty-invoice',
      title: 'Send bundled Content Connect royalty follow-up',
      detail: 'Bundle pending balances toward the R1,000 payout threshold.',
      status: 'Suggested',
      priority: 'High',
      route: 'RoyaltiesDeals',
      ctaLabel: 'Open Royalties',
    });
  }

  return {
    generatedAtIso: new Date().toISOString(),
    summary: {
      totalOpenTasks: openTasks.length,
      overdueTasks: overdueTasks.length,
      pendingApprovals: pendingApprovalsList.length + djAwaitingApproval.length,
      tracksMissingMetadata: missingIsrc.length + missingUpc.length,
      djActiveCampaigns: djActive.length,
      djAwaitingApproval: djAwaitingApproval.length,
      radioOverdueFollowUps: radioOverdue.length,
      radioPendingCount: radioPending.length,
      playlistConfirmed: playlistConfirmed.length,
      playlistOpen: playlistOpen.length,
      unreconciledRoyalties: unreconciledRoyalties.length,
      averageReadiness,
    },
    todaysPriorities,
    outstandingActions,
    pendingApprovals,
    promotionStatus,
    radioStatus,
    playlistOpportunities,
    catalogIssues,
    upcomingDeadlines,
    recommendedNextActions,
  };
}
