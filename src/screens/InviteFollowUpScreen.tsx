import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Download,
  MessageSquare,
  Plus,
  Search,
  Square,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { InviteEntity } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import { buildVCard, copyTextToClipboard, downloadTextFile } from '../utils/browserActions';
import {
  clearMusicCrmCache,
  loadMusicCrmDirectory,
  MusicCrmDirectoryResult,
} from '../utils/musicCrmDirectory';
import { GlobalMusicCrmPanel } from '../components/GlobalMusicCrmPanel';
import { LukuluGlassCard, ModalDialog, SelectablePill, StatusPill } from '../components/LukuluUI';

const STATUSES = ['All', 'Invited', 'Accepted', 'Followed Up', 'Declined'];

function isOverdue4Days(inv: InviteEntity): boolean {
  if (inv.status !== 'Invited') return false;
  const ts = new Date(inv.dateInvited).getTime();
  if (!Number.isFinite(ts)) return false;
  const days = Math.floor((Date.now() - ts) / 86400000);
  return days >= 4;
}

const TEMPLATES = (name: string) => [
  {
    title: 'Warm Check-In',
    body: `Hey ${name}! Thanks for connecting with Lukulu Recordings — we've got fresh AfroTech & Afro House drops loading for 2026. Want early promo access?`,
  },
  {
    title: 'DJ Promo Pool',
    body: `Yo ${name}, loved the vibe! Putting together our Durban/JHB DJ promo list for Digital Retro. Drop your email and I'll send the WAV + radio edits.`,
  },
  {
    title: 'Event & Community',
    body: `Hey ${name}, appreciate the support! We're hosting upcoming Afro House sessions and sharing studio updates on our page — would love to see you tapped in.`,
  },
];

export const InviteFollowUpScreen: React.FC = () => {
  const {
    invites,
    addInvite,
    updateInviteStatus,
    bulkUpdateInviteStatus,
    deleteInvite,
    exportInvitesCsv,
    exportInvitesJson,
    notify,
  } = useLukulu();

  const [viewMode, setViewMode] = useState<'INVITES' | 'MASTER_CRM'>('INVITES');
  const [crmDirectory, setCrmDirectory] = useState<MusicCrmDirectoryResult | null>(null);
  const [crmLoading, setCrmLoading] = useState(false);
  const [crmError, setCrmError] = useState<string | null>(null);

  const fetchCrmDirectory = useCallback(async (forceRefresh = false) => {
    setCrmLoading(true);
    setCrmError(null);
    if (forceRefresh) clearMusicCrmCache();
    try {
      const data = await loadMusicCrmDirectory();
      setCrmDirectory(data);
    } catch (err) {
      setCrmError(err instanceof Error ? err.message : 'Unable to parse Global Music CRM CSV.');
    } finally {
      setCrmLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCrmDirectory(false);
  }, [fetchCrmDirectory]);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [addExpanded, setAddExpanded] = useState(false);
  const [templateTarget, setTemplateTarget] = useState<InviteEntity | null>(null);

  // Add form
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState('Facebook');
  const [dateInvited, setDateInvited] = useState(new Date().toISOString().slice(0, 10));
  const [source, setSource] = useState('');
  const [notes, setNotes] = useState('');

  const metrics = useMemo(() => {
    const invited = invites.length;
    const accepted = invites.filter((i) => i.status === 'Accepted').length;
    const pending = invites.filter((i) => i.status === 'Invited').length;
    const conv = invited > 0 ? Math.round((accepted / invited) * 100) : 0;
    return { invited, accepted, pending, conv };
  }, [invites]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invites.filter((i) => {
      if (statusFilter !== 'All' && i.status !== statusFilter) return false;
      if (!q) return true;
      return (
        i.name.toLowerCase().includes(q) ||
        i.platform.toLowerCase().includes(q) ||
        i.source.toLowerCase().includes(q) ||
        i.notes.toLowerCase().includes(q)
      );
    });
  }, [invites, query, statusFilter]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await addInvite({
      name: name.trim(),
      platform,
      dateInvited,
      source: source.trim() || 'Direct',
      notes: notes.trim(),
      status: 'Invited',
    });
    setName('');
    setSource('');
    setNotes('');
    setAddExpanded(false);
  };

  const saveVCard = (inv: InviteEntity) => {
    const vcf = buildVCard(inv.name, '', '', inv.platform, `${inv.source} • ${inv.notes}`);
    downloadTextFile(vcf, `${inv.name.replace(/\s+/g, '_')}.vcf`, 'text/vcard');
    notify(`Saved vCard for ${inv.name}.`, 'success');
  };

  return (
    <div className="space-y-4">
      {/* Amber CRM Header */}
      <LukuluGlassCard hero borderAccent="border-[#FF9A1A]/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <StatusPill text="FAN & DJ CRM" tone="amber" />
            <h1 className="mt-1 font-display text-lg font-bold text-[#f4eae0]">INVITE FOLLOW-UP CRM</h1>
            <p className="text-[10px] text-[#cbb8a4]">4-day overdue nudges, DM templates & bulk actions</p>
          </div>
          <div className="flex gap-1.5">
            <button type="button" onClick={exportInvitesCsv} className="inline-flex items-center gap-1 rounded-xl border border-[#FF9A1A]/40 bg-[#FF9A1A]/15 px-2.5 py-1.5 text-[10px] font-bold text-[#FFB84D] cursor-pointer">
              <Download className="h-3 w-3" /> CSV
            </button>
            <button type="button" onClick={exportInvitesJson} className="inline-flex items-center gap-1 rounded-xl border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[10px] font-semibold text-[#f4eae0] cursor-pointer">
              <Download className="h-3 w-3" /> JSON
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { label: 'INVITED', val: metrics.invited, color: 'text-[#FFB84D]' },
            { label: 'ACCEPTED', val: metrics.accepted, color: 'text-[#4ADE80]' },
            { label: 'PENDING', val: metrics.pending, color: 'text-[#FF9A1A]' },
            { label: 'CONV %', val: `${metrics.conv}%`, color: 'text-[#e8863c]' },
          ].map((k) => (
            <div key={k.label} className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
              <div className="text-[9px] font-semibold uppercase text-[#cbb8a4]">{k.label}</div>
              <div className={`font-display text-lg font-extrabold ${k.color}`}>{k.val}</div>
            </div>
          ))}
        </div>
      </LukuluGlassCard>

      {/* Segmented Workspace Switcher */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setViewMode('INVITES')}
          className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition cursor-pointer ${
            viewMode === 'INVITES'
              ? 'border-[#FF9A1A]/60 bg-[#FF9A1A]/15 text-[#FFB84D]'
              : 'border-[#2e221b] bg-[#1a130f] text-[#cbb8a4] hover:border-[#463327]'
          }`}
        >
          <span className="inline-flex items-center gap-2 font-display text-xs font-bold">
            <Users className="h-4 w-4" /> Invite Follow-Up Queue
          </span>
          <span className="rounded-lg bg-[#120d0a] px-2 py-0.5 text-[10px] font-bold text-[#f4eae0]">
            {invites.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('MASTER_CRM')}
          className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition cursor-pointer ${
            viewMode === 'MASTER_CRM'
              ? 'border-[#FF9A1A]/60 bg-[#FF9A1A]/15 text-[#FFB84D]'
              : 'border-[#2e221b] bg-[#1a130f] text-[#cbb8a4] hover:border-[#463327]'
          }`}
        >
          <span className="inline-flex items-center gap-2 font-display text-xs font-bold">
            <Database className="h-4 w-4" /> Global Music CRM Directory
          </span>
          <span className="rounded-lg bg-[#120d0a] px-2 py-0.5 text-[10px] font-bold text-[#4ADE80]">
            {crmDirectory ? `${crmDirectory.activeCount.toLocaleString()} clean` : crmLoading ? 'Loading…' : '4,100+'}
          </span>
        </button>
      </div>

      {viewMode === 'MASTER_CRM' ? (
        <GlobalMusicCrmPanel
          directory={crmDirectory}
          loading={crmLoading}
          error={crmError}
          onRetry={() => void fetchCrmDirectory(true)}
        />
      ) : (
        <>
          {/* Collapsible Add New Invite */}
          <LukuluGlassCard borderAccent="border-[#FF9A1A]/25">
            <button
              type="button"
              onClick={() => setAddExpanded((v) => !v)}
              className="flex w-full items-center justify-between text-left cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-[#FFB84D]">
                <Plus className="h-4 w-4" /> Add New Invite
              </span>
              {addExpanded ? <ChevronUp className="h-4 w-4 text-[#FFB84D]" /> : <ChevronDown className="h-4 w-4 text-[#cbb8a4]" />}
            </button>

            {addExpanded && (
              <form onSubmit={handleAdd} className="mt-3 space-y-2.5 border-t border-[#2e221b] pt-3">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Contact name *" className="rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]" required />
                  <select value={platform} onChange={(e) => setPlatform(e.target.value)} className="rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]">
                    <option>Facebook</option>
                    <option>Instagram</option>
                    <option>Beatport</option>
                    <option>Traxsource</option>
                  </select>
                  <input type="date" value={dateInvited} onChange={(e) => setDateInvited(e.target.value)} className="rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]" />
                  <input value={source} onChange={(e) => setSource(e.target.value)} placeholder="Source (e.g. Event / Friend list)" className="rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]" />
                </div>
                <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (genre, club, playlist...)" className="w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]" />
                <button type="submit" className="w-full rounded-xl bg-[#FF9A1A] py-2 text-xs font-bold text-black cursor-pointer">
                  Save Invite
                </button>
              </form>
            )}
          </LukuluGlassCard>

          {/* Filters & Bulk Action */}
          <LukuluGlassCard>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#cbb8a4]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, platform, source, notes..."
                className="w-full rounded-xl border border-[#2e221b] bg-[#120d0a] py-2 pl-9 pr-3 text-xs text-[#f4eae0]"
              />
            </div>
            <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
              {STATUSES.map((s) => (
                <SelectablePill key={s} label={s} selected={statusFilter === s} onClick={() => setStatusFilter(s)} />
              ))}
            </div>
            {selectedIds.length > 0 && (
              <div className="mt-2.5 flex items-center justify-between rounded-xl border border-[#FF9A1A]/40 bg-[#FF9A1A]/15 px-3 py-2 text-xs">
                <span className="font-bold text-[#FFB84D]">{selectedIds.length} selected</span>
                <button
                  type="button"
                  onClick={async () => {
                    await bulkUpdateInviteStatus(selectedIds, 'Followed Up');
                    setSelectedIds([]);
                  }}
                  className="rounded-lg bg-[#FF9A1A] px-3 py-1 text-[11px] font-bold text-black cursor-pointer"
                >
                  Mark Followed Up
                </button>
              </div>
            )}
          </LukuluGlassCard>

          {/* List */}
          <div className="space-y-2">
            {filtered.map((inv) => {
              const overdue = isOverdue4Days(inv);
              const selected = selectedIds.includes(inv.id);
              const tone =
                inv.status === 'Accepted'
                  ? 'green'
                  : inv.status === 'Declined'
                    ? 'coral'
                    : inv.status === 'Followed Up'
                      ? 'blue'
                      : 'amber';
              return (
                <LukuluGlassCard key={inv.id} borderAccent={overdue ? 'border-[#FF6B5A]/45' : undefined}>
                  <div className="flex items-start gap-2.5">
                    <button type="button" onClick={() => toggleSelect(inv.id)} className="mt-0.5 shrink-0 cursor-pointer">
                      {selected ? (
                        <CheckSquare className="h-4 w-4 text-[#FF9A1A]" />
                      ) : (
                        <Square className="h-4 w-4 text-[#826f5e]" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-[#f4eae0]">{inv.name}</span>
                        <StatusPill text={inv.platform} tone={inv.platform === 'Instagram' ? 'pink' : 'blue'} />
                        <StatusPill text={inv.status} tone={tone} />
                        {overdue && <StatusPill text="DUE 4D+" tone="coral" />}
                      </div>
                      <div className="mt-1 text-[10px] text-[#cbb8a4]">
                        Invited {inv.dateInvited} • {inv.source}
                      </div>
                      {inv.notes && <div className="mt-1 text-[11px] text-[#b38b42]/90">{inv.notes}</div>}

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        <select
                          value={inv.status}
                          onChange={(e) => updateInviteStatus(inv.id, e.target.value)}
                          className="rounded-lg border border-[#463327] bg-[#211813] px-2 py-1 text-[10px] text-[#f4eae0]"
                        >
                          {STATUSES.filter((s) => s !== 'All').map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setTemplateTarget(inv)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#FF9A1A]/40 bg-[#FF9A1A]/15 px-2.5 py-1 text-[10px] font-bold text-[#FFB84D] cursor-pointer"
                        >
                          <MessageSquare className="h-3 w-3" /> DM Templates
                        </button>
                        <button
                          type="button"
                          onClick={() => saveVCard(inv)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#211813] px-2.5 py-1 text-[10px] font-semibold text-[#f4eae0] cursor-pointer"
                        >
                          <UserPlus className="h-3 w-3" /> vCard
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteInvite(inv.id)}
                          className="ml-auto rounded-lg border border-[#2e221b] bg-[#211813] p-1 text-[#FF6B5A] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </LukuluGlassCard>
              );
            })}
          </div>

          {/* Best Practices Footer */}
          <LukuluGlassCard className="text-[11px] text-[#cbb8a4]">
            <strong className="text-[#FFB84D]">Follow-Up Cadence:</strong> Nudge pending invites after 4 days with a personal music note. Keep batches focused on real DJs, promoters, and Afro House fans.
          </LukuluGlassCard>
        </>
      )}

      <ModalDialog
        open={Boolean(templateTarget)}
        onClose={() => setTemplateTarget(null)}
        title={`DM Templates — ${templateTarget?.name || ''}`}
      >
        <div className="space-y-2.5">
          {templateTarget &&
            TEMPLATES(templateTarget.name.split(' ')[0]).map((tpl) => (
              <div key={tpl.title} className="rounded-xl border border-[#2e221b] bg-[#211813] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#FFB84D]">{tpl.title}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await copyTextToClipboard(tpl.body);
                      notify(`Copied "${tpl.title}" message.`, 'success');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#FF9A1A] px-2.5 py-1 text-[10px] font-bold text-black cursor-pointer"
                  >
                    <Copy className="h-3 w-3" /> Copy
                  </button>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#f4eae0]">{tpl.body}</p>
              </div>
            ))}
        </div>
      </ModalDialog>
    </div>
  );
};
