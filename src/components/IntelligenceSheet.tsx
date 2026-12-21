import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Copy,
  ExternalLink,
  ImagePlus,
  Loader2,
  Network,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  APP_ROUTES,
  DECISION_BATCHES,
  DecisionAuditEntity,
  DecisionBatchType,
  IntelligenceMode,
  MatchScope,
  RESEARCH_PRESETS,
  ResearchCitation,
  SmartMatchCandidate,
} from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import { computeHybridScore } from '../utils/semanticVector';
import { copyTextToClipboard, openExternalUrl } from '../utils/browserActions';
import { LukuluGlassCard, SelectablePill, StatusPill } from './LukuluUI';

export const IntelligenceSheet: React.FC = () => {
  const {
    intelligenceOpen,
    setIntelligenceOpen,
    route,
    setRoute,
    tracks,
    tasks,
    invites,
    brandDeals,
    radioPitches,
    researchReports,
    decisionAudits,
    saveResearchReport,
    deleteResearchReport,
    saveDecisionAudits,
    markDecisionAuditApplied,
    addTask,
    updateInviteStatus,
    toggleTaskStatus,
    setCatalogHighlightTrackId,
    notify,
  } = useLukulu();

  const [mode, setMode] = useState<IntelligenceMode>('MATCH');

  // Smart Match state
  const [matchQuery, setMatchQuery] = useState('');
  const [matchScope, setMatchScope] = useState<MatchScope>('ALL');
  const [matchResults, setMatchResults] = useState<SmartMatchCandidate[]>([]);
  const [matchRunning, setMatchRunning] = useState(false);
  const [matchNote, setMatchNote] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string | null>(null);

  // Deep Research state
  const [researchCategory, setResearchCategory] = useState(RESEARCH_PRESETS[0].category);
  const [researchPrompt, setResearchPrompt] = useState(RESEARCH_PRESETS[0].prompt);
  const [researchRunning, setResearchRunning] = useState(false);
  const [researchError, setResearchError] = useState('');
  const [activeReportId, setActiveReportId] = useState<string | null>(null);

  // Score & Decide state
  const [selectedBatch, setSelectedBatch] = useState<DecisionBatchType>('RELEASE_READINESS');
  const [decideRunning, setDecideRunning] = useState(false);
  const [decideError, setDecideError] = useState('');

  const contextHint = useMemo(() => APP_ROUTES.find((r) => r.id === route)?.contextHint ?? 'Overview', [route]);

  useEffect(() => {
    if (!intelligenceOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIntelligenceOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [intelligenceOpen, setIntelligenceOpen]);

  if (!intelligenceOpen) return null;

  const activeReport = researchReports.find((r) => r.id === activeReportId) ?? researchReports[0] ?? null;
  const visibleAudits = decisionAudits.filter((a) => a.batchType === selectedBatch).slice(0, 15);

  const handleAttachImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setImagePreview(dataUrl);
      const comma = dataUrl.indexOf(',');
      if (comma >= 0) {
        setImageBase64(dataUrl.slice(comma + 1));
        setImageMime(file.type || 'image/jpeg');
      }
    };
    reader.readAsDataURL(file);
  };

  const runSmartMatch = async () => {
    const q = matchQuery.trim();
    if (!q && !imageBase64) {
      notify('Enter a search query or attach cover art.', 'error');
      return;
    }
    setMatchRunning(true);
    setMatchNote('');
    try {
      const pool: Array<{
        key: string;
        entityType: SmartMatchCandidate['entityType'];
        entityId: string;
        title: string;
        subtitle: string;
        doc: string;
        badges: string[];
      }> = [];

      if (matchScope === 'ALL' || matchScope === 'TRACKS') {
        for (const t of tracks.slice(0, 500)) {
          pool.push({
            key: `trk:${t.id}`,
            entityType: 'track',
            entityId: t.id,
            title: t.title,
            subtitle: `${t.artist || 'Unknown'} • ${t.genre || 'Unclassified'} • ${t.stage}`,
            doc: `${t.title} ${t.artist} ${t.genre} ${t.stage} ${t.isrc} ${t.upc} ${t.notes}`,
            badges: [t.stage, t.isrc ? 'ISRC' : 'No ISRC'],
          });
        }
      }
      if (matchScope === 'ALL' || matchScope === 'DEALS') {
        for (const d of brandDeals) {
          pool.push({
            key: `deal:${d.id}`,
            entityType: 'deal',
            entityId: d.id,
            title: `${d.brand} — ${d.status}`,
            subtitle: d.description,
            doc: `${d.brand} ${d.description} ${d.status} ${d.actionNote} brand sync expand`,
            badges: [d.atRisk ? 'At Risk' : 'Active', 'Deal'],
          });
        }
        for (const rp of radioPitches) {
          pool.push({
            key: `rp:${rp.id}`,
            entityType: 'radio',
            entityId: rp.id,
            title: `${rp.track} → ${rp.outlet}`,
            subtitle: `${rp.status} • ${rp.recipientEmail}`,
            doc: `${rp.track} ${rp.outlet} ${rp.recipientEmail} ${rp.notes} radio plug`,
            badges: [rp.status, 'Radio'],
          });
        }
      }
      if (matchScope === 'ALL' || matchScope === 'CRM_TASKS') {
        for (const inv of invites) {
          pool.push({
            key: `inv:${inv.id}`,
            entityType: 'invite',
            entityId: inv.id,
            title: `${inv.name} (${inv.platform})`,
            subtitle: `${inv.status} • ${inv.source}`,
            doc: `${inv.name} ${inv.platform} ${inv.source} ${inv.notes} ${inv.status} invite crm dj fan`,
            badges: [inv.status, 'Invite'],
          });
        }
        for (const tk of tasks.filter((x) => x.status !== 'Done').slice(0, 250)) {
          pool.push({
            key: `tsk:${tk.id}`,
            entityType: 'task',
            entityId: tk.id,
            title: tk.title,
            subtitle: `${tk.organization || tk.source} • Due ${tk.date || 'TBD'}`,
            doc: `${tk.title} ${tk.organization} ${tk.source} ${tk.notes} task`,
            badges: [tk.organization || 'Open', 'Task'],
          });
        }
      }

      const scored = pool
        .map((item) => ({
          ...item,
          score: q ? computeHybridScore(q, item.doc) : 40,
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 12);

      let finalResults: SmartMatchCandidate[] = scored.map((s) => ({
        key: s.key,
        entityType: s.entityType,
        entityId: s.entityId,
        title: s.title,
        subtitle: s.subtitle,
        similarityPct: s.score,
        reason: `Local semantic vector match (${s.score}%) across ${s.entityType}.`,
        badges: s.badges,
      }));

      // Optional server-side Gemini rerank if configured
      try {
        const res = await fetch('/api/ai/smart-match-rerank', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: q,
            imageBase64,
            imageMimeType: imageMime,
            candidates: scored.map((s) => ({
              id: s.key,
              entityType: s.entityType,
              title: s.title,
              subtitle: s.subtitle,
              score: s.score,
            })),
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            results?: Array<{ id: string; reason: string; score: number }>;
          };
          if (Array.isArray(data.results) && data.results.length > 0) {
            const byKey = new Map(finalResults.map((r) => [r.key, r]));
            const reranked: SmartMatchCandidate[] = [];
            for (const rr of data.results) {
              const base = byKey.get(rr.id);
              if (base) {
                reranked.push({
                  ...base,
                  similarityPct: Math.min(100, Math.max(0, rr.score)),
                  reason: rr.reason,
                });
              }
            }
            if (reranked.length > 0) {
              finalResults = reranked;
              setMatchNote('Reranked with Gemini.');
            }
          }
        } else {
          setMatchNote('Ranked with local 96-dim semantic vector engine.');
        }
      } catch {
        setMatchNote('Ranked with local 96-dim semantic vector engine.');
      }

      setMatchResults(finalResults);
    } finally {
      setMatchRunning(false);
    }
  };

  const jumpToCandidate = (c: SmartMatchCandidate) => {
    setIntelligenceOpen(false);
    if (c.entityType === 'track') {
      setCatalogHighlightTrackId(c.entityId);
      setRoute('Catalog');
    } else if (c.entityType === 'deal') setRoute('RoyaltiesDeals');
    else if (c.entityType === 'radio') setRoute('RadioPlug');
    else if (c.entityType === 'invite') setRoute('InviteFollowUp');
    else setRoute('Calendar');
  };

  const runDeepResearch = async () => {
    if (!researchPrompt.trim()) return;
    setResearchRunning(true);
    setResearchError('');
    try {
      const res = await fetch('/api/ai/deep-research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: researchCategory, prompt: researchPrompt.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Research request failed.');
      }
      const citations: ResearchCitation[] = Array.isArray(data.citations)
        ? data.citations.map((c: { title: string; url: string }) => {
            let domain = '';
            try {
              domain = new URL(c.url).hostname;
            } catch {
              domain = '';
            }
            return { title: c.title || domain, uri: c.url, domain };
          })
        : [];
      const report = {
        id: `res-${Date.now()}`,
        topic: researchPrompt.trim().slice(0, 80),
        category: researchCategory,
        status: 'Completed',
        summaryMarkdown: String(data.markdown || ''),
        citationsJson: JSON.stringify(citations),
        queriesJson: JSON.stringify([researchPrompt.trim()]),
        createdAtEpochMs: Date.now(),
      };
      await saveResearchReport(report);
      setActiveReportId(report.id);
      notify('Deep research report saved.', 'success');
    } catch (err) {
      setResearchError(err instanceof Error ? err.message : 'Unable to run research.');
    } finally {
      setResearchRunning(false);
    }
  };

  const runDecisionBatch = async (batch: DecisionBatchType) => {
    setSelectedBatch(batch);
    setDecideRunning(true);
    setDecideError('');
    try {
      // Build real deterministic baseline audits first
      let localAudits: DecisionAuditEntity[] = [];
      let aiItems: Array<{ id: string; title: string; detail: string }> = [];

      if (batch === 'RELEASE_READINESS') {
        const subset = tracks.slice(0, 8);
        localAudits = subset.map((t) => {
          let score = 20;
          const gaps: string[] = [];
          if (t.isrc.trim()) score += 30;
          else gaps.push('missing ISRC');
          if (t.upc.trim()) score += 20;
          else gaps.push('missing UPC');
          if (t.stage === 'Released' || t.stage === 'Ready') score += 20;
          else gaps.push(`stage=${t.stage}`);
          if (t.registrationsJson && t.registrationsJson !== '{}') score += 10;
          else gaps.push('no PRO evidence');
          const verdict = score >= 75 ? 'PASS' : score >= 45 ? 'REVIEW' : 'BLOCKED';
          return {
            id: `aud-${Date.now()}-${t.id}`,
            batchType: batch,
            targetId: t.id,
            targetTitle: t.title,
            score,
            verdict,
            rationale: gaps.length === 0 ? 'Release metadata & PRO readiness look solid.' : `Gaps: ${gaps.join(', ')}.`,
            recommendedAction: gaps.length === 0 ? 'Mark Approved' : 'Create Metadata Task',
            applied: false,
            createdAtEpochMs: Date.now(),
          };
        });
        aiItems = subset.map((t) => ({
          id: t.id,
          title: t.title,
          detail: `Artist=${t.artist}, ISRC=${t.isrc || 'NONE'}, UPC=${t.upc || 'NONE'}, Stage=${t.stage}, PRO=${t.registrationsJson}`,
        }));
      } else if (batch === 'INVITE_CRM') {
        const subset = invites.slice(0, 8);
        const now = Date.now();
        localAudits = subset.map((inv) => {
          const daysAgo = Math.max(0, Math.floor((now - new Date(inv.dateInvited || now).getTime()) / 86400000));
          let score = inv.status === 'Accepted' ? 92 : inv.status === 'Declined' ? 20 : inv.status === 'Followed Up' ? 68 : 48;
          if (inv.status === 'Invited' && daysAgo >= 4) score = 38;
          const verdict = score >= 75 ? 'PASS' : score >= 45 ? 'REVIEW' : 'BLOCKED';
          return {
            id: `aud-${Date.now()}-${inv.id}`,
            batchType: batch,
            targetId: inv.id,
            targetTitle: `${inv.name} (${inv.platform})`,
            score,
            verdict,
            rationale: `Status: ${inv.status} • Invited ${daysAgo}d ago • Source: ${inv.source}`,
            recommendedAction: inv.status === 'Invited' ? 'Mark Followed Up' : 'No action needed',
            applied: false,
            createdAtEpochMs: Date.now(),
          };
        });
        aiItems = subset.map((inv) => ({
          id: inv.id,
          title: inv.name,
          detail: `Platform=${inv.platform}, Status=${inv.status}, Date=${inv.dateInvited}, Source=${inv.source}`,
        }));
      } else {
        const subset = tasks.filter((t) => t.status !== 'Done').slice(0, 8);
        localAudits = subset.map((tk) => {
          const urgent = /hollard|expired|royalt|urgent|isrc/i.test(`${tk.title} ${tk.notes}`);
          const score = urgent ? 35 : tk.organization ? 62 : 76;
          const verdict = score >= 75 ? 'PASS' : score >= 45 ? 'REVIEW' : 'BLOCKED';
          return {
            id: `aud-${Date.now()}-${tk.id}`,
            batchType: batch,
            targetId: tk.id,
            targetTitle: tk.title,
            score,
            verdict,
            rationale: urgent ? 'High revenue/brand deadline risk detected.' : `Queue owner: ${tk.owner} • Org: ${tk.organization || 'General'}`,
            recommendedAction: urgent ? 'Complete Task Now' : 'Keep in Sprint',
            applied: false,
            createdAtEpochMs: Date.now(),
          };
        });
        aiItems = subset.map((tk) => ({
          id: tk.id,
          title: tk.title,
          detail: `Org=${tk.organization}, Date=${tk.date}, Notes=${tk.notes}`,
        }));
      }

      // Attempt server Gemini audit refinement
      try {
        const res = await fetch('/api/ai/score-decide', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ batchType: batch, items: aiItems }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            audits?: Array<{
              targetId: string;
              title: string;
              score: number;
              verdict: string;
              rationale: string;
              actionLabel: string;
            }>;
          };
          if (Array.isArray(data.audits) && data.audits.length > 0) {
            localAudits = data.audits.map((a) => ({
              id: `aud-${Date.now()}-${a.targetId}`,
              batchType: batch,
              targetId: a.targetId,
              targetTitle: a.title,
              score: Math.min(100, Math.max(0, a.score)),
              verdict: a.verdict,
              rationale: a.rationale,
              recommendedAction: a.actionLabel,
              applied: false,
              createdAtEpochMs: Date.now(),
            }));
          }
        }
      } catch {
        // Keep local deterministic audit scores
      }

      await saveDecisionAudits(localAudits);
      notify(`Scored ${localAudits.length} items.`, 'success');
    } catch (err) {
      setDecideError(err instanceof Error ? err.message : 'Scoring failed.');
    } finally {
      setDecideRunning(false);
    }
  };

  const applyAuditAction = async (audit: DecisionAuditEntity) => {
    if (audit.batchType === 'RELEASE_READINESS') {
      await addTask({
        title: `Audit Action: ${audit.targetTitle}`,
        date: new Date().toISOString().slice(0, 10),
        status: 'Open',
        owner: 'DJ Nastor',
        source: 'intelligence-audit',
        notes: audit.rationale,
        trackId: audit.targetId,
        organization: 'Metadata',
        generated: true,
      });
    } else if (audit.batchType === 'INVITE_CRM') {
      await updateInviteStatus(audit.targetId, 'Followed Up');
    } else {
      const target = tasks.find((t) => t.id === audit.targetId);
      if (target) await toggleTaskStatus(target);
    }
    await markDecisionAuditApplied(audit.id);
    notify(`Applied: ${audit.recommendedAction}`, 'success');
  };

  const quickQueries = [
    'Uplifting AfroTech track for FNB or SPAR brief',
    'Hollard 84 MP3 expired delivery & urgent tasks',
    'Traxsource / Beatport Afro House DJ contacts',
    'Digital Retro tracks missing ISRC or splits',
  ];

  const activeCitations: ResearchCitation[] = (() => {
    try {
      return activeReport ? JSON.parse(activeReport.citationsJson || '[]') : [];
    } catch {
      return [];
    }
  })();

  return (
    <div
      className="lukulu-modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => setIntelligenceOpen(false)}
    >
      <div
        className="lukulu-popover lukulu-modal-panel flex h-[92vh] w-full max-w-3xl flex-col rounded-t-[24px] text-[#f4eae0] sm:rounded-[24px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#c87a32]/25 px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold text-white">Intelligence Suite</h2>
              <StatusPill text={contextHint} tone="lime" />
            </div>
            <p className="text-[10px] text-[#cbb8a4]">Smart Match · Deep Research · Score &amp; Decide</p>
          </div>
          <button
            type="button"
            onClick={() => setIntelligenceOpen(false)}
            className="lukulu-btn-secondary rounded-xl border border-[#3a2a20] p-2 text-[#cbb8a4] hover:text-white cursor-pointer"
            aria-label="Close Intelligence Suite"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-3 gap-2 border-b border-[#2e221b] px-5 py-3">
          {(
            [
              { id: 'MATCH' as const, label: 'Smart Match', icon: Network },
              { id: 'RESEARCH' as const, label: 'Deep Research', icon: Sparkles },
              { id: 'DECIDE' as const, label: 'Score & Decide', icon: ClipboardList },
            ]
          ).map((m) => {
            const Icon = m.icon;
            const selected = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`flex items-center justify-center gap-1.5 rounded-[12px] border py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  selected
                    ? 'border-[#e8863c] bg-[#e8863c] text-black font-bold'
                    : 'border-[#463327] bg-[#211813] text-[#f4eae0] hover:border-[#e8863c]/50'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate">{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {mode === 'MATCH' && (
            <>
              <LukuluGlassCard hero>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#e8863c]">
                  Semantic & Multimodal Search
                </div>
                <p className="mt-1 text-[11px] text-[#cbb8a4]">
                  Match across {tracks.length} tracks, brand sync briefs, contacts, and open tasks.
                </p>
                <div className="mt-3 flex gap-2">
                  <input
                    value={matchQuery}
                    onChange={(e) => setMatchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && runSmartMatch()}
                    placeholder="Mood, sync brief, PRO, or artist..."
                    className="flex-1 rounded-[12px] border border-[#2e221b] bg-[#120d0a] px-3 py-2.5 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
                  />
                  <label className="flex cursor-pointer items-center justify-center rounded-[12px] border border-[#463327] bg-[#211813] px-3 text-[#f4eae0] hover:border-[#e8863c]">
                    <ImagePlus className="h-4 w-4" />
                    <input type="file" accept="image/*" className="hidden" onChange={handleAttachImage} />
                  </label>
                </div>

                {imagePreview && (
                  <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#2e221b] bg-[#18120e] p-2">
                    <img src={imagePreview} alt="Cover art" className="h-10 w-10 rounded-lg object-cover" />
                    <span className="flex-1 text-[11px] text-[#cbb8a4]">Cover artwork attached for visual rerank</span>
                    <button
                      type="button"
                      onClick={() => {
                        setImagePreview(null);
                        setImageBase64(null);
                        setImageMime(null);
                      }}
                      className="text-[#cbb8a4] hover:text-white cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(['ALL', 'TRACKS', 'DEALS', 'CRM_TASKS'] as MatchScope[]).map((s) => (
                    <SelectablePill
                      key={s}
                      label={s === 'ALL' ? 'All HQ' : s === 'TRACKS' ? 'Tracks' : s === 'DEALS' ? 'Sync & Deals' : 'CRM & Tasks'}
                      selected={matchScope === s}
                      onClick={() => setMatchScope(s)}
                    />
                  ))}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {quickQueries.map((qq) => (
                    <button
                      key={qq}
                      type="button"
                      onClick={() => setMatchQuery(qq)}
                      className="rounded-lg border border-[#2e221b] bg-[#211813] px-2.5 py-1 text-[10px] text-[#cbb8a4] hover:border-[#e8863c]/50 hover:text-[#f4eae0] cursor-pointer"
                    >
                      {qq}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={runSmartMatch}
                  disabled={matchRunning}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-[12px] bg-[#e8863c] py-2.5 text-xs font-bold text-black hover:bg-[#f09a56] disabled:opacity-50 cursor-pointer"
                >
                  {matchRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Network className="h-4 w-4" />}
                  {matchRunning ? 'Matching...' : 'Run Smart Match'}
                </button>
              </LukuluGlassCard>

              {matchNote && <div className="text-[11px] text-[#cbb8a4]">{matchNote}</div>}

              <div className="space-y-2">
                {matchResults.map((c) => (
                  <div
                    key={c.key}
                    className="rounded-[16px] border border-[#2e221b] bg-[#18120e] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-xs font-bold text-[#f4eae0]">{c.title}</span>
                          <StatusPill text={`${c.similarityPct}%`} tone={c.similarityPct >= 65 ? 'lime' : 'gold'} />
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#cbb8a4]">{c.subtitle}</div>
                        <div className="mt-1 text-[10px] text-[#b38b42]">{c.reason}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => jumpToCandidate(c)}
                        className="shrink-0 rounded-xl border border-[#463327] bg-[#211813] p-2 text-[#e8863c] hover:border-[#e8863c] cursor-pointer"
                        title="Jump to item"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {mode === 'RESEARCH' && (
            <>
              <LukuluGlassCard hero>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#e8863c]">
                  Autonomous Web Research
                </div>
                <p className="mt-1 text-[11px] text-[#cbb8a4]">
                  Google Search grounded briefs for SA PRO rules, radio/playlist curators, and Expand brand sponsors.
                </p>
                <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
                  {RESEARCH_PRESETS.map((p) => (
                    <SelectablePill
                      key={p.id}
                      label={p.title}
                      selected={researchCategory === p.category}
                      onClick={() => {
                        setResearchCategory(p.category);
                        setResearchPrompt(p.prompt);
                      }}
                    />
                  ))}
                </div>
                <textarea
                  value={researchPrompt}
                  onChange={(e) => setResearchPrompt(e.target.value)}
                  rows={3}
                  className="mt-3 w-full rounded-[12px] border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
                />
                {researchError && (
                  <div className="mt-2 rounded-xl border border-[#FF6B5A]/40 bg-[#FF6B5A]/10 px-3 py-2 text-[11px] text-[#FF6B5A]">
                    {researchError}
                  </div>
                )}
                <button
                  type="button"
                  onClick={runDeepResearch}
                  disabled={researchRunning}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-[12px] bg-[#e8863c] py-2.5 text-xs font-bold text-black hover:bg-[#f09a56] disabled:opacity-50 cursor-pointer"
                >
                  {researchRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {researchRunning ? 'Researching Live Web...' : 'START DEEP RESEARCH'}
                </button>
              </LukuluGlassCard>

              {activeReport && (
                <LukuluGlassCard>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <StatusPill text={activeReport.category} tone="gold" />
                      <h3 className="mt-1.5 font-display text-sm font-bold text-[#f4eae0]">{activeReport.topic}</h3>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={async () => {
                          await copyTextToClipboard(activeReport.summaryMarkdown);
                          notify('Report copied to clipboard.', 'success');
                        }}
                        className="rounded-lg border border-[#2e221b] bg-[#211813] p-2 text-[#cbb8a4] hover:text-white cursor-pointer"
                        title="Copy report"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          addTask({
                            title: `Follow up: ${activeReport.topic.slice(0, 60)}`,
                            date: new Date().toISOString().slice(0, 10),
                            status: 'Open',
                            owner: 'DJ Nastor',
                            source: 'deep-research',
                            notes: activeReport.category,
                            trackId: '',
                            organization: activeReport.category === 'PRO Rules' ? 'SAMRO Work' : '',
                            generated: true,
                          })
                        }
                        className="rounded-lg border border-[#2e221b] bg-[#211813] p-2 text-[#e8863c] hover:border-[#e8863c] cursor-pointer"
                        title="Create follow-up task"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteResearchReport(activeReport.id)}
                        className="rounded-lg border border-[#2e221b] bg-[#211813] p-2 text-[#FF6B5A] hover:border-[#FF6B5A] cursor-pointer"
                        title="Delete report"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 whitespace-pre-wrap rounded-xl border border-[#2e221b] bg-[#120d0a] p-3 text-xs leading-relaxed text-[#f4eae0]">
                    {activeReport.summaryMarkdown}
                  </div>
                  {activeCitations.length > 0 && (
                    <div className="mt-3 space-y-1.5">
                      <div className="text-[10px] font-bold uppercase text-[#cbb8a4]">Citations</div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeCitations.map((cit, idx) => (
                          <button
                            key={`${cit.uri}-${idx}`}
                            type="button"
                            onClick={() => openExternalUrl(cit.uri)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#211813] px-2 py-1 text-[10px] text-[#e8863c] hover:border-[#e8863c] cursor-pointer"
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span className="max-w-[180px] truncate">{cit.title || cit.domain}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </LukuluGlassCard>
              )}

              {researchReports.length > 1 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase text-[#cbb8a4]">Saved Reports ({researchReports.length})</div>
                  {researchReports.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setActiveReportId(r.id)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs cursor-pointer ${
                        activeReport?.id === r.id
                          ? 'border-[#e8863c] bg-[#e8863c]/10 text-[#e8863c]'
                          : 'border-[#2e221b] bg-[#18120e] text-[#f4eae0]'
                      }`}
                    >
                      <span className="truncate">{r.topic}</span>
                      <StatusPill text={r.category} tone="muted" />
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {mode === 'DECIDE' && (
            <>
              <LukuluGlassCard hero>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#e8863c]">
                  Calibrated Sort, Score & Decide
                </div>
                <p className="mt-1 text-[11px] text-[#cbb8a4]">
                  Run 0–100 audits across PRO readiness, Invite CRM follow-ups, and open backlog blockers.
                </p>
                <div className="mt-3 space-y-2">
                  {DECISION_BATCHES.map((b) => {
                    const selected = b.id === selectedBatch;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => runDecisionBatch(b.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-[12px] border p-3 text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#e8863c] bg-[#211813]'
                            : 'border-[#2e221b] bg-transparent hover:border-[#463327]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className={`text-xs font-bold ${selected ? 'text-[#e8863c]' : 'text-[#f4eae0]'}`}>
                            {b.title}
                          </div>
                          <div className="text-[10px] text-[#cbb8a4]">{b.subtitle}</div>
                        </div>
                        <StatusPill text={selected ? 'SELECTED' : 'RUN'} tone={selected ? 'solidLime' : 'lime'} />
                      </button>
                    );
                  })}
                </div>
                {decideError && (
                  <div className="mt-2 rounded-xl border border-[#FF6B5A]/40 bg-[#FF6B5A]/10 px-3 py-2 text-[11px] text-[#FF6B5A]">
                    {decideError}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => runDecisionBatch(selectedBatch)}
                  disabled={decideRunning}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-[12px] bg-[#e8863c] py-2.5 text-xs font-bold text-black hover:bg-[#f09a56] disabled:opacity-50 cursor-pointer"
                >
                  {decideRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardList className="h-4 w-4" />}
                  {decideRunning ? 'Evaluating Batch...' : 'Score Selected Batch'}
                </button>
              </LukuluGlassCard>

              <div className="space-y-2">
                {visibleAudits.map((a) => (
                  <div key={a.id} className="rounded-[16px] border border-[#2e221b] bg-[#18120e] p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-xs font-bold text-[#f4eae0]">{a.targetTitle}</span>
                          <StatusPill
                            text={`${a.verdict} • ${a.score}`}
                            tone={a.verdict === 'PASS' ? 'green' : a.verdict === 'REVIEW' ? 'gold' : 'coral'}
                          />
                        </div>
                        <p className="mt-1 text-[11px] text-[#cbb8a4]">{a.rationale}</p>
                      </div>
                      <button
                        type="button"
                        disabled={a.applied}
                        onClick={() => applyAuditAction(a)}
                        className={`shrink-0 inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[10px] font-bold cursor-pointer ${
                          a.applied
                            ? 'border-[#4ADE80]/40 bg-[#4ADE80]/15 text-[#4ADE80]'
                            : 'border-[#e8863c]/40 bg-[#e8863c]/15 text-[#e8863c] hover:bg-[#e8863c] hover:text-black'
                        }`}
                      >
                        {a.applied && <CheckCircle2 className="h-3 w-3" />}
                        {a.applied ? 'Applied' : a.recommendedAction}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
