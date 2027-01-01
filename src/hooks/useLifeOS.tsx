import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { LifeOSData, ModuleId, SyncState } from '../types/lifeos';
import { createDemoLifeOSData, createEmptyLifeOSData } from '../database/demoData';
import { saveSafetySnapshot } from '../database/indexedDb';
import {
  persistLocallyAndQueueSync,
  reconcileCloudAndLocal,
  retrySyncQueue,
} from '../services/syncService';
import { useAuth } from '../auth/AuthContext';

interface LifeOSContextValue {
  data: LifeOSData;
  isHydrated: boolean;
  syncState: SyncState;
  lastSavedAt: string | null;
  activeModule: ModuleId;
  setActiveModule: (module: ModuleId) => void;
  updateData: (updater: (prev: LifeOSData) => LifeOSData) => void;
  replaceAllData: (next: LifeOSData) => void;
  clearDemoData: () => void;
  restoreDemoData: () => void;
  forceSyncNow: () => Promise<void>;
  isOnline: boolean;
}

const LifeOSContext = createContext<LifeOSContextValue | null>(null);

export const LifeOSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const scopeKey = user?.id || 'local';

  const [data, setData] = useState<LifeOSData>(() => createDemoLifeOSData());
  const [isHydrated, setIsHydrated] = useState(false);
  const [syncState, setSyncState] = useState<SyncState>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const debounceRef = useRef<number | null>(null);
  const latestDataRef = useRef<LifeOSData>(data);
  latestDataRef.current = data;

  // Hydrate from IndexedDB & reconcile with Supabase on startup or auth change
  useEffect(() => {
    let active = true;
    (async () => {
      const result = await reconcileCloudAndLocal(scopeKey, user?.id);
      if (!active) return;
      if (result.data) {
        setData(result.data);
        setLastSavedAt(result.data.lastModified);
      } else {
        const initial = createDemoLifeOSData();
        setData(initial);
        await persistLocallyAndQueueSync(initial, scopeKey, user?.id);
        setLastSavedAt(initial.lastModified);
      }
      setIsHydrated(true);
    })();

    return () => {
      active = false;
    };
  }, [scopeKey, user?.id]);

  // Apply dark/light theme class to document root
  useEffect(() => {
    const html = document.documentElement;
    if (data.profile.theme === 'light') {
      html.classList.remove('dark');
      html.classList.add('light');
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#F5F7FA');
    } else {
      html.classList.remove('light');
      html.classList.add('dark');
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#090B10');
    }
  }, [data.profile.theme]);

  // Track online/offline & run retry queue
  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      if (user?.id) {
        setSyncState('syncing');
        const ok = await retrySyncQueue(scopeKey, user.id);
        setSyncState(ok ? 'saved' : 'error');
      } else {
        setSyncState('saved');
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
      setSyncState('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const interval = window.setInterval(() => {
      if (navigator.onLine && user?.id) {
        retrySyncQueue(scopeKey, user.id).catch(() => {});
      }
    }, 30000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.clearInterval(interval);
    };
  }, [scopeKey, user?.id]);

  // Flush unsaved changes on beforeunload so no drafts are lost
  useEffect(() => {
    const handleUnload = () => {
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current);
        persistLocallyAndQueueSync(latestDataRef.current, scopeKey, user?.id);
      }
    };
    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  }, [scopeKey, user?.id]);

  const scheduleAutoSave = useCallback(
    (nextState: LifeOSData) => {
      setSyncState(navigator.onLine ? 'saving' : 'offline');
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current);
      }
      debounceRef.current = window.setTimeout(async () => {
        debounceRef.current = null;
        const status = await persistLocallyAndQueueSync(nextState, scopeKey, user?.id);
        setLastSavedAt(new Date().toISOString());
        if (status === 'synced' || status === 'saved') {
          setSyncState('saved');
        } else if (status === 'offline') {
          setSyncState('offline');
        } else {
          setSyncState('error');
        }
      }, 450);
    },
    [scopeKey, user?.id]
  );

  const updateData = useCallback(
    (updater: (prev: LifeOSData) => LifeOSData) => {
      setData((prev) => {
        const updated = updater(prev);
        const stamped: LifeOSData = {
          ...updated,
          lastModified: new Date().toISOString(),
        };
        scheduleAutoSave(stamped);
        return stamped;
      });
    },
    [scheduleAutoSave]
  );

  const replaceAllData = useCallback(
    (next: LifeOSData) => {
      saveSafetySnapshot(latestDataRef.current).catch(() => {});
      const stamped = { ...next, lastModified: new Date().toISOString() };
      setData(stamped);
      scheduleAutoSave(stamped);
    },
    [scheduleAutoSave]
  );

  const clearDemoData = useCallback(() => {
    saveSafetySnapshot(latestDataRef.current).catch(() => {});
    const clean = createEmptyLifeOSData();
    clean.profile = { ...latestDataRef.current.profile };
    setData(clean);
    scheduleAutoSave(clean);
  }, [scheduleAutoSave]);

  const restoreDemoData = useCallback(() => {
    saveSafetySnapshot(latestDataRef.current).catch(() => {});
    const demo = createDemoLifeOSData();
    setData(demo);
    scheduleAutoSave(demo);
  }, [scheduleAutoSave]);

  const forceSyncNow = useCallback(async () => {
    setSyncState('syncing');
    const status = await persistLocallyAndQueueSync(latestDataRef.current, scopeKey, user?.id);
    if (user?.id && navigator.onLine) {
      await retrySyncQueue(scopeKey, user.id);
    }
    setLastSavedAt(new Date().toISOString());
    setSyncState(status === 'error' ? 'error' : navigator.onLine ? 'saved' : 'offline');
  }, [scopeKey, user?.id]);

  return (
    <LifeOSContext.Provider
      value={{
        data,
        isHydrated,
        syncState,
        lastSavedAt,
        activeModule,
        setActiveModule,
        updateData,
        replaceAllData,
        clearDemoData,
        restoreDemoData,
        forceSyncNow,
        isOnline,
      }}
    >
      {children}
    </LifeOSContext.Provider>
  );
};

export function useLifeOS() {
  const ctx = useContext(LifeOSContext);
  if (!ctx) throw new Error('useLifeOS must be used inside LifeOSProvider');
  return ctx;
}
