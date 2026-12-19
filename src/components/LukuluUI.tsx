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
      className={`rounded-[20px] border p-4 ${
        hero ? 'bg-[#141510]' : 'bg-[#141414]'
      } ${borderAccent ?? 'border-[#252525]'} ${className}`}
    >
      {children}
    </div>
  );
};

export const StatusPill: React.FC<{
  text: string;
  className?: string;
  tone?: 'lime' | 'gold' | 'green' | 'coral' | 'amber' | 'blue' | 'pink' | 'muted' | 'solidLime';
}> = ({ text, className = '', tone = 'lime' }) => {
  const styles: Record<string, string> = {
    lime: 'bg-[#C6FF00]/15 text-[#C6FF00] border-[#C6FF00]/35',
    solidLime: 'bg-[#C6FF00] text-black border-[#C6FF00]',
    gold: 'bg-[#D4AF37]/15 text-[#D4AF37] border-[#D4AF37]/35',
    green: 'bg-[#4ADE80]/15 text-[#4ADE80] border-[#4ADE80]/35',
    coral: 'bg-[#FF6B5A]/15 text-[#FF6B5A] border-[#FF6B5A]/35',
    amber: 'bg-[#FF9A1A]/15 text-[#FFB84D] border-[#FF9A1A]/35',
    blue: 'bg-[#7AA8FF]/15 text-[#7AA8FF] border-[#7AA8FF]/35',
    pink: 'bg-[#FF8AB5]/15 text-[#FF8AB5] border-[#FF8AB5]/35',
    muted: 'bg-[#1A1A1A] text-[#939393] border-[#252525]',
  };
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${styles[tone]} ${className}`}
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
      className={`inline-flex items-center justify-center whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
        selected
          ? 'border-[#C6FF00] bg-[#C6FF00] text-black font-bold'
          : 'border-[#333333] bg-[#1A1A1A] text-[#F4F4F4] hover:border-[#C6FF00]/60'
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
        <stop offset="0%" stopColor="#1E1E1E" />
        <stop offset="65%" stopColor="#0D0D0D" />
        <stop offset="100%" stopColor="#050505" />
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="56" fill="url(#vinylGrad)" stroke="#333333" strokeWidth="1.5" />
    <circle cx="60" cy="60" r="46" fill="none" stroke="#252525" strokeWidth="1" />
    <circle cx="60" cy="60" r="39" fill="none" stroke="#1E1E1E" strokeWidth="1" />
    <circle cx="60" cy="60" r="32" fill="none" stroke="#2C2C2C" strokeWidth="1" />
    <path d="M22 46 A42 42 0 0 1 46 22" fill="none" stroke="#C6FF00" strokeOpacity="0.22" strokeWidth="4" strokeLinecap="round" />
    <path d="M98 74 A42 42 0 0 1 74 98" fill="none" stroke="#D4AF37" strokeOpacity="0.2" strokeWidth="3" strokeLinecap="round" />
    <circle cx="60" cy="60" r="20" fill="#C6FF00" />
    <circle cx="60" cy="60" r="17" fill="#141510" stroke="#C6FF00" strokeWidth="1.5" />
    <circle cx="60" cy="60" r="4.5" fill="#0A0A0A" stroke="#D4AF37" strokeWidth="1" />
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
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`flex max-h-[90vh] w-full ${maxWidthClass} flex-col rounded-[24px] border border-[#333333] bg-[#141414] text-[#F4F4F4] shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#252525] px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold tracking-tight text-[#F4F4F4]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[11px] text-[#939393]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#252525] bg-[#1A1A1A] p-2 text-[#939393] hover:text-[#F4F4F4] cursor-pointer"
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

  let cls = 'bg-[#F4F4F4]/10 text-[#F4F4F4] border-[#F4F4F4]/30';
  if (categoryName === VaultConstants.CAT_DISTRIBUTION) cls = 'bg-[#C6FF00]/15 text-[#C6FF00] border-[#C6FF00]/40';
  else if (categoryName === VaultConstants.CAT_RADIO_PROMO) cls = 'bg-[#FF9A1A]/15 text-[#FFB84D] border-[#FF9A1A]/40';
  else if (categoryName === VaultConstants.CAT_RIGHTS_ROYALTIES) cls = 'bg-[#D4AF37]/15 text-[#D4AF37] border-[#D4AF37]/40';
  else if (categoryName === VaultConstants.CAT_MARKETING_ADS) cls = 'bg-[#7AA8FF]/15 text-[#7AA8FF] border-[#7AA8FF]/40';
  else if (categoryName === VaultConstants.CAT_STREAMING_ARTISTS) cls = 'bg-[#4ADE80]/15 text-[#4ADE80] border-[#4ADE80]/40';
  else if (categoryName === VaultConstants.CAT_SOCIAL_MEDIA) cls = 'bg-[#FF8AB5]/15 text-[#FF8AB5] border-[#FF8AB5]/40';

  return (
    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border text-xs font-bold ${cls}`}>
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
    <LukuluGlassCard borderAccent="border-[#C6FF00]/35">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {vaultUnlocked ? (
            <LockOpen className="h-4 w-4 shrink-0 text-[#4ADE80]" />
          ) : (
            <Lock className="h-4 w-4 shrink-0 text-[#D4AF37]" />
          )}
          <div className="min-w-0">
            <div className="truncate font-display text-sm font-bold text-[#F4F4F4]">{title}</div>
            <div className="truncate text-[10px] text-[#939393]">{subtitle}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setRoute('PlatformVault')}
          className="shrink-0 rounded-full border border-[#333333] bg-[#1A1A1A] px-3 py-1.5 text-[11px] font-semibold text-[#C6FF00] hover:border-[#C6FF00] cursor-pointer"
        >
          Vault →
        </button>
      </div>
      <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
        {platforms.map((p: VaultPlatformEntity) => (
          <div
            key={p.id}
            className="w-[215px] shrink-0 rounded-[12px] border border-[#252525] bg-[#1A1A1A] p-2.5"
          >
            <div className="flex items-center gap-2">
              <VaultPlatformBadge platformName={p.platformName} categoryName={p.categoryName} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-[#F4F4F4]">{p.platformName}</div>
                <div className="truncate text-[10px] text-[#939393]">{p.accountLabel || p.categoryName}</div>
              </div>
              {p.mfaEnabled && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#4ADE80]" />}
            </div>
            <div className="mt-2.5 flex gap-1.5">
              <button
                type="button"
                onClick={() => openVaultWebsite(p)}
                className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#C6FF00] px-2 py-1.5 text-[11px] font-bold text-black hover:bg-[#DBFF5C] cursor-pointer"
              >
                <ExternalLink className="h-3 w-3" />
                Open
              </button>
              {p.encryptedPassword && (
                <button
                  type="button"
                  onClick={() => copyVaultPassword(p)}
                  className="rounded-lg border border-[#333333] bg-[#141414] px-2.5 py-1.5 text-[#C6FF00] hover:border-[#C6FF00] cursor-pointer"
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
          <div className="rounded-xl border border-[#FF6B5A]/40 bg-[#FF6B5A]/15 px-3 py-2 text-xs text-[#FF6B5A]">
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-[11px] text-[#939393]">
            Track Title *
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-[12px] border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4] focus:border-[#C6FF00] focus:outline-none"
              placeholder="Find A Way"
              required
            />
          </label>
          <label className="block text-[11px] text-[#939393]">
            Artist
            <input
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              className="mt-1 w-full rounded-[12px] border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4] focus:border-[#C6FF00] focus:outline-none"
              placeholder="Dj Nastor"
            />
          </label>
          <label className="block text-[11px] text-[#939393]">
            ISRC {isrcInvalid && <span className="text-[#FF6B5A]">(Invalid format)</span>}
            <input
              value={isrc}
              onChange={(e) => setIsrc(e.target.value.toUpperCase())}
              className={`mt-1 w-full rounded-[12px] border bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4] focus:outline-none ${
                isrcInvalid ? 'border-[#FF6B5A]' : 'border-[#252525] focus:border-[#C6FF00]'
              }`}
              placeholder="ZAA012345678"
            />
          </label>
          <label className="block text-[11px] text-[#939393]">
            UPC
            <input
              value={upc}
              onChange={(e) => setUpc(e.target.value)}
              className="mt-1 w-full rounded-[12px] border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4] focus:border-[#C6FF00] focus:outline-none"
              placeholder="881453806605"
            />
          </label>
          <label className="block text-[11px] text-[#939393]">
            Release Date
            <input
              type="date"
              value={releaseDate}
              onChange={(e) => setReleaseDate(e.target.value)}
              className="mt-1 w-full rounded-[12px] border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4] focus:border-[#C6FF00] focus:outline-none"
            />
          </label>
          <label className="block text-[11px] text-[#939393]">
            Genre
            <input
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="mt-1 w-full rounded-[12px] border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4] focus:border-[#C6FF00] focus:outline-none"
              placeholder="AfroTech / Afro House"
            />
          </label>
        </div>

        <div>
          <span className="text-[11px] text-[#939393]">Stage</span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {['Planning', 'Mixing', 'Mastering', 'Ready', 'Released'].map((s) => (
              <SelectablePill key={s} label={s} selected={stage === s} onClick={() => setStage(s)} />
            ))}
          </div>
        </div>

        <label className="block text-[11px] text-[#939393]">
          Notes
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="mt-1 w-full rounded-[12px] border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4] focus:border-[#C6FF00] focus:outline-none"
            placeholder="Release notes, mix approval, BPM/key..."
          />
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#333333] bg-[#1A1A1A] px-4 py-2 text-xs text-[#F4F4F4] hover:border-[#6B655E] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#C6FF00] px-4 py-2 text-xs font-bold text-black hover:bg-[#DBFF5C] cursor-pointer"
          >
            Save Track
          </button>
        </div>
      </form>
    </ModalDialog>
  );
};
