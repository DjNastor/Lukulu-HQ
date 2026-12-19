import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Edit3,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { TrackEntity, VaultConstants } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import {
  LukuluGlassCard,
  SelectablePill,
  StageBadge,
  StatusPill,
  TrackEditorDialog,
  VaultQuickAccessStrip,
} from '../components/LukuluUI';

const STAGES = ['All', 'Planning', 'Mixing', 'Mastering', 'Ready', 'Released'];
const PAGE_SIZE = 50;

export const CatalogScreen: React.FC = () => {
  const {
    tracks,
    deleteTrack,
    importCatalogCsv,
    exportCatalogCsv,
    setIntelligenceOpen,
    catalogHighlightTrackId,
    setCatalogHighlightTrackId,
  } = useLukulu();

  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState('All');
  const [missingMetaOnly, setMissingMetaOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTrack, setEditingTrack] = useState<TrackEntity | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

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

  return (
    <div className="space-y-4">
      <VaultQuickAccessStrip
        title="Distribution & Streaming Vault"
        subtitle="Quick launch Symphonic, Paradise Direct & Spotify for Artists"
        categories={[VaultConstants.CAT_DISTRIBUTION, VaultConstants.CAT_STREAMING_ARTISTS]}
      />

      {/* Toolbar */}
      <LukuluGlassCard>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-lg font-bold text-[#F4F4F4]">
              MASTER CATALOG ({filtered.length.toLocaleString()})
            </h1>
            <p className="text-[10px] text-[#939393]">
              Total library: {tracks.length.toLocaleString()} tracks • Symphonic CSV compatible
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleImportCsv} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-xl border border-[#333333] bg-[#1A1A1A] px-2.5 py-1.5 text-[11px] font-semibold text-[#F4F4F4] hover:border-[#C6FF00] cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-[#C6FF00]" /> Import CSV
            </button>
            <button
              type="button"
              onClick={exportCatalogCsv}
              className="inline-flex items-center gap-1 rounded-xl border border-[#333333] bg-[#1A1A1A] px-2.5 py-1.5 text-[11px] font-semibold text-[#F4F4F4] hover:border-[#D4AF37] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#D4AF37]" /> Export CSV
            </button>
            <button
              type="button"
              onClick={() => setIntelligenceOpen(true)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#C6FF00]/40 bg-[#C6FF00]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#C6FF00] hover:bg-[#C6FF00] hover:text-black cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" /> AI Match
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingTrack(null);
                setEditorOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-[#C6FF00] px-3 py-1.5 text-[11px] font-bold text-black hover:bg-[#DBFF5C] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Track
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#939393]" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
                if (catalogHighlightTrackId) setCatalogHighlightTrackId(null);
              }}
              placeholder="Search title, artist, ISRC, UPC, or genre..."
              className="w-full rounded-[12px] border border-[#252525] bg-[#0D0D0D] py-2 pl-9 pr-3 text-xs text-[#F4F4F4] focus:border-[#C6FF00] focus:outline-none"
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
          <div className="mt-2 flex items-center justify-between rounded-xl border border-[#C6FF00]/40 bg-[#C6FF00]/10 px-3 py-1.5 text-[11px] text-[#C6FF00]">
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
              className={`flex flex-col justify-between gap-2 rounded-[16px] border p-3 sm:flex-row sm:items-center ${
                highlighted
                  ? 'border-[#C6FF00] bg-[#141510]'
                  : 'border-[#252525] bg-[#141414]'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-display text-sm font-bold text-[#F4F4F4]">
                    {track.title}
                  </span>
                  <StageBadge stage={track.stage} />
                  {!track.isrc.trim() && <StatusPill text="NO ISRC" tone="coral" />}
                  {!track.upc.trim() && <StatusPill text="NO UPC" tone="amber" />}
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[#939393]">
                  <span>{track.artist || 'Unknown Artist'}</span>
                  <span>{track.genre || 'Unspecified'}</span>
                  {track.isrc && <span className="text-[#C6FF00]/80">{track.isrc}</span>}
                  {track.releaseDate && <span>{track.releaseDate}</span>}
                </div>
                {track.notes && (
                  <div className="mt-1 truncate text-[10px] text-[#6B655E]">{track.notes}</div>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingTrack(track);
                    setEditorOpen(true);
                  }}
                  className="rounded-xl border border-[#252525] bg-[#1A1A1A] p-2 text-[#F4F4F4] hover:border-[#C6FF00] cursor-pointer"
                  title="Edit track"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteTrack(track.id)}
                  className="rounded-xl border border-[#252525] bg-[#1A1A1A] p-2 text-[#FF6B5A] hover:border-[#FF6B5A] cursor-pointer"
                  title="Delete track"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}

        {paged.length === 0 && (
          <LukuluGlassCard className="py-10 text-center text-xs text-[#939393]">
            No tracks match your current filter.
          </LukuluGlassCard>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-[16px] border border-[#252525] bg-[#141414] px-4 py-2.5 text-xs">
          <span className="text-[#939393]">
            Page <strong className="text-[#F4F4F4]">{safePage}</strong> of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-[#333333] bg-[#1A1A1A] px-3 py-1 disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-[#333333] bg-[#1A1A1A] px-3 py-1 disabled:opacity-40 cursor-pointer"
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
    </div>
  );
};
