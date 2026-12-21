import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  Disc3,
  Download,
  FileCheck2,
  Home,
  LayoutGrid,
  Megaphone,
  Sparkles,
  X,
} from 'lucide-react';
import { APP_ROUTES, AppRoute } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallPrompt';

const TOP_TABS: Array<{ id: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'Dashboard', label: 'Home', icon: Home },
  { id: 'Catalog', label: 'Catalog', icon: Disc3 },
  { id: 'SocialDesk', label: 'Social', icon: Megaphone },
  { id: 'Calendar', label: 'Calendar', icon: Calendar },
  { id: 'Forms', label: 'Rights', icon: FileCheck2 },
];

const HEADER_LINKS: Array<{ id: AppRoute; label: string }> = [
  { id: 'Dashboard', label: 'Overview' },
  { id: 'Catalog', label: 'Distribution' },
  { id: 'SocialDesk', label: 'Social Media' },
  { id: 'GoogleWorkspace', label: 'Google Workspace' },
  { id: 'PlatformVault', label: 'Vault' },
  { id: 'EcosystemHub', label: 'Connections' },
];

export const LukuluShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route,
    setRoute,
    setIntelligenceOpen,
    exportFullBackupJson,
    toasts,
    dismissToast,
  } = useLukulu();
  const { needsAuth, user } = useWorkspace();
  const [hubMenuOpen, setHubMenuOpen] = useState(false);

  useEffect(() => {
    if (!hubMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHubMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hubMenuOpen]);

  const currentMeta = APP_ROUTES.find((r) => r.id === route) ?? APP_ROUTES[0];
  const isTopLevel = currentMeta.topLevel;

  return (
    <div className="flex min-h-screen text-[#f4eae0]">
      {/* Left Navigation Rail (md+) */}
      <aside className="lukulu-nav-rail hidden md:flex md:w-[78px] md:shrink-0 md:flex-col md:items-center md:py-4 md:sticky md:top-0 md:h-screen">
        <button
          type="button"
          onClick={() => setRoute('Dashboard')}
          className="mb-6 h-11 w-11 overflow-hidden rounded-full border border-[#c87a32]/50 shadow-[0_0_15px_rgba(200,122,50,0.25)] cursor-pointer"
          title="Lukulu Recordings HQ"
        >
          <img
            src="/images/img_lukulu_logo.jpg"
            alt="Lukulu Recordings"
            className="h-full w-full object-cover"
          />
        </button>

        <nav className="flex flex-1 flex-col items-center gap-2">
          {TOP_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = route === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoute(tab.id)}
                className={`flex w-14 flex-col items-center gap-1 rounded-xl border py-2.5 text-[10px] font-medium transition cursor-pointer ${
                  active
                    ? 'border-[#e8863c]/50 bg-[#e8863c]/18 text-[#f2a86e] font-semibold shadow-[0_0_16px_-4px_rgba(232,134,60,0.45)]'
                    : 'border-transparent text-[#b5a699] hover:border-[#c87a32]/25 hover:bg-[#221914]/70 hover:text-[#f4eae0]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => setRoute('EcosystemHub')}
          className={`flex w-14 flex-col items-center gap-1 rounded-xl border py-2.5 text-[10px] font-medium transition cursor-pointer ${
            route === 'EcosystemHub'
              ? 'border-[#e8863c]/50 bg-[#e8863c]/18 text-[#f2a86e] font-semibold shadow-[0_0_16px_-4px_rgba(232,134,60,0.45)]'
              : 'border-transparent text-[#b5a699] hover:border-[#c87a32]/25 hover:bg-[#221914]/70 hover:text-[#f4eae0]'
          }`}
          title="All Connections & Hub"
        >
          <LayoutGrid className="h-5 w-5" />
          <span>Hub</span>
        </button>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Lukulu Recordings Brand Header */}
        <header className="site-header sticky top-0 z-30">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              {!isTopLevel ? (
                <button
                  type="button"
                  onClick={() => setRoute('Dashboard')}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#463327] bg-[#221914] text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
                  aria-label="Back to Overview"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              ) : (
                <img
                  src="/images/img_lukulu_logo.jpg"
                  alt="Lukulu Recordings"
                  className="h-10 w-10 shrink-0 rounded-full border border-[#c87a32]/50 object-cover shadow-[0_0_14px_rgba(200,122,50,0.22)] md:hidden"
                />
              )}
              <div className="min-w-0">
                <div className="truncate font-display text-base font-bold tracking-tight text-[#f4eae0] sm:text-lg">
                  {isTopLevel ? 'LUKULU RECORDINGS' : currentMeta.label}
                </div>
                <div className="text-[10px] tracking-[0.14em] text-[#c87a32] uppercase">
                  {isTopLevel ? 'Music · Education · Technology' : `Lukulu Recordings · ${currentMeta.group}`}
                </div>
              </div>
            </div>

            {/* Clean Typography Nav Links (lg+) */}
            <nav className="hidden lg:flex items-center gap-5">
              {HEADER_LINKS.map((link) => {
                const active = route === link.id;
                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => setRoute(link.id)}
                    className={`whitespace-nowrap shrink-0 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-b-2 border-[#e8863c] text-[#f4eae0]'
                        : 'border-b-2 border-transparent text-[#b5a699] hover:text-[#f4eae0]'
                    }`}
                  >
                    {link.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => setRoute('GoogleWorkspace')}
                className={`hidden sm:inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  needsAuth
                    ? 'border-[#463327] bg-[#221914] text-[#cbb8a4] hover:border-[#e8863c] hover:text-[#f4eae0]'
                    : 'border-[#4ADE80]/40 bg-[#4ADE80]/10 text-[#4ADE80]'
                }`}
                title={needsAuth ? 'Connect Google Drive, Calendar, Gmail & Tasks' : `Connected: ${user?.email || ''}`}
              >
                <span>{needsAuth ? 'Connect Google' : 'Google Live'}</span>
              </button>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setHubMenuOpen((v) => !v)}
                  className="lukulu-btn-secondary flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#c87a32]/45 px-3 py-1.5 text-xs font-semibold text-[#f4eae0] cursor-pointer"
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-[#e8863c]" />
                  <span>Workspaces</span>
                  <ChevronDown className={`h-3.5 w-3.5 text-[#b5a699] transition-transform duration-150 ${hubMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {hubMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setHubMenuOpen(false)}
                    />
                    <div className="lukulu-popover absolute right-0 z-50 mt-2 max-h-[75vh] w-64 overflow-y-auto rounded-2xl p-2">
                      {(['Core', 'Analytics & Security', 'Release & Promo', 'Business & Hub'] as const).map(
                        (group) => (
                          <div key={group} className="mb-2 last:mb-0">
                            <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#b38b42]">
                              {group}
                            </div>
                            {APP_ROUTES.filter((r) => r.group === group).map((r) => (
                              <button
                                key={r.id}
                                type="button"
                                onClick={() => {
                                  setRoute(r.id);
                                  setHubMenuOpen(false);
                                }}
                                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                                  route === r.id
                                    ? 'bg-[#e8863c]/20 font-semibold text-[#e8863c]'
                                    : 'text-[#f4eae0] hover:bg-[#221914]'
                                }`}
                              >
                                <span>{r.label}</span>
                              </button>
                            ))}
                          </div>
                        )
                      )}
                    </div>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={exportFullBackupJson}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#463327] bg-[#221914] text-[#b38b42] hover:border-[#e8863c] hover:text-[#e8863c] cursor-pointer"
                title="Export Full HQ Backup JSON"
                aria-label="Export backup"
              >
                <Download className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Zulu Geometric Textile Pattern Border */}
          <div className="zulu-pattern-strip" aria-hidden="true" />
        </header>

        {/* Page Content */}
        <main key={route} className="lukulu-page-enter mx-auto w-full max-w-[1200px] flex-1 px-4 pb-28 pt-5 md:pb-24">
          {children}
        </main>
      </div>

      {/* Bottom Navigation Bar (< md) */}
      <nav className="lukulu-nav-bottom fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around px-2 py-2 md:hidden">
        {TOP_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = route === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoute(tab.id)}
              className={`flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1.5 text-[10px] font-semibold cursor-pointer ${
                active ? 'text-[#e8863c]' : 'text-[#b5a699]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Warm Amber Intelligence Suite FAB */}
      <button
        type="button"
        onClick={() => setIntelligenceOpen(true)}
        className="lukulu-btn-primary fixed bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#f5c79e]/45 text-[#120d0a] shadow-[0_10px_28px_-6px_rgba(232,134,60,0.65)] md:bottom-6 md:right-6 cursor-pointer"
        title="Open Intelligence Suite"
        aria-label="Open Intelligence Suite"
      >
        <Sparkles className="h-6 w-6" />
      </button>

      {/* Toast Stack */}
      <div className="fixed left-1/2 top-20 z-50 flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`lukulu-popover pointer-events-auto flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs ${
              t.tone === 'success'
                ? 'border-[#4ade80]/50 text-[#6ee79c]'
                : t.tone === 'error'
                  ? 'border-[#ff6b5a]/50 text-[#ff9386]'
                  : 'text-[#f4eae0]'
            }`}
          >
            <span className="leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="shrink-0 opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
      <OfflineIndicator />
    </div>
  );
};
