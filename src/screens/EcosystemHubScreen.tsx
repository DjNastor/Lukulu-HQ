import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  GitBranch,
  Mail,
  RefreshCw,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { IntegrationConnectionEntity, LabelReferenceData } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import { buildVCard, downloadTextFile, openExternalUrl, openMailto } from '../utils/browserActions';
import { LukuluGlassCard, SelectablePill, StatusPill } from '../components/LukuluUI';

export const EcosystemHubScreen: React.FC = () => {
  const {
    profile,
    integrations,
    githubInfo,
    verifyingAll,
    updateProfile,
    verifyAllIntegrations,
    toggleIntegrationSessionVerified,
    syncGithubRepo,
    exportFullBackupJson,
    importFullBackupJson,
    exportTasksIcs,
    notify,
  } = useLukulu();

  const [search, setSearch] = useState('');
  const [setupTab, setSetupTab] = useState<'The Office' | 'Android' | 'PC'>('The Office');
  const backupInputRef = useRef<HTMLInputElement>(null);

  const filteredIntegrations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return integrations;
    return integrations.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.summary.toLowerCase().includes(q)
    );
  }, [integrations, search]);

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importFullBackupJson(text, false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Invalid backup JSON.', 'error');
    }
    e.target.value = '';
  };

  const launchIntegration = (conn: IntegrationConnectionEntity) => {
    if (conn.actionType === 'EMAIL') {
      openMailto(conn.targetHandle, `Lukulu HQ - ${conn.name}`, '');
    } else if (conn.actionType === 'CALENDAR') {
      exportTasksIcs();
    } else if (conn.actionType === 'CONTACTS') {
      const vcf = buildVCard('DJ Nastor / Lukulu Recordings', 'lukulurecordings@gmail.com', '+27 73 093 3554', 'Lukulu Recordings', 'Founder / Producer / A&R');
      downloadTextFile(vcf, 'lukulu-recordings.vcf', 'text/vcard');
      notify('vCard contact downloaded.', 'success');
    } else if (conn.actionType === 'GITHUB_SYNC') {
      syncGithubRepo();
    } else if (conn.endpointUrl) {
      openExternalUrl(conn.endpointUrl);
    }
  };

  return (
    <div className="space-y-4">
      {/* Workspace Account & Backup */}
      <LukuluGlassCard hero>
        <h1 className="font-display text-lg font-bold text-[#F4F4F4]">ECOSYSTEM HUB</h1>
        <p className="text-[10px] text-[#939393]">Workspace account, JSON backup, GitHub sync & 23 portals</p>

        <div className="mt-3">
          <div className="mb-1.5 text-[10px] font-semibold uppercase text-[#6B655E]">Portal Account</div>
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

        <label className="mt-3 flex items-center gap-2 text-xs text-[#F4F4F4]">
          <input
            type="checkbox"
            checked={profile.autoCreate}
            onChange={(e) => updateProfile({ autoCreate: e.target.checked })}
            className="accent-[#C6FF00]"
          />
          Auto-create metadata task when adding tracks missing ISRC / UPC
        </label>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportFullBackupJson}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#C6FF00] px-3 py-2 text-xs font-bold text-black cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export Backup JSON
          </button>
          <input ref={backupInputRef} type="file" accept=".json,application/json" className="hidden" onChange={handleImportBackup} />
          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#333333] bg-[#1A1A1A] px-3 py-2 text-xs font-semibold text-[#F4F4F4] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" /> Import Backup JSON
          </button>
        </div>
      </LukuluGlassCard>

      {/* GitHub Sync & Verify All */}
      <LukuluGlassCard>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-[#C6FF00]" />
            <h2 className="font-display text-sm font-bold text-[#F4F4F4]">LIVE SYNC & PORTAL CHECKS</h2>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={syncGithubRepo}
              className="inline-flex items-center gap-1 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-3 py-1.5 text-[11px] font-bold text-[#D4AF37] cursor-pointer"
            >
              <GitBranch className="h-3.5 w-3.5" /> GitHub Sync
            </button>
            <button
              type="button"
              disabled={verifyingAll}
              onClick={verifyAllIntegrations}
              className="inline-flex items-center gap-1 rounded-xl border border-[#C6FF00]/40 bg-[#C6FF00]/15 px-3 py-1.5 text-[11px] font-bold text-[#C6FF00] disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${verifyingAll ? 'animate-spin' : ''}`} />
              {verifyingAll ? 'Verifying...' : 'Verify All'}
            </button>
          </div>
        </div>

        {githubInfo && (
          <div className="mt-3 rounded-xl border border-[#252525] bg-[#0D0D0D] p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-[#C6FF00]">{githubInfo.fullName}</strong>
              <div className="flex gap-2">
                <StatusPill text={`${githubInfo.defaultBranch}`} tone="muted" />
                <StatusPill text={`${githubInfo.openIssues} issues`} tone="gold" />
              </div>
            </div>
            {githubInfo.issues.length > 0 && (
              <div className="mt-2 space-y-1">
                {githubInfo.issues.slice(0, 5).map((iss) => (
                  <button
                    key={iss.number}
                    type="button"
                    onClick={() => openExternalUrl(iss.url)}
                    className="flex w-full items-center justify-between rounded-lg bg-[#1A1A1A] px-2.5 py-1.5 text-left text-[11px] text-[#F4F4F4] hover:text-[#C6FF00] cursor-pointer"
                  >
                    <span className="truncate">#{iss.number} {iss.title}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </LukuluGlassCard>

      {/* Searchable 23 Integrations */}
      <LukuluGlassCard>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-[#F4F4F4]">
            INTEGRATIONS ({filteredIntegrations.length})
          </h2>
        </div>
        <div className="mt-2.5 relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#939393]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search portal, category, or summary..."
            className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] py-2 pl-9 pr-3 text-xs text-[#F4F4F4]"
          />
        </div>

        <div className="mt-3 space-y-2">
          {filteredIntegrations.map((conn) => (
            <div
              key={conn.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-[#252525] bg-[#1A1A1A] p-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#F4F4F4]">{conn.name}</span>
                  <StatusPill text={conn.category} tone="muted" />
                  <StatusPill
                    text={conn.status}
                    tone={conn.status === 'Active' ? 'green' : conn.status === 'Offline' ? 'coral' : 'gold'}
                  />
                  {conn.sessionVerified && <ShieldCheck className="h-3.5 w-3.5 text-[#4ADE80]" />}
                </div>
                <div className="mt-0.5 text-[10px] text-[#939393]">{conn.summary}</div>
                {conn.liveDetail && <div className="mt-0.5 text-[10px] text-[#D4AF37]">{conn.liveDetail}</div>}
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => toggleIntegrationSessionVerified(conn.id)}
                  className={`rounded-lg border p-2 cursor-pointer ${
                    conn.sessionVerified
                      ? 'border-[#4ADE80]/50 bg-[#4ADE80]/15 text-[#4ADE80]'
                      : 'border-[#252525] bg-[#141414] text-[#6B655E]'
                  }`}
                  title="Toggle session verified"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => launchIntegration(conn)}
                  className="rounded-lg border border-[#C6FF00]/40 bg-[#C6FF00]/15 p-2 text-[#C6FF00] cursor-pointer"
                  title="Open integration"
                >
                  {conn.actionType === 'EMAIL' ? <Mail className="h-3.5 w-3.5" /> : <ExternalLink className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          ))}
        </div>
      </LukuluGlassCard>

      {/* Setup Tabs */}
      <LukuluGlassCard>
        <h2 className="font-display text-base font-bold text-[#F4F4F4]">HQ SETUP & REFERENCE</h2>
        <div className="mt-2.5 flex gap-1.5">
          {(['The Office', 'Android', 'PC'] as const).map((t) => (
            <SelectablePill key={t} label={t} selected={setupTab === t} onClick={() => setSetupTab(t)} />
          ))}
        </div>
        <div className="mt-3 rounded-xl border border-[#252525] bg-[#0D0D0D] p-3 text-xs leading-relaxed text-[#939393]">
          {setupTab === 'The Office' &&
            'Shared master workspace for Durban / Johannesburg operations. Keep Drive folder 10 - Expand permanent for Hollard/FNB/SPAR handoffs and run weekly SAMRO/CAPASSO/SAMPRA sprints.'}
          {setupTab === 'Android' &&
            'Add this web HQ to your home screen for quick field access during gigs, studio mastering reviews, and radio follow-ups. All 1,336+ tracks persist locally in IndexedDB.'}
          {setupTab === 'PC' &&
            'Use the desktop navigation rail for wide-screen catalog CSV imports, Recharts analytics exports, and AES-256-GCM .lvault encrypted backups.'}
        </div>
      </LukuluGlassCard>

      {/* Ecosystem Nodes Explorer */}
      <div className="space-y-2.5">
        <h2 className="font-display text-base font-bold text-[#F4F4F4]">ECOSYSTEM NODES</h2>
        {LabelReferenceData.ecosystemNodes.map((node) => (
          <LukuluGlassCard key={node.id}>
            <StatusPill text={node.tier} tone="gold" />
            <h3 className="mt-1.5 font-display text-sm font-bold text-white">{node.title}</h3>
            <div className="text-[10px] text-[#C6FF00]">{node.subtitle}</div>
            <p className="mt-1.5 text-xs text-[#939393]">{node.role}</p>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] text-[#F4F4F4]">
              {node.signals.map((sig) => (
                <li key={sig}>{sig}</li>
              ))}
            </ul>
            <div className="mt-2 text-[10px] text-[#D4AF37]">{node.anchors}</div>
          </LukuluGlassCard>
        ))}
      </div>
    </div>
  );
};
