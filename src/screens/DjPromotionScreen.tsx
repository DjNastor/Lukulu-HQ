import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  History,
  Info,
  Mail,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { useLukulu } from '../context/LukuluContext';
import { appendActivityLog, parseActivityLog, useOperations } from '../context/OperationsContext';
import {
  ActiveUrls,
  DJ_CAMPAIGN_STATUSES,
  DjCampaignStatus,
  DjPromoCampaignEntity,
} from '../types/models';
import { csvEscape, downloadTextFile } from '../utils/browserActions';
import { LukuluGlassCard, ModalDialog, ScreenHeader, StatusPill } from '../components/LukuluUI';

function campaignTone(status: DjCampaignStatus): 'green' | 'amber' | 'coral' | 'blue' | 'muted' {
  switch (status) {
    case 'Completed':
    case 'Sent':
    case 'Active':
      return 'green';
    case 'Approved':
    case 'Scheduled':
      return 'blue';
    case 'Ready for Approval':
    case 'Follow-up Required':
      return 'amber';
    case 'Draft':
    default:
      return 'muted';
  }
}

export const DjPromotionScreen: React.FC = () => {
  const { tracks, notify } = useLukulu();
  const {
    djCampaigns,
    saveDjCampaign,
    deleteDjCampaign,
    transitionDjCampaignStatus,
  } = useOperations();

  const [statusFilter, setStatusFilter] = useState<'ALL' | DjCampaignStatus>('ALL');
  const [editorOpen, setEditorOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<DjPromoCampaignEntity | null>(null);
  const [logModalCampaign, setLogModalCampaign] = useState<DjPromoCampaignEntity | null>(null);

  // Form state
  const [trackId, setTrackId] = useState('');
  const [releaseTitle, setReleaseTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [isrc, setIsrc] = useState('');
  const [platform, setPlatform] = useState<'Promoly' | 'Direct Email' | 'Manual Portal'>('Promoly');
  const [targetSegment, setTargetSegment] = useState('Afro House & Afro Tech DJs');
  const [recipientCount, setRecipientCount] = useState(0);
  const [recipientsCsv, setRecipientsCsv] = useState('');
  const [promoPackageUrl, setPromoPackageUrl] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [notes, setNotes] = useState('');

  // Engagement update state
  const [engOpens, setEngOpens] = useState(0);
  const [engDownloads, setEngDownloads] = useState(0);
  const [engFeedback, setEngFeedback] = useState(0);
  const [engNote, setEngNote] = useState('');

  const filtered = useMemo(
    () =>
      statusFilter === 'ALL'
        ? djCampaigns
        : djCampaigns.filter((c) => c.status === statusFilter),
    [djCampaigns, statusFilter]
  );

  const openNewCampaign = () => {
    setSelectedCampaign(null);
    const firstTrack = tracks[0];
    setTrackId(firstTrack?.id || '');
    setReleaseTitle(firstTrack?.title || '');
    setArtist(firstTrack?.artist || '');
    setIsrc(firstTrack?.isrc || '');
    setPlatform('Promoly');
    setTargetSegment('Afro House & Afro Tech DJs');
    setRecipientCount(0);
    setRecipientsCsv('email,name,territory\n');
    setPromoPackageUrl('');
    setScheduledDate('');
    setNotes('');
    setEditorOpen(true);
  };

  const openEditCampaign = (c: DjPromoCampaignEntity) => {
    setSelectedCampaign(c);
    setTrackId(c.trackId);
    setReleaseTitle(c.releaseTitle);
    setArtist(c.artist);
    setIsrc(c.isrc);
    setPlatform(c.platform);
    setTargetSegment(c.targetSegment);
    setRecipientCount(c.recipientCount);
    setRecipientsCsv(c.recipientsCsv);
    setPromoPackageUrl(c.promoPackageUrl);
    setScheduledDate(c.scheduledDate);
    setNotes(c.notes);
    setEditorOpen(true);
  };

  const handleTrackPick = (id: string) => {
    setTrackId(id);
    const t = tracks.find((tr) => tr.id === id);
    if (t) {
      setReleaseTitle(t.title);
      setArtist(t.artist);
      setIsrc(t.isrc);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!releaseTitle.trim()) {
      notify('Release title is required.', 'error');
      return;
    }
    const nowIso = new Date().toISOString();
    const countedLines = recipientsCsv
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.toLowerCase().startsWith('email,'));
    const resolvedCount = Math.max(recipientCount, countedLines.length);

    const payload: DjPromoCampaignEntity = selectedCampaign
      ? {
          ...selectedCampaign,
          trackId,
          releaseTitle: releaseTitle.trim(),
          artist: artist.trim(),
          isrc: isrc.trim(),
          platform,
          targetSegment: targetSegment.trim(),
          recipientCount: resolvedCount,
          recipientsCsv,
          promoPackageUrl: promoPackageUrl.trim(),
          scheduledDate,
          notes: notes.trim(),
          activityLogJson: appendActivityLog(
            selectedCampaign.activityLogJson,
            'Campaign Updated',
            `${platform} · ${resolvedCount} recipients`
          ),
        }
      : {
          id: `dj-${Date.now()}`,
          trackId,
          releaseTitle: releaseTitle.trim(),
          artist: artist.trim(),
          isrc: isrc.trim(),
          platform,
          status: 'Draft',
          targetSegment: targetSegment.trim(),
          recipientCount: resolvedCount,
          recipientsCsv,
          promoPackageUrl: promoPackageUrl.trim(),
          approvalRequired: true,
          approvedBy: '',
          approvedAtIso: '',
          scheduledDate,
          sentDate: '',
          followUpDate: '',
          opens: 0,
          downloads: 0,
          feedbackCount: 0,
          activityLogJson: appendActivityLog('[]', 'Created Draft', `Linked to ${releaseTitle.trim()}`),
          notes: notes.trim(),
          createdAtIso: nowIso,
        };

    await saveDjCampaign(payload);
    setEditorOpen(false);
  };

  const handleTransition = async (c: DjPromoCampaignEntity, nextStatus: DjCampaignStatus) => {
    const res = await transitionDjCampaignStatus(c, nextStatus);
    if (!res.ok) {
      notify(res.error || 'Status transition blocked.', 'error');
    }
  };

  const handleExportRecipients = (c: DjPromoCampaignEntity) => {
    const content = c.recipientsCsv?.trim()
      ? c.recipientsCsv
      : ['email,name,territory', '# Add verified DJ recipients before uploading to Promoly'].join('\r\n');
    downloadTextFile(
      content,
      `lukulu-dj-recipients-${c.releaseTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`,
      'text/csv;charset=utf-8'
    );
    notify('Recipient CSV exported for manual Promoly upload.', 'success');
  };

  const handleExportPackage = (c: DjPromoCampaignEntity) => {
    const rows = [
      ['Release Title', 'Artist', 'ISRC', 'Platform', 'Status', 'Segment', 'Promo Package URL', 'Scheduled Date', 'Notes'],
      [c.releaseTitle, c.artist, c.isrc, c.platform, c.status, c.targetSegment, c.promoPackageUrl, c.scheduledDate, c.notes],
    ];
    downloadTextFile(
      rows.map((r) => r.map(csvEscape).join(',')).join('\r\n'),
      `lukulu-promo-package-${c.id}.csv`,
      'text/csv;charset=utf-8'
    );
    notify('Campaign package summary exported.', 'success');
  };

  const buildGmailHref = (c: DjPromoCampaignEntity) => {
    const subject = encodeURIComponent(`PROMO: ${c.artist || 'Lukulu Recordings'} – ${c.releaseTitle}`);
    const body = encodeURIComponent(
      `Hi,\n\nSharing the official Lukulu Recordings promo package for "${c.releaseTitle}" by ${c.artist || 'Lukulu Recordings'}${c.isrc ? ` (ISRC: ${c.isrc})` : ''}.\n\n` +
        `Target: ${c.targetSegment}\n` +
        `${c.promoPackageUrl ? `Promo Pack Link: ${c.promoPackageUrl}\n` : ''}` +
        `${c.notes ? `\nNotes: ${c.notes}\n` : ''}\n` +
        `Let us know your thoughts and any DJ/radio support.\n\nWarm regards,\nLukulu Recordings`
    );
    return `https://mail.google.com/mail/?view=cm&fs=1&su=${subject}&body=${body}`;
  };

  const openEngagementLog = (c: DjPromoCampaignEntity) => {
    setLogModalCampaign(c);
    setEngOpens(c.opens);
    setEngDownloads(c.downloads);
    setEngFeedback(c.feedbackCount);
    setEngNote('');
  };

  const saveEngagementLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logModalCampaign) return;
    const updated: DjPromoCampaignEntity = {
      ...logModalCampaign,
      opens: Number(engOpens) || 0,
      downloads: Number(engDownloads) || 0,
      feedbackCount: Number(engFeedback) || 0,
      activityLogJson: appendActivityLog(
        logModalCampaign.activityLogJson,
        'Engagement Logged',
        `Opens: ${engOpens}, Downloads: ${engDownloads}, Feedback: ${engFeedback}${engNote ? ` — ${engNote}` : ''}`
      ),
    };
    await saveDjCampaign(updated);
    setLogModalCampaign(updated);
    setEngNote('');
  };

  return (
    <div className="space-y-5">
      <ScreenHeader
        eyebrow="Promotion & Industry"
        title="DJ PROMOTION COMMAND CENTRE"
        subtitle="Manage catalog-linked DJ promo campaigns from Draft through Approval, manual dispatch, feedback logging, and follow-up."
        action={
          <button
            type="button"
            onClick={openNewCampaign}
            className="lukulu-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-[#120d0a] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>New Campaign</span>
          </button>
        }
      />

      {/* Honest Promoly Integration Adapter Banner */}
      <LukuluGlassCard className="p-4">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-sm font-bold text-[#f4eae0]">
                Promoly Integration Adapter
              </span>
              <StatusPill text="Pending Configuration" tone="blue" />
              <StatusPill text="Manual Guided Workflow" tone="amber" />
            </div>
            <p className="max-w-3xl text-xs leading-relaxed text-[#cbb8a4]">
              Verified capability check: Promoly does <strong>not</strong> offer a public self-serve REST API or open OAuth developer portal. Direct API automation requires private enterprise approval from Promoly. Use this desk to build catalog-linked promo packages, enforce approval gates, export recipient CSVs, launch Promoly, and log confirmed engagement manually.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <a
              href={ActiveUrls.PROMOLY}
              target="_blank"
              rel="noopener noreferrer"
              className="lukulu-btn-secondary inline-flex items-center gap-1.5 rounded-lg border border-[#c87a32]/50 px-3 py-2 text-xs font-semibold text-[#f4eae0]"
            >
              <span>Open Promoly Portal</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#e8863c]" />
            </a>
          </div>
        </div>
      </LukuluGlassCard>

      {/* Lifecycle Pipeline Strip */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
            statusFilter === 'ALL'
              ? 'border-[#e8863c] bg-[#e8863c]/20 text-[#f4eae0]'
              : 'border-[#463327] bg-[#1a130f] text-[#b5a699] hover:text-[#f4eae0]'
          }`}
        >
          All ({djCampaigns.length})
        </button>
        {DJ_CAMPAIGN_STATUSES.map((st) => {
          const count = djCampaigns.filter((c) => c.status === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                statusFilter === st
                  ? 'border-[#e8863c] bg-[#e8863c]/20 text-[#f4eae0]'
                  : 'border-[#463327] bg-[#1a130f] text-[#b5a699] hover:text-[#f4eae0]'
              }`}
            >
              {st} ({count})
            </button>
          );
        })}
      </div>

      {/* Campaign List */}
      {filtered.length === 0 ? (
        <LukuluGlassCard className="p-8 text-center">
          <Info className="mx-auto mb-2 h-6 w-6 text-[#c87a32]" />
          <div className="text-sm font-semibold text-[#f4eae0]">No DJ promotion campaigns in this view</div>
          <p className="mt-1 text-xs text-[#b5a699]">
            Create a Draft campaign linked to a release in the Lukulu catalog. Explicit approval is required before marking any campaign Sent.
          </p>
          <button
            type="button"
            onClick={openNewCampaign}
            className="lukulu-btn-primary mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-[#120d0a] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Create First Campaign</span>
          </button>
        </LukuluGlassCard>
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => (
            <LukuluGlassCard key={c.id} className="p-4">
              <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold text-[#f4eae0]">
                      {c.releaseTitle}
                    </span>
                    <StatusPill text={c.status} tone={campaignTone(c.status)} />
                    <StatusPill text={c.platform} tone="muted" />
                    {c.approvedBy && <StatusPill text={`Approved: ${c.approvedBy}`} tone="green" />}
                  </div>

                  <div className="text-xs text-[#cbb8a4]">
                    {c.artist || 'Lukulu Recordings'}
                    {c.isrc ? ` · ISRC: ${c.isrc}` : ''}
                    {` · Segment: ${c.targetSegment}`}
                    {` · ${c.recipientCount} recipients`}
                  </div>

                  <div className="grid grid-cols-3 gap-2 sm:max-w-sm">
                    <div className="rounded-lg border border-[#463327]/70 bg-[#120d0a]/70 p-2 text-center">
                      <div className="text-[10px] uppercase text-[#9c8c7e]">Opens</div>
                      <div className="font-display text-sm font-bold tabular-nums text-[#f4eae0]">
                        {c.opens}
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#463327]/70 bg-[#120d0a]/70 p-2 text-center">
                      <div className="text-[10px] uppercase text-[#9c8c7e]">Downloads</div>
                      <div className="font-display text-sm font-bold tabular-nums text-[#f4eae0]">
                        {c.downloads}
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#463327]/70 bg-[#120d0a]/70 p-2 text-center">
                      <div className="text-[10px] uppercase text-[#9c8c7e]">Feedback</div>
                      <div className="font-display text-sm font-bold tabular-nums text-[#e8863c]">
                        {c.feedbackCount}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 text-[11px] text-[#9c8c7e]">
                    {c.scheduledDate && <span>Scheduled: {c.scheduledDate}</span>}
                    {c.sentDate && <span>Sent: {c.sentDate}</span>}
                    {c.followUpDate && <span>Follow-up: {c.followUpDate}</span>}
                    {c.promoPackageUrl && (
                      <a
                        href={c.promoPackageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#e8863c] hover:underline"
                      >
                        Promo Pack <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Action Controls */}
                <div className="flex flex-wrap items-center gap-2 lg:max-w-[340px] lg:justify-end">
                  {c.status === 'Draft' && (
                    <button
                      type="button"
                      onClick={() => handleTransition(c, 'Ready for Approval')}
                      className="lukulu-btn-secondary rounded-lg border border-[#c87a32]/50 px-2.5 py-1.5 text-[11px] font-semibold text-[#f4eae0] cursor-pointer"
                    >
                      Submit for Approval
                    </button>
                  )}
                  {c.status === 'Ready for Approval' && (
                    <button
                      type="button"
                      onClick={() => handleTransition(c, 'Approved')}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#4ade80]/50 bg-[#4ade80]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#6ee79c] cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve Campaign
                    </button>
                  )}
                  {(c.status === 'Approved' || c.status === 'Scheduled') && (
                    <button
                      type="button"
                      onClick={() => handleTransition(c, 'Sent')}
                      className="lukulu-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-[#120d0a] cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Mark Sent (Manual Confirm)
                    </button>
                  )}
                  {c.status === 'Sent' && (
                    <button
                      type="button"
                      onClick={() => handleTransition(c, 'Follow-up Required')}
                      className="lukulu-btn-secondary rounded-lg border border-[#e8863c]/50 px-2.5 py-1.5 text-[11px] font-semibold text-[#f2a86e] cursor-pointer"
                    >
                      Flag Follow-up
                    </button>
                  )}
                  {c.status === 'Follow-up Required' && (
                    <button
                      type="button"
                      onClick={() => handleTransition(c, 'Completed')}
                      className="lukulu-btn-secondary rounded-lg border border-[#4ade80]/40 px-2.5 py-1.5 text-[11px] font-semibold text-[#6ee79c] cursor-pointer"
                    >
                      Mark Completed
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleExportRecipients(c)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#221914] px-2.5 py-1.5 text-[11px] text-[#cbb8a4] hover:border-[#e8863c] hover:text-[#f4eae0] cursor-pointer"
                  >
                    <Download className="h-3 w-3" />
                    Recipients CSV
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExportPackage(c)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#221914] px-2.5 py-1.5 text-[11px] text-[#cbb8a4] hover:border-[#e8863c] hover:text-[#f4eae0] cursor-pointer"
                  >
                    <Download className="h-3 w-3" />
                    Pack
                  </button>

                  <a
                    href={buildGmailHref(c)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#221914] px-2.5 py-1.5 text-[11px] text-[#cbb8a4] hover:border-[#e8863c] hover:text-[#f4eae0]"
                  >
                    <Mail className="h-3 w-3" />
                    Gmail Draft
                  </a>

                  <button
                    type="button"
                    onClick={() => openEngagementLog(c)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#221914] px-2.5 py-1.5 text-[11px] text-[#cbb8a4] hover:border-[#e8863c] hover:text-[#f4eae0] cursor-pointer"
                  >
                    <History className="h-3 w-3" />
                    Log & History
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditCampaign(c)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#221914] px-2.5 py-1.5 text-[11px] text-[#cbb8a4] hover:border-[#e8863c] hover:text-[#f4eae0] cursor-pointer"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteDjCampaign(c.id)}
                    className="inline-flex items-center justify-center rounded-lg border border-[#463327] bg-[#221914] p-1.5 text-[#ff9386] hover:border-[#ff6b5a] cursor-pointer"
                    aria-label="Delete campaign"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </LukuluGlassCard>
          ))}
        </div>
      )}

      {/* Campaign Builder Modal */}
      <ModalDialog
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={selectedCampaign ? 'Edit DJ Campaign' : 'New DJ Promotion Campaign'}
      >
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block text-[#cbb8a4]">Link Catalog Release</label>
            <select
              value={trackId}
              onChange={(e) => handleTrackPick(e.target.value)}
              className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
            >
              <option value="">— Select release from catalog —</option>
              {tracks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} — {t.artist} {t.isrc ? `(${t.isrc})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[#cbb8a4]">Release Title *</label>
              <input
                value={releaseTitle}
                onChange={(e) => setReleaseTitle(e.target.value)}
                required
                className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[#cbb8a4]">Artist</label>
              <input
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[#cbb8a4]">ISRC</label>
              <input
                value={isrc}
                onChange={(e) => setIsrc(e.target.value)}
                className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[#cbb8a4]">Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as typeof platform)}
                className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
              >
                <option value="Promoly">Promoly (Manual Portal)</option>
                <option value="Direct Email">Direct Email (Gmail Draft)</option>
                <option value="Manual Portal">Other Manual Portal</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[#cbb8a4]">Scheduled Date</label>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[#cbb8a4]">Target Segment</label>
              <input
                value={targetSegment}
                onChange={(e) => setTargetSegment(e.target.value)}
                className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[#cbb8a4]">Promo Package / Drive URL</label>
              <input
                value={promoPackageUrl}
                onChange={(e) => setPromoPackageUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[#cbb8a4]">Recipient List (CSV rows: email,name,territory)</label>
            <textarea
              value={recipientsCsv}
              onChange={(e) => setRecipientsCsv(e.target.value)}
              rows={4}
              className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 font-mono text-[11px] text-[#f4eae0]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[#cbb8a4]">Manual Recipient Count Override (optional)</label>
            <input
              type="number"
              min={0}
              value={recipientCount}
              onChange={(e) => setRecipientCount(Number(e.target.value))}
              className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[#cbb8a4]">Campaign Notes / Pitch Copy</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-[#463327] bg-[#140e0b] px-3 py-2 text-[#f4eae0]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="rounded-lg border border-[#463327] bg-[#221914] px-3 py-2 text-xs text-[#cbb8a4] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="lukulu-btn-primary rounded-lg px-4 py-2 text-xs font-bold text-[#120d0a] cursor-pointer"
            >
              Save Campaign
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Engagement & Activity Log Modal */}
      <ModalDialog
        open={Boolean(logModalCampaign)}
        onClose={() => setLogModalCampaign(null)}
        title={logModalCampaign ? `Activity Log — ${logModalCampaign.releaseTitle}` : 'Activity Log'}
      >
        {logModalCampaign && (
          <div className="space-y-4 text-xs">
            <form onSubmit={saveEngagementLog} className="space-y-3 rounded-xl border border-[#463327]/70 bg-[#120d0a]/70 p-3">
              <div className="font-semibold text-[#f4eae0]">Log Verified Engagement (from Promoly / Email)</div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] text-[#9c8c7e]">Opens</label>
                  <input
                    type="number"
                    min={0}
                    value={engOpens}
                    onChange={(e) => setEngOpens(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#463327] bg-[#1a130f] px-2 py-1.5 text-[#f4eae0]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] text-[#9c8c7e]">Downloads</label>
                  <input
                    type="number"
                    min={0}
                    value={engDownloads}
                    onChange={(e) => setEngDownloads(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#463327] bg-[#1a130f] px-2 py-1.5 text-[#f4eae0]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] text-[#9c8c7e]">Feedback</label>
                  <input
                    type="number"
                    min={0}
                    value={engFeedback}
                    onChange={(e) => setEngFeedback(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#463327] bg-[#1a130f] px-2 py-1.5 text-[#f4eae0]"
                  />
                </div>
              </div>
              <input
                value={engNote}
                onChange={(e) => setEngNote(e.target.value)}
                placeholder="Optional feedback summary note..."
                className="w-full rounded-lg border border-[#463327] bg-[#1a130f] px-2.5 py-1.5 text-[#f4eae0]"
              />
              <button
                type="submit"
                className="lukulu-btn-primary rounded-lg px-3 py-1.5 text-[11px] font-bold text-[#120d0a] cursor-pointer"
              >
                Save Verified Metrics
              </button>
            </form>

            <div>
              <div className="mb-2 font-semibold text-[#f4eae0]">Campaign History</div>
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {parseActivityLog(logModalCampaign.activityLogJson).map((entry, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-[#463327]/60 bg-[#150f0b] p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#e8863c]">{entry.action}</span>
                      <span className="text-[10px] text-[#9c8c7e]">
                        {new Date(entry.atIso).toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#cbb8a4]">{entry.detail}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};
