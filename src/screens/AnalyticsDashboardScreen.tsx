import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Plus } from 'lucide-react';
import { RoyaltyStatementEntity } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import {
  AnalyticsTimeframe,
  CONTENT_CONNECT_THRESHOLD_ZAR,
  buildAnalyticsCsv,
  computeAnalyticsSnapshot,
  formatZar,
} from '../utils/analytics';
import { downloadTextFile } from '../utils/browserActions';
import { LukuluGlassCard, ModalDialog, SelectablePill, StatusPill } from '../components/LukuluUI';

const DONUT_COLORS = ['#C6FF00', '#4ADE80', '#D4AF37', '#64B5F6', '#B388FF', '#FF9A1A'];

export const AnalyticsDashboardScreen: React.FC = () => {
  const {
    tracks,
    royaltyStatements,
    socialPosts,
    radioPitches,
    invites,
    saveRoyaltyStatement,
    setRoute,
    notify,
  } = useLukulu();

  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>('12M');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [royaltyMode, setRoyaltyMode] = useState<'ZAR' | 'Progress' | 'Eligible'>('ZAR');

  const [editingStmt, setEditingStmt] = useState<RoyaltyStatementEntity | null>(null);
  const [stmtOpen, setStmtOpen] = useState(false);
  const [carrier, setCarrier] = useState('');
  const [amountLabel, setAmountLabel] = useState('');
  const [period, setPeriod] = useState('');
  const [note, setNote] = useState('');
  const [progressPct, setProgressPct] = useState(10);

  const snapshot = useMemo(
    () =>
      computeAnalyticsSnapshot({
        tracks,
        royaltyStatements,
        socialPosts,
        radioPitches,
        invites,
        timeframe,
        selectedGenre,
      }),
    [tracks, royaltyStatements, socialPosts, radioPitches, invites, timeframe, selectedGenre]
  );

  const openStmtModal = (stmt: RoyaltyStatementEntity | null) => {
    setEditingStmt(stmt);
    setCarrier(stmt?.carrier ?? '');
    setAmountLabel(stmt?.amountLabel ?? 'TBD');
    setPeriod(stmt?.period ?? '2026');
    setNote(stmt?.note ?? '');
    setProgressPct(stmt?.progressPct ?? 10);
    setStmtOpen(true);
  };

  const handleSaveStmt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!carrier.trim()) return;
    await saveRoyaltyStatement({
      id: editingStmt?.id ?? `roy-${Date.now()}`,
      carrier: carrier.trim(),
      amountLabel: amountLabel.trim() || 'TBD',
      period: period.trim(),
      note: note.trim(),
      progressPct: Math.max(0, Math.min(100, Number(progressPct) || 0)),
    });
    setStmtOpen(false);
  };

  const exportCsv = () => {
    const csv = buildAnalyticsCsv(snapshot);
    downloadTextFile(csv, `lukulu-analytics-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8');
    notify('Analytics CSV exported.', 'success');
  };

  return (
    <div className="space-y-4">
      {/* Header & Filters */}
      <LukuluGlassCard hero>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-lg font-bold text-[#F4F4F4]">ANALYTICS DASHBOARD</h1>
            <p className="text-[10px] text-[#939393]">Royalties, catalog distribution cadence & campaign reach</p>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-3 py-1.5 text-[11px] font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-black cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {(['6M', '12M', 'ALL'] as AnalyticsTimeframe[]).map((tf) => (
            <SelectablePill
              key={tf}
              label={tf === 'ALL' ? 'All Time' : tf}
              selected={timeframe === tf}
              onClick={() => setTimeframe(tf)}
            />
          ))}
        </div>

        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
          {snapshot.availableGenres.map((g) => (
            <SelectablePill
              key={g}
              label={g}
              selected={selectedGenre === g}
              onClick={() => setSelectedGenre(g)}
            />
          ))}
        </div>

        {/* 4 KPI Cards */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { label: 'ROYALTIES', value: formatZar(snapshot.royalty.totalReportedZar), sub: `${snapshot.royalty.thresholdProgressPct}% of R1k min`, color: 'text-[#D4AF37]' },
            { label: 'RELEASED', value: snapshot.distribution.releasedCount.toLocaleString(), sub: `of ${snapshot.distribution.totalTracks} tracks`, color: 'text-[#4ADE80]' },
            { label: 'DSP READY', value: `${snapshot.distribution.dspReadyRatePct}%`, sub: `Meta health ${snapshot.distribution.metadataHealthPct}%`, color: 'text-[#C6FF00]' },
            { label: 'REACH', value: `${snapshot.campaignReach.overallExecutionPct}%`, sub: `Invites ${snapshot.campaignReach.inviteConversionPct}% conv`, color: 'text-[#FF9A1A]' },
          ].map((kpi) => (
            <div key={kpi.label} className="rounded-[14px] border border-[#252525] bg-[#0D0D0D] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#939393]">{kpi.label}</div>
              <div className={`mt-1 font-display text-lg font-extrabold ${kpi.color}`}>{kpi.value}</div>
              <div className="text-[10px] text-[#6B655E]">{kpi.sub}</div>
            </div>
          ))}
        </div>
      </LukuluGlassCard>

      {/* Royalty Trends */}
      <LukuluGlassCard>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#F4F4F4]">MONTHLY ROYALTY TRENDS</h2>
            <p className="text-[10px] text-[#939393]">
              {snapshot.royalty.statementCount} statements • {snapshot.royalty.pendingTbdCount} TBD pending
            </p>
          </div>
          <button
            type="button"
            onClick={() => openStmtModal(null)}
            className="inline-flex items-center gap-1 rounded-xl border border-[#C6FF00]/50 bg-[#C6FF00]/15 px-3 py-1.5 text-[11px] font-bold text-[#C6FF00] hover:bg-[#C6FF00] hover:text-black cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Log Statement
          </button>
        </div>

        <div className="mt-3 flex gap-1.5">
          {(
            [
              ['ZAR', 'Payout (R)'],
              ['Progress', 'Progress %'],
              ['Eligible', 'ISRC Catalog'],
            ] as const
          ).map(([key, label]) => (
            <SelectablePill key={key} label={label} selected={royaltyMode === key} onClick={() => setRoyaltyMode(key)} />
          ))}
        </div>

        <div className="mt-3 h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={snapshot.royalty.monthlySeries}>
              <defs>
                <linearGradient id="royGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={royaltyMode === 'ZAR' ? '#D4AF37' : '#C6FF00'} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={royaltyMode === 'ZAR' ? '#D4AF37' : '#C6FF00'} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#252525" />
              <XAxis dataKey="label" tick={{ fill: '#939393', fontSize: 10 }} />
              <YAxis tick={{ fill: '#939393', fontSize: 10 }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#141414', border: '1px solid #333333', borderRadius: 12, fontSize: 11 }}
              />
              <Area
                type="monotone"
                dataKey={
                  royaltyMode === 'Progress'
                    ? 'avgProgressPct'
                    : royaltyMode === 'Eligible'
                      ? 'activeTracksEligible'
                      : 'reportedZar'
                }
                stroke={royaltyMode === 'ZAR' ? '#D4AF37' : '#C6FF00'}
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#royGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Threshold Progress */}
        <div className="mt-3 rounded-[12px] border border-[#252525] bg-[#1A1A1A] p-3">
          <div className="mb-1.5 flex justify-between text-[11px]">
            <span className="text-[#939393]">Payout Threshold (R{CONTENT_CONNECT_THRESHOLD_ZAR.toLocaleString()} min)</span>
            <span className="font-bold text-[#D4AF37]">
              {formatZar(snapshot.royalty.totalReportedZar)} / R1,000 ({snapshot.royalty.thresholdProgressPct}%)
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#252525]">
            <div style={{ width: `${snapshot.royalty.thresholdProgressPct}%` }} className="h-full rounded-full bg-[#D4AF37]" />
          </div>
        </div>

        {/* Statements list */}
        <div className="mt-3 space-y-2">
          {snapshot.royalty.carrierBreakdown.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => openStmtModal(st)}
              className="flex w-full items-center justify-between rounded-[12px] border border-[#252525] bg-[#1A1A1A] px-3 py-2.5 text-left hover:border-[#D4AF37]/50 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#F4F4F4]">{st.carrier}</div>
                <div className="text-[10px] text-[#939393]">{st.period} • {st.note}</div>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold text-[#D4AF37]">{st.amountLabel}</div>
                <div className="text-[10px] text-[#C6FF00]">{st.progressPct}% tracked</div>
              </div>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setRoute('RoyaltiesDeals')}
          className="mt-3 w-full rounded-xl border border-[#333333] py-2 text-xs font-semibold text-[#F4F4F4] hover:border-[#C6FF00] cursor-pointer"
        >
          Open Royalties & Brand Deals Desk →
        </button>
      </LukuluGlassCard>

      {/* Distribution Cadence & Genre Breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <LukuluGlassCard>
          <h2 className="font-display text-base font-bold text-[#F4F4F4]">DISTRIBUTION CADENCE</h2>
          <p className="text-[10px] text-[#939393]">Monthly release pipeline stages</p>
          <div className="mt-3 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={snapshot.distribution.monthlyCadence}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252525" />
                <XAxis dataKey="label" tick={{ fill: '#939393', fontSize: 10 }} />
                <YAxis tick={{ fill: '#939393', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#141414', border: '1px solid #333333', borderRadius: 12, fontSize: 11 }} />
                <Bar dataKey="released" stackId="a" fill="#4ADE80" />
                <Bar dataKey="ready" stackId="a" fill="#C6FF00" />
                <Bar dataKey="inProgress" stackId="a" fill="#64B5F6" />
                <Bar dataKey="planning" stackId="a" fill="#D4AF37" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </LukuluGlassCard>

        <LukuluGlassCard>
          <h2 className="font-display text-base font-bold text-[#F4F4F4]">GENRE BREAKDOWN</h2>
          <p className="text-[10px] text-[#939393]">Top genres across {snapshot.distribution.totalTracks} tracks</p>
          <div className="mt-3 flex flex-col items-center gap-3 sm:flex-row">
            <div className="h-44 w-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={snapshot.distribution.genreBreakdown}
                    dataKey="count"
                    nameKey="label"
                    innerRadius={44}
                    outerRadius={72}
                    stroke="#0A0A0A"
                    strokeWidth={2}
                  >
                    {snapshot.distribution.genreBreakdown.map((_, idx) => (
                      <Cell key={idx} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#141414', border: '1px solid #333333', borderRadius: 12, fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full flex-1 space-y-1.5">
              {snapshot.distribution.genreBreakdown.map((g, idx) => (
                <div key={g.label} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                    />
                    <span className="truncate text-[#F4F4F4]">{g.label}</span>
                  </span>
                  <span className="text-[#939393]">
                    {g.count} ({g.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </LukuluGlassCard>
      </div>

      {/* Active Campaign Reach */}
      <LukuluGlassCard>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-[#F4F4F4]">ACTIVE CAMPAIGN REACH</h2>
            <p className="text-[10px] text-[#939393]">Social posts, radio plug pitches & invite CRM execution</p>
          </div>
          <StatusPill text={`${snapshot.campaignReach.overallExecutionPct}% DONE`} tone="lime" />
        </div>
        <div className="mt-3 space-y-3">
          {snapshot.campaignReach.channelBreakdown.map((ch) => (
            <div key={ch.channel}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-semibold text-[#F4F4F4]">{ch.channel}</span>
                <span className="text-[#939393]">
                  {ch.published}/{ch.total} ({ch.completionPct}%)
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#252525]">
                <div style={{ width: `${ch.completionPct}%` }} className="h-full rounded-full bg-[#C6FF00]" />
              </div>
            </div>
          ))}
        </div>
      </LukuluGlassCard>

      {/* Log/Edit Royalty Statement Modal */}
      <ModalDialog
        open={stmtOpen}
        onClose={() => setStmtOpen(false)}
        title={editingStmt ? 'Edit Royalty Statement' : 'Log Royalty Statement'}
        subtitle="Track aggregator & telecom CRBT payout progress"
      >
        <form onSubmit={handleSaveStmt} className="space-y-3">
          <label className="block text-[11px] text-[#939393]">
            Carrier / Aggregator *
            <input
              value={carrier}
              onChange={(e) => setCarrier(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]"
              placeholder="MTN Zambia"
              required
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-[11px] text-[#939393]">
              Amount Label
              <input
                value={amountLabel}
                onChange={(e) => setAmountLabel(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]"
                placeholder="R0.01 or TBD"
              />
            </label>
            <label className="block text-[11px] text-[#939393]">
              Period
              <input
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]"
                placeholder="Mar-Aug 2025"
              />
            </label>
          </div>
          <label className="block text-[11px] text-[#939393]">
            Tracking Progress ({progressPct}%)
            <input
              type="range"
              min={0}
              max={100}
              value={progressPct}
              onChange={(e) => setProgressPct(Number(e.target.value))}
              className="mt-1 w-full accent-[#C6FF00]"
            />
          </label>
          <label className="block text-[11px] text-[#939393]">
            Notes
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setStmtOpen(false)} className="rounded-xl border border-[#333333] px-4 py-2 text-xs cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-[#C6FF00] px-4 py-2 text-xs font-bold text-black cursor-pointer">
              Save Statement
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
