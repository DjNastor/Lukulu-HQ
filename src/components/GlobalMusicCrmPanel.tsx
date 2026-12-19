import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Filter,
  Loader2,
  Mail,
  Radio,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useLukulu } from '../context/LukuluContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { copyTextToClipboard, csvEscape, downloadTextFile } from '../utils/browserActions';
import {
  MUSIC_CRM_SEGMENTS,
  MusicCrmContact,
  MusicCrmDirectoryResult,
  MusicCrmSegment,
} from '../utils/musicCrmDirectory';
import { LukuluGlassCard, SelectablePill, StatusPill } from './LukuluUI';

interface GlobalMusicCrmPanelProps {
  directory: MusicCrmDirectoryResult | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

const PAGE_SIZE = 50;

function segmentTone(segment: MusicCrmSegment): 'amber' | 'blue' | 'green' | 'gold' | 'pink' | 'muted' {
  switch (segment) {
    case 'Radio & TV':
      return 'amber';
    case 'Labels & DSPs':
      return 'green';
    case 'Rights & PROs':
      return 'gold';
    case 'DJs & Promoters':
      return 'pink';
    case 'Press & Media':
      return 'blue';
    default:
      return 'muted';
  }
}

export const GlobalMusicCrmPanel: React.FC<GlobalMusicCrmPanelProps> = ({
  directory,
  loading,
  error,
  onRetry,
}) => {
  const { tracks, addRadioPitch, addInvite, setRoute, notify } = useLukulu();
  const { setActiveTab, setGmailPrefill } = useWorkspace();

  const [query, setQuery] = useState('');
  const [segmentFilter, setSegmentFilter] = useState<'All' | MusicCrmSegment>('All');
  const [includeFlagged, setIncludeFlagged] = useState(false);
  const [page, setPage] = useState(1);

  const primaryTrack = tracks[0]?.title || 'Lukulu Recordings Priority Release';

  const filtered = useMemo(() => {
    if (!directory) return [];
    const q = query.trim().toLowerCase();
    return directory.contacts.filter((c) => {
      if (!includeFlagged && c.isFlagged) return false;
      if (segmentFilter !== 'All' && c.segment !== segmentFilter) return false;
      if (!q) return true;
      return (
        c.email.includes(q) ||
        c.outletLabel.toLowerCase().includes(q) ||
        c.domain.includes(q) ||
        c.segment.toLowerCase().includes(q)
      );
    });
  }, [directory, includeFlagged, query, segmentFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const handleSearchChange = (val: string) => {
    setQuery(val);
    setPage(1);
  };

  const handleSegmentChange = (seg: 'All' | MusicCrmSegment) => {
    setSegmentFilter(seg);
    setPage(1);
  };

  const handleComposeGmail = (contact: MusicCrmContact) => {
    setGmailPrefill({
      to: contact.email,
      subject: `Lukulu Recordings Promo — ${primaryTrack}`,
      body: `Hi ${contact.outletLabel} team,\n\nSharing new AfroTech / Afro House music from Lukulu Recordings ("${primaryTrack}").\n\nLet us know if you'd like the clean WAV, radio edit, and press kit for playlist/rotation consideration.\n\nBest regards,\nDJ Nastor • Lukulu Recordings\nhttps://lukulu.co.za`,
    });
    setActiveTab('GMAIL');
    setRoute('GoogleWorkspace');
    notify(`Loaded Gmail pitch draft for ${contact.email}.`, 'info');
  };

  const handleSendToRadioDesk = async (contact: MusicCrmContact) => {
    const today = new Date().toISOString().slice(0, 10);
    await addRadioPitch({
      track: primaryTrack,
      outlet: contact.outletLabel,
      recipientEmail: contact.email,
      status: 'Draft',
      followUpDate: today,
      notes: `Added from Global Music CRM Master (${contact.segment})`,
    });
    notify(`Added ${contact.outletLabel} (${contact.email}) to Radio Plug Desk.`, 'success');
  };

  const handleLogInvite = async (contact: MusicCrmContact) => {
    const today = new Date().toISOString().slice(0, 10);
    await addInvite({
      name: contact.contactName,
      platform: 'Email CRM',
      dateInvited: today,
      source: `${contact.outletLabel} • ${contact.email}`,
      notes: `Global Music CRM segment: ${contact.segment}`,
      status: 'Invited',
    });
    notify(`Logged ${contact.email} into Invite Follow-Up queue.`, 'success');
  };

  const handleExportFilteredCsv = () => {
    if (filtered.length === 0) {
      notify('No matching contacts to export.', 'info');
      return;
    }
    const headers = ['Email', 'Outlet', 'Segment', 'Domain', 'VerifiedFormat', 'FlagReason'];
    const rows = filtered.map((c) =>
      [
        csvEscape(c.email),
        csvEscape(c.outletLabel),
        csvEscape(c.segment),
        csvEscape(c.domain),
        csvEscape(c.isFlagged ? 'Flagged' : 'Clean'),
        csvEscape(c.flagReason || ''),
      ].join(',')
    );
    downloadTextFile(
      [headers.join(','), ...rows].join('\n'),
      `lukulu-global-music-crm-${segmentFilter.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`,
      'text/csv;charset=utf-8'
    );
    notify(`Exported ${filtered.length} segmented contacts to CSV.`, 'success');
  };

  if (loading && !directory) {
    return (
      <LukuluGlassCard>
        <div className="flex items-center justify-center gap-2 py-10 text-xs text-[#FFB84D]">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading Global Music CRM Master directory...
        </div>
      </LukuluGlassCard>
    );
  }

  if (error && !directory) {
    return (
      <LukuluGlassCard borderAccent="border-[#FF6B5A]/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-[#FF6B5A]">Could not load Global Music CRM CSV</div>
            <div className="mt-0.5 text-[11px] text-[#cbb8a4]">{error}</div>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="rounded-xl bg-[#e8863c] px-3 py-1.5 text-xs font-bold text-black cursor-pointer"
          >
            Retry
          </button>
        </div>
      </LukuluGlassCard>
    );
  }

  if (!directory) return null;

  return (
    <div className="space-y-3">
      {/* Summary Metrics */}
      <LukuluGlassCard borderAccent="border-[#FF9A1A]/30">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <StatusPill text="MASTER CRM DIRECTORY" tone="amber" />
            <h2 className="mt-1 font-display text-base font-bold text-[#f4eae0]">
              GLOBAL MUSIC CRM ({directory.activeCount.toLocaleString()} Reachable Contacts)
            </h2>
            <p className="text-[10px] text-[#cbb8a4]">
              Auto-segmented radio stations, DJs, labels, PROs & press with legacy/bounce hygiene filtering
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportFilteredCsv}
            className="inline-flex items-center gap-1 rounded-xl border border-[#FF9A1A]/40 bg-[#FF9A1A]/15 px-3 py-1.5 text-[11px] font-bold text-[#FFB84D] hover:bg-[#FF9A1A] hover:text-black cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export Filtered ({filtered.length})
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-2.5">
            <div className="text-[9px] font-semibold uppercase text-[#cbb8a4]">CLEAN EMAILS</div>
            <div className="font-display text-base font-extrabold text-[#4ADE80]">
              {directory.activeCount.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-2.5">
            <div className="text-[9px] font-semibold uppercase text-[#cbb8a4]">RADIO & TV</div>
            <div className="font-display text-base font-extrabold text-[#FFB84D]">
              {directory.segmentCounts['Radio & TV']}
            </div>
          </div>
          <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-2.5">
            <div className="text-[9px] font-semibold uppercase text-[#cbb8a4]">LABELS, DSP & PRO</div>
            <div className="font-display text-base font-extrabold text-[#38bdf8]">
              {directory.segmentCounts['Labels & DSPs'] + directory.segmentCounts['Rights & PROs']}
            </div>
          </div>
          <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-2.5">
            <div className="text-[9px] font-semibold uppercase text-[#cbb8a4]">FLAGGED HYGIENE</div>
            <div className="font-display text-base font-extrabold text-[#FF6B5A]">
              {directory.flaggedCount}
            </div>
          </div>
        </div>
      </LukuluGlassCard>

      {/* Search + Segment Filters */}
      <LukuluGlassCard>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#cbb8a4]" />
            <input
              value={query}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search station, label, PRO, domain or email (e.g. gagasi, sabc, samro, soulcandi)..."
              className="w-full rounded-xl border border-[#2e221b] bg-[#120d0a] py-2 pl-9 pr-3 text-xs text-[#f4eae0]"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setIncludeFlagged((v) => !v);
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] font-semibold cursor-pointer ${
              includeFlagged
                ? 'border-[#FF6B5A]/45 bg-[#FF6B5A]/15 text-[#FF6B5A]'
                : 'border-[#4ADE80]/35 bg-[#4ADE80]/10 text-[#4ADE80]'
            }`}
          >
            {includeFlagged ? <ShieldAlert className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
            {includeFlagged ? `Showing Flagged (${directory.flaggedCount})` : 'Clean Contacts Only'}
          </button>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <Filter className="mr-0.5 h-3.5 w-3.5 text-[#cbb8a4]" />
          <SelectablePill
            label={`All (${includeFlagged ? directory.contacts.length : directory.activeCount})`}
            selected={segmentFilter === 'All'}
            onClick={() => handleSegmentChange('All')}
          />
          {MUSIC_CRM_SEGMENTS.map((seg) => (
            <SelectablePill
              key={seg}
              label={`${seg} (${directory.segmentCounts[seg]})`}
              selected={segmentFilter === seg}
              onClick={() => handleSegmentChange(seg)}
            />
          ))}
        </div>

        {/* Pagination header */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#2e221b] pt-2.5 text-[11px] text-[#cbb8a4]">
          <span>
            Showing <strong className="text-[#f4eae0]">{pageItems.length}</strong> of{' '}
            <strong className="text-[#FFB84D]">{filtered.length.toLocaleString()}</strong> matches (Page {safePage} / {totalPages})
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-0.5 rounded-lg border border-[#463327] bg-[#211813] px-2.5 py-1 text-[11px] text-[#f4eae0] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-0.5 rounded-lg border border-[#463327] bg-[#211813] px-2.5 py-1 text-[11px] text-[#f4eae0] disabled:opacity-40 cursor-pointer"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </LukuluGlassCard>

      {/* Contact Rows */}
      <div className="space-y-2">
        {pageItems.length === 0 ? (
          <LukuluGlassCard className="py-8 text-center text-xs text-[#cbb8a4]">
            No contacts match "{query}" in {segmentFilter}.
          </LukuluGlassCard>
        ) : (
          pageItems.map((contact) => (
            <LukuluGlassCard
              key={contact.email}
              borderAccent={contact.isFlagged ? 'border-[#FF6B5A]/35' : undefined}
              className="!p-3"
            >
              <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-[#f4eae0]">{contact.outletLabel}</span>
                    <StatusPill text={contact.segment} tone={segmentTone(contact.segment)} />
                    {contact.flagReason && <StatusPill text={contact.flagReason} tone="coral" />}
                  </div>
                  <div className="mt-0.5 truncate text-xs text-[#cbb8a4]">
                    {contact.email} <span className="text-[#826f5e]">• {contact.domain}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleComposeGmail(contact)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#e8863c] px-2.5 py-1 text-[11px] font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
                  >
                    <Mail className="h-3 w-3" /> Gmail Pitch
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendToRadioDesk(contact)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#FF9A1A]/40 bg-[#FF9A1A]/15 px-2.5 py-1 text-[11px] font-semibold text-[#FFB84D] cursor-pointer"
                  >
                    <Radio className="h-3 w-3" /> + Radio Desk
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLogInvite(contact)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#211813] px-2.5 py-1 text-[11px] font-semibold text-[#f4eae0] cursor-pointer"
                  >
                    <UserPlus className="h-3 w-3" /> Log CRM
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await copyTextToClipboard(contact.email);
                      notify(`Copied ${contact.email}`, 'success');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#211813] px-2 py-1 text-[11px] text-[#cbb8a4] hover:text-[#f4eae0] cursor-pointer"
                    title="Copy email"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </LukuluGlassCard>
          ))
        )}
      </div>
    </div>
  );
};
