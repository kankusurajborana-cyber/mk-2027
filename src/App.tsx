import React, { Suspense, lazy, useState } from 'react';
import { AuthProvider } from './auth/AuthContext';
import { LifeOSProvider, useLifeOS } from './hooks/useLifeOS';
import { IntroLoader } from './components/layout/IntroLoader';
import { AppShell } from './components/layout/AppShell';
import { Skeleton } from './components/ui/Primitives';

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const PersonalDevHub = lazy(() =>
  import('./modules/personal-dev/PersonalDevHub').then((m) => ({ default: m.PersonalDevHub }))
);
const ProductivityHub = lazy(() =>
  import('./modules/productivity/ProductivityHub').then((m) => ({ default: m.ProductivityHub }))
);
const LearningHub = lazy(() =>
  import('./modules/learning/LearningHub').then((m) => ({ default: m.LearningHub }))
);
const FinanceHub = lazy(() =>
  import('./modules/finance/FinanceHub').then((m) => ({ default: m.FinanceHub }))
);
const TravelHub = lazy(() =>
  import('./modules/travel-map/TravelHub').then((m) => ({ default: m.TravelHub }))
);
const CreativeLabHub = lazy(() =>
  import('./modules/ideas/CreativeLabHub').then((m) => ({ default: m.CreativeLabHub }))
);
const MemoriesHub = lazy(() =>
  import('./modules/journal/MemoriesHub').then((m) => ({ default: m.MemoriesHub }))
);
const DreamsModule = lazy(() =>
  import('./modules/dreams/DreamsModule').then((m) => ({ default: m.DreamsModule }))
);
const LifeConnectionGraph = lazy(() =>
  import('./modules/life-graph/LifeConnectionGraph').then((m) => ({
    default: m.LifeConnectionGraph,
  }))
);
const CalendarModule = lazy(() =>
  import('./modules/calendar/CalendarModule').then((m) => ({ default: m.CalendarModule }))
);
const WallpaperStudioModule = lazy(() =>
  import('./modules/wallpaper-editor/WallpaperStudioModule').then((m) => ({
    default: m.WallpaperStudioModule,
  }))
);
const ReportsModule = lazy(() =>
  import('./modules/reports/ReportsModule').then((m) => ({ default: m.ReportsModule }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

const ModuleFallback: React.FC = () => (
  <div className="space-y-4">
    <Skeleton className="h-28 w-full" />
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <Skeleton className="h-52" />
      <Skeleton className="h-52" />
      <Skeleton className="h-52" />
    </div>
  </div>
);

const ModuleRouter: React.FC = () => {
  const { activeModule } = useLifeOS();

  const renderPage = () => {
    switch (activeModule) {
      case 'dashboard':
        return <DashboardPage />;
      case 'personal-dev':
        return <PersonalDevHub />;
      case 'productivity':
        return <ProductivityHub />;
      case 'learning':
        return <LearningHub />;
      case 'finance':
        return <FinanceHub />;
      case 'dream-garage':
        return <DreamsModule />;
      case 'travel':
        return <TravelHub />;
      case 'ideas':
        return <CreativeLabHub />;
      case 'memories':
        return <MemoriesHub />;
      case 'life-graph':
        return <LifeConnectionGraph />;
      case 'calendar':
        return <CalendarModule />;
      case 'wallpaper':
        return <WallpaperStudioModule />;
      case 'reports':
        return <ReportsModule />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return <Suspense fallback={<ModuleFallback />}>{renderPage()}</Suspense>;
};

export function App() {
  const [introDone, setIntroDone] = useState(false);

  return (
    <AuthProvider>
      <LifeOSProvider>
        {!introDone && <IntroLoader onComplete={() => setIntroDone(true)} />}
        <AppShell>
          <ModuleRouter />
        </AppShell>
      </LifeOSProvider>
    </AuthProvider>
  );
}

export default App;
