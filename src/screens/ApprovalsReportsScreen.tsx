import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useLukulu } from '../context/LukuluContext';
import { useOperations } from '../context/OperationsContext';
import {
  exportOpsReportCsv,
  generateOpsReport,
  OPS_REPORT_LIST,
  OpsReportKey,
} from '../utils/opsReports';
import { LukuluGlassCard, ModalDialog, StatusPill } from '../components/LukuluUI';

export const ApprovalsReportsScreen: React.FC = () => {
  const {
    tracks,
    tasks,
    approvals,
    brandDeals,
    radioPitches,
    royaltyStatements,
    addApproval,
    updateApprovalStatus,
    deleteApproval,
    notify,
  } = useLukulu();
  const { djCampaigns, playlistOpportunities } = useOperations();

  const [brief, setBrief] = useState('');
  const [briefLoading, setBriefLoading] = useState(false);
  const [activeReportKey, setActiveReportKey] = useState<OpsReportKey>('daily_ops');

  const [addOpen, setAddOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [area, setArea] = useState('Rights');
  const [owner, setOwner] = useState('DJ Nastor');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));

  const activeReport = useMemo(
    () =>
      generateOpsReport(activeReportKey, {
        tracks,
        tasks,
        approvals,
        djCampaigns,
        radioPitches,
        playlistOpportunities,
        royaltyStatements,
      }),
    [activeReportKey, tracks, tasks, approvals, djCampaigns, radioPitches, playlistOpportunities, royaltyStatements]
  );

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
            <h1 className="font-display text-lg font-bold text-[#f4eae0]">AI OPS BRIEF</h1>
            <p className="text-[10px] text-[#cbb8a4]">Executive snapshot across catalog, tasks, deals & radio</p>
          </div>
          <button
            type="button"
            disabled={briefLoading}
            onClick={generateBrief}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#e8863c] px-3.5 py-2 text-xs font-bold text-black hover:bg-[#f09a56] disabled:opacity-50 cursor-pointer"
          >
            {briefLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Generate Brief
          </button>
        </div>
        {brief && (
          <div className="mt-3 whitespace-pre-wrap rounded-xl border border-[#2e221b] bg-[#120d0a] p-3 text-xs leading-relaxed text-[#f4eae0]">
            {brief}
          </div>
        )}
      </LukuluGlassCard>

      {/* Catalog Health */}
      <LukuluGlassCard>
        <h2 className="font-display text-base font-bold text-[#f4eae0]">CATALOG HEALTH & PIPELINE</h2>
        <div className="mt-3 space-y-3">
          {[
            { label: `Released (${health.released}/${health.totalTracks})`, pct: health.releasedPct, color: 'bg-[#4ADE80]' },
            { label: 'ISRC Coverage', pct: health.withIsrcPct, color: 'bg-[#e8863c]' },
            { label: 'UPC Coverage', pct: health.withUpcPct, color: 'bg-[#b38b42]' },
          ].map((m) => (
            <div key={m.label}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-[#cbb8a4]">{m.label}</span>
                <span className="font-bold text-[#f4eae0]">{m.pct}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#2e221b]">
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
            <h2 className="font-display text-base font-bold text-[#f4eae0]">
              APPROVALS & SIGN-OFF GATES ({approvals.length})
            </h2>
            <p className="text-[10px] text-[#cbb8a4]">Approve, reject, or reset pending release & rights gates</p>
          </div>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1 rounded-xl border border-[#e8863c]/40 bg-[#e8863c]/15 px-3 py-1.5 text-xs font-bold text-[#e8863c] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add Gate
          </button>
        </div>

        <div className="mt-3 space-y-2.5">
          {approvals.map((a) => {
            const tone = a.status === 'Approved' ? 'green' : a.status === 'Rejected' ? 'coral' : 'gold';
            return (
              <div key={a.id} className="rounded-xl border border-[#2e221b] bg-[#211813] p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#f4eae0]">{a.title}</div>
                    <div className="mt-0.5 text-[10px] text-[#cbb8a4]">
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
                    className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#18120e] px-2.5 py-1 text-[10px] font-semibold text-[#cbb8a4] cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" /> Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteApproval(a.id)}
                    className="ml-auto rounded-lg border border-[#2e221b] bg-[#18120e] p-1 text-[#FF6B5A] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </LukuluGlassCard>

      {/* Operational Reports (8 Real-Data Reports + CSV Export) */}
      <LukuluGlassCard>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#f4eae0]">
              <FileSpreadsheet className="h-4 w-4 text-[#e8863c]" />
              OPERATIONAL REPORTS (8)
            </h2>
            <p className="text-[10px] text-[#cbb8a4]">
              Live reports compiled directly from label records with one-click CSV export
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              exportOpsReportCsv(activeReport);
              notify(`Exported ${activeReport.title} CSV.`, 'success');
            }}
            className="lukulu-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[#120d0a] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV ({activeReport.rows.length})
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {OPS_REPORT_LIST.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setActiveReportKey(r.key)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                activeReportKey === r.key
                  ? 'border-[#e8863c] bg-[#e8863c]/20 text-[#f4eae0]'
                  : 'border-[#463327] bg-[#150f0b] text-[#b5a699] hover:text-[#f4eae0]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <div className="mt-3 rounded-xl border border-[#2e221b] bg-[#120d0a]/80 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[#f4eae0]">{activeReport.title}</div>
              <div className="text-[10px] text-[#9c8c7e]">{activeReport.description}</div>
            </div>
            <StatusPill text={`${activeReport.rows.length} rows`} tone="blue" />
          </div>

          {activeReport.rows.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#9c8c7e]">No matching records for this report window.</div>
          ) : (
            <div className="max-h-72 overflow-auto">
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="border-b border-[#2e221b] text-[10px] uppercase tracking-wider text-[#b38b42]">
                    {activeReport.headers.map((h) => (
                      <th key={h} className="whitespace-nowrap py-1.5 pr-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activeReport.rows.slice(0, 60).map((row, idx) => (
                    <tr key={idx} className="border-b border-[#2e221b]/40">
                      {row.map((cell, ci) => (
                        <td key={ci} className="max-w-[220px] truncate py-1.5 pr-3 text-[#cbb8a4]">
                          {cell || '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {activeReport.rows.length > 60 && (
                <div className="pt-2 text-center text-[10px] text-[#9c8c7e]">
                  Previewing first 60 of {activeReport.rows.length} rows — click Export CSV for the complete file.
                </div>
              )}
            </div>
          )}
        </div>
      </LukuluGlassCard>

      <ModalDialog open={addOpen} onClose={() => setAddOpen(false)} title="Add Sign-Off Gate">
        <form onSubmit={handleAdd} className="space-y-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Gate title *" className="w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]" required />
          <div className="grid grid-cols-2 gap-2">
            <select value={area} onChange={(e) => setArea(e.target.value)} className="rounded-xl border border-[#2e221b] bg-[#120d0a] px-2 py-2 text-xs text-[#f4eae0]">
              <option>Rights</option>
              <option>Release</option>
              <option>Brand Deal</option>
              <option>Royalties</option>
            </select>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="rounded-xl border border-[#2e221b] bg-[#120d0a] px-2 py-2 text-xs text-[#f4eae0]" />
          </div>
          <input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="Owner" className="w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]" />
          <button type="submit" className="w-full rounded-xl bg-[#e8863c] py-2 text-xs font-bold text-black cursor-pointer">Save Gate</button>
        </form>
      </ModalDialog>
    </div>
  );
};
