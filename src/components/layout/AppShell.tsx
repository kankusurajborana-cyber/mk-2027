import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Sparkles,
  Flame,
  GraduationCap,
  Wallet,
  Globe2,
  Lightbulb,
  HeartHandshake,
  CarFront,
  Network,
  CalendarDays,
  Smartphone,
  BarChart3,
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

export interface NavModuleMeta {
  id: ModuleId;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
  colorClass: string;
  activeBg: string;
  badgeColor: string;
}

export const NAV_ITEMS: NavModuleMeta[] = [
  {
    id: 'dashboard',
    label: 'Command Center',
    shortLabel: 'Home',
    icon: <LayoutDashboard className="h-4 w-4" />,
    colorClass: 'text-sky-400',
    activeBg: 'bg-gradient-to-r from-purple-500/20 via-sky-500/20 to-emerald-500/15 border-sky-400/35 text-white',
    badgeColor: '#38BDF8',
  },
  {
    id: 'personal-dev',
    label: 'Personal Development',
    shortLabel: 'Growth',
    icon: <Sparkles className="h-4 w-4" />,
    colorClass: 'text-purple-400',
    activeBg: 'bg-gradient-to-r from-purple-500/25 to-fuchsia-500/15 border-purple-400/40 text-purple-200',
    badgeColor: '#A855F7',
  },
  {
    id: 'productivity',
    label: 'Productivity & Flow',
    shortLabel: 'Focus',
    icon: <Flame className="h-4 w-4" />,
    colorClass: 'text-orange-400',
    activeBg: 'bg-gradient-to-r from-rose-500/25 to-orange-500/15 border-orange-400/40 text-orange-200',
    badgeColor: '#FB923C',
  },
  {
    id: 'learning',
    label: 'Learning Academy',
    shortLabel: 'Learn',
    icon: <GraduationCap className="h-4 w-4" />,
    colorClass: 'text-indigo-400',
    activeBg: 'bg-gradient-to-r from-indigo-500/25 to-blue-500/15 border-indigo-400/40 text-indigo-200',
    badgeColor: '#6366F1',
  },
  {
    id: 'finance',
    label: 'Personal Finance',
    shortLabel: 'Finance',
    icon: <Wallet className="h-4 w-4" />,
    colorClass: 'text-emerald-400',
    activeBg: 'bg-gradient-to-r from-emerald-500/25 to-teal-500/15 border-emerald-400/40 text-emerald-200',
    badgeColor: '#10B981',
  },
  {
    id: 'dream-garage',
    label: 'Dream Garage & Goals',
    shortLabel: 'Garage',
    icon: <CarFront className="h-4 w-4" />,
    colorClass: 'text-lime-400',
    activeBg: 'bg-gradient-to-r from-lime-500/25 to-emerald-500/10 border-lime-400/45 text-lime-200',
    badgeColor: '#84CC16',
  },
  {
    id: 'travel',
    label: '3D Earth & Travel',
    shortLabel: 'Earth',
    icon: <Globe2 className="h-4 w-4" />,
    colorClass: 'text-cyan-400',
    activeBg: 'bg-gradient-to-r from-sky-500/25 to-cyan-500/15 border-cyan-400/40 text-cyan-200',
    badgeColor: '#0EA5E9',
  },
  {
    id: 'ideas',
    label: 'Ideas & Creative Lab',
    shortLabel: 'Ideas',
    icon: <Lightbulb className="h-4 w-4" />,
    colorClass: 'text-pink-400',
    activeBg: 'bg-gradient-to-r from-pink-500/25 to-violet-500/15 border-pink-400/40 text-pink-200',
    badgeColor: '#EC4899',
  },
  {
    id: 'memories',
    label: 'Journal & Memories',
    shortLabel: 'Vault',
    icon: <HeartHandshake className="h-4 w-4" />,
    colorClass: 'text-teal-400',
    activeBg: 'bg-gradient-to-r from-teal-500/25 to-cyan-500/15 border-teal-400/40 text-teal-200',
    badgeColor: '#14B8A6',
  },
  {
    id: 'life-graph',
    label: 'Life Connection Graph',
    shortLabel: 'Graph',
    icon: <Network className="h-4 w-4" />,
    colorClass: 'text-violet-300',
    activeBg: 'bg-gradient-to-r from-violet-500/25 via-sky-500/20 to-lime-500/15 border-violet-400/40 text-white',
    badgeColor: '#8B5CF6',
  },
  {
    id: 'calendar',
    label: 'Life Calendar',
    shortLabel: 'Calendar',
    icon: <CalendarDays className="h-4 w-4" />,
    colorClass: 'text-blue-400',
    activeBg: 'bg-gradient-to-r from-blue-500/25 to-indigo-500/15 border-blue-400/40 text-blue-200',
    badgeColor: '#3B82F6',
  },
  {
    id: 'wallpaper',
    label: 'Wallpaper Studio',
    shortLabel: 'Studio',
    icon: <Smartphone className="h-4 w-4" />,
    colorClass: 'text-fuchsia-400',
    activeBg: 'bg-gradient-to-r from-fuchsia-500/25 to-purple-500/15 border-fuchsia-400/40 text-fuchsia-200',
    badgeColor: '#D946EF',
  },
  {
    id: 'reports',
    label: 'Analytics & Year Review',
    shortLabel: 'Analytics',
    icon: <BarChart3 className="h-4 w-4" />,
    colorClass: 'text-amber-400',
    activeBg: 'bg-gradient-to-r from-amber-500/25 to-yellow-500/15 border-amber-400/40 text-amber-200',
    badgeColor: '#F59E0B',
  },
  {
    id: 'settings',
    label: 'Themes, Sync & Vault',
    shortLabel: 'Settings',
    icon: <Settings className="h-4 w-4" />,
    colorClass: 'text-slate-300',
    activeBg: 'bg-white/15 border-white/25 text-white',
    badgeColor: '#94A3B8',
  },
];

const MOBILE_PRIMARY_IDS: ModuleId[] = ['dashboard', 'productivity', 'finance', 'dream-garage'];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { data, activeModule, setActiveModule, syncState, forceSyncNow, updateData, clearDemoData } =
    useLifeOS();
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setQuickAddOpen((v) => !v);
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
  const currentMeta = NAV_ITEMS.find((n) => n.id === activeModule) || NAV_ITEMS[0];

  return (
    <div className="os-ambient-bg flex min-h-screen w-full">
      {/* Desktop Expandable/Collapsible Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 border-r border-white/10 bg-[#0B0E19]/90 backdrop-blur-2xl transition-all duration-300 ${
          collapsed ? 'w-[78px]' : 'w-[264px]'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          {!collapsed && (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-gradient-to-br from-purple-500/30 via-sky-500/25 to-lime-400/25 shadow-lg">
                <span className="font-display text-xs font-extrabold tracking-wider text-white">C</span>
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-extrabold tracking-wider">CARPEDIUM</p>
                <p className="truncate font-mono text-[9px] tracking-widest text-purple-300">
                  SEIZE THE DAY
                </p>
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

        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
          {NAV_ITEMS.map((item) => {
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveModule(item.id)}
                title={collapsed ? item.label : undefined}
                className={`group relative flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                  active
                    ? item.activeBg
                    : 'text-slate-400 border-transparent hover:bg-white/[0.05] hover:text-slate-100'
                } ${collapsed ? 'justify-center px-0' : ''}`}
              >
                <span className={active ? item.colorClass : `${item.colorClass} opacity-75 group-hover:opacity-100`}>
                  {item.icon}
                </span>
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="border-t border-white/10 p-3">
            <div className="rounded-xl border border-purple-500/20 bg-gradient-to-br from-purple-500/10 via-sky-500/5 to-emerald-500/10 p-3">
              <p className="text-[10px] font-mono uppercase tracking-wider text-purple-300">
                Active Vault
              </p>
              <p className="mt-0.5 truncate text-xs font-semibold">{data.profile.name}</p>
              <p className="truncate text-[11px] text-slate-400">
                {user ? user.email : 'Offline-First IndexedDB'}
              </p>
            </div>
          </div>
        )}
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="os-glass sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/20 bg-gradient-to-br from-purple-500/30 to-lime-400/25 md:hidden">
              <span className="font-display text-xs font-extrabold">C</span>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <span className={`hidden sm:inline-flex ${currentMeta.colorClass}`}>{currentMeta.icon}</span>
              <h2 className="truncate font-display text-base font-bold tracking-tight sm:text-lg">
                {currentMeta.label}
              </h2>
            </div>
            <SyncIndicator state={syncState} isCloudConnected={Boolean(user)} onRetry={forceSyncNow} />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFocusRunning((r) => !r)}
              onDoubleClick={() => {
                setFocusRunning(false);
                setFocusSeconds(25 * 60);
              }}
              title="Focus Timer (Click to start/pause, double-click to reset)"
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-xs transition ${
                focusRunning
                  ? 'border-orange-400/50 bg-orange-500/15 text-orange-300'
                  : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
              }`}
            >
              <Timer className="h-3.5 w-3.5" />
              {focusDisplay}
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/[0.08] transition"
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
              className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-slate-300 hover:bg-white/[0.08] transition"
              aria-label="Toggle dark/light mode"
            >
              {data.profile.theme === 'dark' ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-indigo-600" />}
            </button>

            <button
              type="button"
              onClick={() => setQuickAddOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-500 via-sky-500 to-emerald-500 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-purple-500/20 hover:opacity-95 transition"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Quick Add</span>
            </button>
          </div>
        </header>

        {data.isDemoData && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/25 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-purple-500/10 px-4 py-2 text-xs text-amber-200 sm:px-6">
            <div className="flex items-center gap-2">
              <DatabaseZap className="h-4 w-4 shrink-0 text-amber-400" />
              <span>
                <strong>Demo Preview Mode:</strong> Sample data is loaded so you can explore every CARPEDIUM module.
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

        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 md:pb-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeModule}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="mx-auto max-w-[1480px]"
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
                active ? item.colorClass : 'text-slate-400'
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
            mobileMenuOpen ? 'text-purple-400' : 'text-slate-400'
          }`}
        >
          {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          <span>All</span>
        </button>
      </nav>

      {/* Mobile All Modules Grid Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed inset-x-0 bottom-16 z-40 mx-3 max-h-[70vh] overflow-y-auto rounded-2xl border border-white/15 bg-[#0D111D]/95 p-4 shadow-2xl backdrop-blur-2xl md:hidden"
          >
            <p className="mb-3 font-mono text-[10px] uppercase tracking-widest text-purple-300">
              CARPEDIUM — ALL MODULES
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
                        ? item.activeBg
                        : 'border-white/5 bg-white/[0.03] text-slate-300'
                    }`}
                  >
                    <span className={item.colorClass}>{item.icon}</span>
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
