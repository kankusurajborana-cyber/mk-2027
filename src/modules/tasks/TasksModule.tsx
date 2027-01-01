import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  Calendar as CalendarIcon,
  CheckCircle2,
  Circle,
  Columns3,
  ListChecks,
  Plus,
  Repeat,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useLifeOS } from '../../hooks/useLifeOS';
import { addDaysISO, todayISO, uid } from '../../utils/formatters';
import { Card, Modal, ProgressRing } from '../../components/ui/Primitives';
import type { TaskItem, TaskPriority, TaskRecurrence } from '../../types/lifeos';

type SectionKey = 'today' | 'tomorrow' | 'thisWeek' | 'upcoming' | 'overdue' | 'completed';

export const TasksModule: React.FC = () => {
  const { data, updateData } = useLifeOS();
  const [view, setView] = useState<'sections' | 'kanban' | 'calendar'>('sections');
  const [section, setSection] = useState<SectionKey>('today');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [celebrateId, setCelebrateId] = useState<string | null>(null);

  // New/Edit Task Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState(todayISO());
  const [reminderTime, setReminderTime] = useState('');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('none');
  const [category, setCategory] = useState('Personal');
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [subtasks, setSubtasks] = useState<string[]>([]);

  const today = todayISO();
  const tomorrow = addDaysISO(today, 1);
  const weekEnd = addDaysISO(today, 7);

  const grouped = useMemo(() => {
    const filterFn = (t: TaskItem) => {
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (
        search.trim() &&
        !t.title.toLowerCase().includes(search.toLowerCase()) &&
        !t.category.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    };

    const list = data.tasks.filter(filterFn);
    return {
      today: list.filter((t) => !t.completed && t.dueDate === today),
      tomorrow: list.filter((t) => !t.completed && t.dueDate === tomorrow),
      thisWeek: list.filter((t) => !t.completed && t.dueDate >= today && t.dueDate <= weekEnd),
      upcoming: list.filter((t) => !t.completed && t.dueDate > tomorrow),
      overdue: list.filter((t) => !t.completed && t.dueDate < today),
      completed: list.filter((t) => t.completed),
    };
  }, [data.tasks, today, tomorrow, weekEnd, search, priorityFilter]);

  const totalCount = data.tasks.length;
  const completedCount = data.tasks.filter((t) => t.completed).length;
  const overallProgress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const toggleComplete = (task: TaskItem) => {
    const nextDone = !task.completed;
    if (nextDone) {
      setCelebrateId(task.id);
      setTimeout(() => setCelebrateId(null), 900);
    }

    updateData((prev) => {
      let nextTasks = prev.tasks.map((t) =>
        t.id === task.id
          ? {
              ...t,
              completed: nextDone,
              completedAt: nextDone ? new Date().toISOString() : undefined,
              updatedAt: new Date().toISOString(),
            }
          : t
      );

      // Automatically schedule next occurrence for recurring tasks when completed
      if (nextDone && task.recurrence !== 'none') {
        const delta = task.recurrence === 'daily' ? 1 : task.recurrence === 'weekly' ? 7 : 30;
        const nextDue = addDaysISO(task.dueDate || today, delta);
        const alreadyExists = nextTasks.some(
          (item) => item.title === task.title && item.dueDate === nextDue && !item.completed
        );
        if (!alreadyExists) {
          nextTasks = [
            {
              ...task,
              id: uid('tsk'),
              dueDate: nextDue,
              completed: false,
              completedAt: undefined,
              subtasks: task.subtasks.map((s) => ({ ...s, done: false })),
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            ...nextTasks,
          ];
        }
      }
      return { ...prev, tasks: nextTasks };
    });
  };

  const toggleSubtask = (taskId: string, subId: string) => {
    updateData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((s) => (s.id === subId ? { ...s, done: !s.done } : s)),
              updatedAt: new Date().toISOString(),
            }
          : t
      ),
    }));
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString();
    updateData((prev) => ({
      ...prev,
      tasks: [
        {
          id: uid('tsk'),
          title: title.trim(),
          description: description.trim() || undefined,
          priority,
          dueDate,
          reminderTime: reminderTime || undefined,
          recurrence,
          category: category.trim() || 'Personal',
          subtasks: subtasks.map((s) => ({ id: uid('sub'), title: s, done: false })),
          completed: false,
          createdAt: now,
          updatedAt: now,
        },
        ...prev.tasks,
      ],
    }));
    setTitle('');
    setDescription('');
    setSubtasks([]);
    setModalOpen(false);
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  };

  const priorityBadge = (p: TaskPriority) => {
    switch (p) {
      case 'critical': return 'bg-rose-500/20 text-rose-300 border-rose-500/30';
      case 'high': return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
      case 'medium': return 'bg-sky-500/20 text-sky-300 border-sky-500/30';
      default: return 'bg-white/5 text-slate-400 border-white/10';
    }
  };

  const renderTaskCard = (task: TaskItem) => (
    <motion.div
      layout
      key={task.id}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025] p-4 transition hover:border-white/20"
    >
      <AnimatePresence>
        {celebrateId === task.id && (
          <motion.div
            initial={{ opacity: 0.9, scale: 0.7 }}
            animate={{ opacity: 0, scale: 1.8 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65 }}
            className="pointer-events-none absolute inset-0 flex items-center justify-center bg-emerald-400/15"
          >
            <Sparkles className="h-10 w-10 text-emerald-300" />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => toggleComplete(task)}
          className="mt-0.5 shrink-0 transition-transform active:scale-90"
          aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
        >
          {task.completed ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
          ) : (
            <Circle className="h-5 w-5 text-slate-500 hover:text-sky-400" />
          )}
        </button>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={`text-sm font-medium ${task.completed ? 'line-through text-slate-500' : ''}`}>
              {task.title}
            </p>
            <div className="flex items-center gap-1.5">
              <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase ${priorityBadge(task.priority)}`}>
                {task.priority}
              </span>
              <button
                type="button"
                onClick={() =>
                  updateData((prev) => ({
                    ...prev,
                    tasks: prev.tasks.filter((t) => t.id !== task.id),
                  }))
                }
                className="text-slate-500 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {task.description && <p className="text-xs text-slate-400">{task.description}</p>}

          <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] text-slate-400">
            <span>Due {task.dueDate}</span>
            <span className="rounded bg-white/5 px-1.5 py-0.5">{task.category}</span>
            {task.reminderTime && (
              <span className="inline-flex items-center gap-1 text-sky-300">
                <Bell className="h-3 w-3" /> {task.reminderTime}
              </span>
            )}
            {task.recurrence !== 'none' && (
              <span className="inline-flex items-center gap-1 text-[#E2B76E]">
                <Repeat className="h-3 w-3" /> {task.recurrence}
              </span>
            )}
          </div>

          {task.subtasks.length > 0 && (
            <div className="mt-2 space-y-1 border-t border-white/10 pt-2">
              {task.subtasks.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => toggleSubtask(task.id, sub.id)}
                  className="flex w-full items-center gap-2 text-left text-xs text-slate-300"
                >
                  {sub.done ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 text-slate-500" />
                  )}
                  <span className={sub.done ? 'line-through text-slate-500' : ''}>{sub.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );

  const calendarDays = useMemo(() => {
    const start = todayISO();
    return Array.from({ length: 14 }, (_, idx) => {
      const date = addDaysISO(start, idx - 2);
      return {
        date,
        tasks: data.tasks.filter((t) => t.dueDate === date),
      };
    });
  }, [data.tasks]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <ProgressRing value={overallProgress} size={64} strokeWidth={6} color="#34D399" />
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">To-Do &amp; Execution Planner</h1>
            <p className="text-xs text-slate-400">
              {completedCount} of {totalCount} tasks completed · {grouped.overdue.length} overdue
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-0.5 text-xs">
            {[
              { id: 'sections' as const, label: 'List', icon: <ListChecks className="h-3.5 w-3.5" /> },
              { id: 'kanban' as const, label: 'Kanban', icon: <Columns3 className="h-3.5 w-3.5" /> },
              { id: 'calendar' as const, label: 'Calendar', icon: <CalendarIcon className="h-3.5 w-3.5" /> },
            ].map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setView(v.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
                  view === v.id ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-400'
                }`}
              >
                {v.icon}
                {v.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              requestNotificationPermission();
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
          >
            <Plus className="h-4 w-4" /> New Task
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks or categories..."
            className="os-input w-full py-2 pl-9 pr-3 text-xs"
          />
        </div>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
          className="os-input px-3 py-2 text-xs"
        >
          <option value="all">All Priorities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      {view === 'sections' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: 'tomorrow', label: 'Tomorrow' },
                { id: 'thisWeek', label: 'This Week' },
                { id: 'upcoming', label: 'Upcoming' },
                { id: 'overdue', label: 'Overdue' },
                { id: 'completed', label: 'Completed' },
              ] as Array<{ id: SectionKey; label: string }>
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSection(s.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                  section === s.id
                    ? 'border-sky-400/40 bg-sky-500/15 text-sky-300'
                    : 'border-white/10 bg-white/[0.02] text-slate-400 hover:text-white'
                }`}
              >
                <span>{s.label}</span>
                <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">
                  {grouped[s.id].length}
                </span>
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {grouped[section].length === 0 ? (
              <Card className="py-12 text-center text-xs text-slate-400">
                No tasks in this section.
              </Card>
            ) : (
              grouped[section].map(renderTaskCard)
            )}
          </div>
        </div>
      )}

      {view === 'kanban' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            { title: 'Overdue & Today', items: [...grouped.overdue, ...grouped.today] },
            { title: 'Tomorrow & Upcoming', items: grouped.upcoming },
            { title: 'Completed', items: grouped.completed },
          ].map((col) => (
            <Card key={col.title} className="space-y-3">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <h3 className="font-display text-sm font-semibold">{col.title}</h3>
                <span className="font-mono text-xs text-slate-400">{col.items.length}</span>
              </div>
              <div className="space-y-2.5">{col.items.map(renderTaskCard)}</div>
            </Card>
          ))}
        </div>
      )}

      {view === 'calendar' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {calendarDays.map((day) => (
            <Card key={day.date} className={`p-3 space-y-2 ${day.date === today ? 'border-sky-400/50' : ''}`}>
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span className="font-mono text-xs font-semibold">
                  {day.date.slice(5)}
                </span>
                {day.date === today && (
                  <span className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[9px] text-sky-300">
                    TODAY
                  </span>
                )}
              </div>
              <div className="space-y-1.5">
                {day.tasks.length === 0 ? (
                  <p className="text-[10px] text-slate-500">Clear</p>
                ) : (
                  day.tasks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleComplete(t)}
                      className={`block w-full truncate rounded-lg border border-white/5 bg-white/[0.03] px-2 py-1 text-left text-[11px] ${
                        t.completed ? 'line-through text-slate-500' : 'text-slate-200'
                      }`}
                    >
                      {t.title}
                    </button>
                  ))
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* New Task Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Task">
        <form onSubmit={handleCreateTask} className="space-y-4">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title..."
            className="os-input w-full px-3.5 py-2.5 text-sm"
          />
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Notes or outcome criteria..."
            className="os-input w-full px-3.5 py-2 text-xs"
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="os-input px-2.5 py-2 text-xs"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="os-input px-2.5 py-2 text-xs" />
            <input type="time" value={reminderTime} onChange={(e) => setReminderTime(e.target.value)} className="os-input px-2.5 py-2 text-xs" />
            <select
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as TaskRecurrence)}
              className="os-input px-2.5 py-2 text-xs"
            >
              <option value="none">No Repeat</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category (e.g., Finance, Career, Self-Improvement)"
            className="os-input w-full px-3.5 py-2 text-xs"
          />
          <div className="space-y-2 rounded-xl border border-white/10 p-3">
            <p className="text-[11px] font-medium text-slate-400">Subtasks</p>
            <div className="flex gap-2">
              <input
                value={subtaskDraft}
                onChange={(e) => setSubtaskDraft(e.target.value)}
                placeholder="Add a subtask step..."
                className="os-input flex-1 px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (subtaskDraft.trim()) {
                    setSubtasks((s) => [...s, subtaskDraft.trim()]);
                    setSubtaskDraft('');
                  }
                }}
                className="rounded-xl bg-white/10 px-3 py-1.5 text-xs"
              >
                Add
              </button>
            </div>
            {subtasks.map((s, i) => (
              <div key={i} className="flex items-center justify-between text-xs text-slate-300">
                <span>• {s}</span>
                <button
                  type="button"
                  onClick={() => setSubtasks((list) => list.filter((_, idx) => idx !== i))}
                  className="text-rose-400"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs text-slate-400">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-sky-500 px-5 py-2 text-xs font-semibold text-slate-950">
              Save Task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
