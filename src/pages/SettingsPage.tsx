import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Cloud,
  Download,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { useLifeOS } from '../hooks/useLifeOS';
import { useAuth } from '../auth/AuthContext';
import { exportFullBackupJSON, importFullBackupJSON } from '../services/exportService';
import {
  clearSupabaseRuntimeConfig,
  getSupabaseConfig,
  saveSupabaseRuntimeConfig,
} from '../services/supabaseClient';
import { listSafetySnapshots } from '../database/indexedDb';
import { Card } from '../components/ui/Primitives';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const SettingsPage: React.FC = () => {
  const { data, updateData, replaceAllData, clearDemoData, restoreDemoData, forceSyncNow, syncState } =
    useLifeOS();
  const {
    user,
    isSupabaseConfigured,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    authError,
    refreshClient,
  } = useAuth();

  const existingCfg = getSupabaseConfig();
  const [sbUrl, setSbUrl] = useState(existingCfg?.url || '');
  const [sbAnonKey, setSbAnonKey] = useState(existingCfg?.anonKey || '');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<Array<{ id: string; createdAt: string }>>([]);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const importRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    listSafetySnapshots()
      .then((list) => setSnapshots(list.map((s) => ({ id: s.id, createdAt: s.createdAt }))))
      .catch(() => {});

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const handleSaveSupabaseConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sbUrl.trim() || !sbAnonKey.trim()) return;
    saveSupabaseRuntimeConfig(sbUrl, sbAnonKey);
    refreshClient();
    setStatusMsg('Supabase project credentials saved locally. You can now sign in below.');
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    if (authMode === 'signin') {
      const ok = await signInWithEmail(email, password);
      if (ok) setStatusMsg('Signed in and cloud sync activated.');
    } else {
      const res = await signUpWithEmail(email, password);
      setStatusMsg(res.message || null);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const restored = await importFullBackupJSON(file);
      replaceAllData(restored);
      setStatusMsg('Full personal backup restored successfully.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Restore failed.');
    }
    e.target.value = '';
  };

  const handleNotificationToggle = async () => {
    if (!('Notification' in window)) {
      setStatusMsg('Browser notifications are not supported on this device.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      updateData((prev) => ({
        ...prev,
        profile: { ...prev.profile, notificationsEnabled: true },
      }));
      new Notification('MK 2027 — MY LIFE OS', {
        body: 'Task & focus reminders are now enabled.',
      });
    } else {
      setStatusMsg('Notification permission was not granted.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">System, Cloud Sync &amp; Vault</h1>
        <p className="text-xs text-slate-400">
          Configure Supabase authentication, automatic multi-device sync, theme, and encrypted local backups.
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 px-4 py-3 text-xs text-sky-200">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile & Theme */}
        <Card className="space-y-4">
          <h2 className="font-display text-base font-semibold">Profile &amp; Appearance</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[11px] text-slate-400">Display Name</label>
              <input
                value={data.profile.name}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, name: e.target.value },
                  }))
                }
                className="os-input mt-1 w-full px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Home City (Distance Origin)</label>
              <input
                value={data.profile.homeCity}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, homeCity: e.target.value },
                  }))
                }
                className="os-input mt-1 w-full px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Interface Theme</label>
              <select
                value={data.profile.theme}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, theme: e.target.value as 'dark' | 'light' },
                  }))
                }
                className="os-input mt-1 w-full px-3 py-2 text-xs"
              >
                <option value="dark">Obsidian Dark (Recommended)</option>
                <option value="light">Alabaster Light</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Default Finance Currency</label>
              <select
                value={data.profile.currency}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, currency: e.target.value },
                  }))
                }
                className="os-input mt-1 w-full px-3 py-2 text-xs"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] text-slate-400">CARPEDIUM Custom Accent Colour</label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'purple', label: 'Purple', hex: '#A855F7' },
                  { id: 'blue', label: 'Electric Blue', hex: '#3B82F6' },
                  { id: 'emerald', label: 'Emerald', hex: '#10B981' },
                  { id: 'coral', label: 'Coral', hex: '#FB7185' },
                  { id: 'gold', label: 'Gold', hex: '#F59E0B' },
                  { id: 'lime', label: 'Lime M4', hex: '#84CC16' },
                  { id: 'pink', label: 'Pink', hex: '#EC4899' },
                ] as const
              ).map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() =>
                    updateData((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, accent: acc.id },
                    }))
                  }
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                    data.profile.accent === acc.id
                      ? 'border-white/50 bg-white/15 text-white'
                      : 'border-white/10 bg-white/[0.03] text-slate-300'
                  }`}
                >
                  <span className="h-3 w-3 rounded-full" style={{ background: acc.hex }} />
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={handleNotificationToggle}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs hover:bg-white/[0.08]"
            >
              <Bell className="h-3.5 w-3.5 text-sky-400" />
              {data.profile.notificationsEnabled ? 'Reminders Enabled' : 'Enable Notifications'}
            </button>

            {installPrompt && (
              <button
                type="button"
                onClick={() => installPrompt.prompt()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950"
              >
                <Smartphone className="h-3.5 w-3.5" /> Install MK 2027 App
              </button>
            )}
          </div>
        </Card>

        {/* Supabase Auth & Cloud Sync */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold">
              <Cloud className="h-4 w-4 text-sky-400" /> Supabase Cloud Sync &amp; Auth
            </h2>
            <span className="rounded-md bg-white/5 px-2 py-0.5 font-mono text-[10px] text-slate-400">
              {syncState.toUpperCase()}
            </span>
          </div>

          {user ? (
            <div className="space-y-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-xs">
              <div className="flex items-center gap-2 text-emerald-300 font-semibold">
                <ShieldCheck className="h-4 w-4" /> Authenticated as {user.email}
              </div>
              <p className="text-slate-300">
                Row-Level Security active. All changes automatically sync to Supabase across your devices.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={forceSyncNow}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 font-semibold text-slate-950"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Force Sync Now
                </button>
                <button
                  type="button"
                  onClick={signOut}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2 text-rose-300"
                >
                  <LogOut className="h-3.5 w-3.5" /> Secure Logout
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {!isSupabaseConfigured ? (
                <form onSubmit={handleSaveSupabaseConfig} className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-xs">
                  <p className="font-semibold text-slate-200">Connect Your Supabase Project (Optional)</p>
                  <p className="text-[11px] text-slate-400">
                    Runs 100% locally in IndexedDB right now. To enable multi-device cloud sync, run <code>supabase/schema.sql</code> in Supabase and enter your public Project URL &amp; Anon Key:
                  </p>
                  <input
                    required
                    value={sbUrl}
                    onChange={(e) => setSbUrl(e.target.value)}
                    placeholder="https://your-project.supabase.co"
                    className="os-input w-full px-3 py-2 font-mono text-xs"
                  />
                  <input
                    required
                    value={sbAnonKey}
                    onChange={(e) => setSbAnonKey(e.target.value)}
                    placeholder="Public Anon Key (eyJ...)"
                    className="os-input w-full px-3 py-2 font-mono text-xs"
                  />
                  <button type="submit" className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950">
                    Save Cloud Config
                  </button>
                </form>
              ) : (
                <form onSubmit={handleAuthSubmit} className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="inline-flex rounded-xl border border-white/10 p-0.5">
                      {(['signin', 'signup'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setAuthMode(m)}
                          className={`rounded-lg px-3 py-1 ${
                            authMode === m ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-400'
                          }`}
                        >
                          {m === 'signin' ? 'Sign In' : 'Create Account'}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        clearSupabaseRuntimeConfig();
                        refreshClient();
                      }}
                      className="text-[11px] text-slate-400 hover:text-rose-400"
                    >
                      Disconnect Project
                    </button>
                  </div>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Personal email"
                    className="os-input w-full px-3 py-2"
                  />
                  <input
                    required
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="os-input w-full px-3 py-2"
                  />
                  {authError && <p className="text-rose-400">{authError}</p>}
                  <button type="submit" className="w-full rounded-xl bg-sky-500 py-2 font-semibold text-slate-950">
                    {authMode === 'signin' ? 'Sign In & Sync' : 'Register Private Vault'}
                  </button>
                </form>
              )}
            </div>
          )}
        </Card>

        {/* Data Export & Restore */}
        <Card className="space-y-4">
          <h2 className="font-display text-base font-semibold">Full Data Backup &amp; Restore</h2>
          <p className="text-xs text-slate-400">
            Export your entire Life OS vault (including finances, dreams, travel memories, photos, audio &amp; video recordings) as a portable JSON archive.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => exportFullBackupJSON(data)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <Download className="h-3.5 w-3.5" /> Export Complete Backup (.json)
            </button>
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs hover:bg-white/[0.08]"
            >
              <Upload className="h-3.5 w-3.5 text-sky-400" /> Import / Restore Backup
            </button>
            <input ref={importRef} type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
          </div>

          <div className="border-t border-white/10 pt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={clearDemoData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-300 hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear Demo / Start Empty
            </button>
            <button
              type="button"
              onClick={restoreDemoData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3.5 py-2 text-xs text-slate-300 hover:bg-white/5"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Load Demo Preview Data
            </button>
          </div>
        </Card>

        {/* Automatic Safety Snapshots */}
        <Card className="space-y-4">
          <h2 className="font-display text-base font-semibold">Accidental Loss Protection</h2>
          <p className="text-xs text-slate-400">
            IndexedDB keeps automatic recovery snapshots before major resets or cloud merges.
          </p>
          {snapshots.length === 0 ? (
            <p className="text-xs text-slate-500">No recovery snapshots created yet.</p>
          ) : (
            <div className="space-y-2">
              {snapshots.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 text-xs">
                  <span className="font-mono text-slate-300">{new Date(s.createdAt).toLocaleString()}</span>
                  <span className="text-[10px] text-emerald-400">Stored in IndexedDB</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
