import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar as CalendarIcon,
  CheckCircle2,
  ExternalLink,
  Flame,
  GraduationCap,
  Link2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Timer,
  Trash2,
} from 'lucide-react';
import { useLifeOS } from '../../hooks/useLifeOS';
import { DAILY_QUOTES } from '../../database/demoData';
import { addDaysISO, formatDuration, todayISO, uid } from '../../utils/formatters';
import { Card } from '../../components/ui/Primitives';

export const ExtrasModule: React.FC = () => {
  const { data, updateData } = useLifeOS();
  const [tab, setTab] = useState<'habits' | 'calendar' | 'learning' | 'books' | 'links' | 'focus'>('habits');
  const today = todayISO();

  // Habit form
  const [habitName, setHabitName] = useState('');
  const [habitCat, setHabitCat] = useState('Discipline');

  // Learning form
  const [learnTitle, setLearnTitle] = useState('');
  const [learnPlatform, setLearnPlatform] = useState('');

  // Book form
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookPages, setBookPages] = useState('250');

  // Link form
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkCat, setLinkCat] = useState('Tools');

  // Focus Timer
  const [presetMin, setPresetMin] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          try {
            const ctx = new AudioContext();
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.value = 528;
            osc.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.35);
          } catch {
            // Audio chime optional
          }
          return presetMin * 60;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, presetMin]);

  const last7Days = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => addDaysISO(today, i - 6));
  }, [today]);

  const toggleHabitDate = (habitId: string, date: string) => {
    updateData((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const exists = h.completedDates.includes(date);
        return {
          ...h,
          completedDates: exists
            ? h.completedDates.filter((d) => d !== date)
            : [...h.completedDates, date],
        };
      }),
    }));
  };

  // Evaluate live achievements
  const liveAchievements = useMemo(() => {
    const tasksDone = data.tasks.filter((t) => t.completed).length;
    const commCount = data.communicationSessions.length;
    const journalCount = data.journalEntries.length;
    const visitedCount = data.travelPlaces.filter((p) => p.category === 'VISITED').length;
    const income = data.transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = data.transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

    return [
      { title: 'First Footprint', desc: 'Log at least 1 visited travel memory', unlocked: visitedCount >= 1 },
      { title: 'Voice Architect', desc: 'Complete 5 English speaking sessions', unlocked: commCount >= 5 },
      { title: 'Wealth Builder', desc: 'Maintain positive net savings in INR', unlocked: income > expense && income > 0 },
      { title: 'Consistent Mind', desc: 'Write 7 daily journal reflections', unlocked: journalCount >= 7 },
      { title: 'Execution Streak', desc: 'Complete 10 tasks across your planner', unlocked: tasksDone >= 10 },
      { title: 'Dream Chaser', desc: 'Track 5+ personal dreams in your board', unlocked: data.dreams.length >= 5 },
    ];
  }, [data]);

  // Calendar events for current month
  const [calMonth, setCalMonth] = useState(today.slice(0, 7));
  const calendarGrid = useMemo(() => {
    const [yr, mo] = calMonth.split('-').map(Number);
    const daysInMonth = new Date(yr, mo, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, i) => {
      const dateStr = `${calMonth}-${String(i + 1).padStart(2, '0')}`;
      return {
        date: dateStr,
        day: i + 1,
        tasks: data.tasks.filter((t) => t.dueDate === dateStr),
        journals: data.journalEntries.filter((j) => j.date === dateStr),
        travels: data.travelPlaces.filter((p) => p.visitDate === dateStr),
      };
    });
  }, [calMonth, data.tasks, data.journalEntries, data.travelPlaces]);

  const quote = DAILY_QUOTES[data.profile.dailyQuoteIndex % DAILY_QUOTES.length];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Personal Growth Suite</h1>
          <p className="text-xs text-slate-400">
            Habits, consolidated personal calendar, learning, books, curated links, achievements, and focus timer.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1 text-xs">
          {[
            { id: 'habits' as const, label: 'Habits', icon: <Flame className="h-3.5 w-3.5" /> },
            { id: 'calendar' as const, label: 'Calendar', icon: <CalendarIcon className="h-3.5 w-3.5" /> },
            { id: 'learning' as const, label: 'Learning', icon: <GraduationCap className="h-3.5 w-3.5" /> },
            { id: 'books' as const, label: 'Books', icon: <BookOpen className="h-3.5 w-3.5" /> },
            { id: 'links' as const, label: 'Links', icon: <Link2 className="h-3.5 w-3.5" /> },
            { id: 'focus' as const, label: 'Focus & Badges', icon: <Timer className="h-3.5 w-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-medium transition ${
                tab === t.id ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* HABITS */}
      {tab === 'habits' && (
        <Card className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!habitName.trim()) return;
              updateData((prev) => ({
                ...prev,
                habits: [
                  {
                    id: uid('hb'),
                    name: habitName.trim(),
                    category: habitCat,
                    targetDaysPerWeek: 6,
                    completedDates: [],
                    createdAt: new Date().toISOString(),
                  },
                  ...prev.habits,
                ],
              }));
              setHabitName('');
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              value={habitName}
              onChange={(e) => setHabitName(e.target.value)}
              placeholder="Add daily habit (e.g., 20m English reading)"
              className="os-input flex-1 min-w-[200px] px-3.5 py-2 text-xs"
            />
            <input
              value={habitCat}
              onChange={(e) => setHabitCat(e.target.value)}
              placeholder="Category"
              className="os-input w-36 px-3 py-2 text-xs"
            />
            <button type="submit" className="inline-flex items-center gap-1 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950">
              <Plus className="h-3.5 w-3.5" /> Add Habit
            </button>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[10px] font-mono text-slate-400">
                  <th className="py-2 pr-4">Habit</th>
                  {last7Days.map((d) => (
                    <th key={d} className="px-2 py-2 text-center">{d.slice(5)}</th>
                  ))}
                  <th className="py-2 text-right">Streak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {data.habits.map((h) => (
                  <tr key={h.id}>
                    <td className="py-3 pr-4">
                      <p className="font-medium">{h.name}</p>
                      <p className="text-[10px] text-slate-400">{h.category}</p>
                    </td>
                    {last7Days.map((d) => {
                      const done = h.completedDates.includes(d);
                      return (
                        <td key={d} className="px-2 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => toggleHabitDate(h.id, d)}
                            className={`h-7 w-7 rounded-lg border text-xs transition ${
                              done
                                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                                : 'border-white/10 bg-white/[0.02] text-slate-600 hover:border-white/25'
                            }`}
                          >
                            {done ? '✓' : '·'}
                          </button>
                        </td>
                      );
                    })}
                    <td className="py-3 text-right font-mono text-[#E2B76E]">
                      {h.completedDates.length}d
                      <button
                        type="button"
                        onClick={() =>
                          updateData((prev) => ({
                            ...prev,
                            habits: prev.habits.filter((item) => item.id !== h.id),
                          }))
                        }
                        className="ml-3 text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="inline h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* PERSONAL CALENDAR */}
      {tab === 'calendar' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold">Unified Life Calendar</h3>
            <input
              type="month"
              value={calMonth}
              onChange={(e) => setCalMonth(e.target.value)}
              className="os-input px-3 py-1.5 font-mono text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-7">
            {calendarGrid.map((cell) => {
              const hasItems = cell.tasks.length + cell.journals.length + cell.travels.length > 0;
              return (
                <div
                  key={cell.date}
                  className={`min-h-[84px] rounded-xl border p-2 text-[11px] ${
                    cell.date === today
                      ? 'border-sky-400/50 bg-sky-500/10'
                      : hasItems
                        ? 'border-white/15 bg-white/[0.03]'
                        : 'border-white/5 bg-white/[0.01]'
                  }`}
                >
                  <p className="font-mono text-[10px] font-semibold text-slate-400">{cell.day}</p>
                  <div className="mt-1 space-y-1">
                    {cell.tasks.slice(0, 2).map((t) => (
                      <p key={t.id} className="truncate rounded bg-sky-500/15 px-1 text-[10px] text-sky-300">
                        • {t.title}
                      </p>
                    ))}
                    {cell.journals.map((j) => (
                      <p key={j.id} className="truncate rounded bg-[#E2B76E]/15 px-1 text-[10px] text-[#E2B76E]">
                        Diary
                      </p>
                    ))}
                    {cell.travels.map((p) => (
                      <p key={p.id} className="truncate rounded bg-emerald-500/15 px-1 text-[10px] text-emerald-300">
                        {p.city}
                      </p>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* LEARNING TRACKER */}
      {tab === 'learning' && (
        <Card className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!learnTitle.trim()) return;
              updateData((prev) => ({
                ...prev,
                learningItems: [
                  {
                    id: uid('lr'),
                    title: learnTitle.trim(),
                    platform: learnPlatform.trim() || 'Self-Study',
                    category: 'Skill',
                    progress: 0,
                    hoursLogged: 0,
                    status: 'Active',
                    notes: '',
                  },
                  ...prev.learningItems,
                ],
              }));
              setLearnTitle('');
              setLearnPlatform('');
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              value={learnTitle}
              onChange={(e) => setLearnTitle(e.target.value)}
              placeholder="Skill or course title..."
              className="os-input flex-1 min-w-[200px] px-3.5 py-2 text-xs"
            />
            <input
              value={learnPlatform}
              onChange={(e) => setLearnPlatform(e.target.value)}
              placeholder="Source / Platform"
              className="os-input w-44 px-3 py-2 text-xs"
            />
            <button type="submit" className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950">
              Add Topic
            </button>
          </form>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {data.learningItems.map((item) => (
              <div key={item.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-3 text-xs">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-sm">{item.title}</p>
                    <p className="text-slate-400">{item.platform} · {item.hoursLogged}h logged</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        learningItems: prev.learningItems.filter((l) => l.id !== item.id),
                      }))
                    }
                    className="text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-[11px]">
                    <span>Progress</span>
                    <span className="text-sky-400">{item.progress}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={item.progress}
                    onChange={(e) =>
                      updateData((prev) => ({
                        ...prev,
                        learningItems: prev.learningItems.map((l) =>
                          l.id === item.id ? { ...l, progress: Number(e.target.value) } : l
                        ),
                      }))
                    }
                    className="w-full accent-sky-400"
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* BOOK READING TRACKER */}
      {tab === 'books' && (
        <Card className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!bookTitle.trim()) return;
              updateData((prev) => ({
                ...prev,
                books: [
                  {
                    id: uid('bk'),
                    title: bookTitle.trim(),
                    author: bookAuthor.trim() || 'Author',
                    totalPages: Number(bookPages) || 250,
                    currentPage: 0,
                    status: 'Reading',
                    keyTakeaways: '',
                  },
                  ...prev.books,
                ],
              }));
              setBookTitle('');
              setBookAuthor('');
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              value={bookTitle}
              onChange={(e) => setBookTitle(e.target.value)}
              placeholder="Book title..."
              className="os-input flex-1 min-w-[180px] px-3.5 py-2 text-xs"
            />
            <input
              value={bookAuthor}
              onChange={(e) => setBookAuthor(e.target.value)}
              placeholder="Author"
              className="os-input w-40 px-3 py-2 text-xs"
            />
            <input
              type="number"
              value={bookPages}
              onChange={(e) => setBookPages(e.target.value)}
              placeholder="Pages"
              className="os-input w-24 px-3 py-2 font-mono text-xs"
            />
            <button type="submit" className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950">
              Add Book
            </button>
          </form>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {data.books.map((bk) => {
              const pct = bk.totalPages > 0 ? Math.min(100, Math.round((bk.currentPage / bk.totalPages) * 100)) : 0;
              return (
                <div key={bk.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-3 text-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold text-sm">{bk.title}</p>
                      <p className="text-slate-400">{bk.author} · {bk.currentPage}/{bk.totalPages} pages ({pct}%)</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateData((prev) => ({
                          ...prev,
                          books: prev.books.filter((b) => b.id !== bk.id),
                        }))
                      }
                      className="text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={bk.totalPages}
                    value={bk.currentPage}
                    onChange={(e) => {
                      const page = Number(e.target.value);
                      updateData((prev) => ({
                        ...prev,
                        books: prev.books.map((b) =>
                          b.id === bk.id
                            ? {
                                ...b,
                                currentPage: page,
                                status: page >= b.totalPages ? 'Completed' : 'Reading',
                              }
                            : b
                        ),
                      }));
                    }}
                    className="w-full accent-[#E2B76E]"
                  />
                  <textarea
                    rows={2}
                    value={bk.keyTakeaways}
                    onChange={(e) =>
                      updateData((prev) => ({
                        ...prev,
                        books: prev.books.map((b) =>
                          b.id === bk.id ? { ...b, keyTakeaways: e.target.value } : b
                        ),
                      }))
                    }
                    placeholder="Key takeaways..."
                    className="os-input w-full p-2 text-xs"
                  />
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* IMPORTANT LINKS */}
      {tab === 'links' && (
        <Card className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!linkTitle.trim() || !linkUrl.trim()) return;
              updateData((prev) => ({
                ...prev,
                importantLinks: [
                  {
                    id: uid('lk'),
                    title: linkTitle.trim(),
                    url: linkUrl.startsWith('http') ? linkUrl.trim() : `https://${linkUrl.trim()}`,
                    category: linkCat,
                    description: '',
                  },
                  ...prev.importantLinks,
                ],
              }));
              setLinkTitle('');
              setLinkUrl('');
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              value={linkTitle}
              onChange={(e) => setLinkTitle(e.target.value)}
              placeholder="Resource title..."
              className="os-input flex-1 min-w-[160px] px-3 py-2 text-xs"
            />
            <input
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              className="os-input flex-1 min-w-[200px] px-3 py-2 text-xs"
            />
            <input
              value={linkCat}
              onChange={(e) => setLinkCat(e.target.value)}
              placeholder="Category"
              className="os-input w-32 px-3 py-2 text-xs"
            />
            <button type="submit" className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950">
              Save Link
            </button>
          </form>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.importantLinks.map((lk) => (
              <div key={lk.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-xs">
                <div className="min-w-0">
                  <span className="font-mono text-[10px] text-sky-400">{lk.category}</span>
                  <p className="truncate font-semibold">{lk.title}</p>
                  <a
                    href={lk.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-sky-300"
                  >
                    Open <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateData((prev) => ({
                      ...prev,
                      importantLinks: prev.importantLinks.filter((i) => i.id !== lk.id),
                    }))
                  }
                  className="text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* FOCUS TIMER, MOTIVATIONAL QUOTE & ACHIEVEMENTS */}
      {tab === 'focus' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5 flex flex-col items-center justify-center space-y-5 py-8 text-center">
            <span className="font-mono text-[10px] uppercase tracking-widest text-sky-400">
              DEEP WORK TIMER
            </span>
            <p className="font-mono text-5xl font-bold tabular-nums">{formatDuration(secondsLeft)}</p>
            <div className="flex gap-2">
              {[15, 25, 50].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setPresetMin(m);
                    setSecondsLeft(m * 60);
                  }}
                  className={`rounded-xl px-3 py-1.5 font-mono text-xs ${
                    presetMin === m ? 'bg-sky-500 text-slate-950 font-semibold' : 'bg-white/5 text-slate-400'
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-5 py-2.5 text-xs font-semibold text-slate-950"
              >
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {running ? 'Pause' : 'Start Focus'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(presetMin * 60);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-4 py-2.5 text-xs text-slate-300"
              >
                <RotateCcw className="h-4 w-4" /> Reset
              </button>
            </div>

            <div className="w-full border-t border-white/10 pt-4 text-xs">
              <p className="flex items-center justify-center gap-1.5 text-[#E2B76E]">
                <Sparkles className="h-3.5 w-3.5" /> Daily Principle
              </p>
              <p className="mt-1 text-slate-300">&ldquo;{quote.text}&rdquo;</p>
              <button
                type="button"
                onClick={() =>
                  updateData((prev) => ({
                    ...prev,
                    profile: {
                      ...prev.profile,
                      dailyQuoteIndex: (prev.profile.dailyQuoteIndex + 1) % DAILY_QUOTES.length,
                    },
                  }))
                }
                className="mt-2 text-[11px] text-sky-400 hover:underline"
              >
                Cycle Quote
              </button>
            </div>
          </Card>

          <Card className="lg:col-span-7 space-y-4">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold">
              <Award className="h-4 w-4 text-[#E2B76E]" /> Personal Achievements
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {liveAchievements.map((ach) => (
                <div
                  key={ach.title}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs ${
                    ach.unlocked
                      ? 'border-[#E2B76E]/35 bg-[#E2B76E]/10'
                      : 'border-white/10 bg-white/[0.02] opacity-60'
                  }`}
                >
                  <CheckCircle2
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      ach.unlocked ? 'text-[#E2B76E]' : 'text-slate-500'
                    }`}
                  />
                  <div>
                    <p className="font-semibold">{ach.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">{ach.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
