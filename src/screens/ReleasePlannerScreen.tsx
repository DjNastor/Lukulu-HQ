import React, { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { LabelReferenceData, VaultConstants } from '../types/models';
import { LukuluGlassCard, SelectablePill, StatusPill, VaultQuickAccessStrip } from '../components/LukuluUI';

const SCORE_DATA = [
  { name: 'Score', value: 62 },
  { name: 'Remaining', value: 38 },
];

const SCORE_BREAKDOWN = [
  { label: 'Metadata & ISRC Readiness', pct: 48, color: 'bg-[#FF6B5A]' },
  { label: 'Mixing & Mastering Pipeline', pct: 55, color: 'bg-[#D4AF37]' },
  { label: 'Cover Art & DSP Delivery', pct: 82, color: 'bg-[#4ADE80]' },
  { label: 'PRO Rights & Royalty Collection', pct: 63, color: 'bg-[#C6FF00]' },
];

export const ReleasePlannerScreen: React.FC = () => {
  const [selectedReleaseId, setSelectedReleaseId] = useState(LabelReferenceData.corroboratedReleases[2].id);
  const activeRelease =
    LabelReferenceData.corroboratedReleases.find((r) => r.id === selectedReleaseId) ??
    LabelReferenceData.corroboratedReleases[0];

  return (
    <div className="space-y-4">
      <VaultQuickAccessStrip
        title="Release & Distribution Vault"
        subtitle="Symphonic, Paradise Direct & streaming artist consoles"
        categories={[VaultConstants.CAT_DISTRIBUTION, VaultConstants.CAT_STREAMING_ARTISTS]}
      />

      {/* Digital Retro 2026 Rollout Card */}
      <LukuluGlassCard hero borderAccent="border-[#D4AF37]/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <StatusPill text="PRIORITY ROLLOUT" tone="gold" />
            <h1 className="mt-1.5 font-display text-xl font-extrabold text-white">DIGITAL RETRO 2026</h1>
            <p className="text-[11px] text-[#939393]">10-track AfroTech LP • Symphonic Global DSP Rollout</p>
          </div>
          <StatusPill text="13 ISRCs TBC" tone="coral" />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { label: 'MIXING', value: '3 / 10', color: 'text-[#64B5F6]' },
            { label: 'MASTERING', value: '0 / 10', color: 'text-[#FF6B5A]' },
            { label: 'COVER ART', value: '3000×3000', color: 'text-[#4ADE80]' },
            { label: 'ISRCs', value: '13 TBC', color: 'text-[#D4AF37]' },
          ].map((k) => (
            <div key={k.label} className="rounded-xl border border-[#252525] bg-[#0D0D0D] p-3">
              <div className="text-[9px] font-semibold uppercase text-[#939393]">{k.label}</div>
              <div className={`mt-1 font-display text-base font-extrabold ${k.color}`}>{k.value}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-2">
          <div className="text-xs font-bold text-[#F4F4F4]">4 Priority Singles</div>
          {LabelReferenceData.digitalRetroSingles.map((s) => (
            <div
              key={s.name}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#252525] bg-[#1A1A1A] px-3 py-2.5"
            >
              <div>
                <div className="text-xs font-bold text-[#F4F4F4]">{s.name}</div>
                <div className="text-[10px] text-[#939393]">
                  {s.role}
                  {s.note ? ` • ${s.note}` : ''}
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

      {/* Global Improvement Score Donut */}
      <LukuluGlassCard>
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <div className="relative h-40 w-40 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={SCORE_DATA}
                  dataKey="value"
                  innerRadius={52}
                  outerRadius={70}
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                >
                  <Cell fill="#C6FF00" />
                  <Cell fill="#252525" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-2xl font-extrabold text-[#C6FF00]">62/100</span>
              <span className="text-[10px] font-bold tracking-wider text-[#D4AF37]">FOCUS</span>
            </div>
          </div>

          <div className="w-full flex-1 space-y-2.5">
            <div>
              <h2 className="font-display text-base font-bold text-[#F4F4F4]">GLOBAL IMPROVEMENT SCORE</h2>
              <p className="text-[10px] text-[#939393]">Operational readiness across catalog & royalty gates</p>
            </div>
            {SCORE_BREAKDOWN.map((b) => (
              <div key={b.label}>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[#939393]">{b.label}</span>
                  <span className="font-bold text-[#F4F4F4]">{b.pct}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[#252525]">
                  <div style={{ width: `${b.pct}%` }} className={`h-full rounded-full ${b.color}`} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {LabelReferenceData.recommendations.map((rec) => (
            <div key={rec.number} className="rounded-xl border border-[#252525] bg-[#1A1A1A] p-3">
              <div className="flex items-start gap-2.5">
                <span className="font-display text-sm font-extrabold text-[#C6FF00]">{rec.number}</span>
                <div>
                  <div className="text-xs font-bold text-[#F4F4F4]">{rec.title}</div>
                  <div className="mt-0.5 text-[11px] text-[#939393]">{rec.description}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </LukuluGlassCard>

      {/* Corroborated Releases Selector */}
      <LukuluGlassCard>
        <h2 className="font-display text-base font-bold text-[#F4F4F4]">CORROBORATED RELEASES</h2>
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
        <div className="mt-3 rounded-xl border border-[#252525] bg-[#1A1A1A] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-display text-base font-bold text-white">{activeRelease.title}</div>
            <StatusPill text={activeRelease.year} tone="lime" />
          </div>
          <div className="mt-1.5 flex flex-wrap gap-3 text-[11px] text-[#D4AF37]">
            <span>{activeRelease.bpmKey}</span>
            <span>ISRC: {activeRelease.isrc}</span>
            <span>{activeRelease.distributor}</span>
          </div>
          <p className="mt-2 text-xs text-[#939393]">{activeRelease.details}</p>
        </div>
      </LukuluGlassCard>
    </div>
  );
};
