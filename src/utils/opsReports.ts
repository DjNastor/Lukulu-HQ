import {
  ApprovalItemEntity,
  DjPromoCampaignEntity,
  PlaylistOpportunityEntity,
  RadioPitchEntity,
  RoyaltyStatementEntity,
  TaskEntity,
  TrackEntity,
} from '../types/models';
import { computeReleaseReadiness, safeParseRegistrations } from './releaseReadiness';
import { csvEscape, downloadTextFile } from './browserActions';

export type OpsReportKey =
  | 'daily_ops'
  | 'weekly_label'
  | 'monthly_release'
  | 'dj_promotion'
  | 'radio_submission'
  | 'playlist_pitching'
  | 'catalog_readiness'
  | 'outstanding_registration';

export interface OpsReportResult {
  key: OpsReportKey;
  title: string;
  description: string;
  headers: string[];
  rows: string[][];
}

export interface OpsReportContext {
  tracks: TrackEntity[];
  tasks: TaskEntity[];
  approvals: ApprovalItemEntity[];
  djCampaigns: DjPromoCampaignEntity[];
  radioPitches: RadioPitchEntity[];
  playlistOpportunities: PlaylistOpportunityEntity[];
  royaltyStatements: RoyaltyStatementEntity[];
}

export function generateOpsReport(key: OpsReportKey, ctx: OpsReportContext): OpsReportResult {
  const today = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  const monthPrefix = today.slice(0, 7);

  switch (key) {
    case 'daily_ops': {
      const relevant = ctx.tasks.filter(
        (t) => t.status !== 'Done' && (!t.date || t.date <= today)
      );
      return {
        key,
        title: 'Daily Operations Report',
        description: `Open and overdue tasks due on or before ${today}.`,
        headers: ['Task', 'Due Date', 'Status', 'Organization', 'Owner', 'Notes'],
        rows: relevant.map((t) => [t.title, t.date, t.status, t.organization, t.owner, t.notes]),
      };
    }
    case 'weekly_label': {
      const rows: string[][] = [
        ['Open Tasks', String(ctx.tasks.filter((t) => t.status !== 'Done').length), 'Active queue'],
        ['Pending Approvals', String(ctx.approvals.filter((a) => !['approved', 'done'].includes(a.status.toLowerCase())).length), 'Awaiting sign-off'],
        ['DJ Campaigns', String(ctx.djCampaigns.length), `${ctx.djCampaigns.filter((c) => ['Sent', 'Active'].includes(c.status)).length} sent/active`],
        ['Radio Pitches', String(ctx.radioPitches.length), `${ctx.radioPitches.filter((r) => r.followUpDate && r.followUpDate < today).length} overdue follow-ups`],
        ['Playlist Opportunities', String(ctx.playlistOpportunities.length), `${ctx.playlistOpportunities.filter((p) => p.status === 'Confirmed Placement').length} confirmed`],
        ['Royalty Statements <100%', String(ctx.royaltyStatements.filter((r) => r.progressPct < 100).length), 'Pending reconciliation'],
        ['Catalog Tracks', String(ctx.tracks.length), `Snapshot window since ${weekAgo}`],
      ];
      return {
        key,
        title: 'Weekly Label Report',
        description: 'Executive summary across operations, promo, radio, playlists, and rights.',
        headers: ['Metric', 'Value', 'Context'],
        rows,
      };
    }
    case 'monthly_release': {
      const monthly = ctx.tracks.filter(
        (t) => (t.releaseDate || '').startsWith(monthPrefix) || (t.stage || '').toLowerCase().includes('scheduled')
      );
      const source = monthly.length > 0 ? monthly : ctx.tracks.slice(0, 50);
      return {
        key,
        title: 'Monthly Release Report',
        description: `Release window ${monthPrefix} (falls back to top 50 active catalog rows if none dated this month).`,
        headers: ['Title', 'Artist', 'Release Date', 'ISRC', 'UPC', 'Stage', 'Genre'],
        rows: source.map((t) => [t.title, t.artist, t.releaseDate, t.isrc, t.upc, t.stage, t.genre]),
      };
    }
    case 'dj_promotion':
      return {
        key,
        title: 'DJ Promotion Report',
        description: 'All catalog-linked DJ campaigns, approval state, and logged engagement.',
        headers: ['Release', 'Artist', 'Platform', 'Status', 'Recipients', 'Opens', 'Downloads', 'Feedback', 'Sent Date', 'Approved By'],
        rows: ctx.djCampaigns.map((c) => [
          c.releaseTitle,
          c.artist,
          c.platform,
          c.status,
          String(c.recipientCount),
          String(c.opens),
          String(c.downloads),
          String(c.feedbackCount),
          c.sentDate,
          c.approvedBy,
        ]),
      };
    case 'radio_submission':
      return {
        key,
        title: 'Radio Submission Report',
        description: 'Radio pitches, outlets, follow-up dates, and confirmation references.',
        headers: ['Track', 'Outlet', 'Recipient', 'Status', 'Follow-Up Date', 'Confirmation Ref', 'Notes'],
        rows: ctx.radioPitches.map((r) => [
          r.track,
          r.outlet,
          r.recipientEmail,
          r.status,
          r.followUpDate,
          r.confirmationRef || '',
          r.notes,
        ]),
      };
    case 'playlist_pitching':
      return {
        key,
        title: 'Playlist Pitching Report',
        description: 'Discovered opportunities separated cleanly from confirmed placements.',
        headers: ['Playlist', 'Platform', 'Curator', 'Genre', 'Territory', 'Status', 'Last Contact', 'Follow-Up'],
        rows: ctx.playlistOpportunities.map((p) => [
          p.name,
          p.platform,
          p.curator,
          p.genre,
          p.territory,
          p.status,
          p.lastContact,
          p.followUpDate,
        ]),
      };
    case 'catalog_readiness':
      return {
        key,
        title: 'Catalog Readiness Report',
        description: 'Explainable 0–100% readiness score and exact missing items per track.',
        headers: ['Title', 'Artist', 'ISRC', 'Score (%)', 'Tier', 'Missing Items'],
        rows: ctx.tracks.map((t) => {
          const r = computeReleaseReadiness(t, {
            djCampaigns: ctx.djCampaigns,
            radioPitches: ctx.radioPitches,
            playlistOpportunities: ctx.playlistOpportunities,
          });
          return [t.title, t.artist, t.isrc, String(r.score), r.tier, r.missingItems.join('; ')];
        }),
      };
    case 'outstanding_registration': {
      const incomplete = ctx.tracks.filter((t) => {
        const regs = safeParseRegistrations(t.registrationsJson);
        const hasDone = Object.values(regs).some((v) =>
          ['submitted', 'registered', 'verified', 'done', 'completed'].some((k) =>
            String(v).toLowerCase().includes(k)
          )
        );
        return !hasDone || !t.isrc.trim() || t.isrc.toUpperCase().includes('TBC');
      });
      return {
        key,
        title: 'Outstanding Registration Report',
        description: 'Tracks missing ISRC or active PRO registration evidence.',
        headers: ['Title', 'Artist', 'ISRC', 'UPC', 'Stage', 'PRO Notes'],
        rows: incomplete.map((t) => {
          const regs = safeParseRegistrations(t.registrationsJson);
          const regSummary = Object.entries(regs)
            .map(([k, v]) => `${k}: ${v}`)
            .join(' | ');
          return [t.title, t.artist, t.isrc, t.upc, t.stage, regSummary || 'No PRO records'];
        }),
      };
    }
  }
}

export const OPS_REPORT_LIST: Array<{ key: OpsReportKey; label: string }> = [
  { key: 'daily_ops', label: 'Daily Operations' },
  { key: 'weekly_label', label: 'Weekly Label' },
  { key: 'monthly_release', label: 'Monthly Release' },
  { key: 'dj_promotion', label: 'DJ Promotion' },
  { key: 'radio_submission', label: 'Radio Submission' },
  { key: 'playlist_pitching', label: 'Playlist Pitching' },
  { key: 'catalog_readiness', label: 'Catalog Readiness' },
  { key: 'outstanding_registration', label: 'Outstanding Registration' },
];

export function exportOpsReportCsv(report: OpsReportResult): void {
  const lines = [
    report.headers.map(csvEscape).join(','),
    ...report.rows.map((row) => row.map(csvEscape).join(',')),
  ];
  const fileName = `lukulu-${report.key}-${new Date().toISOString().slice(0, 10)}.csv`;
  downloadTextFile(lines.join('\r\n'), fileName, 'text/csv;charset=utf-8');
}
