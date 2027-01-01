import React, { useState } from 'react';
import { AuthProvider } from './auth/AuthContext';
import { LifeOSProvider, useLifeOS } from './hooks/useLifeOS';
import { IntroLoader } from './components/layout/IntroLoader';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { SelfImprovementModule } from './modules/self-improvement/SelfImprovementModule';
import { FinanceModule } from './modules/finance/FinanceModule';
import { IdeasModule } from './modules/ideas/IdeasModule';
import { TasksModule } from './modules/tasks/TasksModule';
import { TravelModule } from './modules/travel-map/TravelModule';
import { DreamsModule } from './modules/dreams/DreamsModule';
import { JournalModule } from './modules/journal/JournalModule';
import { WallpaperStudioModule } from './modules/wallpaper-editor/WallpaperStudioModule';
import { ReportsModule } from './modules/reports/ReportsModule';
import { ExtrasModule } from './modules/extras/ExtrasModule';
import { SettingsPage } from './pages/SettingsPage';

const ModuleRouter: React.FC = () => {
  const { activeModule } = useLifeOS();

  switch (activeModule) {
    case 'dashboard':
      return <DashboardPage />;
    case 'self-improvement':
      return <SelfImprovementModule />;
    case 'finance':
      return <FinanceModule />;
    case 'ideas':
      return <IdeasModule />;
    case 'tasks':
      return <TasksModule />;
    case 'travel':
      return <TravelModule />;
    case 'dreams':
      return <DreamsModule />;
    case 'journal':
      return <JournalModule />;
    case 'wallpaper':
      return <WallpaperStudioModule />;
    case 'reports':
      return <ReportsModule />;
    case 'extras':
      return <ExtrasModule />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <DashboardPage />;
  }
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
