import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Circle,
  GripVertical,
  Lightbulb,
  MapPin,
  MoveDown,
  MoveUp,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Target,
  Wallet,
} from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useLifeOS } from '../hooks/useLifeOS';
import { useClock } from '../hooks/useClock';
import { DAILY_QUOTES, DEFAULT_WIDGET_ORDER } from '../database/demoData';
import { formatINR, todayISO } from '../utils/formatters';
import { AnimatedNumber, Card, ProgressRing, Skeleton, TiltCard } from '../components/ui/Primitives';
import { QuickAddModal } from '../components/layout/QuickAddModal';
import bmwM4DreamImg from '../assets/images/bmw-m4-dream.jpg';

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

    const commCount = data.communicationSessions.length;
    const facialCount = data.facialSessions.length;
    const bodyAvg =
      data.bodyLanguageLogs.length > 0
        ? data.bodyLanguageLogs.reduce(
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
        : 0;

    const visitedPlaces = data.travelPlaces.filter((p) => p.category === 'VISITED');
    const avgDreamProgress =
      data.dreams.length > 0
        ? Math.round(data.dreams.reduce((s, d) => s + (d.completed ? 100 : d.progress), 0) / data.dreams.length)
        : 0;

    const bmwDream = data.dreams.find((d) => d.isBmwM4Card) || data.dreams[0];

    const chartData = [
      { day: 'Mon', score: 62 },
      { day: 'Tue', score: 74 },
      { day: 'Wed', score: 68 },
      { day: 'Thu', score: 82 },
      { day: 'Fri', score: 79 },
      { day: 'Sat', score: 88 },
      { day: 'Sun', score: productivityPct || 75 },
    ];

    return {
      todaysTasks,
      completedToday,
      productivityPct,
      income,
      expense,
      savings,
      savingsRate,
      commCount,
      facialCount,
      bodyAvg: Number(bodyAvg.toFixed(1)),
      visitedPlaces,
      avgDreamProgress,
      bmwDream,
      chartData,
    };
  }, [data, today]);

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

  const moveWidget = (index: number, delta: number) => {
    const next = [...widgetOrder];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    updateData((prev) => ({
      ...prev,
      profile: { ...prev.profile, widgetOrder: next },
    }));
  };

  const handleDropOnWidget = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    const next = [...widgetOrder];
    const fromIdx = next.indexOf(draggedId);
    const toIdx = next.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    next.splice(fromIdx, 1);
    next.splice(toIdx, 0, draggedId);
    updateData((prev) => ({
      ...prev,
      profile: { ...prev.profile, widgetOrder: next },
    }));
    setDraggedId(null);
  };

  const resetWidgetLayout = () => {
    updateData((prev) => ({
      ...prev,
      profile: { ...prev.profile, widgetOrder: [...DEFAULT_WIDGET_ORDER] },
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
          <Card className="flex h-full flex-col justify-between">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Today&apos;s Tasks
                </span>
                <button
                  type="button"
                  onClick={() => setActiveModule('tasks')}
                  className="text-xs text-sky-400 hover:underline"
                >
                  Open Planner
                </button>
              </div>
              <div className="space-y-2">
                {metrics.todaysTasks.length === 0 ? (
                  <p className="py-4 text-xs text-slate-400">No tasks scheduled for today.</p>
                ) : (
                  metrics.todaysTasks.slice(0, 4).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleTask(t.id)}
                      className="flex w-full items-center gap-2.5 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-left text-xs transition hover:border-white/15"
                    >
                      {t.completed ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-slate-500" />
                      )}
                      <span className={`truncate flex-1 ${t.completed ? 'line-through text-slate-500' : ''}`}>
                        {t.title}
                      </span>
                      <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                        {t.priority}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-400">
              <span>
                {metrics.completedToday}/{metrics.todaysTasks.length} completed today
              </span>
              <button
                type="button"
                onClick={() => setQuickTab('task')}
                className="inline-flex items-center gap-1 text-sky-400 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Task
              </button>
            </div>
          </Card>
        );

      case 'productivity':
        return (
          <Card className="flex h-full flex-col justify-between">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Daily Productivity
                </p>
                <p className="mt-1 text-2xl font-bold font-display tabular-nums">
                  {metrics.productivityPct}%
                </p>
                <p className="mt-0.5 text-xs text-slate-400">Execution pulse across active focus</p>
              </div>
              <ProgressRing value={metrics.productivityPct} size={74} strokeWidth={6} color="#38BDF8" />
            </div>
            <div className="mt-4 h-28 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics.chartData}>
                  <defs>
                    <linearGradient id="prodGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#38BDF8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Tooltip
                    contentStyle={{
                      background: '#10141D',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '10px',
                      fontSize: '11px',
                    }}
                  />
                  <Area type="monotone" dataKey="score" stroke="#38BDF8" strokeWidth={2} fill="url(#prodGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        );

      case 'finance':
        return (
          <Card className="flex h-full flex-col justify-between">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Monthly Cash Flow (INR)
                </span>
                <button
                  type="button"
                  onClick={() => setActiveModule('finance')}
                  className="text-xs text-sky-400 hover:underline"
                >
                  Finance Hub
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-400">
                    <ArrowDownLeft className="h-3.5 w-3.5" /> Income
                  </div>
                  <p className="mt-1 font-mono text-base font-semibold text-emerald-300">
                    <AnimatedNumber value={metrics.income} formatter={(v) => formatINR(v, true)} />
                  </p>
                </div>
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-rose-400">
                    <ArrowUpRight className="h-3.5 w-3.5" /> Expenses
                  </div>
                  <p className="mt-1 font-mono text-base font-semibold text-rose-300">
                    <AnimatedNumber value={metrics.expense} formatter={(v) => formatINR(v, true)} />
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
              <span className="text-slate-400">Net Balance</span>
              <span className="font-mono font-semibold text-slate-100">
                {formatINR(metrics.income - metrics.expense)}
              </span>
            </div>
          </Card>
        );

      case 'savings':
        return (
          <Card className="flex h-full flex-col justify-between">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Savings Progress
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-[#E2B76E]">
                  {formatINR(metrics.savings)}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {metrics.savingsRate}% of monthly income retained
                </p>
              </div>
              <ProgressRing
                value={metrics.savingsRate}
                size={76}
                strokeWidth={7}
                color="#E2B76E"
                sublabel="retained"
              />
            </div>
            <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
              {data.financialGoals.slice(0, 2).map((g) => {
                const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
                return (
                  <div key={g.id} className="text-xs">
                    <div className="flex justify-between text-slate-300">
                      <span className="truncate">{g.title}</span>
                      <span className="font-mono text-slate-400">{pct}%</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-[#E2B76E]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        );

      case 'dreams':
        return (
          <TiltCard className="flex h-full flex-col justify-between overflow-hidden p-0">
            <div className="relative h-32 w-full overflow-hidden">
              <img
                src={bmwM4DreamImg}
                alt="BMW M4 Dream"
                className="h-full w-full object-cover opacity-80 transition duration-500 hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#10141D] via-[#10141D]/45 to-transparent" />
              <div className="absolute bottom-2.5 left-4 right-4 flex items-end justify-between">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-[#E2B76E]">
                    Active Dream Board
                  </span>
                  <h3 className="font-display text-sm font-bold">
                    {metrics.bmwDream?.title || 'BMW M4 & Personal Dreams'}
                  </h3>
                </div>
                <span className="rounded-lg bg-black/50 px-2 py-0.5 font-mono text-xs text-[#E2B76E] backdrop-blur">
                  {metrics.avgDreamProgress}% avg
                </span>
              </div>
            </div>
            <div className="flex flex-1 flex-col justify-between p-4">
              <div className="space-y-2">
                {data.dreams.slice(0, 3).map((d) => (
                  <div key={d.id} className="flex items-center justify-between text-xs">
                    <span className="truncate text-slate-300">{d.title}</span>
                    <span className="ml-2 font-mono text-[11px] text-slate-400">
                      {d.completed ? 'Done' : `${d.progress}%`}
                    </span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActiveModule('dreams')}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E2B76E]/30 bg-[#E2B76E]/10 py-2 text-xs font-medium text-[#E2B76E] hover:bg-[#E2B76E]/20 transition"
              >
                <Target className="h-3.5 w-3.5" /> Open Dream Board
              </button>
            </div>
          </TiltCard>
        );

      case 'self-improvement':
        return (
          <Card className="flex h-full flex-col justify-between">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Self-Improvement Lab
                </span>
                <button
                  type="button"
                  onClick={() => setActiveModule('self-improvement')}
                  className="text-xs text-sky-400 hover:underline"
                >
                  Train Now
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-white/[0.03] p-2.5">
                  <p className="font-mono text-lg font-bold text-sky-400">{metrics.commCount}</p>
                  <p className="text-[10px] text-slate-400">Speaking</p>
                </div>
                <div className="rounded-xl bg-white/[0.03] p-2.5">
                  <p className="font-mono text-lg font-bold text-emerald-400">{metrics.facialCount}</p>
                  <p className="text-[10px] text-slate-400">Camera</p>
                </div>
                <div className="rounded-xl bg-white/[0.03] p-2.5">
                  <p className="font-mono text-lg font-bold text-[#E2B76E]">{metrics.bodyAvg}/10</p>
                  <p className="text-[10px] text-slate-400">Presence</p>
                </div>
              </div>
            </div>
            <p className="mt-4 border-t border-white/10 pt-3 text-xs text-slate-400">
              {data.vocabulary.length} vocabulary words tracked ·{' '}
              {data.speakingChallenges.filter((c) => c.completed).length}/{data.speakingChallenges.length} speaking challenges done
            </p>
          </Card>
        );

      case 'travel':
        return (
          <Card className="flex h-full flex-col justify-between">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Recently Visited Places
                </span>
                <button
                  type="button"
                  onClick={() => setActiveModule('travel')}
                  className="text-xs text-sky-400 hover:underline"
                >
                  Launch 3D Earth
                </button>
              </div>
              <div className="space-y-2">
                {metrics.visitedPlaces.slice(0, 3).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActiveModule('travel')}
                    className="flex w-full items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-left text-xs hover:border-sky-400/30 transition"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{p.name}</p>
                        <p className="truncate text-[10px] text-slate-400">{p.city}, {p.country}</p>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">{p.visitDate || 'Saved'}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-400">
              <span>{data.travelPlaces.length} total pins on Earth</span>
              <button
                type="button"
                onClick={() => setQuickTab('memory')}
                className="text-sky-400 hover:underline"
              >
                + Log Place
              </button>
            </div>
          </Card>
        );

      case 'ideas':
        return (
          <Card className="flex h-full flex-col justify-between">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Recent Ideas Pipeline
                </span>
                <button
                  type="button"
                  onClick={() => setActiveModule('ideas')}
                  className="text-xs text-sky-400 hover:underline"
                >
                  All Notes
                </button>
              </div>
              <div className="space-y-2">
                {data.notes.filter((n) => !n.archived).slice(0, 3).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setActiveModule('ideas')}
                    className="flex w-full items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-left text-xs hover:border-white/15 transition"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span className="truncate font-medium">{n.title}</span>
                    </div>
                    <span className="ml-2 shrink-0 rounded bg-white/5 px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                      {n.stage}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4 flex justify-between border-t border-white/10 pt-3 text-xs text-slate-400">
              <span>{data.notes.filter((n) => !n.archived).length} active ideas</span>
              <button type="button" onClick={() => setQuickTab('note')} className="text-sky-400 hover:underline">
                + Quick Note
              </button>
            </div>
          </Card>
        );

      case 'journal':
        return (
          <Card className="flex h-full flex-col justify-between">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Daily Journal Shortcut
                </span>
                <button
                  type="button"
                  onClick={() => setActiveModule('journal')}
                  className="text-xs text-sky-400 hover:underline"
                >
                  Open Diary
                </button>
              </div>
              {data.journalEntries[0] ? (
                <div className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
                  <p className="font-mono text-[10px] text-slate-400">
                    Latest Entry · {data.journalEntries[0].date}
                  </p>
                  <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-300">
                    {data.journalEntries[0].highlights || data.journalEntries[0].thoughts}
                  </p>
                </div>
              ) : (
                <p className="py-4 text-xs text-slate-400">No journal entries yet.</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('journal')}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] py-2 text-xs font-medium hover:bg-white/[0.08] transition"
            >
              <BookOpen className="h-3.5 w-3.5 text-sky-400" /> Write Today&apos;s Reflection
            </button>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Personal Welcome Header & Live Clock */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="os-card relative overflow-hidden p-6 sm:p-7"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-sky-400">
              MK 2027 · PERSONAL COMMAND CENTER
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              {greeting}, {data.profile.name}.
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-400 sm:text-sm">
              &ldquo;{quote.text}&rdquo; <span className="text-slate-500">— {quote.author}</span>
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end">
            <div className="text-left lg:text-right">
              <p className="font-mono text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
                {formattedTime}
              </p>
              <p className="text-xs text-slate-400">{formattedDate}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCustomizeMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  customizeMode
                    ? 'border-sky-400/50 bg-sky-500/20 text-sky-300'
                    : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {customizeMode ? 'Done Rearranging' : 'Rearrange Widgets'}
              </button>
              {customizeMode && (
                <button
                  type="button"
                  onClick={resetWidgetLayout}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/10 px-2.5 py-1.5 text-xs text-slate-400 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Quick Capture Bar */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">
          {[
            { id: 'task' as const, label: 'New Task', icon: <Plus className="h-3.5 w-3.5" /> },
            { id: 'note' as const, label: 'New Note', icon: <Lightbulb className="h-3.5 w-3.5" /> },
            { id: 'expense' as const, label: 'New Expense', icon: <Wallet className="h-3.5 w-3.5" /> },
            { id: 'income' as const, label: 'New Income', icon: <ArrowDownLeft className="h-3.5 w-3.5" /> },
            { id: 'memory' as const, label: 'New Memory', icon: <MapPin className="h-3.5 w-3.5" /> },
            { id: 'goal' as const, label: 'New Goal', icon: <Sparkles className="h-3.5 w-3.5" /> },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setQuickTab(btn.id)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400/35 hover:bg-sky-500/10 transition"
            >
              {btn.icon}
              {btn.label}
            </button>
          ))}
        </div>
      </motion.section>

      {/* Rearrangeable Widget Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {widgetOrder.map((wid, idx) => (
          <div
            key={wid}
            draggable={customizeMode}
            onDragStart={() => setDraggedId(wid)}
            onDragOver={(e) => {
              if (customizeMode) e.preventDefault();
            }}
            onDrop={() => handleDropOnWidget(wid)}
            className={`relative transition ${
              customizeMode ? 'ring-1 ring-sky-400/35 rounded-2xl' : ''
            }`}
          >
            {customizeMode && (
              <div className="absolute right-3 top-3 z-20 flex items-center gap-1 rounded-lg border border-white/15 bg-[#090B10]/90 px-2 py-1 backdrop-blur">
                <GripVertical className="h-3.5 w-3.5 cursor-grab text-slate-400" />
                <button
                  type="button"
                  onClick={() => moveWidget(idx, -1)}
                  disabled={idx === 0}
                  className="p-0.5 text-slate-300 disabled:opacity-30"
                  title="Move earlier"
                >
                  <MoveUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveWidget(idx, 1)}
                  disabled={idx === widgetOrder.length - 1}
                  className="p-0.5 text-slate-300 disabled:opacity-30"
                  title="Move later"
                >
                  <MoveDown className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            {renderWidget(wid)}
          </div>
        ))}
      </div>

      {quickTab && (
        <QuickAddModal
          open={Boolean(quickTab)}
          onClose={() => setQuickTab(null)}
          initialTab={quickTab}
        />
      )}
    </div>
  );
};
