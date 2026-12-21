import { ConsolidatedTrack } from '../data/consolidatedCatalog464';
import { PRO_BODIES, ProBodyKey, ScheduleItem } from './consolidatedHq';

export interface TimelinePoint {
  period: string;
  tracks: number;
  cumulative: number;
}

export interface GenreSlice {
  name: string;
  count: number;
  pct: number;
}

export interface ArtistBarPoint {
  name: string;
  shortName: string;
  count: number;
  pct: number;
}

export interface BodyAllocationPoint {
  body: ProBodyKey;
  queued: number;
  signed: number;
  total: number;
}

export interface DataQualitySummary {
  total: number;
  missingGenre: number;
  missingDate: number;
  missingUpc: number;
  cleanTracks: number;
  completenessPct: number;
  duplicateMergedTracks: number;
  duplicateSourcesAbsorbed: number;
}

export interface Catalog464AnalyticsSnapshot {
  timeline: TimelinePoint[];
  genres: GenreSlice[];
  topArtists: ArtistBarPoint[];
  bodyAllocation: BodyAllocationPoint[];
  quality: DataQualitySummary;
}

export function computeCatalog464Analytics(
  tracks: ConsolidatedTrack[],
  schedule: ScheduleItem[]
): Catalog464AnalyticsSnapshot {
  const total = tracks.length;

  // Release timeline by year (chronological)
  const yearCounts = new Map<string, number>();
  const genreCounts = new Map<string, number>();
  const artistCounts = new Map<string, number>();

  let missingGenre = 0;
  let missingDate = 0;
  let missingUpc = 0;
  let cleanTracks = 0;
  let duplicateMergedTracks = 0;
  let duplicateSourcesAbsorbed = 0;

  for (const t of tracks) {
    const hasGenre = Boolean(t.genre && t.genre.trim());
    const hasDate = Boolean(t.date && t.date.trim());
    const hasUpc = Boolean(t.upc && t.upc.trim());

    if (!hasGenre) missingGenre += 1;
    if (!hasDate) missingDate += 1;
    if (!hasUpc) missingUpc += 1;
    if (hasGenre && hasDate && hasUpc) cleanTracks += 1;

    if (t.duplicate_count > 1) {
      duplicateMergedTracks += 1;
      duplicateSourcesAbsorbed += t.duplicate_count - 1;
    }

    if (hasDate) {
      const year = t.date.slice(0, 4);
      if (/^\d{4}$/.test(year)) {
        yearCounts.set(year, (yearCounts.get(year) ?? 0) + 1);
      }
    }

    const gLabel = hasGenre ? t.genre.trim() : 'Unclassified';
    genreCounts.set(gLabel, (genreCounts.get(gLabel) ?? 0) + 1);

    const artists = (t.artist || '')
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);
    for (const a of artists) {
      artistCounts.set(a, (artistCounts.get(a) ?? 0) + 1);
    }
  }

  const sortedYears = Array.from(yearCounts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  let running = 0;
  const timeline: TimelinePoint[] = sortedYears.map(([period, count]) => {
    running += count;
    return { period, tracks: count, cumulative: running };
  });

  const sortedGenres = Array.from(genreCounts.entries()).sort((a, b) => b[1] - a[1]);
  const topGenres = sortedGenres.slice(0, 6);
  const otherCount = sortedGenres.slice(6).reduce((acc, [, c]) => acc + c, 0);
  const genres: GenreSlice[] = topGenres.map(([name, count]) => ({
    name,
    count,
    pct: total > 0 ? Math.round((count / total) * 100) : 0,
  }));
  if (otherCount > 0) {
    genres.push({
      name: 'Other Genres',
      count: otherCount,
      pct: total > 0 ? Math.round((otherCount / total) * 100) : 0,
    });
  }

  const topArtists: ArtistBarPoint[] = Array.from(artistCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, count]) => ({
      name,
      shortName: name.length > 18 ? `${name.slice(0, 16)}…` : name,
      count,
      pct: total > 0 ? Math.round((count / total) * 100) : 0,
    }));

  const bodyAllocation: BodyAllocationPoint[] = PRO_BODIES.map((meta) => {
    let queued = 0;
    let signed = 0;
    for (const it of schedule) {
      if (it.body !== meta.key) continue;
      if (it.status === 'SIGNED') signed += 1;
      else queued += 1;
    }
    return { body: meta.key, queued, signed, total: queued + signed };
  });

  const completenessPct = total > 0 ? Math.round((cleanTracks / total) * 100) : 0;

  return {
    timeline,
    genres,
    topArtists,
    bodyAllocation,
    quality: {
      total,
      missingGenre,
      missingDate,
      missingUpc,
      cleanTracks,
      completenessPct,
      duplicateMergedTracks,
      duplicateSourcesAbsorbed,
    },
  };
}
