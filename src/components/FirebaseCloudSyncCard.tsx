import React, { useEffect, useState } from 'react';
import { Cloud, CloudUpload, Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import { useLukulu } from '../context/LukuluContext';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  CloudSyncStatusMeta,
  fetchCloudSyncStatus,
  pushLukuluSnapshotToFirestore,
  testConnection,
} from '../services/firebaseDb';
import { LukuluGlassCard, StatusPill } from './LukuluUI';

export const FirebaseCloudSyncCard: React.FC = () => {
  const {
    tracks,
    tasks,
    invites,
    radioPitches,
    brandDeals,
    socialPosts,
    royaltyStatements,
    approvals,
    notify,
  } = useLukulu();
  const { user, linkedAccounts } = useWorkspace();

  const [connState, setConnState] = useState<'checking' | 'online' | 'offline'>('checking');
  const [connNote, setConnNote] = useState<string>('Checking Firestore...');
  const [syncMeta, setSyncMeta] = useState<CloudSyncStatusMeta | null>(null);
  const [syncing, setSyncing] = useState(false);

  const loadMeta = async () => {
    try {
      const meta = await fetchCloudSyncStatus();
      setSyncMeta(meta);
    } catch {
      // Errors are logged inside handleFirestoreError
    }
  };

  useEffect(() => {
    let active = true;
    testConnection().then((res) => {
      if (!active) return;
      setConnState(res.ok ? 'online' : 'offline');
      setConnNote(res.message);
    });
    if (user) {
      loadMeta();
    } else {
      setSyncMeta(null);
    }
    return () => {
      active = false;
    };
  }, [user]);

  const handleSyncNow = async () => {
    if (!user) {
      notify('Sign in with Google Workspace to back up to Firebase Firestore.', 'info');
      return;
    }
    setSyncing(true);
    try {
      const activePreset = localStorage.getItem('lukulu_hq_calm_preset_v1') || 'Overview';
      const summary = await pushLukuluSnapshotToFirestore({
        tracks,
        tasks,
        invites,
        radioPitches,
        brandDeals,
        socialPosts,
        royaltyStatements,
        approvals,
        activePreset,
        linkedEmails: linkedAccounts.map((a) => a.email),
      });
      await loadMeta();
      notify(`Backed up ${summary.pushedCount} label records to Firestore.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Cloud sync failed.';
      notify(msg, 'error');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <LukuluGlassCard className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#c87a32]/40 bg-[#c87a32]/15 text-[#f2aa6b]">
            <Cloud className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-xs font-bold tracking-wider text-[#f4eae0]">
                FIREBASE FIRESTORE CLOUD SYNC
              </h3>
              <StatusPill
                text={connState === 'online' ? 'CONNECTED' : connState === 'offline' ? 'OFFLINE' : 'CHECKING'}
                tone={connState === 'online' ? 'green' : connState === 'offline' ? 'amber' : 'muted'}
              />
            </div>
            <p className="mt-1 text-[11px] text-[#c7b29d]">
              {connNote} · Owner-isolated backup for catalog, tasks, CRM, radio pitches, deals, socials, royalties & approvals. Platform Vault passwords stay encrypted local-only.
            </p>
            {syncMeta?.updatedAtIso && (
              <p className="mt-1 flex items-center gap-1.5 text-[10px] text-[#9b8570]">
                <ShieldCheck className="h-3 w-3 text-[#4ade80]" />
                Last synced {new Date(syncMeta.updatedAtIso).toLocaleString()} ({syncMeta.trackCount} tracks · {syncMeta.taskCount} tasks · {syncMeta.inviteCount} invites · {syncMeta.radioPitchCount} pitches)
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {user && (
            <button
              type="button"
              onClick={loadMeta}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-[#d6c2ae] transition hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw className="h-3 w-3" />
              Status
            </button>
          )}
          <button
            type="button"
            onClick={handleSyncNow}
            disabled={syncing || !user || connState === 'offline'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#c87a32]/50 bg-[#c87a32]/20 px-3 py-1.5 text-[11px] font-semibold text-[#f2aa6b] transition hover:bg-[#c87a32]/30 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {syncing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CloudUpload className="h-3.5 w-3.5" />}
            {syncing ? 'Syncing...' : 'Sync Snapshot'}
          </button>
        </div>
      </div>
    </LukuluGlassCard>
  );
};
