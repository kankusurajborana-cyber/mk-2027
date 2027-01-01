import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CarFront,
  CheckCircle2,
  Circle,
  EyeOff,
  GripVertical,
  Lightbulb,
  MapPin,
  Maximize2,
  Minimize2,
  MoveDown,
  MoveUp,
  Network,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { Bar } from 'react-chartjs-2';
import '../utils/chartSetup';
import { useLifeOS } from '../hooks/useLifeOS';
import { useClock } from '../hooks/useClock';
import { DAILY_QUOTES, DEFAULT_WIDGET_ORDER } from '../database/demoData';
import { formatINR, todayISO } from '../utils/formatters';
import { AnimatedNumber, Card, ProgressRing, Skeleton, TiltCard } from '../components/ui/Primitives';
import { QuickAddModal } from '../components/layout/QuickAddModal';
import bmwM4LimeImg from '../assets/images/bmw-m4-lime.jpg';

const WIDGET_LABELS: Record<string, string> = {
  tasks: "Today's Tasks",
  schedule: "Today's Schedule",
  productivity: 'Daily & Weekly Progress',
  finance: 'Financial Overview (INR)',
  savings: 'Current Savings & Goals',
  dreams: 'Dream Garage & Goals',
  'self-improvement': 'Self-Improvement Progress',
  travel: 'Travel & 3D Earth',
  ideas: 'Recent Ideas',
  journal: 'Recent Memories & Journal',
  events: 'Upcoming Events & Bills',
};

export const DashboardPage: React.FC = () => {
  const { data, isHydrated, updateData, setActiveModule } = useLifeOS();
  const { formattedTime, formattedDate, greeting } = useClock();
  const [customizeMode, setCustomizeMode] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [quickTab, setQuickTab] = useState<'task' | 'note' | 'expense' | 'income' | 'memory' | 'goal' | null>(null);

  const today = todayISO();
  const quote = DAILY_QUOTES[data.profile.dailyQuoteIndex % DAILY_QUOTES.length];

  const metrics = useMemo(() => {
    const todaysTasks = data.tasks.filter((t) => t.dueDate === today);
    const completedToday = todaysTasks.filter((t) => t.completed).length;
    const totalTasks = data.tasks.length;
    const completedAll = data.tasks.filter((t) => t.completed).length;
    const productivityPct =
      todaysTasks.length > 0
        ? Math.round((completedToday / todaysTasks.length) * 100)
        : totalTasks > 0
          ? Math.round((completedAll / totalTasks) * 100)
          : 0;

    const currentMonth = today.slice(0, 7);
    const monthlyTx = data.transactions.filter((tx) => tx.date.startsWith(currentMonth));
    const income = monthlyTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = monthlyTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const savings = Math.max(0, income - expense);
    const savingsRate = income > 0 ? Math.round((savings / income) * 100) : 0;

    const bodyAvg =
      data.bodyLanguageLogs.length > 0
        ? Number(
            (
              data.bodyLanguageLogs.reduce(
                (s, l) =>
                  s +
                  (l.sittingPosture +
                    l.standingPosture +
                    l.walkingConfidence +
                    l.handGestures +
                    l.eyeContact +
                    l.listeningBehaviour +
                    l.personalSpace) /
                    7,
                0
              ) / data.bodyLanguageLogs.length
            ).toFixed(1)
          )
        : 0;

    const visitedPlaces = data.travelPlaces.filter((p) => p.category === 'VISITED');
    const avgDreamProgress =
      data.dreams.length > 0
        ? Math.round(data.dreams.reduce((s, d) => s + (d.completed ? 100 : d.progress), 0) / data.dreams.length)
        : 0;
    const bmwDream = data.dreams.find((d) => d.isBmwM4Card) || data.dreams[0];

    const todaysSchedule = data.timeBlocks
      .filter((b) => b.date === today)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const upcomingEvents = [
      ...data.bills.filter((b) => !b.paid).map((b) => ({ date: b.dueDate, title: `Bill: ${b.title} (${formatINR(b.amount)})`, color: 'text-emerald-400' })),
      ...data.tripPlans.map((tp) => ({ date: tp.startDate, title: `Trip: ${tp.title}`, color: 'text-sky-400' })),
      ...data.contacts.filter((c) => c.followUpDate).map((c) => ({ date: c.followUpDate!, title: `Follow-up: ${c.name}`, color: 'text-orange-400' })),
    ]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 4);

    return {
      todaysTasks,
      completedToday,
      productivityPct,
      income,
      expense,
      savings,
      savingsRate,
      bodyAvg,
      visitedPlaces,
      avgDreamProgress,
      bmwDream,
      todaysSchedule,
      upcomingEvents,
    };
  }, [data, today]);

  const weeklyChartData = useMemo(() => {
    const habitRates = data.habits.slice(0, 5).map((h) => h.completedDates.length);
    const values = habitRates.length > 0 ? habitRates : [4, 5, 3, 6, 5];
    const labels = data.habits.slice(0, 5).map((h) => h.name.slice(0, 12));
    return {
      labels: labels.length > 0 ? labels : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      datasets: [
        {
          label: 'Days Completed',
          data: values,
          backgroundColor: ['#A855F7', '#38BDF8', '#10B981', '#FB7185', '#F59E0B'],
          borderRadius: 8,
        },
      ],
    };
  }, [data.habits]);

  const toggleTask = (taskId: string) => {
    updateData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? new Date().toISOString() : undefined,
              updatedAt: new Date().toISOString(),
            }
          : t
      ),
    }));
  };

  const widgetOrder =
    data.profile.widgetOrder?.length > 0 ? data.profile.widgetOrder : DEFAULT_WIDGET_ORDER;
  const hiddenWidgets = data.profile.hiddenWidgets || [];
  const wideWidgets = data.profile.wideWidgets || [];
  const visibleWidgets = widgetOrder.filter((id) => !hiddenWidgets.includes(id));

  const moveWidget = (id: string, delta: number) => {
    const next = [...widgetOrder];
    const idx = next.indexOf(id);
    const target = idx + delta;
    if (idx === -1 || target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    updateData((prev) => ({ ...prev, profile: { ...prev.profile, widgetOrder: next } }));
  };

  const toggleHideWidget = (id: string) => {
    updateData((prev) => {
      const hidden = prev.profile.hiddenWidgets || [];
      return {
        ...prev,
        profile: {
          ...prev.profile,
          hiddenWidgets: hidden.includes(id) ? hidden.filter((w) => w !== id) : [...hidden, id],
        },
      };
    });
  };

  const toggleWideWidget = (id: string) => {
    updateData((prev) => {
      const wide = prev.profile.wideWidgets || [];
      return {
        ...prev,
        profile: {
          ...prev.profile,
          wideWidgets: wide.includes(id) ? wide.filter((w) => w !== id) : [...wide, id],
        },
      };
    });
  };

  const handleDropOnWidget = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    const next = [...widgetOrder];
    const fromIdx = next.indexOf(draggedId);
    const toIdx = next.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    next.splice(fromIdx, 1);
    next.splice(toIdx, 0, draggedId);
    updateData((prev) => ({ ...prev, profile: { ...prev.profile, widgetOrder: next } }));
    setDraggedId(null);
  };

  const resetWidgetLayout = () => {
    updateData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        widgetOrder: [...DEFAULT_WIDGET_ORDER],
        hiddenWidgets: [],
        wideWidgets: ['finance', 'dreams'],
      },
    }));
  };

  if (!isHydrated) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Skeleton className="h-44 md:col-span-3" />
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const renderWidget = (id: string) => {
    switch (id) {
      case 'tasks':
        return (
          <Card className="flex h-full flex-col justify-between border-orange-500/20 bg-gradient-to-br from-orange-500/10 via-transparent to-rose-500/5">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-orange-300">
                  Today&apos;s Tasks
                </span>
                <button type="button" onClick={() => setActiveModule('productivity')} className="text-xs text-orange-300 hover:underline">
                  Productivity Hub
                </button>
              </div>
              <div className="space-y-2">
                {metrics.todaysTasks.length === 0 ? (
                  <p className="py-4 text-xs text-slate-400">All clear for today.</p>
                ) : (
                  metrics.todaysTasks.slice(0, 4).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleTask(t.id)}
                      className="flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-left text-xs transition hover:border-orange-400/40"
                    >
                      {t.completed ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-orange-400" />
                      )}
                      <span className={`truncate flex-1 ${t.completed ? 'line-through text-slate-500' : ''}`}>{t.title}</span>
                    </button>
                  ))
                )}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-400">
              <span>{metrics.completedToday}/{metrics.todaysTasks.length} completed</span>
              <button type="button" onClick={() => setQuickTab('task')} className="text-orange-300 hover:underline">
                + Add Task
              </button>
            </div>
          </Card>
        );

      case 'schedule':
        return (
          <Card className="flex h-full flex-col justify-between border-blue-500/20 bg-gradient-to-br from-blue-500/10 via-transparent to-indigo-500/5">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-300">
                  Today&apos;s Schedule
                </span>
                <button type="button" onClick={() => setActiveModule('productivity')} className="text-xs text-blue-300 hover:underline">
                  Time Blocks
                </button>
              </div>
              <div className="space-y-2">
                {metrics.todaysSchedule.length === 0 ? (
                  <p className="py-4 text-xs text-slate-400">No time blocks scheduled today.</p>
                ) : (
                  metrics.todaysSchedule.slice(0, 4).map((b) => (
                    <div key={b.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: b.color }} />
                        <span className="truncate font-medium">{b.title}</span>
                      </div>
                      <span className="ml-2 shrink-0 font-mono text-[10px] text-slate-400">
                        {b.startTime}–{b.endTime}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-400">
              <span>{metrics.todaysSchedule.length} blocks active</span>
              <button type="button" onClick={() => setActiveModule('calendar')} className="text-blue-300 hover:underline">
                Open Calendar
              </button>
            </div>
          </Card>
        );

      case 'productivity':
        return (
          <Card className="flex h-full flex-col justify-between border-amber-500/20 bg-gradient-to-br from-amber-500/10 via-transparent to-purple-500/5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Daily &amp; Weekly Progress
                </p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums">{metrics.productivityPct}%</p>
                <p className="text-xs text-slate-400">Execution + Habit streak consistency</p>
              </div>
              <ProgressRing value={metrics.productivityPct} size={74} strokeWidth={7} color="#A855F7" />
            </div>
            <div className="mt-3 h-32 w-full">
              <Bar
                data={weeklyChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: {
                    x: { ticks: { color: '#94A3B8', font: { size: 10 } }, grid: { display: false } },
                    y: { ticks: { color: '#94A3B8', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.06)' } },
                  },
                }}
              />
            </div>
          </Card>
        );

      case 'finance':
        return (
          <Card className="flex h-full flex-col justify-between border-emerald-500/25 bg-gradient-to-br from-emerald-500/15 via-transparent to-teal-500/5">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Financial Overview (INR)
                </span>
                <button type="button" onClick={() => setActiveModule('finance')} className="text-xs text-emerald-300 hover:underline">
                  Finance Suite
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-300">
                    <ArrowDownLeft className="h-3.5 w-3.5" /> Income
                  </div>
                  <p className="mt-1 font-mono text-lg font-bold text-emerald-200">
                    <AnimatedNumber value={metrics.income} formatter={(v) => formatINR(v, true)} />
                  </p>
                </div>
                <div className="rounded-xl border border-rose-400/25 bg-rose-500/10 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-rose-300">
                    <ArrowUpRight className="h-3.5 w-3.5" /> Expenses
                  </div>
                  <p className="mt-1 font-mono text-lg font-bold text-rose-200">
                    <AnimatedNumber value={metrics.expense} formatter={(v) => formatINR(v, true)} />
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
              <span className="text-slate-400">Net Cash Flow</span>
              <span className="font-mono font-bold text-emerald-300">{formatINR(metrics.income - metrics.expense)}</span>
            </div>
          </Card>
        );

      case 'savings':
        return (
          <Card className="flex h-full flex-col justify-between border-teal-500/20 bg-gradient-to-br from-teal-500/10 via-transparent to-emerald-500/5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-teal-300">Current Savings</p>
                <p className="mt-1 font-mono text-xl font-bold text-emerald-300">{formatINR(metrics.savings)}</p>
                <p className="mt-1 text-xs text-slate-400">{metrics.savingsRate}% retained this month</p>
              </div>
              <ProgressRing value={metrics.savingsRate} size={74} strokeWidth={7} color="#10B981" sublabel="saved" />
            </div>
            <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
              {data.financialGoals.slice(0, 2).map((g) => {
                const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
                return (
                  <div key={g.id} className="text-xs">
                    <div className="flex justify-between">
                      <span className="truncate text-slate-200">{g.title}</span>
                      <span className="font-mono text-emerald-300">{pct}%</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-lime-400" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        );

      case 'dreams':
        return (
          <TiltCard className="flex h-full flex-col justify-between overflow-hidden border-lime-400/30 bg-gradient-to-br from-lime-500/10 via-[#0E121A] to-emerald-500/5 p-0">
            <div className="relative h-36 w-full overflow-hidden">
              <img src={bmwM4LimeImg} alt="BMW M4 Lime Green" className="h-full w-full object-cover transition duration-500 hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D1119] via-[#0D1119]/40 to-transparent" />
              <div className="absolute bottom-2.5 left-4 right-4 flex items-end justify-between">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-lime-400">
                    Dream Garage · Future Goal
                  </span>
                  <h3 className="font-display text-base font-bold text-white">
                    {metrics.bmwDream?.title || 'BMW M4 — Lime Green'}
                  </h3>
                </div>
                <span className="rounded-lg bg-lime-400/20 px-2 py-0.5 font-mono text-xs font-semibold text-lime-300 backdrop-blur">
                  {metrics.avgDreamProgress}% avg
                </span>
              </div>
            </div>
            <div className="flex flex-1 flex-col justify-between p-4">
              <div className="space-y-2">
                {data.dreams.slice(0, 3).map((d) => (
                  <div key={d.id} className="flex items-center justify-between text-xs">
                    <span className="truncate text-slate-300">{d.title}</span>
                    <span className="ml-2 font-mono text-[11px] text-lime-300">
                      {d.completed ? 'Achieved' : `${d.progress}%`}
                    </span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActiveModule('dream-garage')}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-lime-400/40 bg-lime-400/15 py-2 text-xs font-semibold text-lime-300 hover:bg-lime-400/25 transition"
              >
                <CarFront className="h-3.5 w-3.5" /> Open Dream Garage
              </button>
            </div>
          </TiltCard>
        );

      case 'self-improvement':
        return (
          <Card className="flex h-full flex-col justify-between border-purple-500/25 bg-gradient-to-br from-purple-500/15 via-transparent to-fuchsia-500/5">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-purple-300">
                  Self-Improvement
                </span>
                <button type="button" onClick={() => setActiveModule('personal-dev')} className="text-xs text-purple-300 hover:underline">
                  Personal Dev
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-purple-500/10 p-2.5">
                  <p className="font-mono text-lg font-bold text-purple-300">{data.communicationSessions.length}</p>
                  <p className="text-[10px] text-slate-400">Speaking</p>
                </div>
                <div className="rounded-xl bg-fuchsia-500/10 p-2.5">
                  <p className="font-mono text-lg font-bold text-fuchsia-300">{data.gratitudeEntries.length}</p>
                  <p className="text-[10px] text-slate-400">Gratitude</p>
                </div>
                <div className="rounded-xl bg-indigo-500/10 p-2.5">
                  <p className="font-mono text-lg font-bold text-indigo-300">{metrics.bodyAvg}/10</p>
                  <p className="text-[10px] text-slate-400">Presence</p>
                </div>
              </div>
            </div>
            <p className="mt-4 border-t border-white/10 pt-3 text-xs text-slate-400">
              {data.lifePrinciples.length} life principles · {data.moodEnergyLogs.length} mood/energy check-ins
            </p>
          </Card>
        );

      case 'travel':
        return (
          <Card className="flex h-full flex-col justify-between border-sky-500/25 bg-gradient-to-br from-sky-500/15 via-transparent to-cyan-500/5">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                  3D Earth &amp; Places
                </span>
                <button type="button" onClick={() => setActiveModule('travel')} className="text-xs text-cyan-300 hover:underline">
                  Open 3D Earth
                </button>
              </div>
              <div className="space-y-2">
                {metrics.visitedPlaces.slice(0, 3).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActiveModule('travel')}
                    className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-left text-xs hover:border-cyan-400/40"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                      <span className="truncate font-medium">{p.name}</span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">{p.country}</span>
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-4 border-t border-white/10 pt-3 text-xs text-slate-400">
              {data.travelPlaces.length} destinations pinned · {data.tripPlans.length} active trip plans
            </p>
          </Card>
        );

      case 'ideas':
        return (
          <Card className="flex h-full flex-col justify-between border-pink-500/25 bg-gradient-to-br from-pink-500/15 via-transparent to-violet-500/5">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-pink-300">Recent Ideas</span>
                <button type="button" onClick={() => setActiveModule('ideas')} className="text-xs text-pink-300 hover:underline">
                  Creative Lab
                </button>
              </div>
              <div className="space-y-2">
                {data.notes.filter((n) => !n.archived).slice(0, 3).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setActiveModule('ideas')}
                    className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-left text-xs hover:border-pink-400/40"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Lightbulb className="h-3.5 w-3.5 shrink-0 text-pink-400" />
                      <span className="truncate">{n.title}</span>
                    </span>
                    <span className="font-mono text-[9px] text-pink-300">{n.stage}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4 flex justify-between border-t border-white/10 pt-3 text-xs text-slate-400">
              <span>{data.mindMaps.length} mind maps · {data.quotes.length} quotes</span>
              <button type="button" onClick={() => setQuickTab('note')} className="text-pink-300 hover:underline">
                + Idea
              </button>
            </div>
          </Card>
        );

      case 'journal':
        return (
          <Card className="flex h-full flex-col justify-between border-teal-500/25 bg-gradient-to-br from-teal-500/15 via-transparent to-cyan-500/5">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-300">Recent Memories</span>
                <button type="button" onClick={() => setActiveModule('memories')} className="text-xs text-teal-300 hover:underline">
                  Memory Vault
                </button>
              </div>
              {data.journalEntries[0] ? (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <p className="font-mono text-[10px] text-teal-300">{data.journalEntries[0].date}</p>
                  <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-300">
                    {data.journalEntries[0].highlights || data.journalEntries[0].thoughts}
                  </p>
                </div>
              ) : (
                <p className="py-4 text-xs text-slate-400">Write your first reflection.</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('memories')}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-teal-400/30 bg-teal-500/10 py-2 text-xs font-medium text-teal-300 hover:bg-teal-500/20"
            >
              <BookOpen className="h-3.5 w-3.5" /> Open Journal &amp; Vault
            </button>
          </Card>
        );

      case 'events':
        return (
          <Card className="flex h-full flex-col justify-between border-indigo-500/20 bg-gradient-to-br from-indigo-500/10 via-transparent to-blue-500/5">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">Upcoming Events</span>
                <button type="button" onClick={() => setActiveModule('calendar')} className="text-xs text-indigo-300 hover:underline">
                  Calendar
                </button>
              </div>
              <div className="space-y-2">
                {metrics.upcomingEvents.length === 0 ? (
                  <p className="py-4 text-xs text-slate-400">No upcoming bills, trips, or follow-ups.</p>
                ) : (
                  metrics.upcomingEvents.map((ev, idx) => (
                    <div key={idx} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs">
                      <span className={`truncate font-medium ${ev.color}`}>{ev.title}</span>
                      <span className="ml-2 shrink-0 font-mono text-[10px] text-slate-400">{ev.date}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" /> Synced across modules</span>
              <button type="button" onClick={() => setActiveModule('life-graph')} className="inline-flex items-center gap-1 text-violet-300 hover:underline">
                <Network className="h-3.5 w-3.5" /> Life Graph
              </button>
            </div>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Colourful CARPEDIUM Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="os-card relative overflow-hidden border-purple-500/25 bg-gradient-to-br from-purple-500/15 via-[#101423] to-sky-500/10 p-6 sm:p-7"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-purple-400/35 bg-purple-500/15 px-3 py-0.5 font-mono text-[10px] uppercase tracking-[0.22em] text-purple-200">
                CARPEDIUM · {data.profile.tagline}
              </span>
            </div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {greeting}, {data.profile.name}.
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
              &ldquo;{quote.text}&rdquo; <span className="text-slate-400">— {quote.author}</span>
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end">
            <div className="text-left lg:text-right">
              <p className="font-mono text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
                {formattedTime}
              </p>
              <p className="text-xs text-slate-300">{formattedDate}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCustomizeMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  customizeMode
                    ? 'border-purple-400/60 bg-purple-500/25 text-purple-200'
                    : 'border-white/15 bg-white/[0.05] text-slate-200 hover:bg-white/[0.1]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {customizeMode ? 'Done Customizing' : 'Customize Widgets'}
              </button>
              {customizeMode && (
                <button
                  type="button"
                  onClick={resetWidgetLayout}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Hidden Widget Restore Strip when customizing */}
        {customizeMode && hiddenWidgets.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-black/25 p-3 text-xs">
            <span className="text-slate-400">Hidden widgets (click to add back):</span>
            {hiddenWidgets.map((wid) => (
              <button
                key={wid}
                type="button"
                onClick={() => toggleHideWidget(wid)}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2.5 py-1 text-sky-200"
              >
                <Plus className="h-3 w-3" /> {WIDGET_LABELS[wid] || wid}
              </button>
            ))}
          </div>
        )}

        {/* Quick Capture & Signature Links */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">
          {[
            { id: 'task' as const, label: 'New Task', cls: 'border-orange-400/30 bg-orange-500/10 text-orange-200', icon: <Plus className="h-3.5 w-3.5" /> },
            { id: 'note' as const, label: 'New Idea', cls: 'border-pink-400/30 bg-pink-500/10 text-pink-200', icon: <Lightbulb className="h-3.5 w-3.5" /> },
            { id: 'expense' as const, label: 'New Expense', cls: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200', icon: <Wallet className="h-3.5 w-3.5" /> },
            { id: 'income' as const, label: 'New Income', cls: 'border-teal-400/30 bg-teal-500/10 text-teal-200', icon: <ArrowDownLeft className="h-3.5 w-3.5" /> },
            { id: 'memory' as const, label: 'New Place', cls: 'border-cyan-400/30 bg-cyan-500/10 text-cyan-200', icon: <MapPin className="h-3.5 w-3.5" /> },
            { id: 'goal' as const, label: 'New Goal', cls: 'border-lime-400/30 bg-lime-500/10 text-lime-200', icon: <Sparkles className="h-3.5 w-3.5" /> },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setQuickTab(btn.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition hover:opacity-90 ${btn.cls}`}
            >
              {btn.icon}
              {btn.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setActiveModule('life-graph')}
            className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-violet-400/40 bg-gradient-to-r from-violet-500/20 to-sky-500/20 px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-95"
          >
            <Network className="h-3.5 w-3.5 text-violet-300" /> Life Connection Graph
          </button>
        </div>
      </motion.section>

      {/* Customizable Multi-Column Widget Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {visibleWidgets.map((wid) => {
          const isWide = wideWidgets.includes(wid);
          return (
            <div
              key={wid}
              draggable={customizeMode}
              onDragStart={() => setDraggedId(wid)}
              onDragOver={(e) => {
                if (customizeMode) e.preventDefault();
              }}
              onDrop={() => handleDropOnWidget(wid)}
              className={`relative transition ${isWide ? 'md:col-span-2' : ''} ${
                customizeMode ? 'ring-1 ring-purple-400/50 rounded-2xl' : ''
              }`}
            >
              {customizeMode && (
                <div className="absolute right-3 top-3 z-20 flex items-center gap-1 rounded-lg border border-white/20 bg-[#090B14]/90 px-2 py-1 backdrop-blur">
                  <GripVertical className="h-3.5 w-3.5 cursor-grab text-slate-400" />
                  <button type="button" onClick={() => moveWidget(wid, -1)} className="p-0.5 text-slate-300 hover:text-white" title="Move earlier">
                    <MoveUp className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => moveWidget(wid, 1)} className="p-0.5 text-slate-300 hover:text-white" title="Move later">
                    <MoveDown className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => toggleWideWidget(wid)} className="p-0.5 text-sky-300 hover:text-white" title="Resize width">
                    {isWide ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                  </button>
                  <button type="button" onClick={() => toggleHideWidget(wid)} className="p-0.5 text-rose-400 hover:text-rose-300" title="Hide / remove widget">
                    <EyeOff className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              {renderWidget(wid)}
            </div>
          );
        })}
      </div>

      {quickTab && (
        <QuickAddModal open={Boolean(quickTab)} onClose={() => setQuickTab(null)} initialTab={quickTab} />
      )}
    </div>
  );
};
