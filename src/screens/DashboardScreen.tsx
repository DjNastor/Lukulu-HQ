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
  HardDrive,
  KeyRound,
  ListMusic,
  ListTodo,
  Mail,
  Megaphone,
  Radio,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { ActiveUrls, AppRoute, LabelReferenceData } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { DashboardAnalyticsCard, DashboardPortalsCard } from '../components/DashboardSections';
import { DashboardQuickActionToolbar } from '../components/DashboardQuickActionToolbar';
import { LabelPresetSquare } from '../components/LabelPresetSquare';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { LukuluGlassCard, SelectablePill, StatusPill, VinylDiscGraphic } from '../components/LukuluUI';
import { openExternalUrl } from '../utils/browserActions';

const LAUNCHPAD: Array<{
  route: AppRoute;
  title: string;
  subtitle: string;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { route: 'Intelligence', title: 'Lukulu Intelligence', subtitle: 'Priorities, approvals, adapters & rules', accent: 'text-[#e8863c]', icon: Sparkles },
  { route: 'Catalog', title: 'Music Distribution & Catalog', subtitle: 'Tracks, ISRCs, readiness & Symphonic CSV', accent: 'text-[#e8863c]', icon: Disc3 },
  { route: 'DjPromotion', title: 'DJ Promotion & Promoly', subtitle: 'Approval-gated promo packs & feedback', accent: 'text-[#f2aa6b]', icon: Megaphone },
  { route: 'PlaylistIntelligence', title: 'Playlist Intelligence', subtitle: 'Real-catalog matcher & curated compiler', accent: 'text-[#4ade80]', icon: ListMusic },
  { route: 'SocialDesk', title: 'Social Media Desk', subtitle: 'IG/FB campaigns & live launchers', accent: 'text-[#ff8ab5]', icon: Megaphone },
  { route: 'ReleasePlanner', title: 'Release Planner', subtitle: 'Digital Retro 2026 & Symphonic QC', accent: 'text-[#d8b165]', icon: TrendingUp },
  { route: 'RadioPlug', title: 'Radio Plug Desk', subtitle: 'SABC/indie directory, checklist & pitches', accent: 'text-[#f2aa6b]', icon: Radio },
  { route: 'Analytics', title: 'Analytics Dashboard', subtitle: 'Royalties, cadence & reach', accent: 'text-[#4ade80]', icon: BarChart3 },
  { route: 'PlatformVault', title: 'Platform Access Vault', subtitle: 'Encrypted logins & quick open', accent: 'text-[#4ade80]', icon: KeyRound },
  { route: 'ApprovalsReports', title: 'Approvals & Reports', subtitle: 'Ops brief, 8 reports & sign-off gates', accent: 'text-[#7aa8ff]', icon: ShieldCheck },
  { route: 'InviteFollowUp', title: 'Invite Follow-Up CRM', subtitle: 'Fans/DJs & 4-day nudges', accent: 'text-[#e8863c]', icon: UserPlus },
  { route: 'RoyaltiesDeals', title: 'Royalties & Deals', subtitle: 'Content Connect & Expand', accent: 'text-[#d8b165]', icon: Wallet },
  { route: 'Forms', title: 'Forms & Rights Desk', subtitle: '100% splits & PRO evidence', accent: 'text-[#e8863c]', icon: FileCheck2 },
  { route: 'GoogleWorkspace', title: 'Google Workspace (Drive · Cal · Gmail · Tasks · Contacts)', subtitle: 'lukulurecordings & phushiplan linked', accent: 'text-[#7aa8ff]', icon: HardDrive },
  { route: 'EcosystemHub', title: 'Ecosystem Hub', subtitle: 'GitHub, Drive & 23 portals', accent: 'text-[#4ade80]', icon: Globe },
];

const STUDIO_ASSETS = [
  { src: '/images/img_studio_durban.jpg', title: 'Lukulu Studio', sub: 'AfroTech & Afro House Mastering' },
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
    socialPosts,
    integrations,
    githubInfo,
    setRoute,
    updateProfile,
    toggleTaskStatus,
    generateReviewSchedule,
    exportTasksIcs,
  } = useLukulu();
  const { needsAuth, user, isLoggingIn, handleLogin, setActiveTab } = useWorkspace();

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
  const reachablePortalsCount = useMemo(
    () => integrations.filter((i) => i.status === 'Active').length,
    [integrations]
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
    <div className="space-y-6">
      {/* Lukulu Recordings Command Hero */}
      <section className="relative overflow-hidden rounded-[20px] border border-[#463327] bg-[#16100c] p-5 sm:p-7">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e8863c]">
              Music. Education. Technology.
            </div>

            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#f4eae0] sm:text-4xl">
              LUKULU RECORDINGS
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-[#b5a699]">
              An independent African music & audio technology ecosystem from Ladysmith, Durban & Johannesburg.
              Run global DSP music distribution, social media campaigns, PRO rights & royalties from one connected headquarters.
            </p>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setRoute('Intelligence')}
                className="lukulu-btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-bold text-[#120d0a] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Lukulu Intelligence
              </button>
              <button
                type="button"
                onClick={() => setRoute('Catalog')}
                className="rounded-lg bg-[#e8863c]/20 border border-[#e8863c]/50 px-4 py-2.5 text-xs font-bold text-[#f4eae0] hover:bg-[#e8863c]/30 cursor-pointer"
              >
                Catalog ({tracks.length.toLocaleString()})
              </button>
              <button
                type="button"
                onClick={() => setRoute('DjPromotion')}
                className="rounded-lg border border-[#c87a32]/60 bg-[#221914] px-4 py-2.5 text-xs font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
              >
                DJ Promo & Promoly
              </button>
              <button
                type="button"
                onClick={() => setRoute('EcosystemHub')}
                className="rounded-lg border border-[#463327] bg-[#18120e] px-4 py-2.5 text-xs font-semibold text-[#d8b165] hover:border-[#b38b42] cursor-pointer"
              >
                Connected Portals ({reachablePortalsCount}/{integrations.length})
              </button>
            </div>
          </div>

          <div className="relative lg:col-span-5">
            <div className="hero-frame overflow-hidden bg-[#120d0a]">
              <img
                src="/images/img_studio_durban.jpg"
                alt="Lukulu Recordings Studio"
                className="h-52 w-full object-cover sm:h-60"
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#b5a699]">
              <span>Afro House · Afro-Tech · 3-Step · Gqom</span>
              <span className="font-tech text-[#d8b165]">
                {githubInfo ? `GitHub: ${githubInfo.defaultBranch}` : 'Durban / Ladysmith'}
              </span>
            </div>
          </div>
        </div>

        {/* Workspace Account & Live KPI Strip */}
        <div className="mt-6 border-t border-[#2e221b] pt-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-[#847366]">
                Workspace Account:
              </span>
              {LabelReferenceData.linkedPortalAccounts.map((acc) => (
                <SelectablePill
                  key={acc}
                  label={acc}
                  selected={profile.portalLoginEmail === acc}
                  onClick={() => updateProfile({ portalLoginEmail: acc })}
                />
              ))}
            </div>
            <VinylDiscGraphic size={44} className="hidden sm:block" />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { label: 'Catalog Tracks', value: tracks.length.toLocaleString(), tone: 'text-[#e8863c]', route: 'Catalog' as AppRoute },
              { label: 'Missing Metadata', value: missingMetaCount.toLocaleString(), tone: missingMetaCount > 0 ? 'text-[#ff6b5a]' : 'text-[#4ade80]', route: 'Catalog' as AppRoute },
              { label: 'Active Brand Deals', value: activeDealsCount.toString(), tone: 'text-[#d8b165]', route: 'RoyaltiesDeals' as AppRoute },
              { label: 'Invite CRM', value: invites.length.toString(), tone: 'text-[#f2aa6b]', route: 'InviteFollowUp' as AppRoute },
            ].map((k) => (
              <button
                key={k.label}
                type="button"
                onClick={() => setRoute(k.route)}
                className="rounded-xl border border-[#2e221b] bg-[#120d0a]/80 p-3 text-left transition-colors hover:border-[#c87a32] cursor-pointer"
              >
                <div className="text-[11px] text-[#b5a699]">{k.label}</div>
                <div className={`font-tech mt-1 text-xl font-bold ${k.tone}`}>{k.value}</div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Instant Music Distribution & Social Desk Quick-Action Toolbar */}
      <DashboardQuickActionToolbar />

      {/* Calm Preset-Based Performance & Google Drive One-Square */}
      <LabelPresetSquare />

      {/* Three Business Divisions (Lukulu Recordings Core Structure) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#f4eae0]">Three Business Divisions</h2>
          <span className="text-xs text-[#b5a699]">Direct access across Label, Academy & Marketplace</span>
        </div>
        <div className="zulu-pattern-strip opacity-75" aria-hidden="true" />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* 01 — Record Label */}
          <div className="lukulu-surface-card flex flex-col justify-between rounded-2xl border p-4">
            <div>
              <div className="font-tech text-[11px] font-semibold text-[#e8863c]">01 — Record Label</div>
              <h3 className="mt-1 font-display text-base font-bold text-[#f4eae0]">Music, Distribution & Rights</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#b5a699]">
                Catalog releases, Symphonic DSP delivery, Digital Retro rollout & SAMRO/CAPASSO/SAMPRA split sheets.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <button type="button" onClick={() => setRoute('Catalog')} className="rounded-md border border-[#3a2a20] bg-[#221914] px-2.5 py-1 text-[11px] text-[#f4eae0] hover:border-[#e8863c] cursor-pointer">
                  Catalog
                </button>
                <button type="button" onClick={() => setRoute('ReleasePlanner')} className="rounded-md border border-[#3a2a20] bg-[#221914] px-2.5 py-1 text-[11px] text-[#f4eae0] hover:border-[#e8863c] cursor-pointer">
                  Releases
                </button>
                <button type="button" onClick={() => setRoute('Forms')} className="rounded-md border border-[#3a2a20] bg-[#221914] px-2.5 py-1 text-[11px] text-[#f4eae0] hover:border-[#e8863c] cursor-pointer">
                  Rights & Splits
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRoute('Catalog')}
              className="lukulu-btn-primary mt-4 w-full rounded-lg py-2 text-xs font-bold text-[#120d0a] cursor-pointer"
            >
              Open Record Label
            </button>
          </div>

          {/* 02 — Academy */}
          <div className="lukulu-surface-card flex flex-col justify-between rounded-2xl border p-4">
            <div>
              <div className="font-tech text-[11px] font-semibold text-[#d8b165]">02 — Academy</div>
              <h3 className="mt-1 font-display text-base font-bold text-[#f4eae0]">Music Production & Business</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#b5a699]">
                Lukulu Academy courses, Reason & production curriculum, student/DJ community CRM & scheduled tasks.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <button type="button" onClick={() => setRoute('InviteFollowUp')} className="rounded-md border border-[#3a2a20] bg-[#221914] px-2.5 py-1 text-[11px] text-[#f4eae0] hover:border-[#e8863c] cursor-pointer">
                  Community CRM
                </button>
                <button type="button" onClick={() => setRoute('Calendar')} className="rounded-md border border-[#3a2a20] bg-[#221914] px-2.5 py-1 text-[11px] text-[#f4eae0] hover:border-[#e8863c] cursor-pointer">
                  Schedule
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openExternalUrl(ActiveUrls.LAR_MAIN_WEB)}
              className="lukulu-btn-primary mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold text-[#120d0a] cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Open Academy Portal
            </button>
          </div>

          {/* 03 — Store & Brand Promo */}
          <div className="lukulu-surface-card flex flex-col justify-between rounded-2xl border p-4">
            <div>
              <div className="font-tech text-[11px] font-semibold text-[#4ade80]">03 — Promo & Commerce</div>
              <h3 className="mt-1 font-display text-base font-bold text-[#f4eae0]">Social, Radio, Deals & Store</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#b5a699]">
                IG/FB/TikTok promo campaigns, radio station pitching, Content Connect royalties & Expand brand syncs.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <button type="button" onClick={() => setRoute('SocialDesk')} className="rounded-md border border-[#3a2a20] bg-[#221914] px-2.5 py-1 text-[11px] text-[#f4eae0] hover:border-[#e8863c] cursor-pointer">
                  Social Desk
                </button>
                <button type="button" onClick={() => setRoute('RadioPlug')} className="rounded-md border border-[#3a2a20] bg-[#221914] px-2.5 py-1 text-[11px] text-[#f4eae0] hover:border-[#e8863c] cursor-pointer">
                  Radio Plug
                </button>
                <button type="button" onClick={() => setRoute('RoyaltiesDeals')} className="rounded-md border border-[#3a2a20] bg-[#221914] px-2.5 py-1 text-[11px] text-[#f4eae0] hover:border-[#e8863c] cursor-pointer">
                  Royalties
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openExternalUrl(ActiveUrls.LUKULU_WEB)}
              className="lukulu-btn-secondary mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#c87a32]/50 py-2 text-xs font-bold text-[#f4eae0] cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Open Lukulu Web
            </button>
          </div>
        </div>
      </section>

      {/* Google Workspace Live Strip */}
      <LukuluGlassCard borderAccent="border-[#c87a32]/40">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e8863c]">
              Google Workspace Integration
            </div>
            <h2 className="font-display text-base font-bold text-[#f4eae0]">
              Google Drive · Calendar · Gmail · Tasks
            </h2>
            <p className="text-xs text-[#b5a699]">
              {needsAuth
                ? 'Connect Google for Drive masters, Calendar sprints, Gmail & Google Tasks (lukulurecordings & phushiplan linked).'
                : `Connected as ${user?.email || user?.displayName}`}
            </p>
          </div>
          {needsAuth ? (
            <GoogleSignInButton onClick={() => handleLogin()} loading={isLoggingIn} />
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('DRIVE');
                  setRoute('GoogleWorkspace');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#463327] bg-[#221914] px-3 py-1.5 text-xs font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
              >
                <HardDrive className="h-3.5 w-3.5 text-[#e8863c]" /> Drive
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('CALENDAR');
                  setRoute('GoogleWorkspace');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#463327] bg-[#221914] px-3 py-1.5 text-xs font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
              >
                <CalendarPlus className="h-3.5 w-3.5 text-[#e8863c]" /> Calendar
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('GMAIL');
                  setRoute('GoogleWorkspace');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#463327] bg-[#221914] px-3 py-1.5 text-xs font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
              >
                <Mail className="h-3.5 w-3.5 text-[#e8863c]" /> Gmail
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('TASKS');
                  setRoute('GoogleWorkspace');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#e8863c] px-3 py-1.5 text-xs font-bold text-[#120d0a] hover:bg-[#f29d5b] cursor-pointer"
              >
                <ListTodo className="h-3.5 w-3.5" /> Tasks
              </button>
            </div>
          )}
        </div>
      </LukuluGlassCard>

      {/* Analytics Summary + Relevant Portals */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DashboardAnalyticsCard />
        <DashboardPortalsCard />
      </div>

      {/* Priority Queue Preview */}
      <LukuluGlassCard>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#f4eae0]">Priority Queue</h2>
            <p className="text-[11px] text-[#b5a699]">Top 5 open actions ({openTasks.length.toLocaleString()} total open)</p>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => exportTasksIcs(openTasks.slice(0, 50))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#221914] px-2.5 py-1.5 text-[11px] font-semibold text-[#d8b165] hover:border-[#e8863c] cursor-pointer"
            >
              <CalendarPlus className="h-3.5 w-3.5" /> Export ICS
            </button>
            <button
              type="button"
              onClick={() => setRoute('Calendar')}
              className="rounded-lg border border-[#463327] bg-[#221914] px-2.5 py-1.5 text-[11px] font-semibold text-[#e8863c] hover:border-[#e8863c] cursor-pointer"
            >
              View All →
            </button>
          </div>
        </div>

        <div className="mt-3 space-y-2">
          {openTasks.slice(0, 5).map((task) => (
            <div
              key={task.id}
              className="flex items-center gap-3 rounded-xl border border-[#2e221b] bg-[#221914] px-3 py-2.5"
            >
              <button
                type="button"
                onClick={() => toggleTaskStatus(task)}
                className="text-[#847366] hover:text-[#4ade80] cursor-pointer"
                title="Mark Done"
              >
                <CheckCircle2 className="h-4 w-4" />
              </button>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-[#f4eae0]">{task.title}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] text-[#b5a699]">
                  <span>{task.date || 'No date'}</span>
                  {task.organization && <StatusPill text={task.organization} tone="gold" />}
                </div>
              </div>
            </div>
          ))}
          {openTasks.length === 0 && (
            <div className="py-4 text-center text-xs text-[#b5a699]">All tasks cleared!</div>
          )}
        </div>
      </LukuluGlassCard>

      {/* Label Launchpad */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-[#e8863c]" />
          <h2 className="font-display text-base font-bold text-[#f4eae0]">Label Office Launchpad</h2>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {LAUNCHPAD.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => setRoute(item.route)}
                className="lukulu-surface-card flex items-center gap-3 rounded-2xl border p-3.5 text-left cursor-pointer"
              >
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#2e221b] bg-[#221914] ${item.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-display text-sm font-bold text-[#f4eae0]">{item.title}</div>
                  <div className="truncate text-[11px] text-[#b5a699]">{item.subtitle}</div>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#847366]" />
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
            <h2 className="font-display text-sm font-bold text-[#f4eae0]">Backlog Automation Scheduler</h2>
            <p className="text-[11px] text-[#b5a699]">Auto-generate daily or weekday PRO & metadata review sprints</p>
          </div>
          {schedulerOpen ? <ChevronUp className="h-4 w-4 text-[#e8863c]" /> : <ChevronDown className="h-4 w-4 text-[#b5a699]" />}
        </button>

        {schedulerOpen && (
          <div className="mt-4 space-y-3 border-t border-[#2e221b] pt-3">
            <div className="flex flex-wrap gap-1.5">
              <SelectablePill label="14-Day Sprint" selected={false} onClick={() => applyPresetDays(14)} />
              <SelectablePill label="30-Day Sprint" selected={false} onClick={() => applyPresetDays(30)} />
              <SelectablePill label="Daily" selected={schedFreq === 'Daily'} onClick={() => setSchedFreq('Daily')} />
              <SelectablePill label="Weekdays" selected={schedFreq === 'Weekdays'} onClick={() => setSchedFreq('Weekdays')} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-[11px] text-[#b5a699]">
                Start Date
                <input
                  type="date"
                  value={schedStart}
                  onChange={(e) => setSchedStart(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#0e0a08] px-3 py-2 text-xs text-[#f4eae0]"
                />
              </label>
              <label className="text-[11px] text-[#b5a699]">
                End Date
                <input
                  type="date"
                  value={schedEnd}
                  onChange={(e) => setSchedEnd(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#0e0a08] px-3 py-2 text-xs text-[#f4eae0]"
                />
              </label>
            </div>

            <div>
              <div className="mb-1.5 text-[11px] text-[#b5a699]">Organizations</div>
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
              className="w-full rounded-xl bg-[#e8863c] py-2.5 text-xs font-bold text-[#120d0a] hover:bg-[#f29d5b] cursor-pointer"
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
            <h2 className="font-display text-sm font-bold text-[#f4eae0]">Studio & Artist Visuals</h2>
            <p className="text-[11px] text-[#b5a699]">Lukulu studio, Phushi Plan & artist photography</p>
          </div>
          {assetsOpen ? <ChevronUp className="h-4 w-4 text-[#e8863c]" /> : <ChevronDown className="h-4 w-4 text-[#b5a699]" />}
        </button>

        {assetsOpen && (
          <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-[#2e221b] pt-3 sm:grid-cols-4">
            {STUDIO_ASSETS.map((img) => (
              <div
                key={img.src}
                className="group relative overflow-hidden rounded-xl border border-[#2e221b] bg-[#120d0a]"
              >
                <img
                  src={img.src}
                  alt={img.title}
                  className="h-32 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="p-2.5">
                  <div className="text-xs font-bold text-[#f4eae0]">{img.title}</div>
                  <div className="text-[10px] text-[#b5a699]">{img.sub}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </LukuluGlassCard>
    </div>
  );
};
