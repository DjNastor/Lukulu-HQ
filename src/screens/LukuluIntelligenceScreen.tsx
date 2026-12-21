import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  PlugZap,
  Radio,
  Sparkles,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { useLukulu } from '../context/LukuluContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { useOperations } from '../context/OperationsContext';
import { CONSOLIDATED_CATALOG_STATS } from '../data/consolidatedCatalog464';
import { buildLukuluIntelligenceSnapshot, IntelligenceSignal } from '../utils/lukuluIntelligence';
import { buildIntegrationAdapters } from '../services/integrationAdapters';
import { IntegrationHealthState, IntelligenceItemStatus } from '../types/models';
import { LukuluGlassCard, ScreenHeader, StatusPill } from '../components/LukuluUI';

function statusTone(status: IntelligenceItemStatus): 'green' | 'amber' | 'coral' | 'blue' | 'muted' {
  switch (status) {
    case 'Completed':
      return 'green';
    case 'Verified':
      return 'blue';
    case 'Suggested':
      return 'amber';
    case 'Failed':
      return 'coral';
    case 'Pending Integration':
    default:
      return 'muted';
  }
}

function adapterTone(status: IntegrationHealthState): 'green' | 'amber' | 'coral' | 'blue' | 'muted' {
  switch (status) {
    case 'Connected':
      return 'green';
    case 'Authentication Required':
      return 'amber';
    case 'Pending Configuration':
      return 'blue';
    case 'Error':
      return 'coral';
    case 'Disconnected':
    case 'Unavailable':
    default:
      return 'muted';
  }
}

const SignalSection: React.FC<{
  title: string;
  subtitle: string;
  items: IntelligenceSignal[];
  onNavigate: (route: NonNullable<IntelligenceSignal['route']>) => void;
}> = ({ title, subtitle, items, onNavigate }) => (
  <LukuluGlassCard className="p-4">
    <div className="mb-3 flex items-center justify-between gap-2">
      <div>
        <h3 className="font-display text-sm font-bold text-[#f4eae0]">{title}</h3>
        <p className="text-[11px] text-[#b5a699]">{subtitle}</p>
      </div>
      <span className="text-xs font-semibold tabular-nums text-[#e8863c]">{items.length}</span>
    </div>

    {items.length === 0 ? (
      <div className="rounded-xl border border-[#463327]/60 bg-[#120d0a]/50 px-3 py-4 text-center text-xs text-[#9c8c7e]">
        No active items detected from current records.
      </div>
    ) : (
      <div className="space-y-2">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between gap-2 rounded-xl border border-[#463327]/80 bg-[#16100c]/80 p-3 sm:flex-row sm:items-center"
          >
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <StatusPill text={item.status} tone={statusTone(item.status)} />
                {item.priority === 'Critical' && <StatusPill text="Critical" tone="coral" />}
                {item.priority === 'High' && <StatusPill text="High" tone="amber" />}
              </div>
              <div className="text-xs font-semibold text-[#f4eae0]">{item.title}</div>
              <div className="mt-0.5 text-[11px] leading-relaxed text-[#b5a699]">{item.detail}</div>
            </div>
            {item.route && (
              <button
                type="button"
                onClick={() => onNavigate(item.route!)}
                className="lukulu-btn-secondary inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#c87a32]/40 px-2.5 py-1.5 text-[11px] font-semibold text-[#f4eae0] cursor-pointer"
              >
                <span>{item.ctaLabel || 'Open'}</span>
                <ArrowRight className="h-3 w-3 text-[#e8863c]" />
              </button>
            )}
          </div>
        ))}
      </div>
    )}
  </LukuluGlassCard>
);

export const LukuluIntelligenceScreen: React.FC = () => {
  const {
    tracks,
    tasks,
    approvals,
    invites,
    brandDeals,
    royaltyStatements,
    radioPitches,
    integrations,
    setRoute,
  } = useLukulu();
  const { needsAuth, user } = useWorkspace();
  const {
    djCampaigns,
    radioDirectory,
    playlistOpportunities,
    automationRules,
    toggleAutomationRule,
  } = useOperations();

  const workspaceConnected = !needsAuth;

  const snapshot = useMemo(
    () =>
      buildLukuluIntelligenceSnapshot({
        tracks,
        tasks,
        approvals,
        invites,
        brandDeals,
        royaltyStatements,
        radioPitches,
        djCampaigns,
        playlistOpportunities,
        workspaceConnected,
      }),
    [
      tracks,
      tasks,
      approvals,
      invites,
      brandDeals,
      royaltyStatements,
      radioPitches,
      djCampaigns,
      playlistOpportunities,
      workspaceConnected,
    ]
  );

  const adapters = useMemo(
    () =>
      buildIntegrationAdapters({
        workspaceConnected,
        workspaceUserEmail: user?.email || undefined,
        tracksCount: tracks.length,
        consolidatedCount: CONSOLIDATED_CATALOG_STATS.unique_isrc,
        radioDirectoryCount: radioDirectory.length,
        radioPitchesCount: radioPitches.length,
        playlistOppCount: playlistOpportunities.length,
        royaltyCount: royaltyStatements.length,
        djCampaignCount: djCampaigns.length,
        existingIntegrations: integrations,
      }),
    [
      workspaceConnected,
      user?.email,
      tracks.length,
      radioDirectory.length,
      radioPitches.length,
      playlistOpportunities.length,
      royaltyStatements.length,
      djCampaigns.length,
      integrations,
    ]
  );

  return (
    <div className="space-y-5">
      <ScreenHeader
        eyebrow="Central Operations Intelligence"
        title="LUKULU INTELLIGENCE"
        subtitle="Central operational intelligence powered strictly by live catalog, task, approval, promo, radio, playlist, and royalty records."
        action={
          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
            <StatusPill text="Verified" tone="blue" />
            <StatusPill text="Suggested" tone="amber" />
            <StatusPill text="Pending Integration" tone="muted" />
            <StatusPill text="Failed" tone="coral" />
            <StatusPill text="Completed" tone="green" />
          </div>
        }
      />

      {/* Executive Telemetry Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="lukulu-kpi-tile p-3.5">
          <div className="text-[10px] uppercase tracking-wider text-[#b5a699]">Avg Readiness</div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#e8863c]">
            {snapshot.summary.averageReadiness}%
          </div>
        </div>
        <div className="lukulu-kpi-tile p-3.5">
          <div className="text-[10px] uppercase tracking-wider text-[#b5a699]">Overdue Tasks</div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#ff9386]">
            {snapshot.summary.overdueTasks}
          </div>
        </div>
        <div className="lukulu-kpi-tile p-3.5">
          <div className="text-[10px] uppercase tracking-wider text-[#b5a699]">Approvals</div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#f2a86e]">
            {snapshot.summary.pendingApprovals}
          </div>
        </div>
        <div className="lukulu-kpi-tile p-3.5">
          <div className="text-[10px] uppercase tracking-wider text-[#b5a699]">DJ Active / Sent</div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#f4eae0]">
            {snapshot.summary.djActiveCampaigns}
          </div>
        </div>
        <div className="lukulu-kpi-tile p-3.5">
          <div className="text-[10px] uppercase tracking-wider text-[#b5a699]">Radio Overdue</div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#f2a86e]">
            {snapshot.summary.radioOverdueFollowUps}
          </div>
        </div>
        <div className="lukulu-kpi-tile p-3.5">
          <div className="text-[10px] uppercase tracking-wider text-[#b5a699]">Playlist Confirmed</div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#6ee79c]">
            {snapshot.summary.playlistConfirmed}
          </div>
        </div>
      </div>

      {/* 9-Section Intelligence Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        <SignalSection
          title="1. Today's Priorities"
          subtitle="Critical blockers & actions requiring attention today"
          items={snapshot.todaysPriorities}
          onNavigate={setRoute}
        />
        <SignalSection
          title="2. Pending Approvals"
          subtitle="Governance gates & DJ campaigns awaiting explicit sign-off"
          items={snapshot.pendingApprovals}
          onNavigate={setRoute}
        />
        <SignalSection
          title="3. Outstanding Actions"
          subtitle="Unreconciled royalties, overdue invites & pending connections"
          items={snapshot.outstandingActions}
          onNavigate={setRoute}
        />
        <SignalSection
          title="4. Promotion Campaign Status"
          subtitle="DJ promo lifecycle & Promoly integration reality"
          items={snapshot.promotionStatus}
          onNavigate={setRoute}
        />
        <SignalSection
          title="5. Radio Submission Status"
          subtitle="Active pitches & overdue station follow-ups"
          items={snapshot.radioStatus}
          onNavigate={setRoute}
        />
        <SignalSection
          title="6. Playlist Opportunities"
          subtitle="Confirmed placements separated from open pitches"
          items={snapshot.playlistOpportunities}
          onNavigate={setRoute}
        />
        <SignalSection
          title="7. Catalog Issues"
          subtitle="Missing ISRC, UPC, dates & 464-track PRO HQ status"
          items={snapshot.catalogIssues}
          onNavigate={setRoute}
        />
        <SignalSection
          title="8. Upcoming Deadlines (7 Days)"
          subtitle="Scheduled tasks & campaign launch dates"
          items={snapshot.upcomingDeadlines}
          onNavigate={setRoute}
        />
      </div>

      <SignalSection
        title="9. Recommended Next Actions"
        subtitle="Explainable suggestions computed strictly from current records"
        items={snapshot.recommendedNextActions}
        onNavigate={setRoute}
      />

      {/* Integration Adapters Matrix */}
      <LukuluGlassCard className="p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#f4eae0]">
              <PlugZap className="h-4 w-4 text-[#e8863c]" />
              Integration Adapters & Capability Matrix
            </h2>
            <p className="text-xs text-[#b5a699]">
              Honest live connection status — platforms without public APIs are explicitly flagged as manual workflows.
            </p>
          </div>
          <span className="text-[10px] text-[#9c8c7e]">
            Updated {new Date(snapshot.generatedAtIso).toLocaleTimeString()}
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {adapters.map((a) => (
            <div
              key={a.id}
              className="flex flex-col justify-between rounded-xl border border-[#463327]/80 bg-[#150f0b]/85 p-3.5"
            >
              <div>
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#f4eae0]">{a.name}</div>
                    <div className="text-[10px] uppercase tracking-wider text-[#b38b42]">{a.category}</div>
                  </div>
                  <StatusPill text={a.status} tone={adapterTone(a.status)} />
                </div>

                <div className="mb-2 text-[11px] text-[#cbb8a4]">
                  <span className="font-semibold text-[#f4eae0]">Auth:</span> {a.authStatus}
                </div>

                <ul className="mb-2 space-y-1 text-[11px] text-[#b5a699]">
                  {a.capabilities.map((cap, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#c87a32]" />
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>

                <div className="mb-3 rounded-lg border border-[#463327]/60 bg-[#0f0a07]/70 p-2 text-[10px] text-[#9c8c7e]">
                  {a.limitations}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-[#463327]/50 pt-2.5">
                {a.availableActions.map((act, idx) =>
                  act.route ? (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setRoute(act.route!)}
                      className="lukulu-btn-secondary inline-flex items-center gap-1 rounded-lg border border-[#c87a32]/40 px-2.5 py-1 text-[11px] font-semibold text-[#f4eae0] cursor-pointer"
                    >
                      <span>{act.label}</span>
                      <ArrowRight className="h-3 w-3 text-[#e8863c]" />
                    </button>
                  ) : (
                    <a
                      key={idx}
                      href={act.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#221914] px-2.5 py-1 text-[11px] font-medium text-[#cbb8a4] hover:border-[#e8863c] hover:text-[#f4eae0]"
                    >
                      <span>{act.label}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      </LukuluGlassCard>

      {/* Event-Driven Automation Rules */}
      <LukuluGlassCard className="p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#f4eae0]">
              <Sparkles className="h-4 w-4 text-[#e8863c]" />
              Event-Driven Automation Rules
            </h2>
            <p className="text-xs text-[#b5a699]">
              Automatically creates follow-up and readiness tasks inside Calendar & Tasks when label events occur.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          {automationRules.map((rule) => (
            <div
              key={rule.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-[#463327]/80 bg-[#150f0b]/85 p-3 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#f4eae0]">{rule.name}</span>
                  <StatusPill text={rule.enabled ? 'Enabled' : 'Paused'} tone={rule.enabled ? 'green' : 'muted'} />
                  {rule.requiresApproval && <StatusPill text="Approval Gate" tone="amber" />}
                </div>
                <p className="mt-1 text-[11px] text-[#b5a699]">{rule.description}</p>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-[10px] text-[#9c8c7e]">
                  <span className="inline-flex items-center gap-1">
                    <Radio className="h-3 w-3 text-[#c87a32]" />
                    Trigger: {rule.triggerEvent}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Runs: {rule.runCount}
                  </span>
                  {rule.lastTriggeredIso && <span>Last run: {rule.lastTriggeredIso}</span>}
                </div>
              </div>

              <button
                type="button"
                onClick={() => toggleAutomationRule(rule.id)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#463327] bg-[#221914] px-3 py-1.5 text-xs font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
              >
                {rule.enabled ? (
                  <>
                    <ToggleRight className="h-4 w-4 text-[#4ade80]" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <ToggleLeft className="h-4 w-4 text-[#9c8c7e]" />
                    <span>Enable</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#463327]/50 bg-[#0f0a07]/70 p-2.5 text-[11px] text-[#9c8c7e]">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c87a32]" />
          <span>
            Automation rules only generate internal HQ tasks and approval gates — external promotional emails or submissions are never sent automatically without human confirmation.
          </span>
        </div>
      </LukuluGlassCard>
    </div>
  );
};
