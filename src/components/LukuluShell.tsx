import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  Disc3,
  Download,
  FileCheck2,
  Home,
  LayoutGrid,
  Sparkles,
  X,
} from 'lucide-react';
import { APP_ROUTES, AppRoute } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import { StatusPill } from './LukuluUI';

const TOP_TABS: Array<{ id: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'Dashboard', label: 'Dashboard', icon: Home },
  { id: 'Catalog', label: 'Catalog', icon: Disc3 },
  { id: 'Calendar', label: 'Calendar', icon: Calendar },
  { id: 'Forms', label: 'Forms', icon: FileCheck2 },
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
  const [hubMenuOpen, setHubMenuOpen] = useState(false);

  const currentMeta = APP_ROUTES.find((r) => r.id === route) ?? APP_ROUTES[0];
  const isTopLevel = currentMeta.topLevel;

  return (
    <div className="flex min-h-screen bg-[#0A0A0A] text-[#F4F4F4]">
      {/* Left Navigation Rail (md+) */}
      <aside className="hidden md:flex md:w-[76px] md:shrink-0 md:flex-col md:items-center md:border-r md:border-[#252525] md:bg-[#0D0D0D] md:py-4 md:sticky md:top-0 md:h-screen">
        <button
          type="button"
          onClick={() => setRoute('Dashboard')}
          className="mb-6 h-10 w-10 overflow-hidden rounded-xl border border-[#333333] cursor-pointer"
          title="Lukulu HQ"
        >
          <img
            src="/images/img_lukulu_logo.jpg"
            alt="Lukulu HQ"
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
                className={`flex w-14 flex-col items-center gap-1 rounded-2xl py-2.5 text-[9px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#C6FF00]/15 text-[#C6FF00]'
                    : 'text-[#939393] hover:bg-[#1A1A1A] hover:text-[#F4F4F4]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{tab.label.slice(0, 8)}</span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => setRoute('EcosystemHub')}
          className={`flex w-14 flex-col items-center gap-1 rounded-2xl py-2.5 text-[9px] font-semibold transition-colors cursor-pointer ${
            route === 'EcosystemHub'
              ? 'bg-[#C6FF00]/15 text-[#C6FF00]'
              : 'text-[#939393] hover:bg-[#1A1A1A] hover:text-[#F4F4F4]'
          }`}
          title="All Workspaces"
        >
          <LayoutGrid className="h-5 w-5" />
          <span>Hub</span>
        </button>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[#252525] bg-[#0A0A0A]/95 px-4 py-3 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-3">
            {!isTopLevel ? (
              <button
                type="button"
                onClick={() => setRoute('Dashboard')}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#252525] bg-[#141414] text-[#F4F4F4] hover:border-[#C6FF00] cursor-pointer"
                aria-label="Back to Dashboard"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <img
                src="/images/img_lukulu_logo.jpg"
                alt="Lukulu HQ"
                className="h-9 w-9 shrink-0 rounded-xl border border-[#333333] object-cover md:hidden"
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate font-display text-base font-extrabold tracking-tight text-[#F4F4F4]">
                  {isTopLevel ? 'LUKULU HQ' : currentMeta.label.toUpperCase()}
                </span>
                <StatusPill text="CLOUD LIVE" tone="lime" className="hidden sm:inline-flex" />
              </div>
              {!isTopLevel && (
                <div className="text-[10px] text-[#939393]">Lukulu HQ • {currentMeta.group}</div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Hub Switcher Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setHubMenuOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-full border border-[#333333] bg-[#141414] px-3 py-1.5 text-xs font-semibold text-[#F4F4F4] hover:border-[#C6FF00] cursor-pointer"
              >
                <LayoutGrid className="h-3.5 w-3.5 text-[#C6FF00]" />
                <span>Hub</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#939393]" />
              </button>

              {hubMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setHubMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-50 mt-2 max-h-[75vh] w-64 overflow-y-auto rounded-[20px] border border-[#333333] bg-[#141414] p-2 shadow-2xl">
                    {(['Core', 'Analytics & Security', 'Release & Promo', 'Business & Hub'] as const).map(
                      (group) => (
                        <div key={group} className="mb-2 last:mb-0">
                          <div className="px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-[#6B655E]">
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
                              className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                                route === r.id
                                  ? 'bg-[#C6FF00]/15 font-bold text-[#C6FF00]'
                                  : 'text-[#F4F4F4] hover:bg-[#1A1A1A]'
                              }`}
                            >
                              <span>{r.label}</span>
                              {route === r.id && (
                                <span className="h-1.5 w-1.5 rounded-full bg-[#C6FF00]" />
                              )}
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
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#333333] bg-[#141414] text-[#D4AF37] hover:border-[#D4AF37] cursor-pointer"
              title="Export Full HQ Backup JSON"
              aria-label="Export backup"
            >
              <Download className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1024px] flex-1 px-4 pb-28 pt-4 md:pb-24">
          {children}
        </main>
      </div>

      {/* Bottom Navigation Bar (< md) */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-[#252525] bg-[#0D0D0D]/95 px-2 py-2 backdrop-blur-md md:hidden">
        {TOP_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = route === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoute(tab.id)}
              className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold cursor-pointer ${
                active ? 'text-[#C6FF00]' : 'text-[#939393]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* NeonLime Intelligence FAB */}
      <button
        type="button"
        onClick={() => setIntelligenceOpen(true)}
        className="fixed bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#C6FF00] text-black shadow-lg shadow-[#C6FF00]/20 hover:bg-[#DBFF5C] md:bottom-6 md:right-6 cursor-pointer"
        title="Open Intelligence Suite"
        aria-label="Open Intelligence Suite"
      >
        <Sparkles className="h-6 w-6" />
      </button>

      {/* Toast Stack */}
      <div className="fixed left-1/2 top-16 z-50 flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs shadow-xl backdrop-blur-md ${
              t.tone === 'success'
                ? 'border-[#4ADE80]/40 bg-[#141510]/95 text-[#4ADE80]'
                : t.tone === 'error'
                  ? 'border-[#FF6B5A]/40 bg-[#1A1110]/95 text-[#FF6B5A]'
                  : 'border-[#333333] bg-[#141414]/95 text-[#F4F4F4]'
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
    </div>
  );
};
