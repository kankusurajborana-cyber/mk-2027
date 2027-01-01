import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Sparkles,
  Wallet,
  Lightbulb,
  CheckSquare,
  Globe2,
  Target,
  BookOpen,
  Smartphone,
  BarChart3,
  Layers,
  Settings,
  Search,
  Plus,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  Timer,
  Menu,
  X,
  DatabaseZap,
} from 'lucide-react';
import { useLifeOS } from '../../hooks/useLifeOS';
import { useAuth } from '../../auth/AuthContext';
import type { ModuleId } from '../../types/lifeos';
import { SyncIndicator } from '../ui/Primitives';
import { QuickAddModal } from './QuickAddModal';
import { GlobalSearchModal } from './GlobalSearchModal';

export const NAV_ITEMS: Array<{ id: ModuleId; label: string; shortLabel: string; icon: React.ReactNode }> = [
  { id: 'dashboard', label: 'Command Center', shortLabel: 'Home', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'self-improvement', label: 'Self-Improvement', shortLabel: 'Growth', icon: <Sparkles className="h-4 w-4" /> },
  { id: 'finance', label: 'Personal Finance', shortLabel: 'Finance', icon: <Wallet className="h-4 w-4" /> },
  { id: 'ideas', label: 'Ideas & Notes', shortLabel: 'Ideas', icon: <Lightbulb className="h-4 w-4" /> },
  { id: 'tasks', label: 'To-Do & Planner', shortLabel: 'Tasks', icon: <CheckSquare className="h-4 w-4" /> },
  { id: 'travel', label: '3D Earth Travel', shortLabel: 'Earth', icon: <Globe2 className="h-4 w-4" /> },
  { id: 'dreams', label: 'Dreams & Goals', shortLabel: 'Dreams', icon: <Target className="h-4 w-4" /> },
  { id: 'journal', label: 'Daily Journal', shortLabel: 'Journal', icon: <BookOpen className="h-4 w-4" /> },
  { id: 'wallpaper', label: 'Wallpaper Studio', shortLabel: 'Studio', icon: <Smartphone className="h-4 w-4" /> },
  { id: 'reports', label: 'Year & Progress', shortLabel: 'Reports', icon: <BarChart3 className="h-4 w-4" /> },
  { id: 'extras', label: 'Habits, Books & Focus', shortLabel: 'Suite', icon: <Layers className="h-4 w-4" /> },
  { id: 'settings', label: 'Sync & Settings', shortLabel: 'Settings', icon: <Settings className="h-4 w-4" /> },
];

const MOBILE_PRIMARY_IDS: ModuleId[] = ['dashboard', 'tasks', 'finance', 'travel'];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { data, activeModule, setActiveModule, syncState, forceSyncNow, updateData, clearDemoData } = useLifeOS();
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Mini Focus Timer right in TopBar
  const [focusSeconds, setFocusSeconds] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);

  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => {
      setFocusSeconds((s) => {
        if (s <= 1) {
          setFocusRunning(false);
          return 25 * 60;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleTheme = () => {
    updateData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        theme: prev.profile.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  };

  const focusDisplay = `${String(Math.floor(focusSeconds / 60)).padStart(2, '0')}:${String(focusSeconds % 60).padStart(2, '0')}`;
  const currentTitle = NAV_ITEMS.find((n) => n.id === activeModule)?.label || 'MK 2027';

  return (
    <div className="os-ambient-bg flex min-h-screen w-full">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 border-r border-white/10 bg-[#0C0F16]/90 backdrop-blur-xl transition-all duration-300 ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          {!collapsed && (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04]">
                <span className="font-display text-xs font-bold tracking-wider">
                  M<span className="text-[#E2B76E]">K</span>
                </span>
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold tracking-wider">MK 2027</p>
                <p className="truncate font-mono text-[9px] tracking-widest text-slate-400">MY LIFE OS</p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4">
          {NAV_ITEMS.map((item) => {
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveModule(item.id)}
                title={collapsed ? item.label : undefined}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                  active
                    ? 'bg-sky-500/15 text-sky-300 border border-sky-400/25'
                    : 'text-slate-400 border border-transparent hover:bg-white/[0.04] hover:text-slate-100'
                } ${collapsed ? 'justify-center px-0' : ''}`}
              >
                <span className={active ? 'text-sky-400' : 'text-slate-400 group-hover:text-slate-200'}>
                  {item.icon}
                </span>
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="border-t border-white/10 p-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Workspace</p>
              <p className="mt-1 truncate text-xs font-semibold">{data.profile.name}</p>
              <p className="truncate text-[11px] text-slate-400">
                {user ? user.email : 'Local-First Private Vault'}
              </p>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="os-glass sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] md:hidden">
              <span className="font-display text-[11px] font-bold">
                M<span className="text-[#E2B76E]">K</span>
              </span>
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-base font-semibold tracking-tight sm:text-lg">
                {currentTitle}
              </h2>
            </div>
            <SyncIndicator state={syncState} isCloudConnected={Boolean(user)} onRetry={forceSyncNow} />
          </div>

          <div className="flex items-center gap-2">
            {/* Focus Timer Pill */}
            <button
              type="button"
              onClick={() => setFocusRunning((r) => !r)}
              onDoubleClick={() => {
                setFocusRunning(false);
                setFocusSeconds(25 * 60);
              }}
              title="Click to start/pause 25m Focus Timer (double-click to reset)"
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-xs transition ${
                focusRunning
                  ? 'border-[#E2B76E]/40 bg-[#E2B76E]/10 text-[#E2B76E]'
                  : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.06]'
              }`}
            >
              <Timer className="h-3.5 w-3.5" />
              {focusDisplay}
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/[0.07] transition"
              title="Global Search (Ctrl/Cmd + K)"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Search</span>
              <kbd className="hidden lg:inline rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-2 text-slate-300 hover:bg-white/[0.07] transition"
              aria-label="Toggle dark/light mode"
            >
              {data.profile.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setQuickAddOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition shadow-lg shadow-sky-500/20"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Quick Add</span>
            </button>
          </div>
        </header>

        {/* Clearly Labeled Demo Data Banner */}
        {data.isDemoData && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/20 bg-amber-500/10 px-4 py-2 text-xs text-amber-200 sm:px-6">
            <div className="flex items-center gap-2">
              <DatabaseZap className="h-4 w-4 shrink-0 text-amber-400" />
              <span>
                <strong>Demo Preview Data Active:</strong> Initial sample records are loaded so you can explore every module immediately.
              </span>
            </div>
            <button
              type="button"
              onClick={clearDemoData}
              className="rounded-lg border border-amber-400/40 bg-amber-400/15 px-2.5 py-1 text-[11px] font-semibold text-amber-100 hover:bg-amber-400/25 transition"
            >
              Start Clean (Clear Demo Data)
            </button>
          </div>
        )}

        {/* Active Module Page */}
        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 md:pb-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeModule}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="mx-auto max-w-[1440px]"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="os-glass pb-safe fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-white/10 px-2 pt-2 md:hidden">
        {MOBILE_PRIMARY_IDS.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id)!;
          const active = activeModule === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveModule(id);
                setMobileMenuOpen(false);
              }}
              className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[10px] font-medium transition ${
                active ? 'text-sky-400' : 'text-slate-400'
              }`}
            >
              {item.icon}
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[10px] font-medium transition ${
            mobileMenuOpen ? 'text-sky-400' : 'text-slate-400'
          }`}
        >
          {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          <span>All</span>
        </button>
      </nav>

      {/* Mobile Full Module Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed inset-x-0 bottom-16 z-40 mx-3 rounded-2xl border border-white/15 bg-[#10141D]/95 p-4 shadow-2xl backdrop-blur-xl md:hidden"
          >
            <p className="mb-3 font-mono text-[10px] uppercase tracking-widest text-slate-400">
              All Modules — MK 2027
            </p>
            <div className="grid grid-cols-3 gap-2">
              {NAV_ITEMS.map((item) => {
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveModule(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-[11px] font-medium transition ${
                      active
                        ? 'border-sky-400/40 bg-sky-500/15 text-sky-300'
                        : 'border-white/5 bg-white/[0.03] text-slate-300'
                    }`}
                  >
                    {item.icon}
                    <span className="truncate max-w-full">{item.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <QuickAddModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
};
