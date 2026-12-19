import React from 'react';
import { Loader2 } from 'lucide-react';
import { LukuluProvider, useLukulu } from './context/LukuluContext';
import { LukuluShell } from './components/LukuluShell';
import { IntelligenceSheet } from './components/IntelligenceSheet';
import { DashboardScreen } from './screens/DashboardScreen';
import { CatalogScreen } from './screens/CatalogScreen';
import { CalendarTasksScreen } from './screens/CalendarTasksScreen';
import { FormsDeskScreen } from './screens/FormsDeskScreen';
import { AnalyticsDashboardScreen } from './screens/AnalyticsDashboardScreen';
import { PlatformAccessVaultScreen } from './screens/PlatformAccessVaultScreen';
import { RadioPlugScreen } from './screens/RadioPlugScreen';
import { ApprovalsReportsScreen } from './screens/ApprovalsReportsScreen';
import { ReleasePlannerScreen } from './screens/ReleasePlannerScreen';
import { SocialDeskScreen } from './screens/SocialDeskScreen';
import { InviteFollowUpScreen } from './screens/InviteFollowUpScreen';
import { RoyaltiesDealsScreen } from './screens/RoyaltiesDealsScreen';
import { EcosystemHubScreen } from './screens/EcosystemHubScreen';

const RouterView: React.FC = () => {
  const { loading, route } = useLukulu();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0A0A0A] text-[#F4F4F4]">
        <img
          src="/images/img_lukulu_logo.jpg"
          alt="Lukulu HQ"
          className="h-16 w-16 rounded-2xl border border-[#333333] object-cover"
        />
        <div className="flex items-center gap-2 font-display text-sm font-bold tracking-wider text-[#C6FF00]">
          <Loader2 className="h-4 w-4 animate-spin" />
          LOADING LUKULU HQ...
        </div>
      </div>
    );
  }

  let screen: React.ReactNode;
  switch (route) {
    case 'Dashboard':
      screen = <DashboardScreen />;
      break;
    case 'Catalog':
      screen = <CatalogScreen />;
      break;
    case 'Calendar':
      screen = <CalendarTasksScreen />;
      break;
    case 'Forms':
      screen = <FormsDeskScreen />;
      break;
    case 'Analytics':
      screen = <AnalyticsDashboardScreen />;
      break;
    case 'PlatformVault':
      screen = <PlatformAccessVaultScreen />;
      break;
    case 'RadioPlug':
      screen = <RadioPlugScreen />;
      break;
    case 'ApprovalsReports':
      screen = <ApprovalsReportsScreen />;
      break;
    case 'ReleasePlanner':
      screen = <ReleasePlannerScreen />;
      break;
    case 'SocialDesk':
      screen = <SocialDeskScreen />;
      break;
    case 'InviteFollowUp':
      screen = <InviteFollowUpScreen />;
      break;
    case 'RoyaltiesDeals':
      screen = <RoyaltiesDealsScreen />;
      break;
    case 'EcosystemHub':
      screen = <EcosystemHubScreen />;
      break;
    default:
      screen = <DashboardScreen />;
  }

  return (
    <LukuluShell>
      {screen}
      <IntelligenceSheet />
    </LukuluShell>
  );
};

export function App() {
  return (
    <LukuluProvider>
      <RouterView />
    </LukuluProvider>
  );
}

export default App;
