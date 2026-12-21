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
import { GoogleWorkspaceScreen } from './screens/GoogleWorkspaceScreen';
import { LukuluIntelligenceScreen } from './screens/LukuluIntelligenceScreen';
import { DjPromotionScreen } from './screens/DjPromotionScreen';
import { PlaylistIntelligenceScreen } from './screens/PlaylistIntelligenceScreen';
import { WorkspaceProvider } from './context/WorkspaceContext';
import { OperationsProvider } from './context/OperationsContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { testConnection } from './services/firebaseDb';

const RouterView: React.FC = () => {
  const { loading, route } = useLukulu();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#120d0a] text-[#f4eae0]">
        <img
          src="/images/img_lukulu_logo.jpg"
          alt="Lukulu Recordings"
          className="h-16 w-16 rounded-full border-2 border-[#c87a32] object-cover"
        />
        <div className="flex items-center gap-2 font-display text-sm font-bold tracking-wider text-[#e8863c]">
          <Loader2 className="h-4 w-4 animate-spin" />
          LOADING LUKULU RECORDINGS HQ...
        </div>
      </div>
    );
  }

  let screen: React.ReactNode;
  switch (route) {
    case 'Dashboard':
      screen = <DashboardScreen />;
      break;
    case 'Intelligence':
      screen = <LukuluIntelligenceScreen />;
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
    case 'DjPromotion':
      screen = <DjPromotionScreen />;
      break;
    case 'RadioPlug':
      screen = <RadioPlugScreen />;
      break;
    case 'PlaylistIntelligence':
      screen = <PlaylistIntelligenceScreen />;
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
    case 'GoogleWorkspace':
      screen = <GoogleWorkspaceScreen />;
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
  React.useEffect(() => {
    void testConnection();
  }, []);

  return (
    <ErrorBoundary>
      <LukuluProvider>
        <OperationsProvider>
          <WorkspaceProvider>
            <RouterView />
          </WorkspaceProvider>
        </OperationsProvider>
      </LukuluProvider>
    </ErrorBoundary>
  );
}

export default App;
