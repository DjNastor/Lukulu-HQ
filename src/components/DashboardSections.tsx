import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useLukulu } from '../context/LukuluContext';
import { IntegrationConnectionEntity } from '../types/models';
import { openExternalUrl, openMailto } from '../utils/browserActions';
import { LukuluGlassCard, SelectablePill, StatusPill } from './LukuluUI';

export const DashboardAnalyticsCard: React.FC = () => {
  const { tracks, tasks, setRoute } = useLukulu();

  const stats = useMemo(() => {
    const total = tracks.length || 1;
    let released = 0;
    let ready = 0;
    let inProg = 0;
    let planning = 0;
    let withIsrc = 0;
    let withUpc = 0;

    for (const t of tracks) {
      const s = t.stage.toLowerCase();
      if (s === 'released') released++;
      else if (s === 'ready') ready++;
      else if (s === 'mixing' || s === 'mastering') inProg++;
      else planning++;
      if (t.isrc.trim()) withIsrc++;
      if (t.upc.trim()) withUpc++;
    }

    const doneTasks = tasks.filter((t) => t.status === 'Done').length;
    const taskPct = tasks.length > 0 ? Math.round((doneTasks / tasks.length) * 100) : 0;
    const isrcPct = Math.round((withIsrc / total) * 100);
    const upcPct = Math.round((withUpc / total) * 100);

    return {
      total: tracks.length,
      released,
      ready,
      inProg,
      planning,
      isrcPct,
      upcPct,
      taskPct,
      doneTasks,
      totalTasks: tasks.length,
    };
  }, [tracks, tasks]);

  const denom = Math.max(1, stats.total);

  return (
    <LukuluGlassCard>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-[#F4F4F4]">LABEL ANALYTICS</h2>
          <p className="text-[10px] text-[#939393]">Pipeline distribution & catalog health</p>
        </div>
        <button
          type="button"
          onClick={() => setRoute('Analytics')}
          className="rounded-full border border-[#333333] bg-[#1A1A1A] px-3 py-1 text-[11px] font-semibold text-[#C6FF00] hover:border-[#C6FF00] cursor-pointer"
        >
          Full Report →
        </button>
      </div>

      {/* Stacked Pipeline Bar */}
      <div className="mt-3 flex h-3.5 w-full overflow-hidden rounded-full bg-[#252525]">
        {stats.released > 0 && (
          <div
            style={{ width: `${(stats.released / denom) * 100}%` }}
            className="bg-[#4ADE80]"
            title={`Released: ${stats.released}`}
          />
        )}
        {stats.ready > 0 && (
          <div
            style={{ width: `${(stats.ready / denom) * 100}%` }}
            className="bg-[#C6FF00]"
            title={`Ready: ${stats.ready}`}
          />
        )}
        {stats.inProg > 0 && (
          <div
            style={{ width: `${(stats.inProg / denom) * 100}%` }}
            className="bg-[#64B5F6]"
            title={`Mixing/Mastering: ${stats.inProg}`}
          />
        )}
        {stats.planning > 0 && (
          <div
            style={{ width: `${(stats.planning / denom) * 100}%` }}
            className="bg-[#D4AF37]/70"
            title={`Planning: ${stats.planning}`}
          />
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-3 text-[10px] text-[#939393]">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#4ADE80]" /> Released ({stats.released})
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#C6FF00]" /> Ready ({stats.ready})
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#64B5F6]" /> Studio ({stats.inProg})
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#D4AF37]/70" /> Planning ({stats.planning})
        </span>
      </div>

      {/* Metric Bars */}
      <div className="mt-4 space-y-2.5">
        {[
          { label: 'ISRC Coverage', pct: stats.isrcPct, color: 'bg-[#C6FF00]' },
          { label: 'UPC Coverage', pct: stats.upcPct, color: 'bg-[#D4AF37]' },
          { label: `Tasks Cleared (${stats.doneTasks}/${stats.totalTasks})`, pct: stats.taskPct, color: 'bg-[#4ADE80]' },
        ].map((m) => (
          <div key={m.label}>
            <div className="mb-1 flex justify-between text-[11px]">
              <span className="text-[#939393]">{m.label}</span>
              <span className="font-bold text-[#F4F4F4]">{m.pct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#252525]">
              <div style={{ width: `${m.pct}%` }} className={`h-full rounded-full ${m.color}`} />
            </div>
          </div>
        ))}
      </div>
    </LukuluGlassCard>
  );
};

export const DashboardPortalsCard: React.FC = () => {
  const {
    integrations,
    verifyingAll,
    verifyAllIntegrations,
    toggleIntegrationSessionVerified,
    setRoute,
  } = useLukulu();
  const [filter, setFilter] = useState<'Key' | 'Google' | 'Rights & DSP'>('Key');

  const visible = useMemo(() => {
    if (filter === 'Google') {
      return integrations.filter(
        (i) => i.category === 'Google Login' || i.name.toLowerCase().includes('drive') || i.name.toLowerCase().includes('youtube')
      );
    }
    if (filter === 'Rights & DSP') {
      return integrations.filter((i) => i.category === 'Rights' || i.category === 'Distribution');
    }
    return integrations.slice(0, 6);
  }, [integrations, filter]);

  const handleLaunch = (item: IntegrationConnectionEntity) => {
    if (item.actionType === 'EMAIL') {
      openMailto(item.targetHandle, `Lukulu HQ - ${item.name}`, '');
      return;
    }
    if (item.endpointUrl) {
      openExternalUrl(item.endpointUrl);
    } else if (item.targetHandle.startsWith('http')) {
      openExternalUrl(item.targetHandle);
    }
  };

  return (
    <LukuluGlassCard>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-[#F4F4F4]">RELEVANT PORTALS</h2>
          <p className="text-[10px] text-[#939393]">Live checks & quick launch</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={verifyAllIntegrations}
            disabled={verifyingAll}
            className="inline-flex items-center gap-1 rounded-full border border-[#333333] bg-[#1A1A1A] px-2.5 py-1 text-[10px] font-semibold text-[#C6FF00] hover:border-[#C6FF00] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3 w-3 ${verifyingAll ? 'animate-spin' : ''}`} />
            {verifyingAll ? 'Checking...' : 'Verify All'}
          </button>
          <button
            type="button"
            onClick={() => setRoute('EcosystemHub')}
            className="rounded-full border border-[#333333] bg-[#1A1A1A] px-2.5 py-1 text-[10px] font-semibold text-[#F4F4F4] hover:border-[#6B655E] cursor-pointer"
          >
            All ({integrations.length})
          </button>
        </div>
      </div>

      <div className="mt-3 flex gap-1.5 overflow-x-auto">
        {(['Key', 'Google', 'Rights & DSP'] as const).map((tab) => (
          <SelectablePill
            key={tab}
            label={tab}
            selected={filter === tab}
            onClick={() => setFilter(tab)}
          />
        ))}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {visible.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-2 rounded-[14px] border border-[#252525] bg-[#1A1A1A] p-2.5"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-semibold text-[#F4F4F4]">{item.name}</span>
                {item.sessionVerified && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#4ADE80]" />}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5">
                <StatusPill
                  text={item.status}
                  tone={item.status === 'Active' ? 'green' : item.status === 'Offline' ? 'coral' : 'gold'}
                  className="!px-1.5 !py-0 !text-[9px]"
                />
                <span className="truncate text-[10px] text-[#939393]">
                  {item.liveDetail || item.category}
                </span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => toggleIntegrationSessionVerified(item.id)}
                className={`rounded-lg border p-1.5 cursor-pointer ${
                  item.sessionVerified
                    ? 'border-[#4ADE80]/50 bg-[#4ADE80]/15 text-[#4ADE80]'
                    : 'border-[#252525] bg-[#141414] text-[#6B655E] hover:text-[#F4F4F4]'
                }`}
                title="Toggle session verified"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleLaunch(item)}
                className="rounded-lg bg-[#C6FF00]/15 border border-[#C6FF00]/35 p-1.5 text-[#C6FF00] hover:bg-[#C6FF00] hover:text-black cursor-pointer"
                title={`Open ${item.name}`}
              >
                {item.actionType === 'EMAIL' ? <Mail className="h-3.5 w-3.5" /> : <ExternalLink className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        ))}
      </div>
    </LukuluGlassCard>
  );
};
