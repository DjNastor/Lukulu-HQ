import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarPlus,
  Loader2,
  Mail,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { RadioPitchEntity, VaultConstants } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { buildIcsEvent, copyTextToClipboard, downloadTextFile, openMailto } from '../utils/browserActions';
import { loadMusicCrmDirectory, MusicCrmContact } from '../utils/musicCrmDirectory';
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
  const { radioPitches, addRadioPitch, updateRadioPitch, deleteRadioPitch, setRoute, notify } = useLukulu();
  const { setActiveTab, setGmailPrefill } = useWorkspace();

  const [filter, setFilter] = useState('All');
  const [addOpen, setAddOpen] = useState(false);
  const [track, setTrack] = useState('');
  const [outlet, setOutlet] = useState('');
  const [email, setEmail] = useState('');
  const [followUpDate, setFollowUpDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');

  // CRM quick picker inside Add Radio Pitch modal
  const [crmContacts, setCrmContacts] = useState<MusicCrmContact[]>([]);
  const [crmPickerQuery, setCrmPickerQuery] = useState('');

  useEffect(() => {
    if (!addOpen || crmContacts.length > 0) return;
    loadMusicCrmDirectory()
      .then((res) => setCrmContacts(res.contacts.filter((c) => !c.isFlagged)))
      .catch(() => {
        // Non-blocking fallback when offline/unavailable
      });
  }, [addOpen, crmContacts.length]);

  const crmMatches = useMemo(() => {
    if (crmContacts.length === 0) return [];
    const q = crmPickerQuery.trim().toLowerCase();
    const pool = q
      ? crmContacts.filter(
          (c) =>
            c.email.includes(q) ||
            c.outletLabel.toLowerCase().includes(q) ||
            c.segment.toLowerCase().includes(q)
        )
      : crmContacts.filter((c) => c.segment === 'Radio & TV' || c.segment === 'Press & Media');
    return pool.slice(0, 8);
  }, [crmContacts, crmPickerQuery]);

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
    setCrmPickerQuery('');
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
            <h1 className="font-display text-lg font-bold text-[#f4eae0]">RADIO PLUG DESK ({filtered.length})</h1>
            <p className="text-[10px] text-[#cbb8a4]">Compiler pitches, QC status, AI drafts & Gmail dispatch</p>
          </div>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1 rounded-xl bg-[#e8863c] px-3 py-1.5 text-xs font-bold text-black hover:bg-[#f09a56] cursor-pointer"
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
                    <span className="font-display text-sm font-bold text-[#f4eae0]">{p.track}</span>
                    <span className="text-xs text-[#cbb8a4]">→ {p.outlet}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#cbb8a4]">
                    {p.recipientEmail || 'No email'} • Follow-up: {p.followUpDate || 'TBD'}
                  </div>
                  {p.notes && <div className="mt-1 text-[11px] text-[#b38b42]/90">{p.notes}</div>}
                </div>
                <button type="button" onClick={() => cycleStatus(p)} className="cursor-pointer" title="Tap to cycle status">
                  <StatusPill text={p.status} tone={tone} />
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => generateAiPitch(p)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#e8863c]/40 bg-[#e8863c]/15 px-2.5 py-1.5 text-[11px] font-bold text-[#e8863c] hover:bg-[#e8863c] hover:text-black cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" /> AI Pitch
                </button>
                {p.recipientEmail && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setGmailPrefill({
                          to: p.recipientEmail,
                          subject: `Radio Submission — ${p.track}`,
                          body: `Hi Music Compiler at ${p.outlet},\n\nSharing our AfroTech / Afro House single "${p.track}" from Lukulu Recordings.\n\n${p.notes || 'WAV + radio edit attached / ready on request.'}\n\nBest,\nDJ Nastor • Lukulu Recordings`,
                        });
                        setActiveTab('GMAIL');
                        setRoute('GoogleWorkspace');
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#FF9A1A]/40 bg-[#FF9A1A]/15 px-2.5 py-1.5 text-[11px] font-bold text-[#FFB84D] hover:bg-[#FF9A1A] hover:text-black cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" /> Gmail
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openMailto(p.recipientEmail, `Radio Submission — ${p.track}`, p.notes || '')
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[11px] font-semibold text-[#f4eae0] cursor-pointer"
                    >
                      <Mail className="h-3.5 w-3.5" /> Mail App
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const ics = buildIcsEvent(`Radio Follow-up: ${p.outlet} (${p.track})`, p.notes, p.followUpDate);
                    downloadTextFile(ics, `radio-${p.id}.ics`, 'text/calendar;charset=utf-8');
                    notify('Calendar follow-up downloaded.', 'success');
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[11px] font-semibold text-[#b38b42] cursor-pointer"
                >
                  <CalendarPlus className="h-3.5 w-3.5" /> .ICS
                </button>
                <button
                  type="button"
                  onClick={() => deleteRadioPitch(p.id)}
                  className="ml-auto rounded-xl border border-[#2e221b] bg-[#211813] p-1.5 text-[#FF6B5A] cursor-pointer"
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
          {crmContacts.length > 0 && (
            <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-2.5 space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#FFB84D]">
                Quick-Fill from Global Music CRM
              </div>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#cbb8a4]" />
                <input
                  value={crmPickerQuery}
                  onChange={(e) => setCrmPickerQuery(e.target.value)}
                  placeholder="Search radio/compiler (e.g. gagasi, sabc, yfm, kaya)..."
                  className="w-full rounded-lg border border-[#2e221b] bg-[#1b1410] py-1.5 pl-8 pr-2.5 text-[11px] text-[#f4eae0]"
                />
              </div>
              <div className="flex max-h-28 flex-wrap gap-1 overflow-y-auto">
                {crmMatches.map((c) => (
                  <button
                    key={c.email}
                    type="button"
                    onClick={() => {
                      setOutlet(c.outletLabel);
                      setEmail(c.email);
                    }}
                    className="rounded-lg border border-[#463327] bg-[#211813] px-2 py-1 text-left text-[10px] text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
                  >
                    <span className="font-semibold text-[#FFB84D]">{c.outletLabel}</span>{' '}
                    <span className="text-[#cbb8a4]">({c.email})</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <input value={track} onChange={(e) => setTrack(e.target.value)} placeholder="Track title *" className="w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]" required />
          <input value={outlet} onChange={(e) => setOutlet(e.target.value)} placeholder="Station / Show *" className="w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]" required />
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Compiler email" className="w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]" />
          <input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} className="w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]" />
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Pitch notes / BPM / ISRC" className="w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]" />
          <button type="submit" className="w-full rounded-xl bg-[#e8863c] py-2 text-xs font-bold text-black cursor-pointer">Save Pitch</button>
        </form>
      </ModalDialog>

      <ModalDialog
        open={draftOpen}
        onClose={() => setDraftOpen(false)}
        title={`AI Pitch — ${draftTarget?.outlet || ''}`}
        subtitle={draftTarget?.track}
      >
        {draftLoading ? (
          <div className="flex items-center gap-2 py-8 text-xs text-[#e8863c]">
            <Loader2 className="h-4 w-4 animate-spin" /> Drafting email pitch...
          </div>
        ) : (
          <div className="space-y-3">
            <textarea
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              rows={9}
              className="w-full rounded-xl border border-[#2e221b] bg-[#120d0a] p-3 text-xs leading-relaxed text-[#f4eae0]"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  await copyTextToClipboard(draftText);
                  notify('Pitch copied to clipboard.', 'success');
                }}
                className="flex-1 rounded-xl border border-[#463327] bg-[#211813] py-2 text-xs font-semibold text-[#f4eae0] cursor-pointer"
              >
                Copy
              </button>
              {draftTarget?.recipientEmail && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setGmailPrefill({
                        to: draftTarget.recipientEmail,
                        subject: `Radio Submission — ${draftTarget.track}`,
                        body: draftText,
                      });
                      setDraftOpen(false);
                      setActiveTab('GMAIL');
                      setRoute('GoogleWorkspace');
                    }}
                    className="flex-1 rounded-xl bg-[#e8863c] py-2 text-xs font-bold text-[#120d0a] cursor-pointer"
                  >
                    Send via Gmail
                  </button>
                  <button
                    type="button"
                    onClick={() => openMailto(draftTarget.recipientEmail, `Radio Submission — ${draftTarget.track}`, draftText)}
                    className="flex-1 rounded-xl border border-[#463327] bg-[#211813] py-2 text-xs font-semibold text-[#f4eae0] cursor-pointer"
                  >
                    Mail App
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};
