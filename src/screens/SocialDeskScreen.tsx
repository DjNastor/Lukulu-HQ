import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Loader2,
  Plus,
  Send,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ActiveUrls, SocialPostEntity, VaultConstants } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import { copyTextToClipboard, openExternalUrl } from '../utils/browserActions';
import {
  LukuluGlassCard,
  ModalDialog,
  SelectablePill,
  StatusPill,
  VaultQuickAccessStrip,
} from '../components/LukuluUI';

function interpolateVariables(blueprint: string, varsSource: string): string {
  let rendered = blueprint;
  const pairs = varsSource.split(',');
  for (const raw of pairs) {
    const eq = raw.indexOf('=');
    if (eq <= 0) continue;
    const key = raw.slice(0, eq).trim();
    const val = raw.slice(eq + 1).trim();
    if (key) {
      rendered = rendered.replace(new RegExp(`\\{${key}\\}`, 'gi'), val);
    }
  }
  return rendered;
}

function buildLocalSocialCaption(post: SocialPostEntity, renderedText: string): string {
  const cleanTitle = post.topic.replace(/\s+/g, '');
  const base = renderedText.trim() || post.topic;
  if (post.platform.toLowerCase().includes('facebook')) {
    return `${base}\n\nStream & follow Lukulu Recordings (Music · Education · Technology).\n#LukuluRecordings #AfroTech #AfroHouse #SouthAfricanMusic #${cleanTitle.slice(0, 18)}`;
  }
  return `${base}\n\nTap the link in bio to stream & pre-save · @lukulurecordings @djnastor\n#LukuluRecordings #AfroTech #AfroHouse #DurbanElectronic #${cleanTitle.slice(0, 18)}`;
}

const SOCIAL_CHANNELS = [
  { label: 'Instagram', url: ActiveUrls.INSTAGRAM },
  { label: 'Facebook', url: ActiveUrls.FACEBOOK },
  { label: 'Meta Suite', url: ActiveUrls.META_BUSINESS_SUITE },
  { label: 'Metricool', url: ActiveUrls.METRICOOL },
  { label: 'TikTok', url: ActiveUrls.TIKTOK },
  { label: 'WhatsApp Channel', url: ActiveUrls.WHATSAPP_CHANNEL },
];

export const SocialDeskScreen: React.FC = () => {
  const {
    socialPosts,
    addSocialPost,
    updateSocialPost,
    toggleSocialPosted,
    deleteSocialPost,
    exportSocialCsv,
    notify,
  } = useLukulu();

  const [platformFilter, setPlatformFilter] = useState<'All' | 'Instagram' | 'Facebook' | 'TikTok'>('All');
  const [rewritingId, setRewritingId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [topic, setTopic] = useState('');
  const [platform, setPlatform] = useState('Instagram');
  const [format, setFormat] = useState('Reel');
  const [publishDate, setPublishDate] = useState(new Date().toISOString().slice(0, 10));
  const [copyBlueprint, setCopyBlueprint] = useState('');
  const [variablesSource, setVariablesSource] = useState('');

  const filtered = useMemo(
    () =>
      socialPosts.filter(
        (p) => platformFilter === 'All' || p.platform.toLowerCase().includes(platformFilter.toLowerCase())
      ),
    [socialPosts, platformFilter]
  );

  const stats = useMemo(() => {
    const posted = socialPosts.filter((p) => p.completed).length;
    return {
      total: socialPosts.length,
      posted,
      pending: socialPosts.length - posted,
    };
  }, [socialPosts]);

  const openCreateModal = () => {
    setEditingId(null);
    setTopic('');
    setPlatform('Instagram');
    setFormat('Reel');
    setPublishDate(new Date().toISOString().slice(0, 10));
    setCopyBlueprint('');
    setVariablesSource('');
    setEditorOpen(true);
  };

  const openEditModal = (post: SocialPostEntity) => {
    setEditingId(post.id);
    setTopic(post.topic);
    setPlatform(post.platform);
    setFormat(post.format);
    setPublishDate(post.publishDate);
    setCopyBlueprint(post.copyBlueprint);
    setVariablesSource(post.variablesSource);
    setEditorOpen(true);
  };

  const handleRewrite = async (post: SocialPostEntity) => {
    setRewritingId(post.id);
    const rendered = interpolateVariables(post.copyBlueprint, post.variablesSource);
    try {
      const res = await fetch('/api/ai/draft-social-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: post.platform,
          title: post.topic,
          existingCopy: rendered,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        await updateSocialPost({ ...post, copyBlueprint: String(data.text || rendered) });
        notify(`Caption polished for ${post.topic}.`, 'success');
      } else {
        const fallback = buildLocalSocialCaption(post, rendered);
        await updateSocialPost({ ...post, copyBlueprint: fallback });
        notify(`Applied Lukulu Recordings ${post.platform} caption format.`, 'info');
      }
    } catch {
      const fallback = buildLocalSocialCaption(post, rendered);
      await updateSocialPost({ ...post, copyBlueprint: fallback });
      notify(`Applied Lukulu Recordings ${post.platform} caption format.`, 'info');
    } finally {
      setRewritingId(null);
    }
  };

  const handleCopyAndLaunch = async (post: SocialPostEntity) => {
    const rendered = interpolateVariables(post.copyBlueprint, post.variablesSource);
    await copyTextToClipboard(rendered);
    const lower = post.platform.toLowerCase();
    const targetUrl = lower.includes('facebook')
      ? ActiveUrls.META_BUSINESS_SUITE
      : lower.includes('tiktok')
        ? ActiveUrls.TIKTOK
        : ActiveUrls.INSTAGRAM;
    openExternalUrl(targetUrl);
    notify(`Caption copied & opening ${post.platform}.`, 'success');
  };

  const handleNativeShare = async (post: SocialPostEntity) => {
    const rendered = interpolateVariables(post.copyBlueprint, post.variablesSource);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: post.topic, text: rendered });
        return;
      } catch {
        // User cancelled or unsupported context; copy instead
      }
    }
    await copyTextToClipboard(rendered);
    notify('Rendered caption copied to clipboard for sharing.', 'success');
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    if (editingId) {
      const existing = socialPosts.find((p) => p.id === editingId);
      await updateSocialPost({
        id: editingId,
        topic: topic.trim(),
        platform,
        format,
        publishDate,
        copyBlueprint: copyBlueprint.trim(),
        variablesSource: variablesSource.trim(),
        completed: existing?.completed ?? false,
      });
      notify(`Updated "${topic.trim()}".`, 'success');
    } else {
      await addSocialPost({
        topic: topic.trim(),
        platform,
        format,
        publishDate,
        copyBlueprint: copyBlueprint.trim(),
        variablesSource: variablesSource.trim(),
        completed: false,
      });
    }
    setEditorOpen(false);
  };

  return (
    <div className="space-y-4">
      <VaultQuickAccessStrip
        title="Social & Marketing Vault"
        subtitle="Quick launch Meta Business Suite, Instagram, TikTok, Facebook & Metricool"
        categories={[VaultConstants.CAT_SOCIAL_MEDIA, VaultConstants.CAT_MARKETING_ADS]}
      />

      <LukuluGlassCard hero borderAccent="border-[#c87a32]/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e8863c]">
              Social Media Command Desk
            </div>
            <h1 className="mt-0.5 font-display text-xl font-bold text-[#f4eae0]">
              SOCIAL DESK ({filtered.length})
            </h1>
            <p className="text-xs text-[#cbb8a4]">
              <span className="font-tech text-[#e8863c]">{stats.pending}</span> scheduled ·{' '}
              <span className="font-tech text-[#4ADE80]">{stats.posted}</span> posted · live template variable preview
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={exportSocialCsv}
              className="inline-flex items-center gap-1 rounded-[10px] border border-[#463327] bg-[#211813] px-3 py-1.5 text-xs font-semibold text-[#f4eae0] hover:border-[#b38b42] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#b38b42]" /> Export CSV
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1 rounded-[10px] bg-[#e8863c] px-3 py-1.5 text-xs font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Schedule Post
            </button>
          </div>
        </div>

        {/* Direct Social Channels */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#2e221b] pt-3">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-[#9c8774]">
            Publish Channels:
          </span>
          {SOCIAL_CHANNELS.map((ch) => (
            <button
              key={ch.label}
              type="button"
              onClick={() => openExternalUrl(ch.url)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#3a2a20] bg-[#120d0a] px-2.5 py-1 text-[11px] font-medium text-[#f4eae0] transition hover:border-[#e8863c] hover:text-[#e8863c] cursor-pointer"
            >
              {ch.label}
              <ExternalLink className="h-3 w-3" />
            </button>
          ))}
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto">
          {(['All', 'Instagram', 'Facebook', 'TikTok'] as const).map((pf) => (
            <SelectablePill key={pf} label={pf} selected={platformFilter === pf} onClick={() => setPlatformFilter(pf)} />
          ))}
        </div>
      </LukuluGlassCard>

      <div className="space-y-2.5">
        {filtered.map((post) => {
          const isIg = post.platform.toLowerCase().includes('instagram');
          const renderedCopy = interpolateVariables(post.copyBlueprint, post.variablesSource);
          return (
            <LukuluGlassCard key={post.id}>
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => toggleSocialPosted(post)}
                  className="mt-0.5 shrink-0 cursor-pointer"
                  title="Toggle posted"
                >
                  {post.completed ? (
                    <CheckCircle2 className="h-5 w-5 text-[#4ADE80]" />
                  ) : (
                    <Circle className="h-5 w-5 text-[#826f5e] hover:text-[#e8863c]" />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`font-display text-base font-bold ${
                        post.completed ? 'text-[#9c8774] line-through' : 'text-[#f4eae0]'
                      }`}
                    >
                      {post.topic}
                    </span>
                    <StatusPill text={post.platform} tone={isIg ? 'pink' : 'blue'} />
                    <StatusPill text={post.format} tone="muted" />
                    <span className="font-tech text-[11px] text-[#cbb8a4]">{post.publishDate}</span>
                  </div>

                  {/* Rendered Ready-to-Post Copy */}
                  <div className="mt-2 rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
                    <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#b38b42]">
                      Ready-to-Post Preview
                    </div>
                    <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#f4eae0]">
                      {renderedCopy || 'No caption copy yet — click Edit or AI Rewrite to draft.'}
                    </p>
                  </div>

                  {post.variablesSource && (
                    <div className="mt-1.5 font-tech text-[10px] text-[#b38b42]">
                      Variables: {post.variablesSource}
                    </div>
                  )}

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={rewritingId === post.id}
                      onClick={() => handleRewrite(post)}
                      className="inline-flex items-center gap-1 rounded-[10px] border border-[#e8863c]/40 bg-[#e8863c]/15 px-2.5 py-1.5 text-[11px] font-bold text-[#e8863c] hover:bg-[#e8863c] hover:text-[#120d0a] disabled:opacity-50 cursor-pointer"
                    >
                      {rewritingId === post.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                      AI Rewrite
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyAndLaunch(post)}
                      className="inline-flex items-center gap-1 rounded-[10px] bg-[#e8863c] px-2.5 py-1.5 text-[11px] font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" /> Copy & Open {post.platform}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await copyTextToClipboard(renderedCopy);
                        notify('Rendered caption copied.', 'success');
                      }}
                      className="inline-flex items-center gap-1 rounded-[10px] border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[11px] font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNativeShare(post)}
                      className="inline-flex items-center gap-1 rounded-[10px] border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[11px] font-semibold text-[#cbb8a4] hover:text-[#f4eae0] cursor-pointer"
                    >
                      <Share2 className="h-3.5 w-3.5" /> Share
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(post)}
                      className="inline-flex items-center gap-1 rounded-[10px] border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[11px] font-semibold text-[#cbb8a4] hover:border-[#e8863c] hover:text-[#f4eae0] cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSocialPost(post.id)}
                      className="ml-auto rounded-[10px] border border-[#3a2a20] bg-[#211813] p-1.5 text-[#FF6B5A] hover:border-[#FF6B5A] cursor-pointer"
                      title="Delete post"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </LukuluGlassCard>
          );
        })}

        {filtered.length === 0 && (
          <LukuluGlassCard className="py-10 text-center text-xs text-[#cbb8a4]">
            No scheduled posts for this platform yet.
          </LukuluGlassCard>
        )}
      </div>

      <ModalDialog open={editorOpen} onClose={() => setEditorOpen(false)} title={editingId ? 'Edit Social Post' : 'Schedule Social Post'}>
        <form onSubmit={handleSavePost} className="space-y-3">
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Topic / Release headline *"
            className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
            required
          />
          <div className="grid grid-cols-3 gap-2">
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-2 py-2 text-xs text-[#f4eae0]"
            >
              <option>Instagram</option>
              <option>Facebook</option>
              <option>TikTok</option>
            </select>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-2 py-2 text-xs text-[#f4eae0]"
            >
              <option>Reel</option>
              <option>Carousel</option>
              <option>Post</option>
              <option>Video</option>
            </select>
            <input
              type="date"
              value={publishDate}
              onChange={(e) => setPublishDate(e.target.value)}
              className="rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-2 py-2 text-xs text-[#f4eae0]"
            />
          </div>
          <textarea
            value={copyBlueprint}
            onChange={(e) => setCopyBlueprint(e.target.value)}
            rows={4}
            placeholder="Caption blueprint (supports {track}, {venue}, {emoji}, etc.)..."
            className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
          />
          <input
            value={variablesSource}
            onChange={(e) => setVariablesSource(e.target.value)}
            placeholder="Variables e.g. track=Digital Retro, emoji=💿"
            className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
          />
          <button
            type="submit"
            className="w-full rounded-[10px] bg-[#e8863c] py-2 text-xs font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
          >
            {editingId ? 'Save Changes' : 'Schedule Post'}
          </button>
        </form>
      </ModalDialog>
    </div>
  );
};
