import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useLukulu } from '../context/LukuluContext';
import { LukuluGlassCard, ModalDialog, StatusPill } from '../components/LukuluUI';

export const ApprovalsReportsScreen: React.FC = () => {
  const {
    tracks,
    tasks,
    approvals,
    brandDeals,
    radioPitches,
    addApproval,
    updateApprovalStatus,
    deleteApproval,
    notify,
  } = useLukulu();

  const [brief, setBrief] = useState('');
  const [briefLoading, setBriefLoading] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [area, setArea] = useState('Rights');
  const [owner, setOwner] = useState('DJ Nastor');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));

  const health = useMemo(() => {
    const total = Math.max(1, tracks.length);
    const released = tracks.filter((t) => t.stage.toLowerCase() === 'released').length;
    const ready = tracks.filter((t) => t.stage.toLowerCase() === 'ready').length;
    const withIsrc = tracks.filter((t) => t.isrc.trim()).length;
    const withUpc = tracks.filter((t) => t.upc.trim()).length;
    const openTasks = tasks.filter((t) => t.status !== 'Done').length;
    const missingMeta = tracks.filter((t) => !t.isrc.trim() || !t.upc.trim()).length;
    return {
      totalTracks: tracks.length,
      released,
      ready,
      withIsrcPct: Math.round((withIsrc / total) * 100),
      withUpcPct: Math.round((withUpc / total) * 100),
      releasedPct: Math.round((released / total) * 100),
      openTasks,
      missingMeta,
    };
  }, [tracks, tasks]);

  const generateBrief = async () => {
    setBriefLoading(true);
    try {
      const res = await fetch('/api/ai/ops-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          totalTracks: health.totalTracks,
          releasedTracks: health.released,
          missingMetaCount: health.missingMeta,
          openTasksCount: health.openTasks,
          pendingApprovals: approvals.filter((a) => a.status === 'Pending').length,
          pendingDeals: brandDeals.filter((d) => d.status !== 'Delivered').length,
          openPitches: radioPitches.filter((p) => p.status !== 'Sent' && p.status !== 'Replied').length,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate brief.');
      setBrief(String(data.text || ''));
    } catch (err) {
      setBrief(
        `Lukulu HQ Ops Brief\n• Catalog: ${health.totalTracks} tracks (${health.released} released, ${health.missingMeta} missing ISRC/UPC)\n• Queue: ${health.openTasks} open tasks\n• Top 3 Priorities:\n  1. Re-upload Hollard 84 MP3s to permanent 10 - Expand Drive folder.\n  2. Master Find A Way, Ngyamthanda & Amandla for Symphonic upload.\n  3. Bundle Content Connect royalty statements toward R1,000 payout threshold.`
      );
      notify(err instanceof Error ? `${err.message} Showing local summary.` : 'Showing local summary.', 'info');
    } finally {
      setBriefLoading(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addApproval({
      title: title.trim(),
      area,
      owner: owner.trim() || 'DJ Nastor',
      dueDate,
      status: 'Pending',
    });
    setTitle('');
    setAddOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* AI Ops Brief */}
      <LukuluGlassCard hero>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-lg font-bold text-[#F4F4F4]">AI OPS BRIEF</h1>
            <p className="text-[10px] text-[#939393]">Executive snapshot across catalog, tasks, deals & radio</p>
          </div>
          <button
            type="button"
            disabled={briefLoading}
            onClick={generateBrief}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C6FF00] px-3.5 py-2 text-xs font-bold text-black hover:bg-[#DBFF5C] disabled:opacity-50 cursor-pointer"
          >
            {briefLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Generate Brief
          </button>
        </div>
        {brief && (
          <div className="mt-3 whitespace-pre-wrap rounded-xl border border-[#252525] bg-[#0D0D0D] p-3 text-xs leading-relaxed text-[#F4F4F4]">
            {brief}
          </div>
        )}
      </LukuluGlassCard>

      {/* Catalog Health */}
      <LukuluGlassCard>
        <h2 className="font-display text-base font-bold text-[#F4F4F4]">CATALOG HEALTH & PIPELINE</h2>
        <div className="mt-3 space-y-3">
          {[
            { label: `Released (${health.released}/${health.totalTracks})`, pct: health.releasedPct, color: 'bg-[#4ADE80]' },
            { label: 'ISRC Coverage', pct: health.withIsrcPct, color: 'bg-[#C6FF00]' },
            { label: 'UPC Coverage', pct: health.withUpcPct, color: 'bg-[#D4AF37]' },
          ].map((m) => (
            <div key={m.label}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-[#939393]">{m.label}</span>
                <span className="font-bold text-[#F4F4F4]">{m.pct}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#252525]">
                <div style={{ width: `${m.pct}%` }} className={`h-full rounded-full ${m.color}`} />
              </div>
            </div>
          ))}
        </div>
      </LukuluGlassCard>

      {/* Approvals & Sign-off Gates */}
      <LukuluGlassCard>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#F4F4F4]">
              APPROVALS & SIGN-OFF GATES ({approvals.length})
            </h2>
            <p className="text-[10px] text-[#939393]">Approve, reject, or reset pending release & rights gates</p>
          </div>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1 rounded-xl border border-[#C6FF00]/40 bg-[#C6FF00]/15 px-3 py-1.5 text-xs font-bold text-[#C6FF00] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add Gate
          </button>
        </div>

        <div className="mt-3 space-y-2.5">
          {approvals.map((a) => {
            const tone = a.status === 'Approved' ? 'green' : a.status === 'Rejected' ? 'coral' : 'gold';
            return (
              <div key={a.id} className="rounded-xl border border-[#252525] bg-[#1A1A1A] p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#F4F4F4]">{a.title}</div>
                    <div className="mt-0.5 text-[10px] text-[#939393]">
                      {a.area} • Owner: {a.owner} • Due: {a.dueDate}
                    </div>
                  </div>
                  <StatusPill text={a.status} tone={tone} />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateApprovalStatus(a.id, 'Approved')}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#4ADE80]/40 bg-[#4ADE80]/15 px-2.5 py-1 text-[10px] font-bold text-[#4ADE80] cursor-pointer"
                  >
                    <CheckCircle2 className="h-3 w-3" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => updateApprovalStatus(a.id, 'Rejected')}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#FF6B5A]/40 bg-[#FF6B5A]/15 px-2.5 py-1 text-[10px] font-bold text-[#FF6B5A] cursor-pointer"
                  >
                    <XCircle className="h-3 w-3" /> Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => updateApprovalStatus(a.id, 'Pending')}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#333333] bg-[#141414] px-2.5 py-1 text-[10px] font-semibold text-[#939393] cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" /> Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteApproval(a.id)}
                    className="ml-auto rounded-lg border border-[#252525] bg-[#141414] p-1 text-[#FF6B5A] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </LukuluGlassCard>

      <ModalDialog open={addOpen} onClose={() => setAddOpen(false)} title="Add Sign-Off Gate">
        <form onSubmit={handleAdd} className="space-y-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Gate title *" className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]" required />
          <div className="grid grid-cols-2 gap-2">
            <select value={area} onChange={(e) => setArea(e.target.value)} className="rounded-xl border border-[#252525] bg-[#0D0D0D] px-2 py-2 text-xs text-[#F4F4F4]">
              <option>Rights</option>
              <option>Release</option>
              <option>Brand Deal</option>
              <option>Royalties</option>
            </select>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="rounded-xl border border-[#252525] bg-[#0D0D0D] px-2 py-2 text-xs text-[#F4F4F4]" />
          </div>
          <input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="Owner" className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]" />
          <button type="submit" className="w-full rounded-xl bg-[#C6FF00] py-2 text-xs font-bold text-black cursor-pointer">Save Gate</button>
        </form>
      </ModalDialog>
    </div>
  );
};
