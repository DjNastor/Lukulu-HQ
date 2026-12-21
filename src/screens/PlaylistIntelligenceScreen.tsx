import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Disc3,
  Download,
  ExternalLink,
  ListMusic,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useLukulu } from '../context/LukuluContext';
import { useOperations } from '../context/OperationsContext';
import { CONSOLIDATED_CATALOG_464 } from '../data/consolidatedCatalog464';
import {
  CompiledPlaylistEntity,
  PLAYLIST_OPPORTUNITY_STATUSES,
  PlaylistOpportunityEntity,
  PlaylistOpportunityStatus,
} from '../types/models';
import { csvEscape, downloadTextFile } from '../utils/browserActions';
import { LukuluGlassCard, ModalDialog, ScreenHeader, StatusPill } from '../components/LukuluUI';

interface UnifiedCatalogItem {
  id: string;
  title: string;
  artist: string;
  isrc: string;
  genre: string;
  releaseDate: string;
  source: 'Catalog' | 'PRO HQ 464';
}

const GENRE_FILTERS = [
  'All',
  'Afro House',
  'Afro Tech',
  'Deep House',
  'Soulful House',
  'Amapiano',
  'Electronic',
  'Gqom',
];

const PLAYLIST_PRESETS = [
  { name: 'Lukulu Afro House Selection', genreFocus: 'Afro House', description: 'Flagship Afro House cuts from the verified Lukulu catalog.' },
  { name: 'Lukulu Afro Tech Selection', genreFocus: 'Afro Tech', description: 'Peak-hour Afro Tech club selections from the Lukulu catalog.' },
  { name: 'Lukulu Deep House Selection', genreFocus: 'Deep House', description: 'Warm, hypnotic Deep House & Soulful grooves.' },
  { name: 'Lukulu New Releases', genreFocus: 'New Releases', description: 'Most recently dated verified catalog entries.' },
  { name: 'Lukulu Label Highlights', genreFocus: 'Highlights', description: 'Signature Lukulu Recordings catalog showcase.' },
];

function oppTone(status: PlaylistOpportunityStatus): 'green' | 'amber' | 'coral' | 'blue' | 'muted' {
  switch (status) {
    case 'Confirmed Placement':
      return 'green';
    case 'Submitted':
      return 'blue';
    case 'Preparing':
    case 'Follow-up Required':
      return 'amber';
    case 'Declined':
      return 'coral';
    case 'Discovered':
    default:
      return 'muted';
  }
}

export const PlaylistIntelligenceScreen: React.FC = () => {
  const { tracks, notify } = useLukulu();
  const {
    playlistOpportunities,
    savePlaylistOpportunity,
    deletePlaylistOpportunity,
    compiledPlaylists,
    saveCompiledPlaylist,
    deleteCompiledPlaylist,
  } = useOperations();

  const [tab, setTab] = useState<'opportunities' | 'search' | 'compiler'>('opportunities');
  const [query, setQuery] = useState('');
  const [genreFilter, setGenreFilter] = useState('All');

  // Opportunity modal
  const [oppModalOpen, setOppModalOpen] = useState(false);
  const [editingOpp, setEditingOpp] = useState<PlaylistOpportunityEntity | null>(null);
  const [oppName, setOppName] = useState('');
  const [oppPlatform, setOppPlatform] = useState('Spotify');
  const [oppCurator, setOppCurator] = useState('');
  const [oppContact, setOppContact] = useState('');
  const [oppGenre, setOppGenre] = useState('Afro House');
  const [oppTerritory, setOppTerritory] = useState('South Africa / Global');
  const [oppUrl, setOppUrl] = useState('');
  const [oppRequirements, setOppRequirements] = useState('');
  const [oppStatus, setOppStatus] = useState<PlaylistOpportunityStatus>('Discovered');
  const [oppFollowUp, setOppFollowUp] = useState('');
  const [oppTrackId, setOppTrackId] = useState('');
  const [oppNotes, setOppNotes] = useState('');

  // Unified real-catalog index (deduplicated by ISRC when available)
  const unifiedCatalog = useMemo<UnifiedCatalogItem[]>(() => {
    const seenIsrc = new Set<string>();
    const list: UnifiedCatalogItem[] = [];

    for (const t of tracks) {
      const isrc = t.isrc.trim().toUpperCase();
      if (isrc) seenIsrc.add(isrc);
      list.push({
        id: t.id,
        title: t.title,
        artist: t.artist,
        isrc,
        genre: t.genre || 'Electronic',
        releaseDate: t.releaseDate || '',
        source: 'Catalog',
      });
    }

    for (const c of CONSOLIDATED_CATALOG_464) {
      const isrc = (c.isrc || '').trim().toUpperCase();
      if (isrc && seenIsrc.has(isrc)) continue;
      if (isrc) seenIsrc.add(isrc);
      list.push({
        id: `hq464-${isrc || c.title}`,
        title: c.title,
        artist: c.artist,
        isrc,
        genre: c.genre || 'Electronic',
        releaseDate: c.date || '',
        source: 'PRO HQ 464',
      });
    }
    return list;
  }, [tracks]);

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return unifiedCatalog
      .filter((item) => {
        if (genreFilter !== 'All') {
          const g = item.genre.toLowerCase();
          const target = genreFilter.toLowerCase().replace('afro tech', 'afrotech');
          if (!g.includes(genreFilter.toLowerCase()) && !g.includes(target)) return false;
        }
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.artist.toLowerCase().includes(q) ||
          item.genre.toLowerCase().includes(q) ||
          item.isrc.toLowerCase().includes(q)
        );
      })
      .slice(0, 120);
  }, [unifiedCatalog, query, genreFilter]);

  const discoveredOpps = useMemo(
    () => playlistOpportunities.filter((p) => p.status !== 'Confirmed Placement'),
    [playlistOpportunities]
  );
  const confirmedOpps = useMemo(
    () => playlistOpportunities.filter((p) => p.status === 'Confirmed Placement'),
    [playlistOpportunities]
  );

  // Transparent genre-based catalog matcher for an opportunity
  const matchTracksForOpportunity = (opp: PlaylistOpportunityEntity): UnifiedCatalogItem[] => {
    const g = opp.genre.toLowerCase();
    return unifiedCatalog
      .filter((item) => {
        const ig = item.genre.toLowerCase();
        return (
          (g.includes('afro house') && ig.includes('afro')) ||
          (g.includes('afro tech') && (ig.includes('tech') || ig.includes('afro'))) ||
          (g.includes('deep') && ig.includes('deep')) ||
          (g.includes('soulful') && ig.includes('soul')) ||
          (g.includes('amapiano') && ig.includes('piano')) ||
          (g.includes('gqom') && ig.includes('gqom')) ||
          ig.includes(g)
        );
      })
      .slice(0, 5);
  };

  const openNewOpp = () => {
    setEditingOpp(null);
    setOppName('');
    setOppPlatform('Spotify');
    setOppCurator('');
    setOppContact('');
    setOppGenre('Afro House');
    setOppTerritory('South Africa / Global');
    setOppUrl('');
    setOppRequirements('');
    setOppStatus('Discovered');
    setOppFollowUp('');
    setOppTrackId('');
    setOppNotes('');
    setOppModalOpen(true);
  };

  const openEditOpp = (o: PlaylistOpportunityEntity) => {
    setEditingOpp(o);
    setOppName(o.name);
    setOppPlatform(o.platform);
    setOppCurator(o.curator);
    setOppContact(o.contact);
    setOppGenre(o.genre);
    setOppTerritory(o.territory);
    setOppUrl(o.url);
    setOppRequirements(o.requirements);
    setOppStatus(o.status);
    setOppFollowUp(o.followUpDate);
    setOppTrackId(o.linkedTrackId);
    setOppNotes(o.notes);
    setOppModalOpen(true);
  };

  const handleSaveOpp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppName.trim()) {
      notify('Playlist name is required.', 'error');
      return;
    }
    const payload: PlaylistOpportunityEntity = {
      id: editingOpp?.id || `plopp-${Date.now()}`,
      name: oppName.trim(),
      platform: oppPlatform.trim(),
      curator: oppCurator.trim(),
      contact: oppContact.trim(),
      genre: oppGenre.trim(),
      territory: oppTerritory.trim(),
      url: oppUrl.trim(),
      requirements: oppRequirements.trim(),
      status: oppStatus,
      lastContact: editingOpp?.lastContact || '',
      followUpDate: oppFollowUp,
      linkedTrackId: oppTrackId,
      submissionHistoryJson: editingOpp?.submissionHistoryJson || '[]',
      notes: oppNotes.trim(),
    };
    await savePlaylistOpportunity(payload);
    setOppModalOpen(false);
  };

  const buildPresetPlaylist = async (preset: (typeof PLAYLIST_PRESETS)[number]) => {
    let matched: UnifiedCatalogItem[] = [];
    if (preset.genreFocus === 'New Releases') {
      matched = [...unifiedCatalog]
        .filter((i) => i.releaseDate)
        .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate))
        .slice(0, 20);
    } else if (preset.genreFocus === 'Highlights') {
      matched = unifiedCatalog.filter((i) => i.isrc).slice(0, 20);
    } else {
      const target = preset.genreFocus.toLowerCase();
      matched = unifiedCatalog
        .filter((i) => {
          const g = i.genre.toLowerCase();
          return g.includes(target) || (target === 'afro tech' && g.includes('afrotech'));
        })
        .slice(0, 25);
    }

    if (matched.length === 0) {
      notify(`No verified catalog tracks currently tagged with "${preset.genreFocus}".`, 'info');
      return;
    }

    const nowIso = new Date().toISOString();
    const entity: CompiledPlaylistEntity = {
      id: `cpl-${Date.now()}`,
      name: preset.name,
      genreFocus: preset.genreFocus,
      description: preset.description,
      trackIdsJson: JSON.stringify(matched.map((m) => m.id)),
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };
    await saveCompiledPlaylist(entity);
  };

  const exportCompiledCsv = (pl: CompiledPlaylistEntity) => {
    let ids: string[] = [];
    try {
      ids = JSON.parse(pl.trackIdsJson || '[]');
    } catch {
      ids = [];
    }
    const idSet = new Set(ids);
    const items = unifiedCatalog.filter((c) => idSet.has(c.id));
    const lines = [
      ['Title', 'Artist', 'ISRC', 'Genre', 'Release Date', 'Source'].join(','),
      ...items.map((i) =>
        [i.title, i.artist, i.isrc, i.genre, i.releaseDate, i.source].map(csvEscape).join(',')
      ),
    ];
    downloadTextFile(
      lines.join('\r\n'),
      `${pl.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`,
      'text/csv;charset=utf-8'
    );
    notify(`Exported ${items.length} real catalog tracks.`, 'success');
  };

  const exportOpportunityPackage = (opp: PlaylistOpportunityEntity) => {
    const matches = matchTracksForOpportunity(opp);
    const lines = [
      `Playlist Opportunity: ${opp.name} (${opp.platform})`,
      `Curator: ${opp.curator || 'N/A'} | Territory: ${opp.territory}`,
      `Status: ${opp.status} | Contact: ${opp.contact || 'Verify manually'}`,
      `Requirements: ${opp.requirements || 'N/A'}`,
      '',
      'Matched Verified Lukulu Catalog Tracks:',
      ...matches.map((m, i) => `${i + 1}. ${m.artist} – ${m.title} [${m.genre}] ${m.isrc ? `(${m.isrc})` : ''}`),
    ];
    downloadTextFile(
      lines.join('\r\n'),
      `lukulu-pitch-${opp.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`,
      'text/plain;charset=utf-8'
    );
    notify('Curator pitch package exported.', 'success');
  };

  return (
    <div className="space-y-5">
      <ScreenHeader
        eyebrow="Promotion & Industry"
        title="PLAYLIST INTELLIGENCE & COMPILER"
        subtitle="Real-catalog search across operational + 464 PRO HQ tracks, curator opportunity tracking, and verified playlist compilation."
        action={
          <button
            type="button"
            onClick={openNewOpp}
            className="lukulu-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-[#120d0a] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Opportunity</span>
          </button>
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'opportunities' as const, label: `Opportunities (${discoveredOpps.length}) & Confirmed (${confirmedOpps.length})` },
          { id: 'search' as const, label: `Catalog Search (${unifiedCatalog.length})` },
          { id: 'compiler' as const, label: `Curated Compiler (${compiledPlaylists.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              tab === t.id
                ? 'border-[#e8863c] bg-[#e8863c]/20 text-[#f4eae0]'
                : 'border-[#463327] bg-[#1a130f] text-[#b5a699] hover:text-[#f4eae0]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Opportunities */}
      {tab === 'opportunities' && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="lukulu-kpi-tile p-3.5">
              <div className="text-[10px] uppercase tracking-wider text-[#b5a699]">Discovered / Open Pitches</div>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#f2a86e]">
                {discoveredOpps.length}
              </div>
            </div>
            <div className="lukulu-kpi-tile p-3.5">
              <div className="text-[10px] uppercase tracking-wider text-[#b5a699]">Confirmed Placements</div>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#6ee79c]">
                {confirmedOpps.length}
              </div>
            </div>
          </div>

          {playlistOpportunities.length === 0 ? (
            <LukuluGlassCard className="p-8 text-center">
              <ListMusic className="mx-auto mb-2 h-6 w-6 text-[#c87a32]" />
              <div className="text-sm font-semibold text-[#f4eae0]">No curator opportunities logged yet</div>
              <p className="mt-1 text-xs text-[#b5a699]">
                Add verified playlists from Spotify, Apple Music, Beatport, Traxsource, or independent curators. Confirmed placements remain strictly separated from discovered opportunities.
              </p>
            </LukuluGlassCard>
          ) : (
            <div className="space-y-3">
              {playlistOpportunities.map((opp) => {
                const matches = matchTracksForOpportunity(opp);
                return (
                  <LukuluGlassCard key={opp.id} className="p-4">
                    <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-start">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-bold text-[#f4eae0]">{opp.name}</span>
                          <StatusPill text={opp.status} tone={oppTone(opp.status)} />
                          <StatusPill text={opp.platform} tone="muted" />
                          <StatusPill text={opp.genre} tone="blue" />
                        </div>
                        <div className="text-xs text-[#cbb8a4]">
                          {opp.curator ? `Curator: ${opp.curator} · ` : ''}
                          Territory: {opp.territory}
                          {opp.followUpDate ? ` · Follow-up: ${opp.followUpDate}` : ''}
                        </div>
                        {opp.requirements && (
                          <div className="text-[11px] text-[#9c8c7e]">Requirements: {opp.requirements}</div>
                        )}
                        {matches.length > 0 && (
                          <div className="mt-2 rounded-lg border border-[#463327]/70 bg-[#120d0a]/70 p-2.5">
                            <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#e8863c]">
                              <Sparkles className="h-3 w-3" />
                              Matched Real Catalog Tracks ({matches.length})
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {matches.map((m) => (
                                <span
                                  key={m.id}
                                  className="rounded border border-[#463327] bg-[#1e1611] px-2 py-0.5 text-[10px] text-[#f4eae0]"
                                >
                                  {m.title} — {m.artist}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => exportOpportunityPackage(opp)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#221914] px-2.5 py-1.5 text-[11px] text-[#cbb8a4] hover:border-[#e8863c] hover:text-[#f4eae0] cursor-pointer"
                        >
                          <Download className="h-3 w-3" />
                          Pitch Pack
                        </button>
                        {opp.url && (
                          <a
                            href={opp.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#221914] px-2.5 py-1.5 text-[11px] text-[#cbb8a4] hover:border-[#e8863c] hover:text-[#f4eae0]"
                          >
                            Open <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditOpp(opp)}
                          className="rounded-lg border border-[#463327] bg-[#221914] px-2.5 py-1.5 text-[11px] text-[#cbb8a4] hover:border-[#e8863c] cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePlaylistOpportunity(opp.id)}
                          className="rounded-lg border border-[#463327] bg-[#221914] p-1.5 text-[#ff9386] hover:border-[#ff6b5a] cursor-pointer"
                          aria-label="Delete opportunity"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </LukuluGlassCard>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Internal Real-Catalog Search */}
      {tab === 'search' && (
        <LukuluGlassCard className="space-y-4 p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#9c8c7e]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, artist, genre, or ISRC across verified catalog..."
                className="w-full rounded-xl border border-[#463327] bg-[#140e0b] py-2 pl-9 pr-3 text-xs text-[#f4eae0]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {GENRE_FILTERS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGenreFilter(g)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                  genreFilter === g
                    ? 'border-[#e8863c] bg-[#e8863c]/20 text-[#f4eae0]'
                    : 'border-[#463327] bg-[#150f0b] text-[#b5a699] hover:text-[#f4eae0]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="text-[11px] text-[#9c8c7e]">
            Showing {filteredCatalog.length} verified catalog records (max 120 rendered). Zero invented tracks.
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#463327] text-[10px] uppercase tracking-wider text-[#b38b42]">
                  <th className="py-2 pr-3">Title</th>
                  <th className="py-2 pr-3">Artist</th>
                  <th className="py-2 pr-3">Genre</th>
                  <th className="py-2 pr-3">ISRC</th>
                  <th className="py-2 pr-3">Release Date</th>
                  <th className="py-2">Source</th>
                </tr>
              </thead>
              <tbody>
                {filteredCatalog.map((item) => (
                  <tr key={item.id} className="lukulu-row-hover border-b border-[#463327]/40">
                    <td className="py-2 pr-3 font-semibold text-[#f4eae0]">{item.title}</td>
                    <td className="py-2 pr-3 text-[#cbb8a4]">{item.artist}</td>
                    <td className="py-2 pr-3 text-[#b5a699]">{item.genre}</td>
                    <td className="py-2 pr-3 font-mono text-[11px] text-[#e8863c]">{item.isrc || '—'}</td>
                    <td className="py-2 pr-3 tabular-nums text-[#9c8c7e]">{item.releaseDate || '—'}</td>
                    <td className="py-2">
                      <StatusPill text={item.source} tone={item.source === 'Catalog' ? 'blue' : 'muted'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </LukuluGlassCard>
      )}

      {/* TAB 3: Curated Playlist Compiler */}
      {tab === 'compiler' && (
        <div className="space-y-4">
          <LukuluGlassCard className="p-4">
            <h3 className="mb-1 font-display text-sm font-bold text-[#f4eae0]">
              Generate Real-Catalog Playlist Presets
            </h3>
            <p className="mb-3 text-xs text-[#b5a699]">
              Every compiled track is pulled directly from verified Lukulu operational or 464 PRO HQ records.
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {PLAYLIST_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => buildPresetPlaylist(preset)}
                  className="lukulu-surface-inset flex flex-col items-start rounded-xl border border-[#463327] p-3 text-left transition hover:border-[#e8863c] cursor-pointer"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#f4eae0]">{preset.name}</span>
                    <Disc3 className="h-3.5 w-3.5 shrink-0 text-[#e8863c]" />
                  </div>
                  <span className="mt-1 text-[11px] text-[#b5a699]">{preset.description}</span>
                </button>
              ))}
            </div>
          </LukuluGlassCard>

          {compiledPlaylists.length > 0 && (
            <div className="grid gap-3 md:grid-cols-2">
              {compiledPlaylists.map((pl) => {
                let count = 0;
                try {
                  count = JSON.parse(pl.trackIdsJson || '[]').length;
                } catch {
                  count = 0;
                }
                return (
                  <LukuluGlassCard key={pl.id} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display text-sm font-bold text-[#f4eae0]">{pl.name}</div>
                        <div className="mt-0.5 text-[11px] text-[#b5a699]">{pl.description}</div>
                        <div className="mt-2 inline-flex items-center gap-1 text-[11px] text-[#6ee79c]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {count} verified tracks
                        </div>
                      </div>
                      <StatusPill text={pl.genreFocus} tone="amber" />
                    </div>
                    <div className="mt-3 flex items-center gap-2 border-t border-[#463327]/50 pt-3">
                      <button
                        type="button"
                        onClick={() => exportCompiledCsv(pl)}
                        className="lukulu-btn-secondary inline-flex items-center gap-1 rounded-lg border border-[#c87a32]/40 px-2.5 py-1.5 text-[11px] font-semibold text-[#f4eae0] cursor-pointer"
                      >
                        <Download className="h-3 w-3 text-[#e8863c]" />
                        Export CSV Tracklist
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCompiledPlaylist(pl.id)}
                        className="rounded-lg border border-[#463327] bg-[#221914] p-1.5 text-[#ff9386] hover:border-[#ff6b5a] cursor-pointer"
                        aria-label="Delete playlist"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </LukuluGlassCard>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Opportunity Modal */}
      <ModalDialog
        open={oppModalOpen}
        onClose={() => setOppModalOpen(false)}
        title={editingOpp ? 'Edit Playlist Opportunity' : 'Add Playlist Opportunity'}
      >
        <form onSubmit={handleSaveOpp} className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[#cbb8a4]">Playlist Name *</label>
              <input
                value={oppName}
                onChange={(e) => setOppName(e.target.value)}
                required
                className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[#cbb8a4]">Platform</label>
              <input
                value={oppPlatform}
                onChange={(e) => setOppPlatform(e.target.value)}
                className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[#cbb8a4]">Curator</label>
              <input
                value={oppCurator}
                onChange={(e) => setOppCurator(e.target.value)}
                className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[#cbb8a4]">Contact / Submission Route</label>
              <input
                value={oppContact}
                onChange={(e) => setOppContact(e.target.value)}
                className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[#cbb8a4]">Genre</label>
              <input
                value={oppGenre}
                onChange={(e) => setOppGenre(e.target.value)}
                className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[#cbb8a4]">Territory</label>
              <input
                value={oppTerritory}
                onChange={(e) => setOppTerritory(e.target.value)}
                className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[#cbb8a4]">Status</label>
              <select
                value={oppStatus}
                onChange={(e) => setOppStatus(e.target.value as PlaylistOpportunityStatus)}
                className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
              >
                {PLAYLIST_OPPORTUNITY_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[#cbb8a4]">Playlist / Portal URL</label>
              <input
                value={oppUrl}
                onChange={(e) => setOppUrl(e.target.value)}
                placeholder="https://open.spotify.com/..."
                className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[#cbb8a4]">Follow-Up Date</label>
              <input
                type="date"
                value={oppFollowUp}
                onChange={(e) => setOppFollowUp(e.target.value)}
                className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[#cbb8a4]">Link Priority Release (optional)</label>
            <select
              value={oppTrackId}
              onChange={(e) => setOppTrackId(e.target.value)}
              className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
            >
              <option value="">— Auto-match by genre —</option>
              {tracks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} — {t.artist}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[#cbb8a4]">Submission Requirements & Notes</label>
            <textarea
              value={oppNotes}
              onChange={(e) => setOppNotes(e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOppModalOpen(false)}
              className="rounded-lg border border-[#463327] bg-[#221914] px-3 py-2 text-xs text-[#cbb8a4] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="lukulu-btn-primary rounded-lg px-4 py-2 text-xs font-bold text-[#120d0a] cursor-pointer"
            >
              Save Opportunity
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
