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
          <h2 className="font-display text-lg font-bold text-[#f4eae0]">LABEL ANALYTICS</h2>
          <p className="text-xs text-[#cbb8a4]">Pipeline distribution & catalog health</p>
        </div>
        <button
          type="button"
          onClick={() => setRoute('Analytics')}
          className="rounded-lg border border-[#463327] bg-[#211813] px-3 py-1 text-[11px] font-semibold text-[#e8863c] hover:border-[#e8863c] cursor-pointer"
        >
          Full Report →
        </button>
      </div>

      {/* Stacked Pipeline Bar */}
      <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-[#2e221b]">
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
            className="bg-[#e8863c]"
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
            className="bg-[#b38b42]/80"
            title={`Planning: ${stats.planning}`}
          />
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap gap-4 text-[11px] text-[#cbb8a4]">
        <span>
          Released <strong className="font-tech text-[#4ADE80]">{stats.released}</strong>
        </span>
        <span>
          Ready <strong className="font-tech text-[#e8863c]">{stats.ready}</strong>
        </span>
        <span>
          Studio <strong className="font-tech text-[#64B5F6]">{stats.inProg}</strong>
        </span>
        <span>
          Planning <strong className="font-tech text-[#b38b42]">{stats.planning}</strong>
        </span>
      </div>

      {/* Metric Bars */}
      <div className="mt-4 space-y-2.5">
        {[
          { label: 'ISRC Coverage', pct: stats.isrcPct, color: 'bg-[#e8863c]' },
          { label: 'UPC Coverage', pct: stats.upcPct, color: 'bg-[#b38b42]' },
          { label: `Tasks Cleared (${stats.doneTasks}/${stats.totalTasks})`, pct: stats.taskPct, color: 'bg-[#4ADE80]' },
        ].map((m) => (
          <div key={m.label}>
            <div className="mb-1 flex justify-between text-[11px]">
              <span className="text-[#cbb8a4]">{m.label}</span>
              <span className="font-tech font-bold text-[#f4eae0]">{m.pct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#2e221b]">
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
    return integrations.filter((i) =>
      ['int-lukulu-web', 'int-lar-web', 'int-symphonic', 'int-spotify', 'int-metricool', 'int-samro'].includes(i.id)
    );
  }, [integrations, filter]);

  const handleLaunch = (item: IntegrationConnectionEntity) => {
    if (item.actionType === 'EMAIL') {
      openMailto(item.targetHandle, `Lukulu Recordings - ${item.name}`, '');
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
          <h2 className="font-display text-lg font-bold text-[#f4eae0]">CONNECTED PORTALS</h2>
          <p className="text-xs text-[#cbb8a4]">Live reachability probes & direct studio launches</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={verifyAllIntegrations}
            disabled={verifyingAll}
            className="inline-flex items-center gap-1 rounded-lg border border-[#e8863c]/40 bg-[#e8863c]/15 px-2.5 py-1 text-[11px] font-semibold text-[#e8863c] hover:bg-[#e8863c] hover:text-[#120d0a] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3 w-3 ${verifyingAll ? 'animate-spin' : ''}`} />
            {verifyingAll ? 'Checking...' : 'Verify All'}
          </button>
          <button
            type="button"
            onClick={() => setRoute('EcosystemHub')}
            className="rounded-lg border border-[#463327] bg-[#211813] px-2.5 py-1 text-[11px] font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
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
            className="flex items-center justify-between gap-2 rounded-xl border border-[#2e221b] bg-[#211813] p-2.5"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-semibold text-[#f4eae0]">{item.name}</span>
                {item.sessionVerified && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#4ADE80]" />}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5">
                <StatusPill
                  text={item.status}
                  tone={item.status === 'Active' ? 'green' : item.status === 'Offline' ? 'coral' : 'gold'}
                  className="!px-1.5 !py-0 !text-[9px]"
                />
                <span className="truncate font-tech text-[10px] text-[#cbb8a4]">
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
                    : 'border-[#3a2a20] bg-[#18120e] text-[#9c8774] hover:text-[#f4eae0]'
                }`}
                title="Toggle session verified"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleLaunch(item)}
                className="rounded-lg border border-[#e8863c]/40 bg-[#e8863c]/15 p-1.5 text-[#e8863c] hover:bg-[#e8863c] hover:text-[#120d0a] cursor-pointer"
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
