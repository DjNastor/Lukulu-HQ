import {
  InviteEntity,
  RadioPitchEntity,
  RoyaltyStatementEntity,
  SocialPostEntity,
  TrackEntity,
} from '../types/models';
import { csvEscape } from './browserActions';

export const CONTENT_CONNECT_THRESHOLD_ZAR = 1000.0;

export type AnalyticsTimeframe = '6M' | '12M' | 'ALL';

export interface MonthlyRoyaltyPoint {
  monthKey: string;
  label: string;
  reportedZar: number;
  avgProgressPct: number;
  activeTracksEligible: number;
}

export interface DistributionMonthPoint {
  monthKey: string;
  label: string;
  planning: number;
  inProgress: number;
  ready: number;
  released: number;
  total: number;
}

export interface BreakdownItem {
  label: string;
  count: number;
  percentage: number;
}

export interface ChannelReachItem {
  channel: string;
  published: number;
  planned: number;
  total: number;
  completionPct: number;
}

export interface RoyaltyAnalyticsSummary {
  totalReportedZar: number;
  thresholdRemainingZar: number;
  thresholdProgressPct: number;
  avgCollectionProgressPct: number;
  statementCount: number;
  pendingTbdCount: number;
  monthlySeries: MonthlyRoyaltyPoint[];
  carrierBreakdown: RoyaltyStatementEntity[];
}

export interface DistributionAnalyticsSummary {
  totalTracks: number;
  planningCount: number;
  mixingCount: number;
  masteringCount: number;
  readyCount: number;
  releasedCount: number;
  dspReadyRatePct: number;
  withIsrcCount: number;
  withUpcCount: number;
  metadataHealthPct: number;
  monthlyCadence: DistributionMonthPoint[];
  genreBreakdown: BreakdownItem[];
  stageBreakdown: BreakdownItem[];
}

export interface CampaignReachSummary {
  totalSocialPosts: number;
  publishedSocialPosts: number;
  scheduledSocialPosts: number;
  totalRadioPitches: number;
  sentRadioPitches: number;
  repliedRadioPitches: number;
  totalInvites: number;
  acceptedInvites: number;
  followedUpInvites: number;
  inviteConversionPct: number;
  overallExecutionPct: number;
  channelBreakdown: ChannelReachItem[];
}

export interface LabelAnalyticsSnapshot {
  timeframe: AnalyticsTimeframe;
  selectedGenre: string;
  availableGenres: string[];
  royalty: RoyaltyAnalyticsSummary;
  distribution: DistributionAnalyticsSummary;
  campaignReach: CampaignReachSummary;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatZar(amount: number): string {
  return `R${amount.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function parseZarAmount(label: string): number {
  const clean = label.trim().toUpperCase();
  if (!clean || clean === 'TBD' || clean === '—' || clean === '-') return 0;
  const numStr = clean.replace(/[^0-9.,-]/g, '').replace(/,/g, '');
  const val = parseFloat(numStr);
  return Number.isFinite(val) ? Math.max(0, val) : 0;
}

function monthLabel(monthKey: string): string {
  const parts = monthKey.split('-');
  if (parts.length !== 2) return monthKey;
  const m = parseInt(parts[1], 10);
  const y = parts[0].slice(2);
  if (m >= 1 && m <= 12) return `${MONTH_NAMES[m - 1]} '${y}`;
  return monthKey;
}

function extractMonthKey(dateStr: string): string | null {
  const match = dateStr.match(/(20\d{2})-(\d{2})/);
  if (match) return `${match[1]}-${match[2]}`;
  return null;
}

function extractPeriodMonths(period: string): string[] {
  const lower = period.toLowerCase();
  const yearMatch = period.match(/(20\d{2})/);
  const year = yearMatch ? yearMatch[1] : '2026';
  const monthIdxMap: Record<string, number> = {
    jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
    jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
  };
  const found: number[] = [];
  for (const [k, v] of Object.entries(monthIdxMap)) {
    if (lower.includes(k)) found.push(v);
  }
  found.sort((a, b) => a - b);
  if (found.length >= 2 && lower.includes('-')) {
    const out: string[] = [];
    for (let m = found[0]; m <= found[found.length - 1]; m++) {
      out.push(`${year}-${String(m).padStart(2, '0')}`);
    }
    return out;
  }
  if (found.length === 1) {
    return [`${year}-${String(found[0]).padStart(2, '0')}`];
  }
  return [];
}

function sliceByTimeframe<T extends { monthKey: string }>(items: T[], timeframe: AnalyticsTimeframe): T[] {
  if (timeframe === 'ALL' || items.length === 0) return items;
  const limit = timeframe === '6M' ? 6 : 12;
  return items.slice(-limit);
}

export function computeAnalyticsSnapshot(params: {
  tracks: TrackEntity[];
  royaltyStatements: RoyaltyStatementEntity[];
  socialPosts: SocialPostEntity[];
  radioPitches: RadioPitchEntity[];
  invites: InviteEntity[];
  timeframe: AnalyticsTimeframe;
  selectedGenre: string;
}): LabelAnalyticsSnapshot {
  const { tracks, royaltyStatements, socialPosts, radioPitches, invites, timeframe, selectedGenre } = params;

  const genreCounts = new Map<string, number>();
  for (const t of tracks) {
    const g = t.genre.trim() || 'Unspecified';
    genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1);
  }
  const availableGenres = [
    'All',
    ...Array.from(genreCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([g]) => g),
  ];

  const filteredTracks =
    selectedGenre === 'All'
      ? tracks
      : tracks.filter((t) => (t.genre.trim() || 'Unspecified').toLowerCase() === selectedGenre.toLowerCase());

  const totalTracks = filteredTracks.length;
  let planningCount = 0;
  let mixingCount = 0;
  let masteringCount = 0;
  let readyCount = 0;
  let releasedCount = 0;
  let withIsrcCount = 0;
  let withUpcCount = 0;

  const monthBuckets = new Map<string, { planning: number; inProgress: number; ready: number; released: number }>();
  const filteredGenreCounts = new Map<string, number>();

  for (const t of filteredTracks) {
    const stage = t.stage.trim().toLowerCase();
    const isPlanning = stage === 'planning' || stage === '';
    const isMixing = stage === 'mixing';
    const isMastering = stage === 'mastering';
    const isReady = stage === 'ready';
    const isReleased = stage === 'released';

    if (isReleased) releasedCount++;
    else if (isReady) readyCount++;
    else if (isMastering) masteringCount++;
    else if (isMixing) mixingCount++;
    else planningCount++;

    if (t.isrc.trim()) withIsrcCount++;
    if (t.upc.trim()) withUpcCount++;

    const g = t.genre.trim() || 'Unspecified';
    filteredGenreCounts.set(g, (filteredGenreCounts.get(g) ?? 0) + 1);

    const mk = extractMonthKey(t.releaseDate);
    if (mk) {
      const bucket = monthBuckets.get(mk) ?? { planning: 0, inProgress: 0, ready: 0, released: 0 };
      if (isReleased) bucket.released++;
      else if (isReady) bucket.ready++;
      else if (isMixing || isMastering) bucket.inProgress++;
      else bucket.planning++;
      monthBuckets.set(mk, bucket);
    }
  }

  const allCadence: DistributionMonthPoint[] = Array.from(monthBuckets.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([mk, b]) => ({
      monthKey: mk,
      label: monthLabel(mk),
      planning: b.planning,
      inProgress: b.inProgress,
      ready: b.ready,
      released: b.released,
      total: b.planning + b.inProgress + b.ready + b.released,
    }));

  const monthlyCadence = sliceByTimeframe(allCadence, timeframe);

  const genreBreakdown: BreakdownItem[] = Array.from(filteredGenreCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([label, count]) => ({
      label,
      count,
      percentage: totalTracks > 0 ? Math.round((count / totalTracks) * 100) : 0,
    }));

  const stageBreakdown: BreakdownItem[] = [
    { label: 'Released', count: releasedCount },
    { label: 'Ready', count: readyCount },
    { label: 'Mastering', count: masteringCount },
    { label: 'Mixing', count: mixingCount },
    { label: 'Planning', count: planningCount },
  ].map((s) => ({
    ...s,
    percentage: totalTracks > 0 ? Math.round((s.count / totalTracks) * 100) : 0,
  }));

  const dspReadyRatePct = totalTracks > 0 ? Math.round(((releasedCount + readyCount) / totalTracks) * 100) : 0;
  const metadataHealthPct =
    totalTracks > 0 ? Math.round(((withIsrcCount + withUpcCount) / (totalTracks * 2)) * 100) : 0;

  // Royalty calculations
  let totalReportedZar = 0;
  let pendingTbdCount = 0;
  let progressSum = 0;
  const royaltyMonthMap = new Map<string, { zar: number; progressSum: number; count: number }>();

  for (const st of royaltyStatements) {
    const val = parseZarAmount(st.amountLabel);
    totalReportedZar += val;
    progressSum += st.progressPct;
    if (st.amountLabel.trim().toUpperCase() === 'TBD' || val === 0) {
      pendingTbdCount++;
    }
    const months = extractPeriodMonths(st.period);
    if (months.length > 0) {
      const share = val / months.length;
      for (const mk of months) {
        const cur = royaltyMonthMap.get(mk) ?? { zar: 0, progressSum: 0, count: 0 };
        cur.zar += share;
        cur.progressSum += st.progressPct;
        cur.count += 1;
        royaltyMonthMap.set(mk, cur);
      }
    }
  }

  // Ensure baseline timeline exists
  const defaultMonths = ['2025-03', '2025-04', '2025-05', '2025-06', '2025-07', '2025-08', '2026-09', '2026-10'];
  for (const mk of defaultMonths) {
    if (!royaltyMonthMap.has(mk)) {
      royaltyMonthMap.set(mk, {
        zar: 0,
        progressSum: royaltyStatements.length > 0 ? Math.round(progressSum / royaltyStatements.length) : 0,
        count: 1,
      });
    }
  }

  const allRoyaltySeries: MonthlyRoyaltyPoint[] = Array.from(royaltyMonthMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([mk, d]) => ({
      monthKey: mk,
      label: monthLabel(mk),
      reportedZar: Number(d.zar.toFixed(4)),
      avgProgressPct: d.count > 0 ? Math.round(d.progressSum / d.count) : 0,
      activeTracksEligible: withIsrcCount,
    }));

  const monthlySeries = sliceByTimeframe(allRoyaltySeries, timeframe);
  const thresholdRemainingZar = Math.max(0, CONTENT_CONNECT_THRESHOLD_ZAR - totalReportedZar);
  const thresholdProgressPct = Math.min(100, Math.round((totalReportedZar / CONTENT_CONNECT_THRESHOLD_ZAR) * 100));
  const avgCollectionProgressPct =
    royaltyStatements.length > 0 ? Math.round(progressSum / royaltyStatements.length) : 0;

  // Campaign reach calculations
  const totalSocialPosts = socialPosts.length;
  const publishedSocialPosts = socialPosts.filter((p) => p.completed).length;
  const scheduledSocialPosts = totalSocialPosts - publishedSocialPosts;

  const totalRadioPitches = radioPitches.length;
  const sentRadioPitches = radioPitches.filter((p) => p.status === 'Sent' || p.status === 'Replied').length;
  const repliedRadioPitches = radioPitches.filter((p) => p.status === 'Replied').length;

  const totalInvites = invites.length;
  const acceptedInvites = invites.filter((i) => i.status === 'Accepted').length;
  const followedUpInvites = invites.filter((i) => i.status === 'Followed Up').length;
  const inviteConversionPct = totalInvites > 0 ? Math.round((acceptedInvites / totalInvites) * 100) : 0;

  const igPosts = socialPosts.filter((p) => p.platform.toLowerCase().includes('instagram'));
  const fbPosts = socialPosts.filter((p) => p.platform.toLowerCase().includes('facebook'));

  const channelBreakdown: ChannelReachItem[] = [
    {
      channel: 'Instagram',
      published: igPosts.filter((p) => p.completed).length,
      planned: igPosts.filter((p) => !p.completed).length,
      total: igPosts.length,
      completionPct: igPosts.length > 0 ? Math.round((igPosts.filter((p) => p.completed).length / igPosts.length) * 100) : 0,
    },
    {
      channel: 'Facebook',
      published: fbPosts.filter((p) => p.completed).length,
      planned: fbPosts.filter((p) => !p.completed).length,
      total: fbPosts.length,
      completionPct: fbPosts.length > 0 ? Math.round((fbPosts.filter((p) => p.completed).length / fbPosts.length) * 100) : 0,
    },
    {
      channel: 'Radio Plugs',
      published: sentRadioPitches,
      planned: Math.max(0, totalRadioPitches - sentRadioPitches),
      total: totalRadioPitches,
      completionPct: totalRadioPitches > 0 ? Math.round((sentRadioPitches / totalRadioPitches) * 100) : 0,
    },
    {
      channel: 'Invite CRM',
      published: acceptedInvites,
      planned: Math.max(0, totalInvites - acceptedInvites),
      total: totalInvites,
      completionPct: inviteConversionPct,
    },
  ];

  const totalActions = totalSocialPosts + totalRadioPitches + totalInvites;
  const doneActions = publishedSocialPosts + sentRadioPitches + acceptedInvites;
  const overallExecutionPct = totalActions > 0 ? Math.round((doneActions / totalActions) * 100) : 0;

  return {
    timeframe,
    selectedGenre,
    availableGenres,
    royalty: {
      totalReportedZar,
      thresholdRemainingZar,
      thresholdProgressPct,
      avgCollectionProgressPct,
      statementCount: royaltyStatements.length,
      pendingTbdCount,
      monthlySeries,
      carrierBreakdown: royaltyStatements,
    },
    distribution: {
      totalTracks,
      planningCount,
      mixingCount,
      masteringCount,
      readyCount,
      releasedCount,
      dspReadyRatePct,
      withIsrcCount,
      withUpcCount,
      metadataHealthPct,
      monthlyCadence,
      genreBreakdown,
      stageBreakdown,
    },
    campaignReach: {
      totalSocialPosts,
      publishedSocialPosts,
      scheduledSocialPosts,
      totalRadioPitches,
      sentRadioPitches,
      repliedRadioPitches,
      totalInvites,
      acceptedInvites,
      followedUpInvites,
      inviteConversionPct,
      overallExecutionPct,
      channelBreakdown,
    },
  };
}

export function buildAnalyticsCsv(snapshot: LabelAnalyticsSnapshot): string {
  const rows: string[] = [];
  rows.push(['Section', 'Metric', 'Value', 'Detail'].map(csvEscape).join(','));
  rows.push(['Overview', 'Timeframe', snapshot.timeframe, `Genre=${snapshot.selectedGenre}`].map(csvEscape).join(','));
  rows.push(['Royalties', 'Total Reported ZAR', formatZar(snapshot.royalty.totalReportedZar), `Threshold remaining ${formatZar(snapshot.royalty.thresholdRemainingZar)}`].map(csvEscape).join(','));
  rows.push(['Royalties', 'Threshold Progress', `${snapshot.royalty.thresholdProgressPct}%`, `${snapshot.royalty.statementCount} statements`].map(csvEscape).join(','));
  rows.push(['Distribution', 'Total Tracks', snapshot.distribution.totalTracks, `Released ${snapshot.distribution.releasedCount}, Ready ${snapshot.distribution.readyCount}`].map(csvEscape).join(','));
  rows.push(['Distribution', 'ISRC Coverage', snapshot.distribution.withIsrcCount, `UPC ${snapshot.distribution.withUpcCount}`].map(csvEscape).join(','));
  rows.push(['Distribution', 'Metadata Health', `${snapshot.distribution.metadataHealthPct}%`, `DSP Ready ${snapshot.distribution.dspReadyRatePct}%`].map(csvEscape).join(','));
  rows.push(['Reach', 'Social Published', `${snapshot.campaignReach.publishedSocialPosts}/${snapshot.campaignReach.totalSocialPosts}`, 'Instagram + Facebook'].map(csvEscape).join(','));
  rows.push(['Reach', 'Radio Sent/Replied', `${snapshot.campaignReach.sentRadioPitches}/${snapshot.campaignReach.totalRadioPitches}`, `${snapshot.campaignReach.repliedRadioPitches} replied`].map(csvEscape).join(','));
  rows.push(['Reach', 'Invite Conversion', `${snapshot.campaignReach.inviteConversionPct}%`, `${snapshot.campaignReach.acceptedInvites}/${snapshot.campaignReach.totalInvites}`].map(csvEscape).join(','));
  for (const s of snapshot.royalty.carrierBreakdown) {
    rows.push(['Statement', s.carrier, s.amountLabel, `${s.period} | ${s.progressPct}% | ${s.note}`].map(csvEscape).join(','));
  }
  return rows.join('\r\n');
}
