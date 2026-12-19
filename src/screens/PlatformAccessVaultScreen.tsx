import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FolderPlus,
  Grid2X2,
  History,
  KeyRound,
  List,
  Lock,
  LockOpen,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { VaultConstants, VaultFilterMode, VaultPlatformEntity } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import {
  evaluatePasswordStrength,
  generateStrongPassword,
  maskEmail,
} from '../utils/vaultCrypto';
import { copyTextToClipboard } from '../utils/browserActions';
import {
  LukuluGlassCard,
  ModalDialog,
  SelectablePill,
  StatusPill,
  VaultPlatformBadge,
} from '../components/LukuluUI';

export const PlatformAccessVaultScreen: React.FC = () => {
  const {
    profile,
    vaultCategories,
    vaultPlatforms,
    vaultAuditLogs,
    vaultUnlocked,
    hasMasterPasscode,
    autoLockRemainingSeconds,
    clipboardClearRemainingSeconds,
    lockoutSeconds,
    lockVault,
    unlockVaultWithPasscode,
    setupOrChangePasscode,
    unlockVaultWithSession,
    setVaultRole,
    setAutoLockMinutes,
    decryptVaultPassword,
    copyVaultPassword,
    saveVaultPlatform,
    deleteVaultPlatform,
    toggleVaultFavorite,
    openVaultWebsite,
    createVaultCategory,
    exportEncryptedVaultBackup,
    importEncryptedVaultBackup,
    notify,
  } = useLukulu();

  const activeRole = profile.vaultRole || 'Admin';
  const canEdit = activeRole === 'Admin' || activeRole === 'Operator';
  const canAdmin = activeRole === 'Admin';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [filterMode, setFilterMode] = useState<VaultFilterMode>('ALL');
  const [isCardView, setIsCardView] = useState(true);
  const [showAuditTab, setShowAuditTab] = useState(false);

  // Dialogs
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeError, setPasscodeError] = useState('');

  const [securityOpen, setSecurityOpen] = useState(false);
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [backupPass, setBackupPass] = useState('');
  const [includeCreds, setIncludeCreds] = useState(true);
  const importFileRef = useRef<HTMLInputElement>(null);

  const [catOpen, setCatOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<VaultPlatformEntity | null>(null);
  const [pName, setPName] = useState('');
  const [pUrl, setPUrl] = useState('');
  const [pCat, setPCat] = useState<string>(VaultConstants.CAT_DISTRIBUTION);
  const [pLabel, setPLabel] = useState('Primary Account');
  const [pUser, setPUser] = useState('');
  const [pEmail, setPEmail] = useState('');
  const [pPass, setPPass] = useState('');
  const [pShowPass, setPShowPass] = useState(false);
  const [pMfa, setPMfa] = useState(false);
  const [pDesc, setPDesc] = useState('');
  const [pNotes, setPNotes] = useState('');
  const [pRef, setPRef] = useState('');
  const [pFav, setPFav] = useState(false);
  const [pError, setPError] = useState('');

  const [revealedMap, setRevealedMap] = useState<Record<string, string>>({});

  // Metrics & password reuse detection
  const metrics = useMemo(() => {
    const fpCounts = new Map<string, number>();
    let savedLogins = 0;
    let favorites = 0;
    let recent = 0;
    let strong = 0;
    let weakOrMod = 0;
    let unset = 0;
    let mfa = 0;

    for (const p of vaultPlatforms) {
      if (p.encryptedPassword) {
        savedLogins++;
        if (p.passwordFingerprint) {
          fpCounts.set(p.passwordFingerprint, (fpCounts.get(p.passwordFingerprint) ?? 0) + 1);
        }
      }
      if (p.isFavorite) favorites++;
      if (p.lastAccessedIso) recent++;
      if (p.mfaEnabled) mfa++;
      if (p.passwordStrength === 'Strong') strong++;
      else if (p.passwordStrength === 'Weak' || p.passwordStrength === 'Moderate') weakOrMod++;
      else unset++;
    }
    let reused = 0;
    for (const p of vaultPlatforms) {
      if (p.passwordFingerprint && (fpCounts.get(p.passwordFingerprint) ?? 0) > 1) reused++;
    }
    return {
      total: vaultPlatforms.length,
      savedLogins,
      favorites,
      recent,
      categories: vaultCategories.length,
      strong,
      weakOrMod,
      reused,
      unset,
      mfa,
    };
  }, [vaultPlatforms, vaultCategories]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vaultPlatforms.filter((p) => {
      if (selectedCategory !== 'All' && p.categoryName !== selectedCategory) return false;
      if (filterMode === 'FAVORITES' && !p.isFavorite) return false;
      if (filterMode === 'RECENT' && !p.lastAccessedIso) return false;
      if (filterMode === 'WITH_LOGIN' && !p.encryptedPassword) return false;
      if (!q) return true;
      return (
        p.platformName.toLowerCase().includes(q) ||
        p.websiteUrl.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q)
      );
    });
  }, [vaultPlatforms, selectedCategory, filterMode, searchQuery]);

  const openEditor = (target: VaultPlatformEntity | null) => {
    setEditing(target);
    setPName(target?.platformName ?? '');
    setPUrl(target?.websiteUrl ?? '');
    setPCat(target?.categoryName ?? VaultConstants.CAT_DISTRIBUTION);
    setPLabel(target?.accountLabel ?? 'Primary Account');
    setPUser(target?.username ?? '');
    setPEmail(target?.email ?? '');
    setPPass('');
    setPShowPass(false);
    setPMfa(target?.mfaEnabled ?? false);
    setPDesc(target?.description ?? '');
    setPNotes(target?.notes ?? '');
    setPRef(target?.accountRef ?? '');
    setPFav(target?.isFavorite ?? false);
    setPError('');
    setEditorOpen(true);
  };

  const handleSavePlatform = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await saveVaultPlatform({
      existingId: editing?.id ?? null,
      platformName: pName,
      websiteUrl: pUrl,
      categoryName: pCat,
      accountLabel: pLabel,
      username: pUser,
      email: pEmail,
      plainPassword: pPass,
      keepExistingWhenBlank: Boolean(editing),
      mfaEnabled: pMfa,
      description: pDesc,
      notes: pNotes,
      accountRef: pRef,
      isFavorite: pFav,
    });
    if (!res.ok) {
      setPError(res.error || 'Could not save platform.');
      return;
    }
    setEditorOpen(false);
  };

  const handleRevealToggle = async (platform: VaultPlatformEntity) => {
    if (!vaultUnlocked) {
      setUnlockOpen(true);
      return;
    }
    if (revealedMap[platform.id]) {
      setRevealedMap((prev) => {
        const next = { ...prev };
        delete next[platform.id];
        return next;
      });
      return;
    }
    const plain = await decryptVaultPassword(platform);
    if (plain) {
      setRevealedMap((prev) => ({ ...prev, [platform.id]: plain }));
    } else {
      notify('No saved password or decryption failed.', 'error');
    }
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await unlockVaultWithPasscode(passcodeInput);
    if (!res.ok) {
      setPasscodeError(res.error || 'Incorrect passcode.');
      return;
    }
    setPasscodeInput('');
    setPasscodeError('');
    setUnlockOpen(false);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (backupPass.length < 8) {
      notify('Enter the backup passphrase (min 8 chars) first.', 'error');
      e.target.value = '';
      return;
    }
    const text = await file.text();
    await importEncryptedVaultBackup(text, backupPass);
    e.target.value = '';
  };

  const mm = Math.floor(autoLockRemainingSeconds / 60);
  const ss = String(autoLockRemainingSeconds % 60).padStart(2, '0');
  const strengthPreview = evaluatePasswordStrength(pPass);

  return (
    <div className="space-y-4">
      {/* Security Banner */}
      <LukuluGlassCard
        hero
        borderAccent={vaultUnlocked ? 'border-[#4ADE80]/45' : 'border-[#D4AF37]/40'}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-lg font-bold text-[#F4F4F4]">PLATFORM ACCESS VAULT</h1>
            <p className={`mt-0.5 text-[11px] font-medium ${vaultUnlocked ? 'text-[#4ADE80]' : 'text-[#D4AF37]'}`}>
              {vaultUnlocked
                ? `UNLOCKED • Auto-lock ${mm}:${ss} • Role: ${activeRole}`
                : `LOCKED • Credentials encrypted (AES-256-GCM) • Role: ${activeRole}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSecurityOpen(true)}
              className="rounded-xl border border-[#333333] bg-[#1A1A1A] p-2.5 text-[#D4AF37] hover:border-[#D4AF37] cursor-pointer"
              title="Security & Encrypted Backups"
            >
              <Shield className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => (vaultUnlocked ? lockVault() : setUnlockOpen(true))}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold cursor-pointer ${
                vaultUnlocked ? 'border border-[#333333] bg-[#1A1A1A] text-[#F4F4F4]' : 'bg-[#C6FF00] text-black hover:bg-[#DBFF5C]'
              }`}
            >
              {vaultUnlocked ? <Lock className="h-4 w-4" /> : <LockOpen className="h-4 w-4" />}
              {vaultUnlocked ? 'Lock' : 'Unlock'}
            </button>
          </div>
        </div>

        {clipboardClearRemainingSeconds > 0 && (
          <div className="mt-3 rounded-xl border border-[#C6FF00]/40 bg-[#C6FF00]/15 px-3 py-2 text-[11px] text-[#C6FF00]">
            Sensitive password in clipboard • Auto-clearing in {clipboardClearRemainingSeconds}s
          </div>
        )}
      </LukuluGlassCard>

      {/* KPIs */}
      <LukuluGlassCard>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: 'PLATFORMS', val: metrics.total, color: 'text-[#C6FF00]' },
            { label: 'LOGINS', val: metrics.savedLogins, color: 'text-[#4ADE80]' },
            { label: 'FAVORITES', val: metrics.favorites, color: 'text-[#D4AF37]' },
            { label: 'RECENT', val: metrics.recent, color: 'text-[#F4F4F4]' },
          ].map((k) => (
            <div key={k.label} className="rounded-xl border border-[#252525] bg-[#0D0D0D] p-2.5">
              <div className="text-[9px] font-semibold uppercase text-[#939393]">{k.label}</div>
              <div className={`font-display text-lg font-extrabold ${k.color}`}>{k.val}</div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <StatusPill text={`${metrics.categories} Categories`} tone="muted" />
          <StatusPill text={`${metrics.strong} Strong`} tone="green" />
          {metrics.weakOrMod > 0 && <StatusPill text={`${metrics.weakOrMod} Weak/Mod`} tone="coral" />}
          {metrics.reused > 0 && <StatusPill text={`${metrics.reused} Reused`} tone="coral" />}
          <StatusPill text={`${metrics.unset} Unset`} tone="muted" />
          <StatusPill text={`${metrics.mfa} MFA`} tone="lime" />
        </div>
      </LukuluGlassCard>

      {/* Search & Controls */}
      <LukuluGlassCard>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#939393]" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search platform, URL, category, username..."
              className="w-full rounded-[12px] border border-[#252525] bg-[#0D0D0D] py-2 pl-9 pr-3 text-xs text-[#F4F4F4] focus:border-[#C6FF00] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setIsCardView((v) => !v)}
            className="rounded-xl border border-[#252525] bg-[#1A1A1A] p-2 text-[#C6FF00] cursor-pointer"
            title="Toggle view"
          >
            {isCardView ? <List className="h-4 w-4" /> : <Grid2X2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setShowAuditTab((v) => !v)}
            className={`rounded-xl border p-2 cursor-pointer ${
              showAuditTab
                ? 'border-[#C6FF00] bg-[#C6FF00]/15 text-[#C6FF00]'
                : 'border-[#252525] bg-[#1A1A1A] text-[#D4AF37]'
            }`}
            title="Audit History"
          >
            <History className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {canEdit && (
            <button
              type="button"
              onClick={() => openEditor(null)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#C6FF00] px-4 py-2 text-xs font-bold text-black hover:bg-[#DBFF5C] cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Add New Platform
            </button>
          )}
          {canAdmin && (
            <button
              type="button"
              onClick={() => setCatOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#333333] bg-[#1A1A1A] px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:border-[#D4AF37] cursor-pointer"
            >
              <FolderPlus className="h-4 w-4" /> + Category
            </button>
          )}
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {(
            [
              ['ALL', 'All'],
              ['FAVORITES', 'Favorites'],
              ['RECENT', 'Recent'],
              ['WITH_LOGIN', 'Saved Logins'],
            ] as const
          ).map(([id, label]) => (
            <SelectablePill
              key={id}
              label={label}
              selected={filterMode === id && !showAuditTab}
              onClick={() => {
                setShowAuditTab(false);
                setFilterMode(id);
              }}
            />
          ))}
        </div>

        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
          <SelectablePill label="All Categories" selected={selectedCategory === 'All'} onClick={() => setSelectedCategory('All')} />
          {vaultCategories.map((c) => (
            <SelectablePill
              key={c.id}
              label={c.name}
              selected={selectedCategory === c.name}
              onClick={() => setSelectedCategory(c.name)}
            />
          ))}
        </div>
      </LukuluGlassCard>

      {/* Audit Log View */}
      {showAuditTab ? (
        <LukuluGlassCard>
          <h2 className="font-display text-sm font-bold text-[#D4AF37]">
            VAULT ACCESS & AUDIT HISTORY ({vaultAuditLogs.length})
          </h2>
          <div className="mt-3 space-y-2">
            {vaultAuditLogs.length === 0 && (
              <div className="text-xs text-[#939393]">No access events logged yet.</div>
            )}
            {vaultAuditLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#252525] bg-[#1A1A1A] px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#F4F4F4]">
                    {log.platformName} • {log.actionType}
                  </div>
                  <div className="truncate text-[10px] text-[#939393]">{log.detail}</div>
                </div>
                <span className="shrink-0 text-[10px] text-[#D4AF37]">
                  {new Date(log.timestampEpochMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        </LukuluGlassCard>
      ) : (
        /* Platform Grid / List */
        <div className={isCardView ? 'grid grid-cols-1 gap-3 sm:grid-cols-2' : 'space-y-2'}>
          {filtered.map((p) => {
            const revealed = revealedMap[p.id];
            return (
              <div
                key={p.id}
                className="rounded-[18px] border border-[#252525] bg-[#141414] p-3.5"
              >
                <div className="flex items-start gap-2.5">
                  <VaultPlatformBadge platformName={p.platformName} categoryName={p.categoryName} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-display text-sm font-bold text-[#F4F4F4]">
                        {p.platformName}
                      </span>
                      {p.mfaEnabled && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#4ADE80]" />}
                    </div>
                    <div className="truncate text-[10px] text-[#939393]">
                      {p.accountLabel} • {p.categoryName}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleVaultFavorite(p)}
                    className="p-1 text-[#D4AF37] cursor-pointer"
                    title="Favorite"
                  >
                    <Star className={`h-4 w-4 ${p.isFavorite ? 'fill-[#D4AF37]' : 'text-[#6B655E]'}`} />
                  </button>
                </div>

                <div className="mt-2.5 space-y-1 text-[11px]">
                  <div className="flex items-center justify-between text-[#939393]">
                    <span className="truncate">User: {p.username || '—'}</span>
                    {p.username && (
                      <button
                        type="button"
                        onClick={async () => {
                          await copyTextToClipboard(p.username);
                          notify('Username copied.', 'success');
                        }}
                        className="text-[#C6FF00] hover:underline cursor-pointer"
                      >
                        Copy
                      </button>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[#939393]">
                    <span className="truncate">Email: {vaultUnlocked ? p.email || '—' : maskEmail(p.email)}</span>
                    {p.email && (
                      <button
                        type="button"
                        onClick={async () => {
                          await copyTextToClipboard(p.email);
                          notify('Email copied.', 'success');
                        }}
                        className="text-[#C6FF00] hover:underline cursor-pointer"
                      >
                        Copy
                      </button>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <StatusPill
                      text={p.encryptedPassword ? p.passwordStrength : 'No Password'}
                      tone={
                        !p.encryptedPassword
                          ? 'muted'
                          : p.passwordStrength === 'Strong'
                            ? 'green'
                            : p.passwordStrength === 'Moderate'
                              ? 'gold'
                              : 'coral'
                      }
                    />
                    {revealed && <span className="truncate text-[10px] text-[#C6FF00]">{revealed}</span>}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => openVaultWebsite(p)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#C6FF00] px-2.5 py-1.5 text-[11px] font-bold text-black hover:bg-[#DBFF5C] cursor-pointer"
                  >
                    <ExternalLink className="h-3 w-3" /> Open
                  </button>
                  {p.encryptedPassword && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleRevealToggle(p)}
                        className="rounded-xl border border-[#333333] bg-[#1A1A1A] p-1.5 text-[#F4F4F4] cursor-pointer"
                        title="Reveal / hide password"
                      >
                        {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => copyVaultPassword(p)}
                        className="rounded-xl border border-[#333333] bg-[#1A1A1A] p-1.5 text-[#C6FF00] cursor-pointer"
                        title="Copy password"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openEditor(p)}
                      className="rounded-xl border border-[#333333] bg-[#1A1A1A] p-1.5 text-[#939393] hover:text-white cursor-pointer"
                      title="Edit platform"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {canAdmin && (
                    <button
                      type="button"
                      onClick={() => deleteVaultPlatform(p)}
                      className="rounded-xl border border-[#333333] bg-[#1A1A1A] p-1.5 text-[#FF6B5A] cursor-pointer"
                      title="Delete platform"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Unlock Dialog */}
      <ModalDialog
        open={unlockOpen}
        onClose={() => {
          setUnlockOpen(false);
          setPasscodeError('');
        }}
        title={hasMasterPasscode ? 'Unlock Vault' : 'Unlock Vault Session'}
        subtitle={
          hasMasterPasscode
            ? 'Enter your master passcode to reveal or copy encrypted passwords.'
            : 'No master passcode set yet. Unlock using your workspace session or set one in Security Settings.'
        }
        maxWidthClass="max-w-md"
      >
        {hasMasterPasscode ? (
          <form onSubmit={handleUnlockSubmit} className="space-y-3">
            {passcodeError && (
              <div className="rounded-xl border border-[#FF6B5A]/40 bg-[#FF6B5A]/15 px-3 py-2 text-xs text-[#FF6B5A]">
                {passcodeError}
              </div>
            )}
            <input
              type="password"
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder="Master passcode"
              className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2.5 text-xs text-[#F4F4F4]"
              autoFocus
            />
            {lockoutSeconds > 0 && (
              <div className="text-[11px] text-[#FF6B5A]">Lockout active: {lockoutSeconds}s remaining</div>
            )}
            <button
              type="submit"
              disabled={lockoutSeconds > 0}
              className="w-full rounded-xl bg-[#C6FF00] py-2.5 text-xs font-bold text-black disabled:opacity-40 cursor-pointer"
            >
              Unlock Vault
            </button>
          </form>
        ) : (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                unlockVaultWithSession();
                setUnlockOpen(false);
              }}
              className="w-full rounded-xl bg-[#C6FF00] py-2.5 text-xs font-bold text-black cursor-pointer"
            >
              Unlock with Active Session
            </button>
          </div>
        )}
      </ModalDialog>

      {/* Security & Encrypted Backup Dialog */}
      <ModalDialog
        open={securityOpen}
        onClose={() => setSecurityOpen(false)}
        title="Vault Security & Backups"
        subtitle="Role-based access, auto-lock timer, master passcode & AES-256 .lvault backups"
      >
        <div className="space-y-4">
          <div>
            <div className="mb-1.5 text-[11px] font-bold text-[#F4F4F4]">Active Role</div>
            <div className="flex gap-1.5">
              {VaultConstants.roles.map((r) => (
                <SelectablePill key={r} label={r} selected={activeRole === r} onClick={() => setVaultRole(r)} />
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-[11px] font-bold text-[#F4F4F4]">
              Auto-Lock Timer ({profile.vaultAutoLockMinutes} min)
            </div>
            <input
              type="range"
              min={1}
              max={30}
              value={profile.vaultAutoLockMinutes}
              onChange={(e) => setAutoLockMinutes(Number(e.target.value))}
              className="w-full accent-[#C6FF00]"
            />
          </div>

          <div className="space-y-2 rounded-xl border border-[#252525] bg-[#1A1A1A] p-3">
            <div className="text-xs font-bold text-[#F4F4F4]">
              {hasMasterPasscode ? 'Change Master Passcode' : 'Set Master Passcode (min 6 chars)'}
            </div>
            {hasMasterPasscode && (
              <input
                type="password"
                value={curPass}
                onChange={(e) => setCurPass(e.target.value)}
                placeholder="Current passcode"
                className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]"
              />
            )}
            <input
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="New master passcode (min 6 chars)"
              className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]"
            />
            <button
              type="button"
              onClick={async () => {
                const res = await setupOrChangePasscode(newPass, curPass);
                if (!res.ok) notify(res.error || 'Could not update passcode.', 'error');
                else {
                  setCurPass('');
                  setNewPass('');
                }
              }}
              className="w-full rounded-xl bg-[#C6FF00] py-2 text-xs font-bold text-black cursor-pointer"
            >
              Save Master Passcode
            </button>
          </div>

          <div className="space-y-2 rounded-xl border border-[#252525] bg-[#1A1A1A] p-3">
            <div className="text-xs font-bold text-[#D4AF37]">Encrypted .lvault Backup</div>
            <input
              type="password"
              value={backupPass}
              onChange={(e) => setBackupPass(e.target.value)}
              placeholder="Backup passphrase (min 8 chars)"
              className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]"
            />
            <label className="flex items-center gap-2 text-[11px] text-[#939393]">
              <input
                type="checkbox"
                checked={includeCreds}
                onChange={(e) => setIncludeCreds(e.target.checked)}
                className="accent-[#C6FF00]"
              />
              Include encrypted passwords inside wrapped envelope
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => exportEncryptedVaultBackup(backupPass, includeCreds)}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/15 py-2 text-xs font-bold text-[#D4AF37] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Export .lvault
              </button>
              <input ref={importFileRef} type="file" accept=".lvault,.txt" className="hidden" onChange={handleImportFile} />
              <button
                type="button"
                onClick={() => importFileRef.current?.click()}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#333333] bg-[#141414] py-2 text-xs font-bold text-[#F4F4F4] cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" /> Import .lvault
              </button>
            </div>
          </div>
        </div>
      </ModalDialog>

      {/* Add Category Dialog */}
      <ModalDialog open={catOpen} onClose={() => setCatOpen(false)} title="Create Vault Category" maxWidthClass="max-w-md">
        <div className="space-y-3">
          <input
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="Category name"
            className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]"
          />
          <input
            value={catDesc}
            onChange={(e) => setCatDesc(e.target.value)}
            placeholder="Description"
            className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]"
          />
          <button
            type="button"
            onClick={async () => {
              const res = await createVaultCategory(catName, catDesc);
              if (!res.ok) notify(res.error || 'Error creating category', 'error');
              else {
                setCatName('');
                setCatDesc('');
                setCatOpen(false);
              }
            }}
            className="w-full rounded-xl bg-[#C6FF00] py-2 text-xs font-bold text-black cursor-pointer"
          >
            Save Category
          </button>
        </div>
      </ModalDialog>

      {/* Add / Edit Platform Dialog */}
      <ModalDialog
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editing ? `Edit ${editing.platformName}` : 'Add Platform to Vault'}
        subtitle="Passwords are encrypted locally with AES-256-GCM before saving."
      >
        <form onSubmit={handleSavePlatform} className="space-y-3">
          {pError && (
            <div className="rounded-xl border border-[#FF6B5A]/40 bg-[#FF6B5A]/15 px-3 py-2 text-xs text-[#FF6B5A]">
              {pError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-[11px] text-[#939393]">
              Platform Name *
              <input value={pName} onChange={(e) => setPName(e.target.value)} className="mt-1 w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]" required />
            </label>
            <label className="text-[11px] text-[#939393]">
              Website URL *
              <input value={pUrl} onChange={(e) => setPUrl(e.target.value)} placeholder="https://..." className="mt-1 w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]" required />
            </label>
            <label className="text-[11px] text-[#939393]">
              Category
              <select value={pCat} onChange={(e) => setPCat(e.target.value)} className="mt-1 w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]">
                {vaultCategories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className="text-[11px] text-[#939393]">
              Account Label
              <input value={pLabel} onChange={(e) => setPLabel(e.target.value)} className="mt-1 w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]" />
            </label>
            <label className="text-[11px] text-[#939393]">
              Username
              <input value={pUser} onChange={(e) => setPUser(e.target.value)} className="mt-1 w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]" />
            </label>
            <label className="text-[11px] text-[#939393]">
              Email
              <input value={pEmail} onChange={(e) => setPEmail(e.target.value)} className="mt-1 w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]" />
            </label>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-[#939393]">
              <span>Password {editing ? '(leave blank to keep existing)' : ''}</span>
              {pPass && <StatusPill text={strengthPreview} tone={strengthPreview === 'Strong' ? 'green' : strengthPreview === 'Moderate' ? 'gold' : 'coral'} />}
            </div>
            <div className="flex gap-1.5">
              <input
                type={pShowPass ? 'text' : 'password'}
                value={pPass}
                onChange={(e) => setPPass(e.target.value)}
                placeholder="Enter or generate password"
                className="flex-1 rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]"
              />
              <button type="button" onClick={() => setPShowPass((v) => !v)} className="rounded-xl border border-[#252525] bg-[#1A1A1A] p-2 text-[#939393] cursor-pointer">
                {pShowPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  const gen = generateStrongPassword(18);
                  setPPass(gen);
                  setPShowPass(true);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-[#C6FF00]/40 bg-[#C6FF00]/15 px-2.5 text-[10px] font-bold text-[#C6FF00] cursor-pointer"
                title="Generate 18-char password"
              >
                <RefreshCw className="h-3 w-3" /> Gen
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-[11px] text-[#939393]">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={pMfa} onChange={(e) => setPMfa(e.target.checked)} className="accent-[#4ADE80]" />
              MFA / 2FA enabled
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={pFav} onChange={(e) => setPFav(e.target.checked)} className="accent-[#D4AF37]" />
              Mark Favorite
            </label>
          </div>

          <textarea
            value={pNotes}
            onChange={(e) => setPNotes(e.target.value)}
            rows={2}
            placeholder="Notes or recovery guidance..."
            className="w-full rounded-xl border border-[#252525] bg-[#0D0D0D] px-3 py-2 text-xs text-[#F4F4F4]"
          />

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditorOpen(false)} className="rounded-xl border border-[#333333] px-4 py-2 text-xs cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-[#C6FF00] px-4 py-2 text-xs font-bold text-black cursor-pointer">
              Save Platform
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
