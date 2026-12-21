import React, { useEffect, useState } from 'react';
import {
  ExternalLink,
  KeyRound,
  Lock,
  LockOpen,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  TrackEntity,
  VaultConstants,
  VaultPlatformEntity,
  isValidIsrcFormat,
  normalizeIsrc,
} from '../types/models';
import { useLukulu } from '../context/LukuluContext';

export const LukuluGlassCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  hero?: boolean;
  borderAccent?: string;
}> = ({ children, className = '', hero = false, borderAccent }) => {
  return (
    <div
      className={`rounded-[18px] border p-4 sm:p-5 ${
        hero ? 'lukulu-surface-hero' : 'lukulu-surface-card'
      } ${borderAccent ?? ''} ${className}`}
    >
      {children}
    </div>
  );
};

export const ScreenHeader: React.FC<{
  title: string;
  subtitle?: string;
  eyebrow?: string;
  action?: React.ReactNode;
}> = ({ title, subtitle, eyebrow = 'Lukulu Recordings HQ', action }) => (
  <LukuluGlassCard hero borderAccent="border-[#c87a32]/40">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e8863c]">
          {eyebrow}
        </div>
        <h1 className="mt-0.5 font-display text-xl font-bold tracking-tight text-[#f4eae0]">
          {title}
        </h1>
        {subtitle && <p className="mt-1 max-w-3xl text-xs text-[#cbb8a4]">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  </LukuluGlassCard>
);

export const StatusPill: React.FC<{
  text: string;
  className?: string;
  tone?: 'lime' | 'gold' | 'green' | 'coral' | 'amber' | 'blue' | 'pink' | 'muted' | 'solidLime';
}> = ({ text, className = '', tone = 'amber' }) => {
  const styles: Record<string, string> = {
    lime: 'bg-[#e8863c]/15 text-[#f2a86e] border-[#e8863c]/35',
    solidLime: 'bg-[#e8863c] text-[#120d0a] border-[#e8863c]',
    gold: 'bg-[#b38b42]/15 text-[#e2c278] border-[#b38b42]/38',
    green: 'bg-[#4ade80]/12 text-[#6ee79c] border-[#4ade80]/32',
    coral: 'bg-[#ff6b5a]/14 text-[#ff9386] border-[#ff6b5a]/35',
    amber: 'bg-[#c87a32]/15 text-[#f2a86e] border-[#c87a32]/36',
    blue: 'bg-[#7aa8ff]/12 text-[#9dc0ff] border-[#7aa8ff]/32',
    pink: 'bg-[#ff8ab5]/14 text-[#ffa6c8] border-[#ff8ab5]/35',
    muted: 'bg-[#221914]/90 text-[#c4b5a7] border-[#33251d]',
  };
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-[10px] font-semibold tracking-wide tabular-nums ${styles[tone]} ${className}`}
    >
      {text}
    </span>
  );
};

export const StageBadge: React.FC<{ stage: string }> = ({ stage }) => {
  const lower = (stage || 'Planning').toLowerCase();
  let tone: 'lime' | 'gold' | 'green' | 'blue' | 'muted' = 'muted';
  if (lower === 'released') tone = 'green';
  else if (lower === 'ready') tone = 'lime';
  else if (lower === 'mastering') tone = 'gold';
  else if (lower === 'mixing') tone = 'blue';
  return <StatusPill text={stage || 'Planning'} tone={tone} />;
};

export const SelectablePill: React.FC<{
  label: string;
  selected: boolean;
  onClick: () => void;
  className?: string;
}> = ({ label, selected, onClick, className = '' }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center justify-center whitespace-nowrap rounded-lg border px-3 py-1.5 text-[11px] font-medium cursor-pointer ${
        selected
          ? 'lukulu-btn-primary border-[#f2a86e]/60 text-[#120d0a] font-bold'
          : 'lukulu-btn-secondary border-[#3a2a20] text-[#f4eae0] hover:border-[#c87a32]/70'
      } ${className}`}
    >
      {label}
    </button>
  );
};

export const VinylDiscGraphic: React.FC<{ size?: number; className?: string }> = ({
  size = 112,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 120 120"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="vinylGrad" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#261b15" />
        <stop offset="65%" stopColor="#120d0a" />
        <stop offset="100%" stopColor="#090605" />
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="56" fill="url(#vinylGrad)" stroke="#463327" strokeWidth="1.5" />
    <circle cx="60" cy="60" r="46" fill="none" stroke="#2e221b" strokeWidth="1" />
    <circle cx="60" cy="60" r="39" fill="none" stroke="#221914" strokeWidth="1" />
    <circle cx="60" cy="60" r="32" fill="none" stroke="#3a2a20" strokeWidth="1" />
    <path d="M22 46 A42 42 0 0 1 46 22" fill="none" stroke="#e8863c" strokeOpacity="0.3" strokeWidth="4" strokeLinecap="round" />
    <path d="M98 74 A42 42 0 0 1 74 98" fill="none" stroke="#b38b42" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />
    <circle cx="60" cy="60" r="20" fill="#c87a32" />
    <circle cx="60" cy="60" r="17" fill="#1a130f" stroke="#e8863c" strokeWidth="1.5" />
    <circle cx="60" cy="60" r="4.5" fill="#120d0a" stroke="#b38b42" strokeWidth="1" />
  </svg>
);

export const ModalDialog: React.FC<{
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}> = ({ open, title, subtitle, onClose, maxWidthClass = 'max-w-xl', children }) => {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="lukulu-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className={`lukulu-popover lukulu-modal-panel flex max-h-[90vh] w-full ${maxWidthClass} flex-col rounded-[20px] text-[#f4eae0]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#c87a32]/25 px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold tracking-tight text-[#f4eae0]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[11px] text-[#b5a699]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lukulu-btn-secondary rounded-lg border border-[#3a2a20] p-2 text-[#b5a699] hover:text-[#f4eae0] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
};

export const VaultPlatformBadge: React.FC<{ platformName: string; categoryName: string }> = ({
  platformName,
  categoryName,
}) => {
  const initials =
    platformName
      .trim()
      .split(/[\s-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'LK';

  let cls = 'bg-[#f4eae0]/10 text-[#f4eae0] border-[#f4eae0]/30';
  if (categoryName === VaultConstants.CAT_DISTRIBUTION) cls = 'bg-[#e8863c]/15 text-[#e8863c] border-[#e8863c]/40';
  else if (categoryName === VaultConstants.CAT_RADIO_PROMO) cls = 'bg-[#c87a32]/20 text-[#f2aa6b] border-[#c87a32]/40';
  else if (categoryName === VaultConstants.CAT_RIGHTS_ROYALTIES) cls = 'bg-[#b38b42]/15 text-[#d8b165] border-[#b38b42]/40';
  else if (categoryName === VaultConstants.CAT_MARKETING_ADS) cls = 'bg-[#7aa8ff]/15 text-[#7aa8ff] border-[#7aa8ff]/40';
  else if (categoryName === VaultConstants.CAT_STREAMING_ARTISTS) cls = 'bg-[#4ade80]/15 text-[#4ade80] border-[#4ade80]/40';
  else if (categoryName === VaultConstants.CAT_SOCIAL_MEDIA) cls = 'bg-[#ff8ab5]/15 text-[#ff8ab5] border-[#ff8ab5]/40';

  return (
    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${cls}`}>
      {initials}
    </div>
  );
};

export const VaultQuickAccessStrip: React.FC<{
  title: string;
  subtitle: string;
  categories: string[];
}> = ({ title, subtitle, categories }) => {
  const { vaultPlatforms, vaultUnlocked, openVaultWebsite, copyVaultPassword, setRoute } = useLukulu();
  const platforms = vaultPlatforms.filter((p) => categories.includes(p.categoryName)).slice(0, 6);
  if (platforms.length === 0) return null;

  return (
    <LukuluGlassCard borderAccent="border-[#c87a32]/40">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {vaultUnlocked ? (
            <LockOpen className="h-4 w-4 shrink-0 text-[#4ade80]" />
          ) : (
            <Lock className="h-4 w-4 shrink-0 text-[#b38b42]" />
          )}
          <div className="min-w-0">
            <div className="truncate font-display text-sm font-bold text-[#f4eae0]">{title}</div>
            <div className="truncate text-[11px] text-[#b5a699]">{subtitle}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setRoute('PlatformVault')}
          className="shrink-0 rounded-lg border border-[#463327] bg-[#221914] px-3 py-1.5 text-[11px] font-semibold text-[#e8863c] hover:border-[#e8863c] cursor-pointer"
        >
          Open Vault →
        </button>
      </div>
      <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
        {platforms.map((p: VaultPlatformEntity) => (
          <div
            key={p.id}
            className="w-[215px] shrink-0 rounded-xl border border-[#2e221b] bg-[#221914] p-2.5"
          >
            <div className="flex items-center gap-2">
              <VaultPlatformBadge platformName={p.platformName} categoryName={p.categoryName} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-[#f4eae0]">{p.platformName}</div>
                <div className="truncate text-[10px] text-[#b5a699]">{p.accountLabel || p.categoryName}</div>
              </div>
              {p.mfaEnabled && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#4ade80]" />}
            </div>
            <div className="mt-2.5 flex gap-1.5">
              <button
                type="button"
                onClick={() => openVaultWebsite(p)}
                className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#e8863c] px-2 py-1.5 text-[11px] font-bold text-[#120d0a] hover:bg-[#f29d5b] cursor-pointer"
              >
                <ExternalLink className="h-3 w-3" />
                Open
              </button>
              {p.encryptedPassword && (
                <button
                  type="button"
                  onClick={() => copyVaultPassword(p)}
                  className="rounded-lg border border-[#463327] bg-[#18120e] px-2.5 py-1.5 text-[#e8863c] hover:border-[#e8863c] cursor-pointer"
                  title={`Copy password for ${p.platformName}`}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </LukuluGlassCard>
  );
};

export const TrackEditorDialog: React.FC<{
  open: boolean;
  initialTrack: TrackEntity | null;
  onClose: () => void;
}> = ({ open, initialTrack, onClose }) => {
  const { saveTrack } = useLukulu();
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [isrc, setIsrc] = useState('');
  const [releaseDate, setReleaseDate] = useState('');
  const [genre, setGenre] = useState('');
  const [upc, setUpc] = useState('');
  const [stage, setStage] = useState('Planning');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setTitle(initialTrack?.title ?? '');
      setArtist(initialTrack?.artist ?? 'Dj Nastor');
      setIsrc(initialTrack?.isrc ?? '');
      setReleaseDate(initialTrack?.releaseDate ?? new Date().toISOString().slice(0, 10));
      setGenre(initialTrack?.genre ?? 'AfroTech');
      setUpc(initialTrack?.upc ?? '');
      setStage(initialTrack?.stage ?? 'Planning');
      setNotes(initialTrack?.notes ?? '');
      setError('');
    }
  }, [open, initialTrack]);

  const cleanIsrc = normalizeIsrc(isrc);
  const isrcInvalid = cleanIsrc !== '' && !isValidIsrcFormat(cleanIsrc);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await saveTrack({
      id: initialTrack?.id ?? `trk-${Date.now()}`,
      title: title.trim(),
      artist: artist.trim(),
      isrc: cleanIsrc,
      releaseDate: releaseDate.trim(),
      genre: genre.trim(),
      upc: upc.trim(),
      stage,
      splitsJson: initialTrack?.splitsJson ?? '[]',
      registrationsJson: initialTrack?.registrationsJson ?? '{}',
      notes: notes.trim(),
    });
    if (!res.ok) {
      setError(res.error || 'Could not save track.');
      return;
    }
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={initialTrack ? 'Edit Track' : 'Add Catalog Track'}
      subtitle="ISRC format: 12 chars (e.g. ZAA012345678). Duplicate check enforced."
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <div className="rounded-xl border border-[#ff6b5a]/40 bg-[#ff6b5a]/15 px-3 py-2 text-xs text-[#ff6b5a]">
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-[11px] text-[#b5a699]">
            Track Title *
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#0e0a08] px-3 py-2 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
              placeholder="Find A Way"
              required
            />
          </label>
          <label className="block text-[11px] text-[#b5a699]">
            Artist
            <input
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#0e0a08] px-3 py-2 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
              placeholder="Dj Nastor"
            />
          </label>
          <label className="block text-[11px] text-[#b5a699]">
            ISRC {isrcInvalid && <span className="text-[#ff6b5a]">(Invalid format)</span>}
            <input
              value={isrc}
              onChange={(e) => setIsrc(e.target.value.toUpperCase())}
              className={`font-tech mt-1 w-full rounded-xl border bg-[#0e0a08] px-3 py-2 text-xs text-[#f4eae0] focus:outline-none ${
                isrcInvalid ? 'border-[#ff6b5a]' : 'border-[#2e221b] focus:border-[#e8863c]'
              }`}
              placeholder="ZAA012345678"
            />
          </label>
          <label className="block text-[11px] text-[#b5a699]">
            UPC
            <input
              value={upc}
              onChange={(e) => setUpc(e.target.value)}
              className="font-tech mt-1 w-full rounded-xl border border-[#2e221b] bg-[#0e0a08] px-3 py-2 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
              placeholder="881453806605"
            />
          </label>
          <label className="block text-[11px] text-[#b5a699]">
            Release Date
            <input
              type="date"
              value={releaseDate}
              onChange={(e) => setReleaseDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#0e0a08] px-3 py-2 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
            />
          </label>
          <label className="block text-[11px] text-[#b5a699]">
            Genre
            <input
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#0e0a08] px-3 py-2 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
              placeholder="AfroTech / Afro House"
            />
          </label>
        </div>

        <div>
          <span className="text-[11px] text-[#b5a699]">Stage</span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {['Planning', 'Mixing', 'Mastering', 'Ready', 'Released'].map((s) => (
              <SelectablePill key={s} label={s} selected={stage === s} onClick={() => setStage(s)} />
            ))}
          </div>
        </div>

        <label className="block text-[11px] text-[#b5a699]">
          Notes
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#0e0a08] px-3 py-2 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
            placeholder="Release notes, mix approval, BPM/key..."
          />
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#463327] bg-[#221914] px-4 py-2 text-xs text-[#f4eae0] hover:border-[#b5a699] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg bg-[#e8863c] px-4 py-2 text-xs font-bold text-[#120d0a] hover:bg-[#f29d5b] cursor-pointer"
          >
            Save Track
          </button>
        </div>
      </form>
    </ModalDialog>
  );
};
