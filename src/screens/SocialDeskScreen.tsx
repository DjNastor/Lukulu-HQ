import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Copy,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { SocialPostEntity, VaultConstants } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import { copyTextToClipboard } from '../utils/browserActions';
import {
  LukuluGlassCard,
  ModalDialog,
  SelectablePill,
  StatusPill,
  VaultQuickAccessStrip,
} from '../components/LukuluUI';

export const SocialDeskScreen: React.FC = () => {
  const { socialPosts, addSocialPost, updateSocialPost, toggleSocialPosted, deleteSocialPost, notify } = useLukulu();

  const [platformFilter, setPlatformFilter] = useState<'All' | 'Instagram' | 'Facebook'>('All');
  const [rewritingId, setRewritingId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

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

  const handleRewrite = async (post: SocialPostEntity) => {
    setRewritingId(post.id);
    try {
      const res = await fetch('/api/ai/draft-social-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: post.platform,
          title: post.topic,
          existingCopy: post.copyBlueprint,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI rewrite failed.');
      await updateSocialPost({ ...post, copyBlueprint: String(data.text || post.copyBlueprint) });
      notify(`Caption rewritten for ${post.topic}.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to rewrite caption.', 'error');
    } finally {
      setRewritingId(null);
    }
  };

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    await addSocialPost({
      topic: topic.trim(),
      platform,
      format,
      publishDate,
      copyBlueprint: copyBlueprint.trim(),
      variablesSource: variablesSource.trim(),
      completed: false,
    });
    setTopic('');
    setCopyBlueprint('');
    setVariablesSource('');
    setAddOpen(false);
  };

  return (
    <div className="space-y-4">
      <VaultQuickAccessStrip
        title="Social & Marketing Vault"
        subtitle="Quick launch Meta Business Suite, Instagram, TikTok & Facebook"
        categories={[VaultConstants.CAT_SOCIAL_MEDIA, VaultConstants.CAT_MARKETING_ADS]}
      />

      <LukuluGlassCard>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-lg font-bold text-[#F4F4F4]">SOCIAL DESK ({filtered.length})</h1>
            <p className="text-[10px] text-[#939393]">Scheduled post blueprints with AI caption rewrites</p>
          </div>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1 rounded-xl bg-[#C6FF00] px-3 py-1.5 text-xs font-bold text-black hover:bg-[#DBFF5C] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Schedule Post
          </button>
        </div>

        <div className="mt-3 flex gap-1.5">
          {(['All', 'Instagram', 'Facebook'] as const).map((pf) => (
            <SelectablePill key={pf} label={pf} selected={platformFilter === pf} onClick={() => setPlatformFilter(pf)} />
          ))}
        </div>
      </LukuluGlassCard>

      <div className="space-y-2.5">
        {filtered.map((post) => {
          const isIg = post.platform.toLowerCase().includes('instagram');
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
                    <Circle className="h-5 w-5 text-[#6B655E] hover:text-[#C6FF00]" />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`font-display text-sm font-bold ${post.completed ? 'text-[#939393] line-through' : 'text-[#F4F4F4]'}`}>
                      {post.topic}
                    </span>
                    <StatusPill text={post.platform} tone={isIg ? 'pink' : 'blue'} />
                    <StatusPill text={post.format} tone="muted" />
                    <span className="text-[10px] text-[#939393]">{post.publishDate}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap rounded-xl border border-[#252525] bg-[#0D0D0D] p-2.5 text-xs leading-relaxed text-[#F4F4F4]">
                    {post.copyBlueprint}
                  </p>
                  {post.variablesSource && (
                    <div className="mt-1.5 text-[10px] text-[#D4AF37]">Vars: {post.variablesSource}</div>
                  )}

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={rewritingId === post.id}
                      onClick={() => handleRewrite(post)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#C6FF00]/40 bg-[#C6FF00]/15 px-2.5 py-1.5 text-[11px] font-bold text-[#C6FF00] disabled:opacity-50 cursor-pointer"
                    >
                      {rewritingId === post.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                      AI Rewrite
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await copyTextToClipboard(post.copyBlueprint);
                        notify('Caption copied.', 'success');
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#333333] bg-[#1A1A1A] px-2.5 py-1.5 text-[11px] font-semibold text-[#F4F4F4] cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSocialPost(post.id)}
                      className="ml-auto rounded-xl border border-[#252525] bg-[#1A1A1A] p-1.5 text-[#FF6B5A] cursor-pointer"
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

      <ModalDialog open={addOpen} onClose={() => setAddOpen(false)} title="Schedule Social Post">
        <form onSubmit={handleSchedule} className="space-y-3">
          <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic *" className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]" required />
          <div className="grid grid-cols-3 gap-2">
            <select value={platform} onChange={(e) => setPlatform(e.target.value)} className="rounded-xl border border-[#252525] bg-[#0D0D0D] px-2 py-2 text-xs text-[#F4F4F4]">
              <option>Instagram</option>
              <option>Facebook</option>
            </select>
            <select value={format} onChange={(e) => setFormat(e.target.value)} className="rounded-xl border border-[#252525] bg-[#0D0D0D] px-2 py-2 text-xs text-[#F4F4F4]">
              <option>Reel</option>
              <option>Carousel</option>
              <option>Post</option>
              <option>Video</option>
            </select>
            <input type="date" value={publishDate} onChange={(e) => setPublishDate(e.target.value)} className="rounded-xl border border-[#252525] bg-[#0D0D0D] px-2 py-2 text-xs text-[#F4F4F4]" />
          </div>
          <textarea value={copyBlueprint} onChange={(e) => setCopyBlueprint(e.target.value)} rows={4} placeholder="Caption blueprint..." className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]" />
          <input value={variablesSource} onChange={(e) => setVariablesSource(e.target.value)} placeholder="Variables / links source" className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]" />
          <button type="submit" className="w-full rounded-xl bg-[#C6FF00] py-2 text-xs font-bold text-black cursor-pointer">Schedule Post</button>
        </form>
      </ModalDialog>
    </div>
  );
};
