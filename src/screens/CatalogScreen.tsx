import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { ActiveUrls, TrackEntity, VaultConstants } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import { useOperations } from '../context/OperationsContext';
import { computeReleaseReadiness, safeParseRegistrations, safeParseSplits } from '../utils/releaseReadiness';
import { openExternalUrl } from '../utils/browserActions';
import {
  LukuluGlassCard,
  ModalDialog,
  SelectablePill,
  StageBadge,
  StatusPill,
  TrackEditorDialog,
  VaultQuickAccessStrip,
} from '../components/LukuluUI';

const STAGES = ['All', 'Planning', 'Mixing', 'Mastering', 'Ready', 'Released'];
const EDITABLE_STAGES = ['Planning', 'Mixing', 'Mastering', 'Ready', 'Released'];
const PAGE_SIZE = 50;

const DISTRIBUTION_CONSOLES = [
  { label: 'Symphonic', url: ActiveUrls.SYMPHONIC },
  { label: 'Paradise Direct', url: ActiveUrls.PARADISE_DIRECT },
  { label: 'Spotify Artists', url: ActiveUrls.SPOTIFY_FOR_ARTISTS },
  { label: 'Apple Artists', url: ActiveUrls.APPLE_MUSIC_FOR_ARTISTS },
  { label: 'LabelRadar A&R', url: ActiveUrls.LABELRADAR },
];

export const CatalogScreen: React.FC = () => {
  const {
    tracks,
    radioPitches,
    saveTrack,
    deleteTrack,
    importCatalogCsv,
    reSyncSymphonicCatalog,
    exportCatalogCsv,
    exportSymphonicCsv,
    setIntelligenceOpen,
    setRoute,
    catalogHighlightTrackId,
    setCatalogHighlightTrackId,
  } = useLukulu();
  const { djCampaigns, playlistOpportunities } = useOperations();

  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState('All');
  const [missingMetaOnly, setMissingMetaOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [syncingSymphonic, setSyncingSymphonic] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTrack, setEditingTrack] = useState<TrackEntity | null>(null);
  const [profileTrack, setProfileTrack] = useState<TrackEntity | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const metrics = useMemo(() => {
    let released = 0;
    let ready = 0;
    let withIsrc = 0;
    let withUpc = 0;
    for (const t of tracks) {
      const st = t.stage.toLowerCase();
      if (st === 'released') released++;
      else if (st === 'ready') ready++;
      if (t.isrc.trim()) withIsrc++;
      if (t.upc.trim()) withUpc++;
    }
    return { released, ready, withIsrc, withUpc };
  }, [tracks]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tracks.filter((t) => {
      if (catalogHighlightTrackId && t.id === catalogHighlightTrackId) return true;
      if (stageFilter !== 'All' && t.stage.toLowerCase() !== stageFilter.toLowerCase()) return false;
      if (missingMetaOnly && t.isrc.trim() && t.upc.trim()) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.isrc.toLowerCase().includes(q) ||
        t.upc.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q)
      );
    });
  }, [tracks, query, stageFilter, missingMetaOnly, catalogHighlightTrackId]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await importCatalogCsv(text);
    e.target.value = '';
  };

  const handleSyncSymphonic = async () => {
    setSyncingSymphonic(true);
    try {
      await reSyncSymphonicCatalog();
    } finally {
      setSyncingSymphonic(false);
    }
  };

  return (
    <div className="space-y-4">
      <VaultQuickAccessStrip
        title="Distribution & Streaming Vault"
        subtitle="Quick launch Symphonic, Paradise Direct & Spotify for Artists"
        categories={[VaultConstants.CAT_DISTRIBUTION, VaultConstants.CAT_STREAMING_ARTISTS]}
      />

      {/* Distribution Portals & Catalog Toolbar */}
      <LukuluGlassCard hero borderAccent="border-[#c87a32]/40">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e8863c]">
              Music Distribution & Master Ledger
            </div>
            <h1 className="mt-0.5 font-display text-xl font-bold text-[#f4eae0]">
              MASTER CATALOG ({filtered.length.toLocaleString()})
            </h1>
            <p className="text-xs text-[#cbb8a4]">
              {tracks.length.toLocaleString()} tracks ·{' '}
              <span className="font-tech text-[#4ADE80]">{metrics.released}</span> released ·{' '}
              <span className="font-tech text-[#e8863c]">{metrics.withIsrc}</span> ISRCs ·{' '}
              <span className="font-tech text-[#b38b42]">{metrics.withUpc}</span> UPCs
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleImportCsv} />
            <button
              type="button"
              onClick={handleSyncSymphonic}
              disabled={syncingSymphonic}
              className="inline-flex items-center gap-1 rounded-[10px] border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[11px] font-semibold text-[#e8863c] hover:border-[#e8863c] disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncingSymphonic ? 'animate-spin' : ''}`} />
              Sync Symphonic
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-[10px] border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[11px] font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-[#e8863c]" /> Import CSV
            </button>
            <button
              type="button"
              onClick={exportSymphonicCsv}
              className="inline-flex items-center gap-1 rounded-[10px] border border-[#b38b42]/50 bg-[#b38b42]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#b38b42]" /> Symphonic 19-Col CSV
            </button>
            <button
              type="button"
              onClick={exportCatalogCsv}
              className="inline-flex items-center gap-1 rounded-[10px] border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[11px] font-semibold text-[#cbb8a4] hover:border-[#b38b42] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#b38b42]" /> CSV
            </button>
            <button
              type="button"
              onClick={() => setIntelligenceOpen(true)}
              className="inline-flex items-center gap-1 rounded-[10px] border border-[#e8863c]/40 bg-[#e8863c]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#e8863c] hover:bg-[#e8863c] hover:text-[#120d0a] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" /> AI Match
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingTrack(null);
                setEditorOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-[10px] bg-[#e8863c] px-3 py-1.5 text-[11px] font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Track
            </button>
          </div>
        </div>

        {/* Direct Distribution Portal Launchers */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#2e221b] pt-3">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-[#9c8774]">
            Direct DSP Portals:
          </span>
          {DISTRIBUTION_CONSOLES.map((portal) => (
            <button
              key={portal.label}
              type="button"
              onClick={() => openExternalUrl(portal.url)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#3a2a20] bg-[#120d0a] px-2.5 py-1 text-[11px] font-medium text-[#f4eae0] transition hover:border-[#e8863c] hover:text-[#e8863c] cursor-pointer"
            >
              {portal.label}
              <ExternalLink className="h-3 w-3" />
            </button>
          ))}
        </div>

        {/* Search & Filters */}
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9c8774]" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
                if (catalogHighlightTrackId) setCatalogHighlightTrackId(null);
              }}
              placeholder="Search title, artist, ISRC, UPC, or genre..."
              className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] py-2 pl-9 pr-3 text-xs text-[#f4eae0] placeholder-[#826f5e] focus:border-[#e8863c] focus:outline-none"
            />
          </div>
          <SelectablePill
            label="Missing Meta"
            selected={missingMetaOnly}
            onClick={() => {
              setMissingMetaOnly((v) => !v);
              setPage(1);
            }}
          />
        </div>

        <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
          {STAGES.map((s) => (
            <SelectablePill
              key={s}
              label={s}
              selected={stageFilter === s}
              onClick={() => {
                setStageFilter(s);
                setPage(1);
              }}
            />
          ))}
        </div>

        {catalogHighlightTrackId && (
          <div className="mt-2 flex items-center justify-between rounded-xl border border-[#e8863c]/40 bg-[#e8863c]/10 px-3 py-1.5 text-[11px] text-[#e8863c]">
            <span>Showing Smart Match highlighted track</span>
            <button
              type="button"
              onClick={() => setCatalogHighlightTrackId(null)}
              className="underline cursor-pointer"
            >
              Clear filter
            </button>
          </div>
        )}
      </LukuluGlassCard>

      {/* Track List */}
      <div className="space-y-2">
        {paged.map((track) => {
          const highlighted = catalogHighlightTrackId === track.id;
          return (
            <div
              key={track.id}
              className={`flex flex-col justify-between gap-2 rounded-[14px] border p-3.5 sm:flex-row sm:items-center ${
                highlighted
                  ? 'border-[#e8863c] bg-[#211710]'
                  : 'border-[#2e221b] bg-[#18120e]'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-display text-sm font-bold text-[#f4eae0]">
                    {track.title}
                  </span>
                  <StageBadge stage={track.stage} />
                  {!track.isrc.trim() && <StatusPill text="NO ISRC" tone="coral" />}
                  {!track.upc.trim() && <StatusPill text="NO UPC" tone="amber" />}
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[#cbb8a4]">
                  <span>{track.artist || 'Unknown Artist'}</span>
                  <span>{track.genre || 'Unspecified'}</span>
                  {track.isrc && <span className="font-tech text-[#e8863c]">{track.isrc}</span>}
                  {track.upc && <span className="font-tech text-[#b38b42]">UPC {track.upc}</span>}
                  {track.releaseDate && <span className="font-tech">{track.releaseDate}</span>}
                </div>
                {track.notes && (
                  <div className="mt-1 truncate text-[10px] text-[#9c8774]">{track.notes}</div>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <select
                  aria-label={`Pipeline stage for ${track.title}`}
                  value={EDITABLE_STAGES.includes(track.stage) ? track.stage : 'Planning'}
                  onChange={(e) => saveTrack({ ...track, stage: e.target.value })}
                  className="rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-2 py-1.5 text-[11px] font-medium text-[#f4eae0] focus:border-[#e8863c] focus:outline-none cursor-pointer"
                >
                  {EDITABLE_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setProfileTrack(track)}
                  className="rounded-[10px] border border-[#c87a32]/45 bg-[#211813] p-2 text-[#e8863c] hover:border-[#e8863c] cursor-pointer"
                  title="Release Profile & Readiness Score"
                >
                  <Eye className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingTrack(track);
                    setEditorOpen(true);
                  }}
                  className="rounded-[10px] border border-[#3a2a20] bg-[#211813] p-2 text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
                  title="Edit track"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteTrack(track.id)}
                  className="rounded-[10px] border border-[#3a2a20] bg-[#211813] p-2 text-[#FF6B5A] hover:border-[#FF6B5A] cursor-pointer"
                  title="Delete track"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}

        {paged.length === 0 && (
          <LukuluGlassCard className="py-10 text-center text-xs text-[#cbb8a4]">
            No tracks match your current filter.
          </LukuluGlassCard>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-[14px] border border-[#2e221b] bg-[#18120e] px-4 py-2.5 text-xs">
          <span className="text-[#cbb8a4]">
            Page <strong className="font-tech text-[#f4eae0]">{safePage}</strong> of{' '}
            <span className="font-tech">{totalPages}</span>
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-[#463327] bg-[#211813] px-3 py-1 text-[#f4eae0] disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-[#463327] bg-[#211813] px-3 py-1 text-[#f4eae0] disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}

      <TrackEditorDialog
        open={editorOpen}
        initialTrack={editingTrack}
        onClose={() => setEditorOpen(false)}
      />

      {/* Release Profile & Readiness Modal */}
      <ModalDialog
        open={Boolean(profileTrack)}
        onClose={() => setProfileTrack(null)}
        title={profileTrack ? profileTrack.title : 'Release Profile'}
        subtitle={profileTrack ? `${profileTrack.artist || 'Lukulu Recordings'} · ${profileTrack.isrc || 'No ISRC'}` : ''}
      >
        {profileTrack && (() => {
          const readiness = computeReleaseReadiness(profileTrack, {
            djCampaigns,
            radioPitches,
            playlistOpportunities,
          });
          const splits = safeParseSplits(profileTrack.splitsJson);
          const regs = safeParseRegistrations(profileTrack.registrationsJson);
          const tone =
            readiness.score >= 85 ? 'green' : readiness.score >= 60 ? 'blue' : readiness.score >= 35 ? 'amber' : 'coral';

          return (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-[#c87a32]/40 bg-[#120d0a] p-3.5">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[#b5a699]">Release Readiness Score</div>
                  <div className="mt-0.5 font-display text-2xl font-bold tabular-nums text-[#e8863c]">
                    {readiness.score}%
                  </div>
                </div>
                <StatusPill text={readiness.tier} tone={tone} />
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#b38b42]">Checklist Breakdown</div>
                {readiness.checks.map((c) => (
                  <div
                    key={c.key}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#2e221b] bg-[#16100c] px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      {c.passed ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#4ade80]" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#ff9386]" />
                      )}
                      <span className="text-[#f4eae0]">{c.label}</span>
                    </div>
                    <span className="truncate text-[10px] text-[#9c8c7e]">{c.detail}</span>
                  </div>
                ))}
              </div>

              {splits.length > 0 && (
                <div>
                  <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#b38b42]">Writer Splits</div>
                  <div className="space-y-1">
                    {splits.map((s, idx) => (
                      <div key={idx} className="flex justify-between rounded-lg bg-[#16100c] px-3 py-1.5 text-[11px]">
                        <span className="text-[#f4eae0]">{s.name} ({s.role})</span>
                        <span className="font-bold tabular-nums text-[#e8863c]">{s.percentage}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {Object.keys(regs).length > 0 && (
                <div>
                  <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#b38b42]">PRO Registrations</div>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(regs).map(([k, v]) => (
                      <StatusPill key={k} text={`${k}: ${v}`} tone="muted" />
                    ))}
                  </div>
                </div>
              )}

              {readiness.recommendations.length > 0 && (
                <div className="rounded-xl border border-[#463327]/70 bg-[#120d0a] p-3">
                  <div className="mb-1 text-[11px] font-bold text-[#e8863c]">Recommended Next Actions</div>
                  <ul className="list-disc space-y-1 pl-4 text-[11px] text-[#cbb8a4]">
                    {readiness.recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setProfileTrack(null);
                    setRoute('DjPromotion');
                  }}
                  className="lukulu-btn-secondary rounded-lg border border-[#c87a32]/40 px-3 py-1.5 text-[11px] font-semibold text-[#f4eae0] cursor-pointer"
                >
                  Open DJ Promotion
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileTrack(null);
                    setRoute('RadioPlug');
                  }}
                  className="lukulu-btn-secondary rounded-lg border border-[#c87a32]/40 px-3 py-1.5 text-[11px] font-semibold text-[#f4eae0] cursor-pointer"
                >
                  Open Radio Desk
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileTrack(null);
                    setRoute('PlaylistIntelligence');
                  }}
                  className="lukulu-btn-secondary rounded-lg border border-[#c87a32]/40 px-3 py-1.5 text-[11px] font-semibold text-[#f4eae0] cursor-pointer"
                >
                  Open Playlists
                </button>
              </div>
            </div>
          );
        })()}
      </ModalDialog>
    </div>
  );
};
