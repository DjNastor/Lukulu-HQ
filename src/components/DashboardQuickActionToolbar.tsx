import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Disc3,
  Download,
  ExternalLink,
  FileSpreadsheet,
  HardDrive,
  Loader2,
  Megaphone,
  Plus,
  RefreshCw,
  Rocket,
  Send,
  Sparkles,
} from 'lucide-react';
import { ActiveUrls } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { openExternalUrl } from '../utils/browserActions';
import { ModalDialog, TrackEditorDialog } from './LukuluUI';

export const DashboardQuickActionToolbar: React.FC = () => {
  const {
    tracks,
    socialPosts,
    reSyncSymphonicCatalog,
    exportSymphonicCsv,
    addSocialPost,
    exportSocialCsv,
    setRoute,
    notify,
  } = useLukulu();
  const { setActiveTab, setCalendarPrefill } = useWorkspace();

  const [trackDialogOpen, setTrackDialogOpen] = useState(false);
  const [syncingSymphonic, setSyncingSymphonic] = useState(false);

  // Instant Social Post Scheduler modal state
  const [socialModalOpen, setSocialModalOpen] = useState(false);
  const [topic, setTopic] = useState('');
  const [platform, setPlatform] = useState('Instagram');
  const [format, setFormat] = useState('Reel');
  const [publishDate, setPublishDate] = useState(new Date().toISOString().slice(0, 10));
  const [copyBlueprint, setCopyBlueprint] = useState('');
  const [variablesSource, setVariablesSource] = useState('');
  const [pushToGCal, setPushToGCal] = useState(false);
  const [draftingCopy, setDraftingCopy] = useState(false);
  const [savingPost, setSavingPost] = useState(false);

  const readyTracksCount = useMemo(
    () => tracks.filter((t) => ['ready', 'released'].includes(t.stage.toLowerCase())).length,
    [tracks]
  );
  const pendingSocialCount = useMemo(
    () => socialPosts.filter((p) => !p.completed).length,
    [socialPosts]
  );
  const recentTracks = useMemo(() => tracks.slice(0, 4), [tracks]);

  const handleSyncSymphonic = async () => {
    setSyncingSymphonic(true);
    try {
      await reSyncSymphonicCatalog();
    } finally {
      setSyncingSymphonic(false);
    }
  };

  const openQuickSocialModal = () => {
    setTopic('');
    setPlatform('Instagram');
    setFormat('Reel');
    setPublishDate(new Date().toISOString().slice(0, 10));
    setCopyBlueprint('');
    setVariablesSource('');
    setPushToGCal(false);
    setSocialModalOpen(true);
  };

  const handleAiDraft = async () => {
    const headline = topic.trim() || 'Lukulu Recordings New Release';
    setDraftingCopy(true);
    try {
      const res = await fetch('/api/ai/draft-social-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform,
          title: headline,
          existingCopy: copyBlueprint,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setCopyBlueprint(String(data.text || copyBlueprint));
        notify(`Drafted ${platform} caption for "${headline}".`, 'success');
      } else {
        const cleanTag = headline.replace(/\s+/g, '').slice(0, 18);
        setCopyBlueprint(
          `${headline} — Out via Lukulu Recordings.\n\nStream now across Spotify, Apple Music, Beatport & Traxsource.\n#LukuluRecordings #AfroTech #AfroHouse #${cleanTag || 'NewMusic'}`
        );
        notify('Applied Lukulu Recordings campaign template.', 'info');
      }
    } catch {
      const cleanTag = headline.replace(/\s+/g, '').slice(0, 18);
      setCopyBlueprint(
        `${headline} — Out via Lukulu Recordings.\n\nStream now across Spotify, Apple Music, Beatport & Traxsource.\n#LukuluRecordings #AfroTech #AfroHouse #${cleanTag || 'NewMusic'}`
      );
      notify('Applied Lukulu Recordings campaign template.', 'info');
    } finally {
      setDraftingCopy(false);
    }
  };

  const handleSaveQuickSocialPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setSavingPost(true);
    try {
      const cleanTopic = topic.trim();
      await addSocialPost({
        topic: cleanTopic,
        platform,
        format,
        publishDate,
        copyBlueprint: copyBlueprint.trim(),
        variablesSource: variablesSource.trim(),
        completed: false,
      });
      setSocialModalOpen(false);

      if (pushToGCal) {
        setCalendarPrefill({
          summary: `[Social · ${platform} ${format}] ${cleanTopic}`,
          description: copyBlueprint.trim() || `Scheduled Lukulu Recordings ${platform} ${format} post.`,
          date: publishDate,
        });
        setActiveTab('CALENDAR');
        setRoute('GoogleWorkspace');
      }
    } finally {
      setSavingPost(false);
    }
  };

  return (
    <>
      <section
        aria-label="Quick Action Toolbar"
        className="rounded-[18px] border border-[#463327] bg-[#16100c] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#2e221b]">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#e8863c]" aria-hidden="true" />
            <h2 className="font-display text-sm font-bold tracking-wide text-[#f4eae0] uppercase">
              Quick-Action Command Bar
            </h2>
          </div>
          <span className="font-tech text-[11px] text-[#b5a699]">
            Instant Distribution & Social Desk Operations
          </span>
        </div>

        <div className="mt-3.5 grid grid-cols-1 gap-4 xl:grid-cols-2">
          {/* Instant Music Distribution Cluster */}
          <div className="rounded-xl border border-[#2e221b] bg-[#120d0a]/90 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <Disc3 className="h-4 w-4 text-[#e8863c]" />
                <span className="text-xs font-bold uppercase tracking-wider text-[#f4eae0]">
                  Music Distribution
                </span>
              </div>
              <span className="font-tech text-[11px] text-[#d8b165]">
                {readyTracksCount}/{tracks.length.toLocaleString()} ready · Symphonic DSP
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setTrackDialogOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#e8863c] px-3 py-1.5 text-xs font-bold text-[#120d0a] hover:bg-[#f29d5b] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Track / Release
              </button>

              <button
                type="button"
                onClick={handleSyncSymphonic}
                disabled={syncingSymphonic}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#463327] bg-[#1c1410] px-2.5 py-1.5 text-xs font-semibold text-[#e8863c] hover:border-[#e8863c] disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncingSymphonic ? 'animate-spin' : ''}`} />
                Sync Symphonic
              </button>

              <button
                type="button"
                onClick={exportSymphonicCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#b38b42]/50 bg-[#b38b42]/15 px-2.5 py-1.5 text-xs font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#d8b165]" />
                Export 19-Col CSV
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('DRIVE');
                  setRoute('GoogleWorkspace');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#463327] bg-[#1c1410] px-2.5 py-1.5 text-xs font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
              >
                <HardDrive className="h-3.5 w-3.5 text-[#7aa8ff]" />
                Drive Masters
              </button>

              <button
                type="button"
                onClick={() => openExternalUrl(ActiveUrls.SYMPHONIC)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#3a2a20] bg-[#18120e] px-2.5 py-1.5 text-xs font-medium text-[#b5a699] hover:border-[#e8863c] hover:text-[#f4eae0] cursor-pointer"
              >
                <Rocket className="h-3.5 w-3.5 text-[#e8863c]" />
                Symphonic
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Instant Social Desk Scheduling Cluster */}
          <div className="rounded-xl border border-[#2e221b] bg-[#120d0a]/90 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-[#ff8ab5]" />
                <span className="text-xs font-bold uppercase tracking-wider text-[#f4eae0]">
                  Social Desk Scheduling
                </span>
              </div>
              <span className="font-tech text-[11px] text-[#ff8ab5]">
                {pendingSocialCount} scheduled · IG / FB / TikTok
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={openQuickSocialModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#e8863c] px-3 py-1.5 text-xs font-bold text-[#120d0a] hover:bg-[#f29d5b] cursor-pointer"
              >
                <CalendarPlus className="h-3.5 w-3.5" /> Quick Schedule Post
              </button>

              <button
                type="button"
                onClick={() => setRoute('SocialDesk')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#c87a32]/50 bg-[#1c1410] px-2.5 py-1.5 text-xs font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
              >
                <Send className="h-3.5 w-3.5 text-[#ff8ab5]" />
                Social Queue
              </button>

              <button
                type="button"
                onClick={exportSocialCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#463327] bg-[#1c1410] px-2.5 py-1.5 text-xs font-semibold text-[#cbb8a4] hover:border-[#b38b42] hover:text-[#f4eae0] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[#b38b42]" />
                Export Schedule
              </button>

              <button
                type="button"
                onClick={() => openExternalUrl(ActiveUrls.META_BUSINESS_SUITE)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#3a2a20] bg-[#18120e] px-2.5 py-1.5 text-xs font-medium text-[#b5a699] hover:border-[#e8863c] hover:text-[#f4eae0] cursor-pointer"
              >
                Meta Suite
                <ExternalLink className="h-3 w-3" />
              </button>

              <button
                type="button"
                onClick={() => openExternalUrl(ActiveUrls.METRICOOL)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#3a2a20] bg-[#18120e] px-2.5 py-1.5 text-xs font-medium text-[#b5a699] hover:border-[#e8863c] hover:text-[#f4eae0] cursor-pointer"
              >
                Metricool
                <ExternalLink className="h-3 w-3" />
              </button>

              <button
                type="button"
                onClick={() => openExternalUrl(ActiveUrls.WHATSAPP_CHANNEL)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#4ade80]/30 bg-[#18120e] px-2.5 py-1.5 text-xs font-medium text-[#4ade80] hover:border-[#4ade80] cursor-pointer"
              >
                WhatsApp Channel
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Instant Add Track Dialog */}
      <TrackEditorDialog
        open={trackDialogOpen}
        initialTrack={null}
        onClose={() => setTrackDialogOpen(false)}
      />

      {/* Instant Social Desk Scheduler Dialog */}
      <ModalDialog
        open={socialModalOpen}
        onClose={() => setSocialModalOpen(false)}
        title="Quick Schedule Social Post"
        subtitle="Schedule directly to Lukulu Social Desk with optional AI caption & Google Calendar reminder"
      >
        <form onSubmit={handleSaveQuickSocialPost} className="space-y-3">
          {recentTracks.length > 0 && (
            <div>
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#9c8774]">
                Promote Catalog Track
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recentTracks.map((trk) => (
                  <button
                    key={trk.id}
                    type="button"
                    onClick={() => {
                      setTopic(`${trk.title} — ${trk.artist || 'Lukulu Recordings'}`);
                      setVariablesSource(`track=${trk.title}, artist=${trk.artist || 'Dj Nastor'}`);
                    }}
                    className="rounded-md border border-[#3a2a20] bg-[#120d0a] px-2 py-1 text-[11px] text-[#cbb8a4] hover:border-[#e8863c] hover:text-[#f4eae0] cursor-pointer"
                  >
                    {trk.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          <label className="block text-[11px] text-[#b5a699]">
            Campaign / Release Headline *
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Digital Retro Single Teaser — Find A Way"
              className="mt-1 w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
              required
            />
          </label>

          <div className="grid grid-cols-3 gap-2">
            <label className="block text-[11px] text-[#b5a699]">
              Platform
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="mt-1 w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-2 py-2 text-xs text-[#f4eae0]"
              >
                <option>Instagram</option>
                <option>Facebook</option>
                <option>TikTok</option>
              </select>
            </label>
            <label className="block text-[11px] text-[#b5a699]">
              Format
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="mt-1 w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-2 py-2 text-xs text-[#f4eae0]"
              >
                <option>Reel</option>
                <option>Carousel</option>
                <option>Post</option>
                <option>Video</option>
              </select>
            </label>
            <label className="block text-[11px] text-[#b5a699]">
              Publish Date
              <input
                type="date"
                value={publishDate}
                onChange={(e) => setPublishDate(e.target.value)}
                className="mt-1 w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-2 py-2 text-xs text-[#f4eae0]"
              />
            </label>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[11px] text-[#b5a699]">Caption Blueprint</span>
              <button
                type="button"
                disabled={draftingCopy}
                onClick={handleAiDraft}
                className="inline-flex items-center gap-1 rounded-md border border-[#e8863c]/40 bg-[#e8863c]/15 px-2 py-1 text-[11px] font-semibold text-[#e8863c] hover:bg-[#e8863c] hover:text-[#120d0a] disabled:opacity-50 cursor-pointer"
              >
                {draftingCopy ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                Draft Caption
              </button>
            </div>
            <textarea
              value={copyBlueprint}
              onChange={(e) => setCopyBlueprint(e.target.value)}
              rows={4}
              placeholder="Write your caption or click Draft Caption (supports {track}, {artist})..."
              className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
            />
          </div>

          <input
            value={variablesSource}
            onChange={(e) => setVariablesSource(e.target.value)}
            placeholder="Variables e.g. track=Find A Way, artist=Dj Nastor"
            className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
          />

          <label className="flex items-center gap-2 rounded-lg border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#cbb8a4] cursor-pointer">
            <input
              type="checkbox"
              checked={pushToGCal}
              onChange={(e) => setPushToGCal(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#e8863c]"
            />
            <span>Review & confirm event in Google Calendar after saving</span>
          </label>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSocialModalOpen(false)}
              className="rounded-lg border border-[#463327] bg-[#221914] px-4 py-2 text-xs text-[#f4eae0] hover:border-[#b5a699] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingPost}
              className="rounded-lg bg-[#e8863c] px-4 py-2 text-xs font-bold text-[#120d0a] hover:bg-[#f29d5b] disabled:opacity-50 cursor-pointer"
            >
              {savingPost ? 'Scheduling...' : 'Schedule Post'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </>
  );
};
