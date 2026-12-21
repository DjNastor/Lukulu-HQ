import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  Plus,
  ShieldAlert,
  Square,
  Trash2,
} from 'lucide-react';
import { LabelReferenceData, VaultConstants, WriterSplit } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import {
  LukuluGlassCard,
  SelectablePill,
  StatusPill,
  VaultQuickAccessStrip,
} from '../components/LukuluUI';
import { ConsolidatedProHqPanel } from '../components/ConsolidatedProHqPanel';

const REG_STATUS_CYCLE = ['Not started', 'Submitted', 'Registered', 'Issue'];

export const FormsDeskScreen: React.FC = () => {
  const {
    profile,
    tracks,
    toggleChecklistItem,
    saveTrack,
    addApproval,
    notify,
  } = useLukulu();

  const checklistStates = useMemo(() => {
    const raw = profile.checklistCsv.split(',').map((s) => s.trim() === 'true');
    return LabelReferenceData.todayChecklistLabels.map((_, idx) => Boolean(raw[idx]));
  }, [profile.checklistCsv]);

  const checklistDone = checklistStates.filter(Boolean).length;
  const checklistPct = Math.round((checklistDone / LabelReferenceData.todayChecklistLabels.length) * 100);

  const [deskMode, setDeskMode] = useState<'hq' | 'splits'>('hq');
  const [selectedTrackId, setSelectedTrackId] = useState<string>('');
  const [splitType, setSplitType] = useState<'Composition' | 'Master'>('Composition');
  const [splits, setSplits] = useState<WriterSplit[]>([{ name: 'Dj Nastor', role: 'Composer / Producer', percentage: 100 }]);
  const [regs, setRegs] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!selectedTrackId && tracks.length > 0) {
      setSelectedTrackId(tracks[0].id);
    }
  }, [tracks, selectedTrackId]);

  const activeTrack = tracks.find((t) => t.id === selectedTrackId) ?? null;

  useEffect(() => {
    if (!activeTrack) return;
    try {
      const parsedSplits = JSON.parse(activeTrack.splitsJson || '[]') as WriterSplit[];
      setSplits(
        Array.isArray(parsedSplits) && parsedSplits.length > 0
          ? parsedSplits
          : [{ name: activeTrack.artist || 'Dj Nastor', role: 'Composer / Producer', percentage: 100 }]
      );
    } catch {
      setSplits([{ name: 'Dj Nastor', role: 'Composer / Producer', percentage: 100 }]);
    }
    try {
      const parsedRegs = JSON.parse(activeTrack.registrationsJson || '{}') as Record<string, string>;
      setRegs(parsedRegs && typeof parsedRegs === 'object' ? parsedRegs : {});
    } catch {
      setRegs({});
    }
  }, [activeTrack]);

  const splitSum = splits.reduce((acc, s) => acc + (Number(s.percentage) || 0), 0);
  const splitValid = splitSum === 100;

  const cycleOrgReg = (org: string) => {
    setRegs((prev) => {
      const cur = prev[org] || 'Not started';
      const next = REG_STATUS_CYCLE[(REG_STATUS_CYCLE.indexOf(cur) + 1) % REG_STATUS_CYCLE.length];
      return { ...prev, [org]: next };
    });
  };

  const handleSave = async () => {
    if (!activeTrack) return;
    if (!splitValid) {
      notify(`Writer splits must sum to 100% (currently ${splitSum}%).`, 'error');
      return;
    }
    await saveTrack({
      ...activeTrack,
      splitsJson: JSON.stringify(splits),
      registrationsJson: JSON.stringify(regs),
    });
  };

  const handleLogApproval = async () => {
    if (!activeTrack) return;
    await addApproval({
      title: `${activeTrack.title} ${splitType} splits & PRO evidence`,
      area: 'Rights',
      owner: 'DJ Nastor',
      dueDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      status: 'Pending',
    });
  };

  return (
    <div className="space-y-4">
      <VaultQuickAccessStrip
        title="Rights & PRO Vault"
        subtitle="Quick launch SAMRO, CAPASSO, SAMPRA & RISA portals"
        categories={[VaultConstants.CAT_RIGHTS_ROYALTIES]}
      />

      <div className="flex flex-wrap gap-2">
        <SelectablePill
          label="Consolidated PRO HQ (464)"
          selected={deskMode === 'hq'}
          onClick={() => setDeskMode('hq')}
        />
        <SelectablePill
          label="Checklist & Track Splits"
          selected={deskMode === 'splits'}
          onClick={() => setDeskMode('splits')}
        />
      </div>

      {deskMode === 'hq' ? (
        <ConsolidatedProHqPanel />
      ) : (
        <>
      {/* Today's Automated Checklist */}
      <LukuluGlassCard hero>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-lg font-bold text-[#f4eae0]">TODAY&apos;S AUTOMATED CHECKLIST</h1>
            <p className="text-[10px] text-[#cbb8a4]">
              {checklistDone}/{LabelReferenceData.todayChecklistLabels.length} completed ({checklistPct}%)
            </p>
          </div>
          <StatusPill text={`${checklistPct}%`} tone={checklistPct === 100 ? 'green' : 'lime'} />
        </div>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#2e221b]">
          <div style={{ width: `${checklistPct}%` }} className="h-full rounded-full bg-[#e8863c] transition-all" />
        </div>
        <div className="mt-3 space-y-2">
          {LabelReferenceData.todayChecklistLabels.map((label, idx) => {
            const done = checklistStates[idx];
            return (
              <button
                key={label}
                type="button"
                onClick={() => toggleChecklistItem(idx)}
                className="flex w-full items-center gap-2.5 rounded-[12px] border border-[#2e221b] bg-[#18120e] px-3 py-2.5 text-left hover:border-[#e8863c]/40 cursor-pointer"
              >
                {done ? (
                  <CheckSquare className="h-4 w-4 shrink-0 text-[#4ADE80]" />
                ) : (
                  <Square className="h-4 w-4 shrink-0 text-[#826f5e]" />
                )}
                <span className={`flex-1 text-xs ${done ? 'text-[#cbb8a4] line-through' : 'text-[#f4eae0]'}`}>
                  {label}
                </span>
                {idx === 1 && !done && <StatusPill text="URGENT" tone="coral" />}
              </button>
            );
          })}
        </div>
      </LukuluGlassCard>

      {/* Rights & Splits Desk */}
      <LukuluGlassCard>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#f4eae0]">RIGHTS & SPLITS DESK</h2>
            <p className="text-[10px] text-[#cbb8a4]">Writer splits enforce 100% total • Click PRO cards to cycle evidence</p>
          </div>
          <div className="flex gap-1.5">
            <SelectablePill label="Composition" selected={splitType === 'Composition'} onClick={() => setSplitType('Composition')} />
            <SelectablePill label="Master" selected={splitType === 'Master'} onClick={() => setSplitType('Master')} />
          </div>
        </div>

        <label className="mt-3 block text-[11px] text-[#cbb8a4]">
          Select Track
          <select
            value={selectedTrackId}
            onChange={(e) => setSelectedTrackId(e.target.value)}
            className="mt-1 w-full rounded-[12px] border border-[#2e221b] bg-[#120d0a] px-3 py-2.5 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
          >
            {tracks.slice(0, 200).map((t) => (
              <option key={t.id} value={t.id}>
                {t.title} — {t.artist || 'Unknown'} {t.isrc ? `(${t.isrc})` : '(No ISRC)'}
              </option>
            ))}
          </select>
        </label>

        {/* Splits Editor */}
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#f4eae0]">{splitType} Splits</span>
              <StatusPill text={`Total ${splitSum}%`} tone={splitValid ? 'green' : 'coral'} />
            </div>
            <button
              type="button"
              onClick={() => setSplits((prev) => [...prev, { name: '', role: 'Co-Writer', percentage: 0 }])}
              className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#211813] px-2.5 py-1 text-[10px] font-semibold text-[#e8863c] cursor-pointer"
            >
              <Plus className="h-3 w-3" /> Add Writer
            </button>
          </div>

          <div className="space-y-2">
            {splits.map((s, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <input
                  value={s.name}
                  onChange={(e) =>
                    setSplits((prev) => prev.map((it, i) => (i === idx ? { ...it, name: e.target.value } : it)))
                  }
                  placeholder="Writer / Rights Holder"
                  className="col-span-5 rounded-xl border border-[#2e221b] bg-[#120d0a] px-2.5 py-2 text-xs text-[#f4eae0]"
                />
                <input
                  value={s.role}
                  onChange={(e) =>
                    setSplits((prev) => prev.map((it, i) => (i === idx ? { ...it, role: e.target.value } : it)))
                  }
                  placeholder="Role"
                  className="col-span-4 rounded-xl border border-[#2e221b] bg-[#120d0a] px-2.5 py-2 text-xs text-[#f4eae0]"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={s.percentage}
                  onChange={(e) =>
                    setSplits((prev) =>
                      prev.map((it, i) => (i === idx ? { ...it, percentage: Number(e.target.value) || 0 } : it))
                    )
                  }
                  className="col-span-2 rounded-xl border border-[#2e221b] bg-[#120d0a] px-2 py-2 text-xs text-center text-[#f4eae0]"
                />
                <button
                  type="button"
                  disabled={splits.length <= 1}
                  onClick={() => setSplits((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 flex items-center justify-center rounded-xl border border-[#2e221b] bg-[#211813] text-[#FF6B5A] disabled:opacity-30 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          {!splitValid && (
            <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[#FF6B5A]">
              <ShieldAlert className="h-3.5 w-3.5" /> Splits must add up to exactly 100% before saving.
            </div>
          )}
        </div>

        {/* PRO Registration Evidence */}
        <div className="mt-4">
          <div className="mb-2 text-xs font-bold text-[#f4eae0]">PRO Registration Evidence</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {LabelReferenceData.organizations.map((org) => {
              const st = regs[org] || 'Not started';
              const tone = st === 'Registered' ? 'green' : st === 'Submitted' ? 'lime' : st === 'Issue' ? 'coral' : 'muted';
              return (
                <button
                  key={org}
                  type="button"
                  onClick={() => cycleOrgReg(org)}
                  className="flex items-center justify-between rounded-[12px] border border-[#2e221b] bg-[#211813] px-3 py-2.5 text-left hover:border-[#b38b42]/50 cursor-pointer"
                >
                  <span className="text-xs font-semibold text-[#f4eae0]">{org}</span>
                  <StatusPill text={st} tone={tone} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={!splitValid || !activeTrack}
            className="flex-1 rounded-xl bg-[#e8863c] px-4 py-2.5 text-xs font-bold text-black hover:bg-[#f09a56] disabled:opacity-40 cursor-pointer"
          >
            Save Splits & PRO Evidence
          </button>
          <button
            type="button"
            onClick={handleLogApproval}
            disabled={!activeTrack}
            className="rounded-xl border border-[#b38b42]/50 bg-[#b38b42]/15 px-4 py-2.5 text-xs font-bold text-[#b38b42] hover:bg-[#b38b42] hover:text-black cursor-pointer"
          >
            Log for Label Approval
          </button>
        </div>
      </LukuluGlassCard>
        </>
      )}
    </div>
  );
};
