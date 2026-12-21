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
import { Download, HardDrive, Loader2, Plus, RefreshCw } from 'lucide-react';
import { RoyaltyStatementEntity } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  DriveAnalyticsSnapshot,
  fetchDriveAnalytics,
  formatStorageBytes,
} from '../services/googleDriveAnalytics';
import { WorkspaceAuthError } from '../services/googleWorkspaceAuth';
import {
  AnalyticsTimeframe,
  CONTENT_CONNECT_THRESHOLD_ZAR,
  buildAnalyticsCsv,
  computeAnalyticsSnapshot,
  formatZar,
} from '../utils/analytics';
import { downloadTextFile } from '../utils/browserActions';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { LukuluGlassCard, ModalDialog, SelectablePill, StatusPill } from '../components/LukuluUI';
import { Catalog464AnalyticsCharts } from '../components/Catalog464AnalyticsCharts';
import { CONSOLIDATED_CATALOG_464 } from '../data/consolidatedCatalog464';
import { loadConsolidatedHqState } from '../utils/consolidatedHq';

const DONUT_COLORS = ['#e8863c', '#4ADE80', '#b38b42', '#64B5F6', '#B388FF', '#FF9A1A'];
type AnalyticsPreset = 'ALL' | 'MASTER464' | 'ROYALTIES' | 'DISTRIBUTION' | 'REACH' | 'DRIVE';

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
  const { needsAuth, isLoggingIn, handleLogin, markAuthExpired, setActiveTab } = useWorkspace();

  const [preset, setPreset] = useState<AnalyticsPreset>('ALL');
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>('12M');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [royaltyMode, setRoyaltyMode] = useState<'ZAR' | 'Progress' | 'Eligible'>('ZAR');

  const [driveAnalytics, setDriveAnalytics] = useState<DriveAnalyticsSnapshot | null>(null);
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveErr, setDriveErr] = useState<string | null>(null);

  const loadDriveStats = React.useCallback(async () => {
    if (needsAuth) return;
    setDriveLoading(true);
    setDriveErr(null);
    try {
      const data = await fetchDriveAnalytics();
      setDriveAnalytics(data);
    } catch (err) {
      if (err instanceof WorkspaceAuthError) markAuthExpired(err.message);
      setDriveErr(err instanceof Error ? err.message : 'Unable to fetch Google Drive metrics.');
    } finally {
      setDriveLoading(false);
    }
  }, [needsAuth, markAuthExpired]);

  React.useEffect(() => {
    if (!needsAuth) {
      void loadDriveStats();
    }
  }, [needsAuth, loadDriveStats]);

  const [editingStmt, setEditingStmt] = useState<RoyaltyStatementEntity | null>(null);
  const [stmtOpen, setStmtOpen] = useState(false);
  const [carrier, setCarrier] = useState('');
  const [amountLabel, setAmountLabel] = useState('');
  const [period, setPeriod] = useState('');
  const [note, setNote] = useState('');
  const [progressPct, setProgressPct] = useState(10);

  const hqSnapshot = useMemo(
    () => loadConsolidatedHqState(CONSOLIDATED_CATALOG_464[0]),
    [preset]
  );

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
            <h1 className="font-display text-lg font-bold text-[#f4eae0]">ANALYTICS DASHBOARD</h1>
            <p className="text-[10px] text-[#cbb8a4]">Royalties, catalog distribution cadence & campaign reach</p>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1 rounded-xl border border-[#b38b42]/50 bg-[#b38b42]/15 px-3 py-1.5 text-[11px] font-semibold text-[#b38b42] hover:bg-[#b38b42] hover:text-black cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#2e221b] pt-3">
          {(
            [
              ['ALL', 'All Performance'],
              ['MASTER464', 'Master Catalog (464)'],
              ['ROYALTIES', 'Royalties & Payouts'],
              ['DISTRIBUTION', 'Distribution & Catalog'],
              ['REACH', 'Interaction & Reach'],
              ['DRIVE', 'Google Drive Cloud'],
            ] as const
          ).map(([id, label]) => (
            <SelectablePill key={id} label={label} selected={preset === id} onClick={() => setPreset(id)} />
          ))}
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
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
            { label: 'ROYALTIES', value: formatZar(snapshot.royalty.totalReportedZar), sub: `${snapshot.royalty.thresholdProgressPct}% of R1k min`, color: 'text-[#e2c278]' },
            { label: 'RELEASED', value: snapshot.distribution.releasedCount.toLocaleString(), sub: `of ${snapshot.distribution.totalTracks} tracks`, color: 'text-[#6ee79c]' },
            { label: 'DSP READY', value: `${snapshot.distribution.dspReadyRatePct}%`, sub: `Meta health ${snapshot.distribution.metadataHealthPct}%`, color: 'text-[#f2a86e]' },
            { label: 'REACH', value: `${snapshot.campaignReach.overallExecutionPct}%`, sub: `Invites ${snapshot.campaignReach.inviteConversionPct}% conv`, color: 'text-[#f5b178]' },
          ].map((kpi) => (
            <div key={kpi.label} className="lukulu-kpi-tile rounded-[14px] border border-[#33251d] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#cbb8a4]">{kpi.label}</div>
              <div className={`font-tech mt-1 text-lg font-extrabold ${kpi.color}`}>{kpi.value}</div>
              <div className="text-[10px] text-[#9e8b7a]">{kpi.sub}</div>
            </div>
          ))}
        </div>
      </LukuluGlassCard>

      {/* Auto-Surfaced 464-Track Master Backlog Visualizations */}
      {(preset === 'ALL' || preset === 'MASTER464' || preset === 'DISTRIBUTION') && (
        <Catalog464AnalyticsCharts
          schedule={hqSnapshot.schedule}
          isSigned={hqSnapshot.signature.isSigned}
          compact={preset === 'ALL'}
          onJumpToAction={() => setRoute('Forms')}
        />
      )}

      {/* Google Drive Cloud Performance Card */}
      {(preset === 'ALL' || preset === 'DRIVE') && (
        <LukuluGlassCard borderAccent="border-[#7aa8ff]/35">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#7aa8ff]">
                Cloud Masters &amp; Workspace Storage
              </div>
              <h2 className="font-display text-base font-bold text-[#f4eae0]">
                GOOGLE DRIVE ANALYTICS
              </h2>
            </div>
            {!needsAuth && (
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => void loadDriveStats()}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[11px] font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${driveLoading ? 'animate-spin' : ''}`} /> Refresh
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('DRIVE');
                    setRoute('GoogleWorkspace');
                  }}
                  className="rounded-xl bg-[#e8863c] px-3 py-1.5 text-[11px] font-bold text-[#120d0a] cursor-pointer"
                >
                  Open Drive →
                </button>
              </div>
            )}
          </div>

          {needsAuth ? (
            <div className="mt-3 flex flex-col items-start justify-between gap-3 rounded-xl border border-[#2e221b] bg-[#120d0a] p-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5">
                <HardDrive className="h-5 w-5 text-[#7aa8ff]" />
                <div>
                  <div className="text-xs font-bold text-[#f4eae0]">Connect Google Drive for live storage &amp; file activity</div>
                  <div className="text-[11px] text-[#cbb8a4]">View quota usage, master audio counts, and real Drive edit history.</div>
                </div>
              </div>
              <GoogleSignInButton onClick={() => handleLogin()} loading={isLoggingIn} />
            </div>
          ) : driveLoading && !driveAnalytics ? (
            <div className="mt-3 flex items-center gap-2 py-5 text-xs text-[#e8863c]">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading live Google Drive analytics...
            </div>
          ) : driveErr && !driveAnalytics ? (
            <div className="mt-3 rounded-xl border border-[#ff6b5a]/40 bg-[#ff6b5a]/10 px-3 py-2 text-xs text-[#ffb0a6]">
              {driveErr}
            </div>
          ) : driveAnalytics ? (
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
                <div className="text-[10px] text-[#cbb8a4]">DRIVE STORAGE</div>
                <div className="font-tech mt-1 text-base font-bold text-[#7aa8ff]">
                  {formatStorageBytes(driveAnalytics.storage.usageBytes)}
                </div>
                <div className="text-[10px] text-[#826f5e]">
                  {driveAnalytics.storage.limitBytes > 0
                    ? `${driveAnalytics.storage.usagePct}% of ${formatStorageBytes(driveAnalytics.storage.limitBytes)}`
                    : 'Drive Storage Used'}
                </div>
              </div>
              <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
                <div className="text-[10px] text-[#cbb8a4]">AUDIO MASTERS</div>
                <div className="font-tech mt-1 text-base font-bold text-[#4ADE80]">
                  {driveAnalytics.assets.audioMasters}
                </div>
                <div className="text-[10px] text-[#826f5e]">{driveAnalytics.assets.folders} folders</div>
              </div>
              <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
                <div className="text-[10px] text-[#cbb8a4]">ARTWORK &amp; DOCS</div>
                <div className="font-tech mt-1 text-base font-bold text-[#d8b165]">
                  {driveAnalytics.assets.artworkAndMedia + driveAnalytics.assets.docsAndSheets}
                </div>
                <div className="text-[10px] text-[#826f5e]">{driveAnalytics.assets.docsAndSheets} splits/CSVs</div>
              </div>
              <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
                <div className="text-[10px] text-[#cbb8a4]">RECENT ACTIVITY</div>
                <div className="font-tech mt-1 text-base font-bold text-[#e8863c]">
                  {driveAnalytics.recentActivities.length}
                </div>
                <div className="truncate text-[10px] text-[#826f5e]">
                  {driveAnalytics.recentActivities[0]?.action}: {driveAnalytics.recentActivities[0]?.title || 'Ready'}
                </div>
              </div>
            </div>
          ) : null}
        </LukuluGlassCard>
      )}

      {/* Royalty Trends */}
      {(preset === 'ALL' || preset === 'ROYALTIES') && (
      <LukuluGlassCard>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#f4eae0]">MONTHLY ROYALTY TRENDS</h2>
            <p className="text-[10px] text-[#cbb8a4]">
              {snapshot.royalty.statementCount} statements • {snapshot.royalty.pendingTbdCount} TBD pending
            </p>
          </div>
          <button
            type="button"
            onClick={() => openStmtModal(null)}
            className="inline-flex items-center gap-1 rounded-xl border border-[#e8863c]/50 bg-[#e8863c]/15 px-3 py-1.5 text-[11px] font-bold text-[#e8863c] hover:bg-[#e8863c] hover:text-black cursor-pointer"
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
                  <stop offset="5%" stopColor={royaltyMode === 'ZAR' ? '#b38b42' : '#e8863c'} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={royaltyMode === 'ZAR' ? '#b38b42' : '#e8863c'} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2e221b" />
              <XAxis dataKey="label" tick={{ fill: '#cbb8a4', fontSize: 10 }} />
              <YAxis tick={{ fill: '#cbb8a4', fontSize: 10 }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#18120e', border: '1px solid #463327', borderRadius: 12, fontSize: 11 }}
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
                stroke={royaltyMode === 'ZAR' ? '#b38b42' : '#e8863c'}
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#royGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Threshold Progress */}
        <div className="lukulu-surface-inset mt-3 rounded-[12px] border border-[#2e221b] p-3">
          <div className="mb-1.5 flex justify-between text-[11px]">
            <span className="text-[#cbb8a4]">Payout Threshold (R{CONTENT_CONNECT_THRESHOLD_ZAR.toLocaleString()} min)</span>
            <span className="font-tech font-bold text-[#e2c278]">
              {formatZar(snapshot.royalty.totalReportedZar)} / R1,000 ({snapshot.royalty.thresholdProgressPct}%)
            </span>
          </div>
          <div className="lukulu-bar-track h-2 overflow-hidden rounded-full">
            <div style={{ width: `${snapshot.royalty.thresholdProgressPct}%` }} className="lukulu-bar-fill-gold h-full rounded-full" />
          </div>
        </div>

        {/* Statements list */}
        <div className="mt-3 space-y-2">
          {snapshot.royalty.carrierBreakdown.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => openStmtModal(st)}
              className="flex w-full items-center justify-between rounded-[12px] border border-[#2e221b] bg-[#211813] px-3 py-2.5 text-left hover:border-[#b38b42]/50 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#f4eae0]">{st.carrier}</div>
                <div className="text-[10px] text-[#cbb8a4]">{st.period} • {st.note}</div>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold text-[#b38b42]">{st.amountLabel}</div>
                <div className="text-[10px] text-[#e8863c]">{st.progressPct}% tracked</div>
              </div>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setRoute('RoyaltiesDeals')}
          className="mt-3 w-full rounded-xl border border-[#463327] py-2 text-xs font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
        >
          Open Royalties & Brand Deals Desk →
        </button>
      </LukuluGlassCard>
      )}

      {/* Distribution Cadence & Genre Breakdown */}
      {(preset === 'ALL' || preset === 'DISTRIBUTION') && (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <LukuluGlassCard>
          <h2 className="font-display text-base font-bold text-[#f4eae0]">DISTRIBUTION CADENCE</h2>
          <p className="text-[10px] text-[#cbb8a4]">Monthly release pipeline stages</p>
          <div className="mt-3 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={snapshot.distribution.monthlyCadence}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2e221b" />
                <XAxis dataKey="label" tick={{ fill: '#cbb8a4', fontSize: 10 }} />
                <YAxis tick={{ fill: '#cbb8a4', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#18120e', border: '1px solid #463327', borderRadius: 12, fontSize: 11 }} />
                <Bar dataKey="released" stackId="a" fill="#4ADE80" />
                <Bar dataKey="ready" stackId="a" fill="#e8863c" />
                <Bar dataKey="inProgress" stackId="a" fill="#64B5F6" />
                <Bar dataKey="planning" stackId="a" fill="#b38b42" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </LukuluGlassCard>

        <LukuluGlassCard>
          <h2 className="font-display text-base font-bold text-[#f4eae0]">GENRE BREAKDOWN</h2>
          <p className="text-[10px] text-[#cbb8a4]">Top genres across {snapshot.distribution.totalTracks} tracks</p>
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
                    stroke="#120d0a"
                    strokeWidth={2}
                  >
                    {snapshot.distribution.genreBreakdown.map((_, idx) => (
                      <Cell key={idx} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#18120e', border: '1px solid #463327', borderRadius: 12, fontSize: 11 }} />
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
                    <span className="truncate text-[#f4eae0]">{g.label}</span>
                  </span>
                  <span className="text-[#cbb8a4]">
                    {g.count} ({g.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </LukuluGlassCard>
      </div>
      )}

      {/* Active Campaign Reach */}
      {(preset === 'ALL' || preset === 'REACH') && (
      <LukuluGlassCard>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-[#f4eae0]">ACTIVE CAMPAIGN REACH</h2>
            <p className="text-[10px] text-[#cbb8a4]">Social posts, radio plug pitches & invite CRM execution</p>
          </div>
          <StatusPill text={`${snapshot.campaignReach.overallExecutionPct}% DONE`} tone="lime" />
        </div>
        <div className="mt-3 space-y-3">
          {snapshot.campaignReach.channelBreakdown.map((ch) => (
            <div key={ch.channel}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-semibold text-[#f4eae0]">{ch.channel}</span>
                <span className="text-[#cbb8a4]">
                  {ch.published}/{ch.total} ({ch.completionPct}%)
                </span>
              </div>
              <div className="lukulu-bar-track h-2 overflow-hidden rounded-full">
                <div style={{ width: `${ch.completionPct}%` }} className="lukulu-bar-fill-amber h-full rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </LukuluGlassCard>
      )}

      {/* Log/Edit Royalty Statement Modal */}
      <ModalDialog
        open={stmtOpen}
        onClose={() => setStmtOpen(false)}
        title={editingStmt ? 'Edit Royalty Statement' : 'Log Royalty Statement'}
        subtitle="Track aggregator & telecom CRBT payout progress"
      >
        <form onSubmit={handleSaveStmt} className="space-y-3">
          <label className="block text-[11px] text-[#cbb8a4]">
            Carrier / Aggregator *
            <input
              value={carrier}
              onChange={(e) => setCarrier(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
              placeholder="MTN Zambia"
              required
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-[11px] text-[#cbb8a4]">
              Amount Label
              <input
                value={amountLabel}
                onChange={(e) => setAmountLabel(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
                placeholder="R0.01 or TBD"
              />
            </label>
            <label className="block text-[11px] text-[#cbb8a4]">
              Period
              <input
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
                placeholder="Mar-Aug 2025"
              />
            </label>
          </div>
          <label className="block text-[11px] text-[#cbb8a4]">
            Tracking Progress ({progressPct}%)
            <input
              type="range"
              min={0}
              max={100}
              value={progressPct}
              onChange={(e) => setProgressPct(Number(e.target.value))}
              className="mt-1 w-full accent-[#e8863c]"
            />
          </label>
          <label className="block text-[11px] text-[#cbb8a4]">
            Notes
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setStmtOpen(false)} className="rounded-xl border border-[#463327] px-4 py-2 text-xs cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-[#e8863c] px-4 py-2 text-xs font-bold text-black cursor-pointer">
              Save Statement
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
