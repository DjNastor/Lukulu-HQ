import {
  DjPromoCampaignEntity,
  PlaylistOpportunityEntity,
  RadioPitchEntity,
  TrackEntity,
  WriterSplit,
} from '../types/models';

export interface ReadinessCheckItem {
  key: string;
  label: string;
  weight: number;
  passed: boolean;
  detail: string;
}

export interface ReleaseReadinessResult {
  score: number;
  tier: 'Release Ready' | 'Nearly Ready' | 'Needs Attention' | 'Incomplete';
  checks: ReadinessCheckItem[];
  missingItems: string[];
  recommendations: string[];
}

export function safeParseSplits(splitsJson: string): WriterSplit[] {
  try {
    const parsed = JSON.parse(splitsJson || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function safeParseRegistrations(regJson: string): Record<string, string> {
  try {
    const parsed = JSON.parse(regJson || '{}');
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function computeReleaseReadiness(
  track: TrackEntity,
  opts: {
    djCampaigns?: DjPromoCampaignEntity[];
    radioPitches?: RadioPitchEntity[];
    playlistOpportunities?: PlaylistOpportunityEntity[];
  } = {}
): ReleaseReadinessResult {
  const splits = safeParseSplits(track.splitsJson);
  const splitSum = splits.reduce((acc, s) => acc + (Number(s.percentage) || 0), 0);
  const regs = safeParseRegistrations(track.registrationsJson);
  const registeredPros = Object.entries(regs).filter(
    ([, status]) =>
      typeof status === 'string' &&
      ['submitted', 'registered', 'verified', 'done', 'completed'].some((k) =>
        status.toLowerCase().includes(k)
      )
  );

  const titleLower = track.title.trim().toLowerCase();
  const isrcClean = track.isrc.trim().toUpperCase();

  const matchingDj = (opts.djCampaigns || []).filter(
    (c) =>
      c.trackId === track.id ||
      (isrcClean && c.isrc.trim().toUpperCase() === isrcClean) ||
      (titleLower && c.releaseTitle.trim().toLowerCase() === titleLower)
  );

  const matchingRadio = (opts.radioPitches || []).filter(
    (r) =>
      titleLower &&
      (r.track.trim().toLowerCase() === titleLower ||
        r.track.trim().toLowerCase().includes(titleLower))
  );

  const matchingPlaylists = (opts.playlistOpportunities || []).filter(
    (p) => p.linkedTrackId === track.id
  );

  const checks: ReadinessCheckItem[] = [
    {
      key: 'isrc',
      label: 'Valid ISRC assigned',
      weight: 18,
      passed: Boolean(isrcClean && !isrcClean.includes('TBC')),
      detail: isrcClean ? isrcClean : 'Missing ISRC',
    },
    {
      key: 'upc',
      label: 'UPC / release barcode',
      weight: 12,
      passed: Boolean(track.upc && track.upc.trim().length >= 8),
      detail: track.upc ? track.upc : 'Missing UPC',
    },
    {
      key: 'releaseDate',
      label: 'Release date scheduled',
      weight: 10,
      passed: Boolean(track.releaseDate && track.releaseDate.trim().length >= 8),
      detail: track.releaseDate || 'Missing release date',
    },
    {
      key: 'genre',
      label: 'Primary genre tagged',
      weight: 8,
      passed: Boolean(track.genre && track.genre.trim().length > 0),
      detail: track.genre || 'Missing genre',
    },
    {
      key: 'splits',
      label: 'Writer splits verified (100%)',
      weight: 15,
      passed: splits.length > 0 && Math.abs(splitSum - 100) < 0.01,
      detail: splits.length === 0 ? 'No splits recorded' : `${splitSum}% allocated (${splits.length} writer${splits.length === 1 ? '' : 's'})`,
    },
    {
      key: 'pro',
      label: 'PRO registration evidence',
      weight: 17,
      passed: registeredPros.length > 0,
      detail:
        registeredPros.length > 0
          ? `${registeredPros.length} PRO body marked active (${registeredPros.map(([k]) => k).join(', ')})`
          : 'No PRO submission recorded',
    },
    {
      key: 'djPromo',
      label: 'DJ promotion campaign linked',
      weight: 8,
      passed: matchingDj.length > 0,
      detail:
        matchingDj.length > 0
          ? `${matchingDj.length} campaign${matchingDj.length === 1 ? '' : 's'} (${matchingDj[0].status})`
          : 'No DJ promo campaign yet',
    },
    {
      key: 'radio',
      label: 'Radio submission logged',
      weight: 6,
      passed: matchingRadio.length > 0,
      detail:
        matchingRadio.length > 0
          ? `${matchingRadio.length} pitch${matchingRadio.length === 1 ? '' : 'es'} (${matchingRadio[0].status})`
          : 'No radio pitch logged',
    },
    {
      key: 'playlist',
      label: 'Playlist pitch opportunity',
      weight: 6,
      passed: matchingPlaylists.length > 0,
      detail:
        matchingPlaylists.length > 0
          ? `${matchingPlaylists.length} opportunity (${matchingPlaylists[0].status})`
          : 'No playlist opportunity linked',
    },
  ];

  const score = checks.reduce((sum, c) => sum + (c.passed ? c.weight : 0), 0);
  const missingItems = checks.filter((c) => !c.passed).map((c) => c.label);

  const tier: ReleaseReadinessResult['tier'] =
    score >= 85
      ? 'Release Ready'
      : score >= 60
        ? 'Nearly Ready'
        : score >= 35
          ? 'Needs Attention'
          : 'Incomplete';

  const recommendations: string[] = [];
  if (!checks[0].passed) recommendations.push('Assign a verified 12-character ISRC via Symphonic before pitching.');
  if (!checks[1].passed) recommendations.push('Add the distributor UPC barcode to link royalty statements.');
  if (!checks[4].passed) recommendations.push('Confirm writer split sheet totals exactly 100% before SAMRO submission.');
  if (!checks[5].passed) recommendations.push('Queue SAMRO Work, CAPASSO, and SAMPRA registration via Forms & Rights Desk.');
  if (!checks[6].passed) recommendations.push('Create a Draft DJ promotion campaign in DJ Promotion & Promoly.');
  if (!checks[7].passed) recommendations.push('Prepare a station submission package in Radio Plug Desk.');
  if (!checks[8].passed) recommendations.push('Link a matching curator opportunity in Playlist Intelligence.');

  return { score, tier, checks, missingItems, recommendations };
}
