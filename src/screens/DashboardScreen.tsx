import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Disc3,
  ExternalLink,
  FileCheck2,
  Globe,
  KeyRound,
  Megaphone,
  Radio,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { AppRoute, LabelReferenceData } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import { DashboardAnalyticsCard, DashboardPortalsCard } from '../components/DashboardSections';
import { LukuluGlassCard, SelectablePill, StatusPill, VinylDiscGraphic } from '../components/LukuluUI';

const LAUNCHPAD: Array<{
  route: AppRoute;
  title: string;
  subtitle: string;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { route: 'Analytics', title: 'Analytics Dashboard', subtitle: 'Royalties, cadence & reach', accent: 'text-[#C6FF00]', icon: BarChart3 },
  { route: 'PlatformVault', title: 'Platform Access Vault', subtitle: 'Encrypted logins & quick open', accent: 'text-[#4ADE80]', icon: KeyRound },
  { route: 'ReleasePlanner', title: 'Release Planner', subtitle: 'Digital Retro 2026 & score', accent: 'text-[#D4AF37]', icon: Disc3 },
  { route: 'RadioPlug', title: 'Radio Plug Desk', subtitle: 'Compilers, QC & pitches', accent: 'text-[#FF9A1A]', icon: Radio },
  { route: 'SocialDesk', title: 'Social Desk', subtitle: 'IG/FB blueprints & AI copy', accent: 'text-[#FF8AB5]', icon: Megaphone },
  { route: 'ApprovalsReports', title: 'Approvals & Reports', subtitle: 'AI ops brief & sign-off gates', accent: 'text-[#7AA8FF]', icon: ShieldCheck },
  { route: 'InviteFollowUp', title: 'Invite Follow-Up CRM', subtitle: 'Fans/DJs & 4-day nudges', accent: 'text-[#FF9A1A]', icon: UserPlus },
  { route: 'RoyaltiesDeals', title: 'Royalties & Deals', subtitle: 'Content Connect & Expand', accent: 'text-[#D4AF37]', icon: Wallet },
  { route: 'Forms', title: 'Forms & Rights Desk', subtitle: '100% splits & PRO evidence', accent: 'text-[#C6FF00]', icon: FileCheck2 },
  { route: 'EcosystemHub', title: 'Ecosystem Hub', subtitle: 'GitHub, Drive & 23 portals', accent: 'text-[#4ADE80]', icon: Globe },
];

const STUDIO_ASSETS = [
  { src: '/images/img_studio_durban.jpg', title: 'Durban HQ Studio', sub: 'AfroTech Mastering' },
  { src: '/images/img_phushi_plan.jpg', title: 'Phushi Plan Music', sub: 'Publishing & A&R' },
  { src: '/images/img_lukulu_recordings.jpg', title: 'Lukulu Recordings', sub: 'Label Desk & Catalog' },
  { src: '/images/img_phushi_music.jpg', title: 'DJ Nastor Archive', sub: 'Live & Release Vault' },
];

export const DashboardScreen: React.FC = () => {
  const {
    profile,
    tracks,
    tasks,
    invites,
    brandDeals,
    radioPitches,
    setRoute,
    updateProfile,
    toggleTaskStatus,
    generateReviewSchedule,
    exportTasksIcs,
  } = useLukulu();

  const [schedulerOpen, setSchedulerOpen] = useState(false);
  const [assetsOpen, setAssetsOpen] = useState(false);

  const [schedStart, setSchedStart] = useState(profile.sprintStartDate || new Date().toISOString().slice(0, 10));
  const [schedEnd, setSchedEnd] = useState(
    profile.sprintEndDate || new Date(Date.now() + 13 * 86400000).toISOString().slice(0, 10)
  );
  const [schedFreq, setSchedFreq] = useState<'Daily' | 'Weekdays'>(
    profile.frequency === 'Weekdays' ? 'Weekdays' : 'Daily'
  );
  const [schedOrgs, setSchedOrgs] = useState<string[]>(
    profile.selectedOrgsCsv ? profile.selectedOrgsCsv.split(',').map((s) => s.trim()).filter(Boolean) : ['SAMRO Work', 'CAPASSO']
  );

  const openTasks = useMemo(() => tasks.filter((t) => t.status !== 'Done'), [tasks]);
  const missingMetaCount = useMemo(
    () => tracks.filter((t) => !t.isrc.trim() || !t.upc.trim()).length,
    [tracks]
  );
  const activeDealsCount = useMemo(
    () => brandDeals.filter((d) => d.status !== 'Delivered').length,
    [brandDeals]
  );

  const applyPresetDays = (days: number) => {
    const start = new Date();
    const end = new Date(start.getTime() + (days - 1) * 86400000);
    setSchedStart(start.toISOString().slice(0, 10));
    setSchedEnd(end.toISOString().slice(0, 10));
  };

  const toggleOrg = (org: string) => {
    setSchedOrgs((prev) =>
      prev.includes(org) ? prev.filter((o) => o !== org) : [...prev, org]
    );
  };

  return (
    <div className="space-y-4">
      {/* Hero Card */}
      <LukuluGlassCard hero borderAccent="border-[#C6FF00]/25" className="relative overflow-hidden">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill text="LIVE SYNC" tone="green" />
              <StatusPill text={`${tracks.length} TRACKS`} tone="lime" />
              <StatusPill text={`${openTasks.length} OPEN`} tone="gold" />
            </div>

            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                LUKULU RECORDINGS
              </h1>
              <p className="mt-1 text-xs text-[#939393]">
                Full Automation HQ v32 • Durban / Johannesburg • Afro House, AfroTech & Gqom
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setRoute('ReleasePlanner')}
                className="rounded-xl bg-[#C6FF00] px-3.5 py-2 text-xs font-bold text-black hover:bg-[#DBFF5C] cursor-pointer"
              >
                Release Planner
              </button>
              <button
                type="button"
                onClick={() => setRoute('RadioPlug')}
                className="rounded-xl border border-[#333333] bg-[#1A1A1A] px-3.5 py-2 text-xs font-semibold text-[#F4F4F4] hover:border-[#C6FF00] cursor-pointer"
              >
                Radio Plug ({radioPitches.length})
              </button>
              <button
                type="button"
                onClick={() => setRoute('EcosystemHub')}
                className="rounded-xl border border-[#333333] bg-[#1A1A1A] px-3.5 py-2 text-xs font-semibold text-[#F4F4F4] hover:border-[#D4AF37] cursor-pointer"
              >
                Hub
              </button>
            </div>
          </div>

          <VinylDiscGraphic size={118} className="hidden sm:block" />
        </div>

        {/* Linked Google Portals Switcher */}
        <div className="mt-4 border-t border-[#252525] pt-3">
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#6B655E]">
            Linked Workspace Account
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {LabelReferenceData.linkedPortalAccounts.map((acc) => (
              <SelectablePill
                key={acc}
                label={acc}
                selected={profile.portalLoginEmail === acc}
                onClick={() => updateProfile({ portalLoginEmail: acc })}
              />
            ))}
          </div>
        </div>

        {/* 4 KPI Cells */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { label: 'CATALOG', value: tracks.length.toLocaleString(), tone: 'text-[#C6FF00]', route: 'Catalog' as AppRoute },
            { label: 'MISSING META', value: missingMetaCount.toLocaleString(), tone: missingMetaCount > 0 ? 'text-[#FF6B5A]' : 'text-[#4ADE80]', route: 'Catalog' as AppRoute },
            { label: 'BRAND DEALS', value: activeDealsCount.toString(), tone: 'text-[#D4AF37]', route: 'RoyaltiesDeals' as AppRoute },
            { label: 'INVITE CRM', value: invites.length.toString(), tone: 'text-[#FF9A1A]', route: 'InviteFollowUp' as AppRoute },
          ].map((k) => (
            <button
              key={k.label}
              type="button"
              onClick={() => setRoute(k.route)}
              className="rounded-[14px] border border-[#252525] bg-[#0D0D0D] p-3 text-left hover:border-[#C6FF00]/50 cursor-pointer"
            >
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#939393]">{k.label}</div>
              <div className={`mt-1 font-display text-xl font-extrabold ${k.tone}`}>{k.value}</div>
            </button>
          ))}
        </div>
      </LukuluGlassCard>

      {/* Analytics Summary Card */}
      <DashboardAnalyticsCard />

      {/* Relevant Portals Card */}
      <DashboardPortalsCard />

      {/* Priority Queue Preview */}
      <LukuluGlassCard>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#F4F4F4]">PRIORITY QUEUE</h2>
            <p className="text-[10px] text-[#939393]">Top 5 open tasks ({openTasks.length} total open)</p>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => exportTasksIcs(openTasks.slice(0, 50))}
              className="inline-flex items-center gap-1 rounded-full border border-[#333333] bg-[#1A1A1A] px-2.5 py-1 text-[10px] font-semibold text-[#D4AF37] hover:border-[#D4AF37] cursor-pointer"
            >
              <CalendarPlus className="h-3 w-3" /> Export ICS
            </button>
            <button
              type="button"
              onClick={() => setRoute('Calendar')}
              className="rounded-full border border-[#333333] bg-[#1A1A1A] px-2.5 py-1 text-[10px] font-semibold text-[#C6FF00] hover:border-[#C6FF00] cursor-pointer"
            >
              View All →
            </button>
          </div>
        </div>

        <div className="mt-3 space-y-2">
          {openTasks.slice(0, 5).map((task) => (
            <div
              key={task.id}
              className="flex items-center gap-3 rounded-[14px] border border-[#252525] bg-[#1A1A1A] px-3 py-2.5"
            >
              <button
                type="button"
                onClick={() => toggleTaskStatus(task)}
                className="text-[#6B655E] hover:text-[#4ADE80] cursor-pointer"
                title="Mark Done"
              >
                <CheckCircle2 className="h-4 w-4" />
              </button>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-[#F4F4F4]">{task.title}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] text-[#939393]">
                  <span>{task.date || 'No date'}</span>
                  {task.organization && <StatusPill text={task.organization} tone="gold" className="!px-1.5 !py-0 !text-[9px]" />}
                </div>
              </div>
            </div>
          ))}
          {openTasks.length === 0 && (
            <div className="py-4 text-center text-xs text-[#939393]">All tasks cleared!</div>
          )}
        </div>
      </LukuluGlassCard>

      {/* 2-Column Label Launchpad */}
      <div>
        <div className="mb-2 flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-[#C6FF00]" />
          <h2 className="font-display text-base font-bold text-[#F4F4F4]">LABEL LAUNCHPAD</h2>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {LAUNCHPAD.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => setRoute(item.route)}
                className="flex items-center gap-3 rounded-[16px] border border-[#252525] bg-[#141414] p-3.5 text-left transition-colors hover:border-[#C6FF00]/50 cursor-pointer"
              >
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#252525] bg-[#1A1A1A] ${item.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-display text-sm font-bold text-[#F4F4F4]">{item.title}</div>
                  <div className="truncate text-[11px] text-[#939393]">{item.subtitle}</div>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#6B655E]" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Collapsible Backlog Automation Scheduler */}
      <LukuluGlassCard>
        <button
          type="button"
          onClick={() => setSchedulerOpen((v) => !v)}
          className="flex w-full items-center justify-between text-left cursor-pointer"
        >
          <div>
            <h2 className="font-display text-sm font-bold text-[#F4F4F4]">BACKLOG AUTOMATION SCHEDULER</h2>
            <p className="text-[10px] text-[#939393]">Auto-generate daily or weekday PRO & metadata review sprints</p>
          </div>
          {schedulerOpen ? <ChevronUp className="h-4 w-4 text-[#C6FF00]" /> : <ChevronDown className="h-4 w-4 text-[#939393]" />}
        </button>

        {schedulerOpen && (
          <div className="mt-4 space-y-3 border-t border-[#252525] pt-3">
            <div className="flex flex-wrap gap-1.5">
              <SelectablePill label="14-Day Sprint" selected={false} onClick={() => applyPresetDays(14)} />
              <SelectablePill label="30-Day Sprint" selected={false} onClick={() => applyPresetDays(30)} />
              <SelectablePill label="Daily" selected={schedFreq === 'Daily'} onClick={() => setSchedFreq('Daily')} />
              <SelectablePill label="Weekdays" selected={schedFreq === 'Weekdays'} onClick={() => setSchedFreq('Weekdays')} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-[11px] text-[#939393]">
                Start Date
                <input
                  type="date"
                  value={schedStart}
                  onChange={(e) => setSchedStart(e.target.value)}
                  className="mt-1 w-full rounded-[12px] border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]"
                />
              </label>
              <label className="text-[11px] text-[#939393]">
                End Date
                <input
                  type="date"
                  value={schedEnd}
                  onChange={(e) => setSchedEnd(e.target.value)}
                  className="mt-1 w-full rounded-[12px] border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]"
                />
              </label>
            </div>

            <div>
              <div className="mb-1.5 text-[11px] text-[#939393]">Organizations</div>
              <div className="flex flex-wrap gap-1.5">
                {LabelReferenceData.organizations.map((org) => (
                  <SelectablePill
                    key={org}
                    label={org}
                    selected={schedOrgs.includes(org)}
                    onClick={() => toggleOrg(org)}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                generateReviewSchedule({
                  startDate: schedStart,
                  endDate: schedEnd,
                  frequency: schedFreq,
                  orgs: schedOrgs,
                })
              }
              className="w-full rounded-[12px] bg-[#C6FF00] py-2.5 text-xs font-bold text-black hover:bg-[#DBFF5C] cursor-pointer"
            >
              Generate Review Schedule
            </button>
          </div>
        )}
      </LukuluGlassCard>

      {/* Collapsible Studio & Artist Assets */}
      <LukuluGlassCard>
        <button
          type="button"
          onClick={() => setAssetsOpen((v) => !v)}
          className="flex w-full items-center justify-between text-left cursor-pointer"
        >
          <div>
            <h2 className="font-display text-sm font-bold text-[#F4F4F4]">STUDIO & ARTIST ASSETS</h2>
            <p className="text-[10px] text-[#939393]">2×2 Durban studio, Phushi Plan & Lukulu visual mosaic</p>
          </div>
          {assetsOpen ? <ChevronUp className="h-4 w-4 text-[#C6FF00]" /> : <ChevronDown className="h-4 w-4 text-[#939393]" />}
        </button>

        {assetsOpen && (
          <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-[#252525] pt-3">
            {STUDIO_ASSETS.map((img) => (
              <div
                key={img.src}
                className="group relative overflow-hidden rounded-[14px] border border-[#252525] bg-[#0D0D0D]"
              >
                <img
                  src={img.src}
                  alt={img.title}
                  className="h-32 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="bg-gradient-to-t from-black/90 via-black/40 to-transparent p-2.5">
                  <div className="text-xs font-bold text-[#F4F4F4]">{img.title}</div>
                  <div className="text-[10px] text-[#939393]">{img.sub}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </LukuluGlassCard>
    </div>
  );
};
