import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Loader2,
  Mail,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { RadioPitchEntity, VaultConstants } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import { buildIcsEvent, copyTextToClipboard, downloadTextFile, openMailto } from '../utils/browserActions';
import {
  LukuluGlassCard,
  ModalDialog,
  SelectablePill,
  StatusPill,
  VaultQuickAccessStrip,
} from '../components/LukuluUI';

const STATUS_FILTERS = ['All', 'Draft', 'QC pending', 'Approved to send', 'Sent', 'Replied'];
const STATUS_CYCLE = ['Draft', 'QC pending', 'Approved to send', 'Sent', 'Replied'];

export const RadioPlugScreen: React.FC = () => {
  const { radioPitches, addRadioPitch, updateRadioPitch, deleteRadioPitch, notify } = useLukulu();

  const [filter, setFilter] = useState('All');
  const [addOpen, setAddOpen] = useState(false);
  const [track, setTrack] = useState('');
  const [outlet, setOutlet] = useState('');
  const [email, setEmail] = useState('');
  const [followUpDate, setFollowUpDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');

  const [draftOpen, setDraftOpen] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftTarget, setDraftTarget] = useState<RadioPitchEntity | null>(null);

  const filtered = useMemo(
    () => radioPitches.filter((p) => filter === 'All' || p.status === filter),
    [radioPitches, filter]
  );

  const cycleStatus = async (p: RadioPitchEntity) => {
    const next = STATUS_CYCLE[(STATUS_CYCLE.indexOf(p.status) + 1) % STATUS_CYCLE.length];
    await updateRadioPitch({ ...p, status: next });
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!track.trim() || !outlet.trim()) return;
    await addRadioPitch({
      track: track.trim(),
      outlet: outlet.trim(),
      recipientEmail: email.trim(),
      status: 'Draft',
      followUpDate,
      notes: notes.trim(),
    });
    setTrack('');
    setOutlet('');
    setEmail('');
    setNotes('');
    setAddOpen(false);
  };

  const generateAiPitch = async (pitch: RadioPitchEntity) => {
    setDraftTarget(pitch);
    setDraftOpen(true);
    setDraftLoading(true);
    setDraftText('');
    try {
      const res = await fetch('/api/ai/draft-radio-pitch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contact: 'Music Compiler',
          station: pitch.outlet,
          releaseTitle: pitch.track,
          genre: 'AfroTech / Afro House',
          notes: pitch.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI pitch draft failed.');
      setDraftText(String(data.text || ''));
    } catch (err) {
      setDraftText(
        `Subject: Radio Submission — ${pitch.track} (Lukulu Recordings)\n\nHi Music Compiler at ${pitch.outlet},\n\nWe're excited to share our priority AfroTech / Afro House single "${pitch.track}" from Lukulu Recordings.\n\nNotes: ${pitch.notes || 'Clean WAV + 30s radio drop ready.'}\n\nWould love to send the Promoly link for your upcoming show rotation.\n\nBest,\nDJ Nastor • Lukulu Recordings`
      );
      notify(err instanceof Error ? `${err.message} Loaded template instead.` : 'Loaded template.', 'info');
    } finally {
      setDraftLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <VaultQuickAccessStrip
        title="Radio & Promo Vault"
        subtitle="Quick launch Promoly & music pitching accounts"
        categories={[VaultConstants.CAT_RADIO_PROMO]}
      />

      <LukuluGlassCard>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-lg font-bold text-[#F4F4F4]">RADIO PLUG DESK ({filtered.length})</h1>
            <p className="text-[10px] text-[#939393]">Compiler pitches, QC status, AI drafts & mailto dispatch</p>
          </div>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1 rounded-xl bg-[#C6FF00] px-3 py-1.5 text-xs font-bold text-black hover:bg-[#DBFF5C] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add Pitch
          </button>
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {STATUS_FILTERS.map((s) => (
            <SelectablePill key={s} label={s} selected={filter === s} onClick={() => setFilter(s)} />
          ))}
        </div>
      </LukuluGlassCard>

      <div className="space-y-2.5">
        {filtered.map((p) => {
          const tone =
            p.status === 'Replied'
              ? 'green'
              : p.status === 'Sent'
                ? 'blue'
                : p.status === 'Approved to send'
                  ? 'lime'
                  : p.status === 'QC pending'
                    ? 'gold'
                    : 'muted';
          return (
            <LukuluGlassCard key={p.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-[#F4F4F4]">{p.track}</span>
                    <span className="text-xs text-[#939393]">→ {p.outlet}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#939393]">
                    {p.recipientEmail || 'No email'} • Follow-up: {p.followUpDate || 'TBD'}
                  </div>
                  {p.notes && <div className="mt-1 text-[11px] text-[#D4AF37]/90">{p.notes}</div>}
                </div>
                <button type="button" onClick={() => cycleStatus(p)} className="cursor-pointer" title="Tap to cycle status">
                  <StatusPill text={p.status} tone={tone} />
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => generateAiPitch(p)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#C6FF00]/40 bg-[#C6FF00]/15 px-2.5 py-1.5 text-[11px] font-bold text-[#C6FF00] hover:bg-[#C6FF00] hover:text-black cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" /> AI Pitch
                </button>
                {p.recipientEmail && (
                  <button
                    type="button"
                    onClick={() =>
                      openMailto(p.recipientEmail, `Radio Submission — ${p.track}`, p.notes || '')
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-[#333333] bg-[#1A1A1A] px-2.5 py-1.5 text-[11px] font-semibold text-[#F4F4F4] cursor-pointer"
                  >
                    <Mail className="h-3.5 w-3.5" /> Email
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const ics = buildIcsEvent(`Radio Follow-up: ${p.outlet} (${p.track})`, p.notes, p.followUpDate);
                    downloadTextFile(ics, `radio-${p.id}.ics`, 'text/calendar;charset=utf-8');
                    notify('Calendar follow-up downloaded.', 'success');
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#333333] bg-[#1A1A1A] px-2.5 py-1.5 text-[11px] font-semibold text-[#D4AF37] cursor-pointer"
                >
                  <CalendarPlus className="h-3.5 w-3.5" /> .ICS
                </button>
                <button
                  type="button"
                  onClick={() => deleteRadioPitch(p.id)}
                  className="ml-auto rounded-xl border border-[#252525] bg-[#1A1A1A] p-1.5 text-[#FF6B5A] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </LukuluGlassCard>
          );
        })}
      </div>

      <ModalDialog open={addOpen} onClose={() => setAddOpen(false)} title="Add Radio Pitch">
        <form onSubmit={handleAdd} className="space-y-3">
          <input value={track} onChange={(e) => setTrack(e.target.value)} placeholder="Track title *" className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]" required />
          <input value={outlet} onChange={(e) => setOutlet(e.target.value)} placeholder="Station / Show *" className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]" required />
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Compiler email" className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]" />
          <input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]" />
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Pitch notes / BPM / ISRC" className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]" />
          <button type="submit" className="w-full rounded-xl bg-[#C6FF00] py-2 text-xs font-bold text-black cursor-pointer">Save Pitch</button>
        </form>
      </ModalDialog>

      <ModalDialog
        open={draftOpen}
        onClose={() => setDraftOpen(false)}
        title={`AI Pitch — ${draftTarget?.outlet || ''}`}
        subtitle={draftTarget?.track}
      >
        {draftLoading ? (
          <div className="flex items-center gap-2 py-8 text-xs text-[#C6FF00]">
            <Loader2 className="h-4 w-4 animate-spin" /> Drafting email pitch...
          </div>
        ) : (
          <div className="space-y-3">
            <textarea
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              rows={9}
              className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] p-3 text-xs leading-relaxed text-[#F4F4F4]"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  await copyTextToClipboard(draftText);
                  notify('Pitch copied to clipboard.', 'success');
                }}
                className="flex-1 rounded-xl border border-[#333333] bg-[#1A1A1A] py-2 text-xs font-semibold text-[#F4F4F4] cursor-pointer"
              >
                Copy
              </button>
              {draftTarget?.recipientEmail && (
                <button
                  type="button"
                  onClick={() => openMailto(draftTarget.recipientEmail, `Radio Submission — ${draftTarget.track}`, draftText)}
                  className="flex-1 rounded-xl bg-[#C6FF00] py-2 text-xs font-bold text-black cursor-pointer"
                >
                  Open Email App
                </button>
              )}
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};
