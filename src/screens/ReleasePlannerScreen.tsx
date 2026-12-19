import React, { useMemo, useState } from 'react';
import { ExternalLink, FileSpreadsheet, FolderOpen, Rocket } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { ActiveUrls, LabelReferenceData, VaultConstants } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import { openExternalUrl } from '../utils/browserActions';
import { LukuluGlassCard, SelectablePill, StatusPill, VaultQuickAccessStrip } from '../components/LukuluUI';

export const ReleasePlannerScreen: React.FC = () => {
  const { tracks, approvals, setRoute, exportSymphonicCsv } = useLukulu();
  const [selectedReleaseId, setSelectedReleaseId] = useState(LabelReferenceData.corroboratedReleases[2].id);

  const activeRelease =
    LabelReferenceData.corroboratedReleases.find((r) => r.id === selectedReleaseId) ??
    LabelReferenceData.corroboratedReleases[0];

  const liveMetrics = useMemo(() => {
    const total = Math.max(1, tracks.length);
    const released = tracks.filter((t) => t.stage.toLowerCase() === 'released').length;
    const ready = tracks.filter((t) => t.stage.toLowerCase() === 'ready').length;
    const inStudio = tracks.filter((t) => ['mixing', 'mastering'].includes(t.stage.toLowerCase())).length;
    const withIsrc = tracks.filter((t) => t.isrc.trim().length >= 12).length;
    const withUpc = tracks.filter((t) => t.upc.trim().length >= 8).length;
    const splitsComplete = tracks.filter((t) => {
      try {
        const arr = JSON.parse(t.splitsJson || '[]') as Array<{ percentage?: number }>;
        const sum = arr.reduce((acc, s) => acc + Number(s.percentage || 0), 0);
        return Math.abs(sum - 100) <= 0.5;
      } catch {
        return false;
      }
    }).length;

    const metaPct = Math.round((withIsrc / total) * 100);
    const studioPct = Math.round(((released + ready + inStudio) / total) * 100);
    const dspPct = Math.round((withUpc / total) * 100);
    const splitsPct = Math.round((splitsComplete / total) * 100);
    const overall = Math.round((metaPct + studioPct + dspPct + splitsPct) / 4);
    const pendingReleaseGates = approvals.filter((a) => a.status === 'Pending').length;

    return {
      totalTracks: tracks.length,
      released,
      ready,
      inStudio,
      withIsrc,
      withUpc,
      metaPct,
      studioPct,
      dspPct,
      splitsPct,
      overall,
      pendingReleaseGates,
    };
  }, [tracks, approvals]);

  const scoreData = [
    { name: 'Readiness', value: liveMetrics.overall },
    { name: 'Remaining', value: Math.max(0, 100 - liveMetrics.overall) },
  ];

  const breakdown = [
    { label: `ISRC Assignment (${liveMetrics.withIsrc}/${liveMetrics.totalTracks})`, pct: liveMetrics.metaPct, color: 'bg-[#e8863c]' },
    { label: `Mixing & Mastering Pipeline (${liveMetrics.released + liveMetrics.ready + liveMetrics.inStudio})`, pct: liveMetrics.studioPct, color: 'bg-[#64B5F6]' },
    { label: `UPC & DSP Packaging (${liveMetrics.withUpc}/${liveMetrics.totalTracks})`, pct: liveMetrics.dspPct, color: 'bg-[#4ADE80]' },
    { label: '100% Split Sheet & PRO Coverage', pct: liveMetrics.splitsPct, color: 'bg-[#b38b42]' },
  ];

  return (
    <div className="space-y-4">
      <VaultQuickAccessStrip
        title="Release & Distribution Vault"
        subtitle="Symphonic, Paradise Direct & streaming artist consoles"
        categories={[VaultConstants.CAT_DISTRIBUTION, VaultConstants.CAT_STREAMING_ARTISTS]}
      />

      {/* Digital Retro 2026 Rollout Card */}
      <LukuluGlassCard hero borderAccent="border-[#b38b42]/50">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <StatusPill text="PRIORITY ROLLOUT" tone="gold" />
            <h1 className="mt-1.5 font-display text-2xl font-bold text-[#f4eae0]">DIGITAL RETRO 2026</h1>
            <p className="text-xs text-[#cbb8a4]">10-track AfroTech LP · Symphonic Global DSP Rollout</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill text="13 ISRCs TBC" tone="coral" />
            <button
              type="button"
              onClick={exportSymphonicCsv}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#e8863c] px-3 py-1.5 text-xs font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Export Symphonic CSV
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { label: 'MIXING', value: '3 / 10', color: 'text-[#64B5F6]' },
            { label: 'MASTERING', value: '0 / 10', color: 'text-[#FF6B5A]' },
            { label: 'COVER ART', value: '3000×3000', color: 'text-[#4ADE80]' },
            { label: 'READY TO SHIP', value: `${liveMetrics.ready} TRACKS`, color: 'text-[#e8863c]' },
          ].map((k) => (
            <div key={k.label} className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9c8774]">{k.label}</div>
              <div className={`mt-1 font-tech text-base font-bold ${k.color}`}>{k.value}</div>
            </div>
          ))}
        </div>

        {/* Direct Distribution Console Bar */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openExternalUrl(ActiveUrls.SYMPHONIC)}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#e8863c]/40 bg-[#e8863c]/15 px-3 py-1.5 text-xs font-semibold text-[#e8863c] hover:bg-[#e8863c] hover:text-[#120d0a] cursor-pointer"
          >
            <Rocket className="h-3.5 w-3.5" /> Open Symphonic
            <ExternalLink className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => openExternalUrl(ActiveUrls.SPOTIFY_FOR_ARTISTS)}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#463327] bg-[#211813] px-3 py-1.5 text-xs font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
          >
            Spotify for Artists <ExternalLink className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => openExternalUrl(ActiveUrls.APPLE_MUSIC_FOR_ARTISTS)}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#463327] bg-[#211813] px-3 py-1.5 text-xs font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
          >
            Apple Music Artists <ExternalLink className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => openExternalUrl(ActiveUrls.YOUTUBE_STUDIO)}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#463327] bg-[#211813] px-3 py-1.5 text-xs font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
          >
            YouTube Studio <ExternalLink className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => setRoute('Catalog')}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#463327] bg-[#120d0a] px-3 py-1.5 text-xs font-semibold text-[#cbb8a4] hover:text-[#f4eae0] cursor-pointer"
          >
            <FolderOpen className="h-3.5 w-3.5 text-[#b38b42]" /> Open Catalog Ledger
          </button>
        </div>

        <div className="mt-4 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[#cbb8a4]">4 Priority Singles</div>
          {LabelReferenceData.digitalRetroSingles.map((s) => (
            <div
              key={s.name}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2e221b] bg-[#211813] px-3 py-2.5"
            >
              <div>
                <div className="text-xs font-bold text-[#f4eae0]">{s.name}</div>
                <div className="text-[11px] text-[#9c8774]">
                  {s.role}
                  {s.note ? ` · ${s.note}` : ''}
                </div>
              </div>
              <div className="flex gap-1.5">
                <StatusPill text={s.mixed ? 'MIXED' : 'MIX PENDING'} tone={s.mixed ? 'blue' : 'muted'} />
                <StatusPill text={s.mastered ? 'MASTERED' : 'UNMASTERED'} tone={s.mastered ? 'green' : 'gold'} />
              </div>
            </div>
          ))}
        </div>
      </LukuluGlassCard>

      {/* Live Distribution Readiness Score */}
      <LukuluGlassCard>
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <div className="relative h-40 w-40 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={scoreData}
                  dataKey="value"
                  innerRadius={52}
                  outerRadius={70}
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                >
                  <Cell fill="#e8863c" />
                  <Cell fill="#2e221b" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-tech text-2xl font-extrabold text-[#e8863c]">{liveMetrics.overall}%</span>
              <span className="text-[10px] font-bold tracking-wider text-[#b38b42]">LIVE SCORE</span>
            </div>
          </div>

          <div className="w-full flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#f4eae0]">CATALOG DISTRIBUTION READINESS</h2>
                <p className="text-xs text-[#cbb8a4]">
                  Live audit across {liveMetrics.totalTracks.toLocaleString()} tracks · {liveMetrics.pendingReleaseGates} pending approval gates
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoute('Forms')}
                className="rounded-lg border border-[#463327] bg-[#211813] px-2.5 py-1 text-[11px] font-semibold text-[#e8863c] hover:border-[#e8863c] cursor-pointer"
              >
                PRO Rights Desk →
              </button>
            </div>
            {breakdown.map((b) => (
              <div key={b.label}>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[#cbb8a4]">{b.label}</span>
                  <span className="font-tech font-bold text-[#f4eae0]">{b.pct}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[#2e221b]">
                  <div style={{ width: `${b.pct}%` }} className={`h-full rounded-full ${b.color}`} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {LabelReferenceData.recommendations.map((rec) => (
            <div key={rec.number} className="rounded-xl border border-[#2e221b] bg-[#211813] p-3">
              <div className="flex items-start gap-2.5">
                <span className="font-tech text-sm font-extrabold text-[#e8863c]">{rec.number}</span>
                <div>
                  <div className="text-xs font-bold text-[#f4eae0]">{rec.title}</div>
                  <div className="mt-0.5 text-[11px] text-[#cbb8a4]">{rec.description}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </LukuluGlassCard>

      {/* Corroborated Releases Selector */}
      <LukuluGlassCard>
        <h2 className="font-display text-lg font-bold text-[#f4eae0]">CORROBORATED RELEASES</h2>
        <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
          {LabelReferenceData.corroboratedReleases.map((r) => (
            <SelectablePill
              key={r.id}
              label={r.title.split(' ')[0]}
              selected={selectedReleaseId === r.id}
              onClick={() => setSelectedReleaseId(r.id)}
            />
          ))}
        </div>
        <div className="mt-3 rounded-xl border border-[#2e221b] bg-[#211813] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-display text-base font-bold text-[#f4eae0]">{activeRelease.title}</div>
            <StatusPill text={activeRelease.year} tone="lime" />
          </div>
          <div className="mt-1.5 flex flex-wrap gap-3 font-tech text-[11px] text-[#b38b42]">
            <span>{activeRelease.bpmKey}</span>
            <span>ISRC: {activeRelease.isrc}</span>
            <span>{activeRelease.distributor}</span>
          </div>
          <p className="mt-2 text-xs text-[#cbb8a4]">{activeRelease.details}</p>
        </div>
      </LukuluGlassCard>
    </div>
  );
};
