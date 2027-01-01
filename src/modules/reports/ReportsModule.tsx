import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Award, BarChart3, ChevronLeft, ChevronRight, Play, Sparkles } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLifeOS } from '../../hooks/useLifeOS';
import { formatINR } from '../../utils/formatters';
import { Card, Modal } from '../../components/ui/Primitives';

export const ReportsModule: React.FC = () => {
  const { data } = useLifeOS();
  const [period, setPeriod] = useState<'weekly' | 'monthly' | 'yearly'>('yearly');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [yearReviewOpen, setYearReviewOpen] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);

  const summary = useMemo(() => {
    const tasksDone = data.tasks.filter((t) => t.completed).length;
    const commSessions = data.communicationSessions.length;
    const avgBodyScore =
      data.bodyLanguageLogs.length > 0
        ? (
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
        : '0.0';

    const newIdeas = data.notes.length;
    const incomeEarned = data.transactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expenses = data.transactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const savings = Math.max(0, incomeEarned - expenses);
    const netWorth =
      data.netWorthItems.filter((n) => n.kind === 'asset').reduce((s, n) => s + n.amount, 0) -
      data.netWorthItems.filter((n) => n.kind === 'liability').reduce((s, n) => s + n.amount, 0);
    const placesVisited = data.travelPlaces.filter((p) => p.category === 'VISITED').length;
    const goalsCompleted = data.dreams.filter((d) => d.completed).length;
    const journalCount = data.journalEntries.length;

    // Year-over-Year comparison (comparing previous year vs selectedYear from actual records)
    const prevYear = String(Number(selectedYear) - 1);
    const txByYear = (yr: string, type: 'income' | 'expense') =>
      data.transactions
        .filter((t) => t.date.startsWith(yr) && t.type === type)
        .reduce((s, t) => s + t.amount, 0);

    const yoyData = [
      {
        year: prevYear,
        Income: txByYear(prevYear, 'income'),
        Expenses: txByYear(prevYear, 'expense'),
        Places: data.travelPlaces.filter((p) => p.category === 'VISITED' && (p.visitDate || '').startsWith(prevYear)).length,
      },
      {
        year: selectedYear,
        Income: txByYear(selectedYear, 'income'),
        Expenses: txByYear(selectedYear, 'expense'),
        Places: data.travelPlaces.filter((p) => p.category === 'VISITED' && (p.visitDate || '').startsWith(selectedYear)).length,
      },
    ];

    // Personal Activity Timeline
    const timeline = [
      ...data.tasks
        .filter((t) => t.completed && t.completedAt)
        .map((t) => ({ date: t.completedAt!.slice(0, 10), kind: 'Task Completed', label: t.title })),
      ...data.communicationSessions.map((c) => ({
        date: c.date.slice(0, 10),
        kind: 'Speaking Practice',
        label: `${c.topic} (${c.confidenceScore}/10)`,
      })),
      ...data.journalEntries.map((j) => ({
        date: j.date,
        kind: 'Journal Entry',
        label: j.highlights || j.bestMoment || 'Daily reflection',
      })),
      ...data.travelPlaces
        .filter((p) => p.visitDate)
        .map((p) => ({
          date: p.visitDate!,
          kind: 'Journey Logged',
          label: `${p.name} (${p.country})`,
        })),
    ]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 16);

    return {
      tasksDone,
      commSessions,
      avgBodyScore,
      newIdeas,
      incomeEarned,
      expenses,
      savings,
      netWorth,
      placesVisited,
      goalsCompleted,
      journalCount,
      yoyData,
      timeline,
    };
  }, [data, selectedYear]);

  const reviewSlides = [
    {
      eyebrow: `${selectedYear} · MK 2027 YEAR IN REVIEW`,
      title: 'Personal Momentum & Execution',
      stat: `${summary.tasksDone} Tasks Completed`,
      detail: `Paired with ${summary.journalCount} written reflections and ${summary.newIdeas} ideas captured in your vault.`,
    },
    {
      eyebrow: 'SELF-MASTERY & VOICE',
      title: 'Communication & Presence',
      stat: `${summary.commSessions} Speaking Sessions`,
      detail: `Average body language presence score: ${summary.avgBodyScore}/10 across logged check-ins, plus ${data.vocabulary.length} precision words collected.`,
    },
    {
      eyebrow: 'WEALTH & NET WORTH (INR)',
      title: 'Financial Discipline',
      stat: formatINR(summary.netWorth, true),
      detail: `Total tracked income ${formatINR(summary.incomeEarned, true)} · Retained savings ${formatINR(summary.savings, true)}.`,
    },
    {
      eyebrow: 'WORLD EXPLORATION',
      title: 'Journeys Across the Globe',
      stat: `${summary.placesVisited} Places Visited`,
      detail: `${data.dreams.length} active life dreams tracked (${summary.goalsCompleted} marked completed). Keep building.`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="os-card border-amber-500/30 bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-orange-500/10 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-amber-300">
              ANALYTICS &amp; YEAR IN REVIEW · GOLD SYSTEM
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight">Progress &amp; Yearly Report</h1>
            <p className="text-xs text-slate-300">
              Live multi-domain analytics computed directly from your CARPEDIUM records.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.04] p-0.5 text-xs">
              {(['weekly', 'monthly', 'yearly'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`rounded-lg px-3 py-1.5 capitalize ${
                    period === p ? 'bg-amber-400 text-slate-950 font-semibold' : 'text-slate-300'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="os-input px-3 py-1.5 font-mono text-xs"
            >
              <option value="2027">2027</option>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
            </select>
            <button
              type="button"
              onClick={() => {
                setSlideIdx(0);
                setYearReviewOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300"
            >
              <Play className="h-3.5 w-3.5" /> Play Year In Review
            </button>
          </div>
        </div>
      </div>

      {/* Comprehensive Metrics Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {[
          { label: 'Tasks Completed', val: summary.tasksDone },
          { label: 'Speaking Sessions', val: summary.commSessions },
          { label: 'Presence Score', val: `${summary.avgBodyScore}/10` },
          { label: 'Ideas Created', val: summary.newIdeas },
          { label: 'Income Earned', val: formatINR(summary.incomeEarned, true) },
          { label: 'Expenses', val: formatINR(summary.expenses, true) },
          { label: 'Savings', val: formatINR(summary.savings, true) },
          { label: 'Net Worth', val: formatINR(summary.netWorth, true) },
          { label: 'Places Visited', val: summary.placesVisited },
          { label: 'Goals Completed', val: summary.goalsCompleted },
          { label: 'Journal Entries', val: summary.journalCount },
          { label: 'Report Scope', val: period.toUpperCase() },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-[10px] uppercase tracking-wider text-slate-400">{item.label}</p>
            <p className="mt-1.5 font-mono text-lg font-bold text-slate-100">{item.val}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6 space-y-4">
          <h3 className="flex items-center gap-2 font-display text-base font-semibold">
            <BarChart3 className="h-4 w-4 text-sky-400" /> Year-over-Year Financial Comparison
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.yoyData}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="year" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <Tooltip
                  formatter={(v) => formatINR(Number(v))}
                  contentStyle={{ background: '#10141D', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', fontSize: '11px' }}
                />
                <Bar dataKey="Income" fill="#34D399" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Expenses" fill="#FB7185" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-6 space-y-4">
          <h3 className="flex items-center gap-2 font-display text-base font-semibold">
            <Award className="h-4 w-4 text-[#E2B76E]" /> Personal Activity Timeline
          </h3>
          <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
            {summary.timeline.length === 0 ? (
              <p className="py-12 text-center text-xs text-slate-400">No activity events recorded yet.</p>
            ) : (
              summary.timeline.map((ev, i) => (
                <div key={i} className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] text-sky-400">{ev.kind}</span>
                    <p className="truncate font-medium text-slate-200">{ev.label}</p>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-slate-500">{ev.date}</span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Animated YEAR IN REVIEW Modal */}
      <Modal
        open={yearReviewOpen}
        onClose={() => setYearReviewOpen(false)}
        title="MK 2027 — Year in Review"
        maxWidth="max-w-2xl"
      >
        <div className="space-y-6 text-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={slideIdx}
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.3 }}
              className="rounded-2xl border border-[#E2B76E]/30 bg-gradient-to-br from-[#131926] via-[#0A0D14] to-[#1E1A12] p-10 space-y-3"
            >
              <Sparkles className="mx-auto h-8 w-8 text-[#E2B76E]" />
              <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-sky-400">
                {reviewSlides[slideIdx].eyebrow}
              </p>
              <h3 className="font-display text-xl font-bold text-slate-200">
                {reviewSlides[slideIdx].title}
              </h3>
              <p className="font-display text-3xl font-extrabold text-[#E2B76E] sm:text-4xl">
                {reviewSlides[slideIdx].stat}
              </p>
              <p className="mx-auto max-w-md text-xs leading-relaxed text-slate-400">
                {reviewSlides[slideIdx].detail}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setSlideIdx((i) => (i - 1 + reviewSlides.length) % reviewSlides.length)}
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 px-4 py-2 text-xs hover:bg-white/5"
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </button>
            <div className="flex gap-1.5">
              {reviewSlides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === slideIdx ? 'w-6 bg-sky-400' : 'w-2 bg-white/20'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setSlideIdx((i) => (i + 1) % reviewSlides.length)}
              className="inline-flex items-center gap-1 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
