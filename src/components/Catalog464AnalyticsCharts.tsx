import React, { useMemo } from 'react';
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
import { AlertCircle, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { CONSOLIDATED_CATALOG_464 } from '../data/consolidatedCatalog464';
import { computeCatalog464Analytics } from '../utils/catalog464Analytics';
import { ScheduleItem } from '../utils/consolidatedHq';
import { LukuluGlassCard } from './LukuluUI';

const GENRE_PALETTE = [
  '#e8863c',
  '#d8b165',
  '#c87a32',
  '#7aa8ff',
  '#4ade80',
  '#b4532a',
  '#9e8b7a',
];

export type MetadataIssueFilter = 'ALL' | 'MISSING_GENRE' | 'MISSING_DATE' | 'MISSING_UPC';

interface Props {
  schedule?: ScheduleItem[];
  isSigned?: boolean;
  onJumpToIssue?: (issue: MetadataIssueFilter) => void;
  onJumpToAction?: (tab: 'SAMRO Deed' | 'Scheduler' | 'SAMPRA') => void;
  compact?: boolean;
}

const WarmTooltipStyle: React.CSSProperties = {
  backgroundColor: '#18110d',
  border: '1px solid rgba(200, 122, 50, 0.45)',
  borderRadius: '12px',
  boxShadow: '0 12px 30px rgba(0, 0, 0, 0.65)',
  color: '#f4eae0',
  fontSize: '11px',
};

export const Catalog464AnalyticsCharts: React.FC<Props> = ({
  schedule = [],
  isSigned = false,
  onJumpToIssue,
  onJumpToAction,
  compact = false,
}) => {
  const analytics = useMemo(
    () => computeCatalog464Analytics(CONSOLIDATED_CATALOG_464, schedule),
    [schedule]
  );

  const hasSchedule = schedule.length > 0;

  return (
    <div className="space-y-4">
      {/* Automated Metadata Quality & Actionable Insights Bar */}
      <LukuluGlassCard borderAccent="border-[#c87a32]/35">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-medium text-[#d8b165]">
              Automated Catalog Scan
            </div>
            <h3 className="mt-0.5 font-display text-base font-bold text-[#f4eae0]">
              Live Metadata Completeness &amp; Readiness
            </h3>
            <p className="mt-0.5 text-xs text-[#cbb8a4]">
              {analytics.quality.cleanTracks} of {analytics.quality.total} unique-ISRC tracks have complete genre, UPC, and release date ({analytics.quality.completenessPct}%)
              <span className="mx-1.5 text-[#847366]">·</span>
              {analytics.quality.duplicateSourcesAbsorbed} duplicate rows consolidated
            </p>
          </div>
          {onJumpToAction && (
            <div className="flex flex-wrap gap-2">
              {!isSigned && (
                <button
                  type="button"
                  onClick={() => onJumpToAction('SAMRO Deed')}
                  className="lukulu-btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold text-[#120d0a] cursor-pointer whitespace-nowrap"
                >
                  Sign Deed <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              )}
              {!hasSchedule && (
                <button
                  type="button"
                  onClick={() => onJumpToAction('Scheduler')}
                  className="lukulu-btn-secondary inline-flex items-center gap-1 rounded-lg border border-[#463327] px-3 py-1.5 text-[11px] font-semibold text-[#f4eae0] cursor-pointer whitespace-nowrap"
                >
                  Build Schedule <ArrowUpRight className="h-3.5 w-3.5 text-[#d8b165]" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Sculpted gradient completeness bar */}
        <div className="lukulu-bar-track mt-3 h-2.5 w-full overflow-hidden rounded-full">
          <div
            className="lukulu-bar-fill-green h-full rounded-full transition-[width] duration-500"
            style={{ width: `${analytics.quality.completenessPct}%` }}
          />
        </div>

        {/* Auto-surfaced clickable findings */}
        <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {[
            {
              label: 'Missing Genre',
              count: analytics.quality.missingGenre,
              filter: 'MISSING_GENRE' as const,
              detail: analytics.quality.missingGenre === 0 ? 'All tracks tagged' : 'Click to review & classify',
            },
            {
              label: 'Missing Release Date',
              count: analytics.quality.missingDate,
              filter: 'MISSING_DATE' as const,
              detail: analytics.quality.missingDate === 0 ? 'All dates verified' : 'Click to review & fill',
            },
            {
              label: 'Missing UPC',
              count: analytics.quality.missingUpc,
              filter: 'MISSING_UPC' as const,
              detail: analytics.quality.missingUpc === 0 ? 'Zero missing UPCs' : 'Click to review & assign',
            },
          ].map((item) => {
            const clean = item.count === 0;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onJumpToIssue?.(item.filter)}
                disabled={!onJumpToIssue}
                className={`lukulu-surface-inset flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                  clean
                    ? 'border-[#4ade80]/25'
                    : 'border-[#e8863c]/35 hover:border-[#e8863c]/70'
                } ${onJumpToIssue ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#f4eae0]">{item.label}</div>
                  <div className="truncate text-[10px] text-[#b5a699]">{item.detail}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`font-tech text-base font-bold ${
                      clean ? 'text-[#6ee79c]' : 'text-[#f2a86e]'
                    }`}
                  >
                    {item.count}
                  </span>
                  {clean ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#6ee79c]" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5 text-[#f2a86e]" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </LukuluGlassCard>

      {/* Main Visualization Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Release Timeline Area Chart */}
        <LukuluGlassCard>
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-[#f4eae0]">
                Catalog Release Velocity
              </h3>
              <p className="text-[11px] text-[#b5a699]">
                Unique-ISRC tracks by release year (automated from catalog dates)
              </p>
            </div>
            <span className="font-tech text-xs text-[#e2c278]">
              {analytics.timeline.length} years
            </span>
          </div>
          <div className="lukulu-surface-inset h-56 w-full rounded-xl border border-[#2e221b] p-2.5">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.timeline} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="lukuluTimelineFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e8863c" stopOpacity={0.48} />
                    <stop offset="55%" stopColor="#c87a32" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="#18120e" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="lukuluTimelineStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#d8b165" />
                    <stop offset="50%" stopColor="#e8863c" />
                    <stop offset="100%" stopColor="#f5b178" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(244, 234, 224, 0.06)" vertical={false} />
                <XAxis dataKey="period" tick={{ fill: '#b5a699', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#b5a699', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={WarmTooltipStyle}
                  formatter={(value: unknown, name: unknown) => [
                    String(value),
                    name === 'tracks' ? 'Releases' : 'Cumulative',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="tracks"
                  stroke="url(#lukuluTimelineStroke)"
                  strokeWidth={2.5}
                  fill="url(#lukuluTimelineFill)"
                  activeDot={{ r: 5, fill: '#f29d5b', stroke: '#120d0a', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </LukuluGlassCard>

        {/* Genre Distribution Donut Chart */}
        <LukuluGlassCard>
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-[#f4eae0]">
                Genre Share Distribution
              </h3>
              <p className="text-[11px] text-[#b5a699]">
                Top genres across all {analytics.quality.total} deduplicated recordings
              </p>
            </div>
            <span className="font-tech text-xs text-[#e2c278]">
              {analytics.genres[0]?.name} · {analytics.genres[0]?.pct}%
            </span>
          </div>
          <div className="lukulu-surface-inset flex min-h-56 flex-col items-center gap-4 rounded-xl border border-[#2e221b] p-3 sm:flex-row">
            <div className="h-44 w-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.genres}
                    dataKey="count"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={74}
                    paddingAngle={2}
                    stroke="#120d0a"
                    strokeWidth={2}
                  >
                    {analytics.genres.map((slice, idx) => (
                      <Cell key={slice.name} fill={GENRE_PALETTE[idx % GENRE_PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={WarmTooltipStyle}
                    formatter={(value: unknown, name: unknown) => [`${String(value)} tracks`, String(name)]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full flex-1 space-y-2">
              {analytics.genres.map((slice, idx) => (
                <div key={slice.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: GENRE_PALETTE[idx % GENRE_PALETTE.length] }}
                      />
                      <span className="truncate text-[#f4eae0]">{slice.name}</span>
                    </span>
                    <span className="font-tech shrink-0 text-[11px] text-[#cbb8a4]">
                      {slice.count} · {slice.pct}%
                    </span>
                  </div>
                  <div className="lukulu-bar-track h-1 w-full overflow-hidden rounded-full">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(3, slice.pct)}%`,
                        backgroundColor: GENRE_PALETTE[idx % GENRE_PALETTE.length],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </LukuluGlassCard>
      </div>

      {!compact && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Top Credited Artists Horizontal Bar Chart */}
          <LukuluGlassCard>
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[#f4eae0]">
                  Top Credited Artists
                </h3>
                <p className="text-[11px] text-[#b5a699]">
                  Credits counted automatically across unique-ISRC entries
                </p>
              </div>
              <span className="font-tech text-xs text-[#e2c278]">Top 8</span>
            </div>
            <div className="lukulu-surface-inset h-64 w-full rounded-xl border border-[#2e221b] p-2.5">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.topArtists}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 6, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="lukuluArtistBar" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#9c6f2d" />
                      <stop offset="60%" stopColor="#d8b165" />
                      <stop offset="100%" stopColor="#f2d699" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(244, 234, 224, 0.05)" horizontal={false} />
                  <XAxis type="number" tick={{ fill: '#b5a699', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="shortName"
                    width={118}
                    tick={{ fill: '#f4eae0', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={WarmTooltipStyle}
                    formatter={(value: unknown) => [`${String(value)} tracks`, 'Credits']}
                  />
                  <Bar dataKey="count" fill="url(#lukuluArtistBar)" radius={[0, 6, 6, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </LukuluGlassCard>

          {/* PRO Body Queue Allocation Chart */}
          <LukuluGlassCard>
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[#f4eae0]">
                  PRO Submission Allocation
                </h3>
                <p className="text-[11px] text-[#b5a699]">
                  {hasSchedule
                    ? `${schedule.length} scheduled actions auto-grouped by rights body`
                    : 'Generate a schedule to populate live body allocation'}
                </p>
              </div>
              {onJumpToAction && (
                <button
                  type="button"
                  onClick={() => onJumpToAction('Scheduler')}
                  className="text-[11px] font-semibold text-[#e8863c] hover:text-[#f2a86e] cursor-pointer whitespace-nowrap"
                >
                  Open Scheduler →
                </button>
              )}
            </div>
            <div className="lukulu-surface-inset h-64 w-full rounded-xl border border-[#2e221b] p-2.5">
              {hasSchedule ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.bodyAllocation}
                    margin={{ top: 10, right: 12, left: -16, bottom: 8 }}
                  >
                    <defs>
                      <linearGradient id="lukuluSignedBar" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6ee79c" />
                        <stop offset="100%" stopColor="#1f8a4c" />
                      </linearGradient>
                      <linearGradient id="lukuluQueuedBar" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f29d5b" />
                        <stop offset="100%" stopColor="#b86724" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(244, 234, 224, 0.05)" vertical={false} />
                    <XAxis dataKey="body" tick={{ fill: '#f4eae0', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#b5a699', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={WarmTooltipStyle} />
                    <Bar dataKey="signed" stackId="a" name="Signed" fill="url(#lukuluSignedBar)" radius={[0, 0, 4, 4]} />
                    <Bar dataKey="queued" stackId="a" name="Queued" fill="url(#lukuluQueuedBar)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                  <p className="max-w-xs text-xs text-[#cbb8a4]">
                    Once your 464-track batch schedule is generated, this chart automatically updates with Queued vs Signed volume across each body.
                  </p>
                  {onJumpToAction && (
                    <button
                      type="button"
                      onClick={() => onJumpToAction('Scheduler')}
                      className="lukulu-btn-primary mt-1 rounded-lg px-3.5 py-1.5 text-xs font-bold text-[#120d0a] cursor-pointer"
                    >
                      Generate Schedule Now
                    </button>
                  )}
                </div>
              )}
            </div>
          </LukuluGlassCard>
        </div>
      )}
    </div>
  );
};
