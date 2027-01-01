import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  Clock,
  FolderKanban,
  ImagePlus,
  Inbox,
  MessageSquare,
  Pause,
  Play,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { Doughnut } from 'react-chartjs-2';
import '../../utils/chartSetup';
import { useLifeOS } from '../../hooks/useLifeOS';
import { useAuth } from '../../auth/AuthContext';
import { saveMediaFile } from '../../services/mediaService';
import { formatDuration, todayISO, uid } from '../../utils/formatters';
import { Card, MediaViewer } from '../../components/ui/Primitives';
import { TasksModule } from '../tasks/TasksModule';
import type { InboxCaptureItem, ProjectBoard, TimeBlock, TimeTrackCategory } from '../../types/lifeos';

type ProdTab = 'tasks' | 'time-blocks' | 'time-tracker' | 'projects' | 'contacts' | 'meetings' | 'inbox';

const TIME_CATEGORIES: TimeTrackCategory[] = [
  'Work',
  'Learning',
  'Personal Development',
  'Entertainment',
  'Exercise',
  'Projects',
];

export const ProductivityHub: React.FC = () => {
  const { data, updateData } = useLifeOS();
  const { user } = useAuth();
  const [tab, setTab] = useState<ProdTab>('tasks');
  const today = todayISO();

  // 07. Time Blocking
  const [tbDate, setTbDate] = useState(today);
  const [tbStart, setTbStart] = useState('10:00');
  const [tbEnd, setTbEnd] = useState('11:30');
  const [tbTitle, setTbTitle] = useState('');
  const [tbCat, setTbCat] = useState<TimeBlock['category']>('Deep Work');
  const [tbColor, setTbColor] = useState('#FB7185');

  // 08. Time Tracker
  const [ttCat, setTtCat] = useState<TimeTrackCategory>('Work');
  const [ttLabel, setTtLabel] = useState('');
  const [ttRunning, setTtRunning] = useState(false);
  const [ttSeconds, setTtSeconds] = useState(0);

  // 09. Projects
  const [prTitle, setPrTitle] = useState('');
  const [prDesc, setPrDesc] = useState('');
  const [prDeadline, setPrDeadline] = useState('2027-06-30');

  // 10. People & Connections
  const [ctName, setCtName] = useState('');
  const [ctRel, setCtRel] = useState('');
  const [ctDate, setCtDate] = useState('');
  const [ctFollow, setCtFollow] = useState('');
  const [ctNotes, setCtNotes] = useState('');

  // 11. Conversations
  const [mvWith, setMvWith] = useState('');
  const [mvTopic, setMvTopic] = useState('');
  const [mvSum, setMvSum] = useState('');
  const [mvCommit, setMvCommit] = useState('');

  // 12. Universal Inbox
  const [ibKind, setIbKind] = useState<InboxCaptureItem['kind']>('Thought');
  const [ibContent, setIbContent] = useState('');
  const [ibUrl, setIbUrl] = useState('');
  const [ibMediaId, setIbMediaId] = useState<string | undefined>();
  const ibFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!ttRunning) return;
    const id = window.setInterval(() => setTtSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [ttRunning]);

  const timeBreakdownChart = useMemo(() => {
    const totals = TIME_CATEGORIES.map((cat) =>
      data.timeLogs.filter((l) => l.category === cat).reduce((s, l) => s + l.minutes, 0)
    );
    return {
      labels: TIME_CATEGORIES,
      datasets: [
        {
          data: totals,
          backgroundColor: ['#FB7185', '#6366F1', '#A855F7', '#F59E0B', '#10B981', '#38BDF8'],
          borderWidth: 0,
        },
      ],
    };
  }, [data.timeLogs]);

  const handleInboxUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const id = await saveMediaFile(f, f.name, f.type, user?.id);
    setIbMediaId(id);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="os-card border-orange-500/30 bg-gradient-to-r from-rose-500/20 via-orange-500/15 to-amber-500/10 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-orange-300">
              PRODUCTIVITY · CORAL &amp; ORANGE SYSTEM
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Tasks, Time Blocking, Projects &amp; Connections
            </h1>
          </div>

          <div className="flex flex-wrap gap-1.5 text-xs">
            {[
              { id: 'tasks' as const, label: 'Tasks', icon: <CheckSquare className="h-3.5 w-3.5" /> },
              { id: 'time-blocks' as const, label: '07 Time Blocks', icon: <CalendarClock className="h-3.5 w-3.5" /> },
              { id: 'time-tracker' as const, label: '08 Time Tracker', icon: <Clock className="h-3.5 w-3.5" /> },
              { id: 'projects' as const, label: '09 Projects', icon: <FolderKanban className="h-3.5 w-3.5" /> },
              { id: 'contacts' as const, label: '10 People', icon: <Users className="h-3.5 w-3.5" /> },
              { id: 'meetings' as const, label: '11 Meetings', icon: <MessageSquare className="h-3.5 w-3.5" /> },
              { id: 'inbox' as const, label: '12 Inbox', icon: <Inbox className="h-3.5 w-3.5" /> },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-medium transition ${
                  tab === item.id
                    ? 'bg-gradient-to-r from-rose-500 to-orange-500 text-white shadow'
                    : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {tab === 'tasks' && <TasksModule />}

      {/* 07. TIME BLOCKING CALENDAR */}
      {tab === 'time-blocks' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4 space-y-3 border-orange-500/25">
            <h2 className="font-display text-lg font-semibold text-orange-200">Schedule Time Block</h2>
            <input type="date" value={tbDate} onChange={(e) => setTbDate(e.target.value)} className="os-input w-full px-3 py-2 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input type="time" value={tbStart} onChange={(e) => setTbStart(e.target.value)} className="os-input px-3 py-2 text-xs" />
              <input type="time" value={tbEnd} onChange={(e) => setTbEnd(e.target.value)} className="os-input px-3 py-2 text-xs" />
            </div>
            <input value={tbTitle} onChange={(e) => setTbTitle(e.target.value)} placeholder="Focus block title..." className="os-input w-full px-3 py-2 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <select value={tbCat} onChange={(e) => setTbCat(e.target.value as TimeBlock['category'])} className="os-input px-3 py-2 text-xs">
                <option value="Deep Work">Deep Work</option>
                <option value="Learning">Learning</option>
                <option value="Health">Health</option>
                <option value="Finance">Finance</option>
                <option value="Personal">Personal</option>
              </select>
              <input type="color" value={tbColor} onChange={(e) => setTbColor(e.target.value)} className="h-9 w-full rounded-xl border border-white/10 bg-transparent px-1" />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!tbTitle.trim()) return;
                updateData((prev) => ({
                  ...prev,
                  timeBlocks: [
                    ...prev.timeBlocks,
                    { id: uid('tb'), date: tbDate, startTime: tbStart, endTime: tbEnd, title: tbTitle.trim(), category: tbCat, color: tbColor, completed: false },
                  ],
                }));
                setTbTitle('');
              }}
              className="w-full rounded-xl bg-orange-500 py-2.5 text-xs font-semibold text-slate-950"
            >
              Add Time Block
            </button>
          </Card>

          <Card className="lg:col-span-8 space-y-3">
            <h3 className="font-display text-base font-semibold">Blocks for {tbDate}</h3>
            {data.timeBlocks
              .filter((b) => b.date === tbDate)
              .sort((a, b) => a.startTime.localeCompare(b.startTime))
              .map((b) => (
                <div key={b.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="h-8 w-1.5 rounded-full" style={{ background: b.color }} />
                    <div>
                      <p className={`font-semibold ${b.completed ? 'line-through text-slate-500' : ''}`}>{b.title}</p>
                      <p className="font-mono text-[10px] text-slate-400">{b.startTime} – {b.endTime} · {b.category}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateData((p) => ({ ...p, timeBlocks: p.timeBlocks.map((x) => x.id === b.id ? { ...x, completed: !x.completed } : x) }))}
                      className={`rounded-lg px-2.5 py-1 text-[11px] ${b.completed ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-slate-300'}`}
                    >
                      {b.completed ? 'Done' : 'Complete'}
                    </button>
                    <button type="button" onClick={() => updateData((p) => ({ ...p, timeBlocks: p.timeBlocks.filter((x) => x.id !== b.id) }))} className="text-slate-500 hover:text-rose-400">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
          </Card>
        </div>
      )}

      {/* 08. TIME TRACKER */}
      {tab === 'time-tracker' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-lg font-semibold text-orange-200">Live Activity Time Tracker</h2>
            <select value={ttCat} onChange={(e) => setTtCat(e.target.value as TimeTrackCategory)} className="os-input w-full px-3 py-2 text-xs">
              {TIME_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input value={ttLabel} onChange={(e) => setTtLabel(e.target.value)} placeholder="What are you working on?" className="os-input w-full px-3 py-2 text-xs" />
            <div className="flex items-center justify-between rounded-2xl border border-orange-500/25 bg-orange-500/10 p-4">
              <span className="font-mono text-3xl font-bold tabular-nums">{formatDuration(ttSeconds)}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setTtRunning((r) => !r)}
                  className="inline-flex items-center gap-1 rounded-xl bg-orange-500 px-4 py-2 text-xs font-semibold text-slate-950"
                >
                  {ttRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {ttRunning ? 'Pause' : 'Start'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const mins = Math.max(1, Math.round(ttSeconds / 60));
                    updateData((p) => ({
                      ...p,
                      timeLogs: [{ id: uid('tl'), date: today, category: ttCat, label: ttLabel.trim() || ttCat, minutes: mins }, ...p.timeLogs],
                    }));
                    setTtRunning(false);
                    setTtSeconds(0);
                    setTtLabel('');
                  }}
                  className="rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950"
                >
                  Log
                </button>
              </div>
            </div>
            <div className="space-y-1.5 max-h-52 overflow-y-auto">
              {data.timeLogs.map((l) => (
                <div key={l.id} className="flex justify-between rounded-lg bg-white/[0.03] px-3 py-2 text-xs">
                  <span>{l.label} <span className="text-slate-400">({l.category})</span></span>
                  <span className="font-mono text-orange-300">{l.minutes}m</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="lg:col-span-7 flex flex-col items-center justify-center">
            <h3 className="mb-4 font-display text-base font-semibold">Time Allocation Breakdown (Minutes)</h3>
            <div className="h-64 w-64">
              <Doughnut data={timeBreakdownChart} options={{ plugins: { legend: { position: 'bottom', labels: { color: '#CBD5E1', font: { size: 11 } } } } }} />
            </div>
          </Card>
        </div>
      )}

      {/* 09. PROJECT MANAGER */}
      {tab === 'projects' && (
        <div className="space-y-4">
          <Card className="grid grid-cols-1 gap-2 sm:grid-cols-4">
            <input value={prTitle} onChange={(e) => setPrTitle(e.target.value)} placeholder="New project title..." className="os-input px-3 py-2 text-xs" />
            <input value={prDesc} onChange={(e) => setPrDesc(e.target.value)} placeholder="Outcome & scope..." className="os-input px-3 py-2 text-xs" />
            <input type="date" value={prDeadline} onChange={(e) => setPrDeadline(e.target.value)} className="os-input px-3 py-2 text-xs" />
            <button
              type="button"
              onClick={() => {
                if (!prTitle.trim()) return;
                updateData((p) => ({
                  ...p,
                  projects: [{ id: uid('prj'), title: prTitle.trim(), description: prDesc, status: 'Active', deadline: prDeadline, milestones: [] }, ...p.projects],
                }));
                setPrTitle(''); setPrDesc('');
              }}
              className="rounded-xl bg-orange-500 px-4 py-2 text-xs font-semibold text-slate-950"
            >
              + Create Project
            </button>
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {data.projects.map((pr) => {
              const linkedTasks = data.tasks.filter((t) => t.projectId === pr.id);
              const totalItems = pr.milestones.length + linkedTasks.length;
              const doneItems = pr.milestones.filter((m) => m.done).length + linkedTasks.filter((t) => t.completed).length;
              const pct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;
              return (
                <Card key={pr.id} className="space-y-3 border-orange-500/20">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-display text-base font-bold">{pr.title}</h3>
                      <p className="text-xs text-slate-400">{pr.description} · Due {pr.deadline}</p>
                    </div>
                    <select
                      value={pr.status}
                      onChange={(e) => updateData((p) => ({ ...p, projects: p.projects.map((x) => x.id === pr.id ? { ...x, status: e.target.value as ProjectBoard['status'] } : x) }))}
                      className="os-input px-2 py-1 text-[11px]"
                    >
                      <option value="Planning">Planning</option>
                      <option value="Active">Active</option>
                      <option value="On Hold">On Hold</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="font-mono text-[10px] text-slate-400">{pct}% progress · {linkedTasks.length} linked tasks</p>
                  <div className="space-y-1">
                    {pr.milestones.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => updateData((p) => ({
                          ...p,
                          projects: p.projects.map((x) => x.id === pr.id ? { ...x, milestones: x.milestones.map((ms) => ms.id === m.id ? { ...ms, done: !ms.done } : ms) } : x),
                        }))}
                        className="flex items-center gap-2 text-xs"
                      >
                        <CheckCircle2 className={`h-3.5 w-3.5 ${m.done ? 'text-emerald-400' : 'text-slate-500'}`} />
                        <span className={m.done ? 'line-through text-slate-500' : ''}>{m.title}</span>
                      </button>
                    ))}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* 10. PEOPLE & CONNECTIONS */}
      {tab === 'contacts' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4 space-y-3">
            <h2 className="font-display text-lg font-semibold text-orange-200">Add Private Contact</h2>
            <input value={ctName} onChange={(e) => setCtName(e.target.value)} placeholder="Full name..." className="os-input w-full px-3 py-2 text-xs" />
            <input value={ctRel} onChange={(e) => setCtRel(e.target.value)} placeholder="Role / Relationship..." className="os-input w-full px-3 py-2 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400">Important Date</label>
                <input type="date" value={ctDate} onChange={(e) => setCtDate(e.target.value)} className="os-input w-full px-2.5 py-1.5 text-xs" />
              </div>
              <div>
                <label className="text-[10px] text-slate-400">Follow-Up Reminder</label>
                <input type="date" value={ctFollow} onChange={(e) => setCtFollow(e.target.value)} className="os-input w-full px-2.5 py-1.5 text-xs" />
              </div>
            </div>
            <textarea rows={2} value={ctNotes} onChange={(e) => setCtNotes(e.target.value)} placeholder="Personal context & interests..." className="os-input w-full p-2.5 text-xs" />
            <button
              type="button"
              onClick={() => {
                if (!ctName.trim()) return;
                updateData((p) => ({
                  ...p,
                  contacts: [{ id: uid('cnt'), name: ctName.trim(), relation: ctRel, importantDate: ctDate || undefined, lastInteraction: today, followUpDate: ctFollow || undefined, notes: ctNotes }, ...p.contacts],
                }));
                setCtName(''); setCtRel(''); setCtNotes('');
              }}
              className="w-full rounded-xl bg-orange-500 py-2 text-xs font-semibold text-slate-950"
            >
              Save Contact
            </button>
          </Card>

          <Card className="lg:col-span-8 space-y-3">
            <h3 className="font-display text-base font-semibold">People &amp; Connections ({data.contacts.length})</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {data.contacts.map((c) => (
                <div key={c.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <p className="font-bold text-sm">{c.name}</p>
                    <button type="button" onClick={() => updateData((p) => ({ ...p, contacts: p.contacts.filter((x) => x.id !== c.id) }))} className="text-slate-500 hover:text-rose-400">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-orange-300">{c.relation}</p>
                  <p className="text-slate-400">Last interaction: {c.lastInteraction} {c.followUpDate ? `· Follow up: ${c.followUpDate}` : ''}</p>
                  <p className="text-slate-300">{c.notes}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* 11. MEETING & CONVERSATION LOG */}
      {tab === 'meetings' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5 space-y-3">
            <h2 className="font-display text-lg font-semibold text-orange-200">Log Conversation / Meeting</h2>
            <input value={mvWith} onChange={(e) => setMvWith(e.target.value)} placeholder="Person / Group..." className="os-input w-full px-3 py-2 text-xs" />
            <input value={mvTopic} onChange={(e) => setMvTopic(e.target.value)} placeholder="Topic..." className="os-input w-full px-3 py-2 text-xs" />
            <textarea rows={2} value={mvSum} onChange={(e) => setMvSum(e.target.value)} placeholder="Key takeaways..." className="os-input w-full p-2.5 text-xs" />
            <textarea rows={2} value={mvCommit} onChange={(e) => setMvCommit(e.target.value)} placeholder="Commitments & follow-ups..." className="os-input w-full p-2.5 text-xs" />
            <button
              type="button"
              onClick={() => {
                if (!mvWith.trim()) return;
                updateData((p) => ({
                  ...p,
                  conversations: [{ id: uid('cnv'), date: today, withPerson: mvWith.trim(), topic: mvTopic, summary: mvSum, commitments: mvCommit, followUpDone: false }, ...p.conversations],
                }));
                setMvWith(''); setMvTopic(''); setMvSum(''); setMvCommit('');
              }}
              className="w-full rounded-xl bg-orange-500 py-2 text-xs font-semibold text-slate-950"
            >
              Save Conversation Log
            </button>
          </Card>

          <Card className="lg:col-span-7 space-y-3">
            {data.conversations.map((c) => (
              <div key={c.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <p className="font-bold">{c.withPerson} — <span className="text-orange-300">{c.topic}</span></p>
                  <button
                    type="button"
                    onClick={() => updateData((p) => ({ ...p, conversations: p.conversations.map((x) => x.id === c.id ? { ...x, followUpDone: !x.followUpDone } : x) }))}
                    className={`rounded-lg px-2 py-0.5 text-[10px] ${c.followUpDone ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-300'}`}
                  >
                    {c.followUpDone ? 'Followed Up' : 'Pending Follow-Up'}
                  </button>
                </div>
                <p className="text-slate-300">{c.summary}</p>
                <p className="text-amber-300">Commitments: {c.commitments}</p>
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* 12. UNIVERSAL INBOX */}
      {tab === 'inbox' && (
        <div className="space-y-4">
          <Card className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-orange-200">Universal Quick Capture Inbox</h2>
            <div className="flex flex-wrap gap-2">
              <select value={ibKind} onChange={(e) => setIbKind(e.target.value as InboxCaptureItem['kind'])} className="os-input px-3 py-2 text-xs">
                <option value="Thought">Thought</option>
                <option value="Link">Link</option>
                <option value="Text">Text</option>
                <option value="Reminder">Reminder</option>
                <option value="Image">Image</option>
                <option value="Idea">Idea</option>
              </select>
              <input value={ibContent} onChange={(e) => setIbContent(e.target.value)} placeholder="Capture anything instantly..." className="os-input flex-1 min-w-[200px] px-3 py-2 text-xs" />
              {ibKind === 'Link' && (
                <input value={ibUrl} onChange={(e) => setIbUrl(e.target.value)} placeholder="https://..." className="os-input w-48 px-3 py-2 text-xs" />
              )}
              <button type="button" onClick={() => ibFileRef.current?.click()} className="inline-flex items-center gap-1 rounded-xl border border-white/10 px-3 py-2 text-xs">
                <ImagePlus className="h-3.5 w-3.5" /> Image
              </button>
              <input ref={ibFileRef} type="file" accept="image/*" onChange={handleInboxUpload} className="hidden" />
              <button
                type="button"
                onClick={() => {
                  if (!ibContent.trim() && !ibMediaId) return;
                  updateData((p) => ({
                    ...p,
                    inboxItems: [{ id: uid('ibx'), kind: ibKind, content: ibContent.trim(), url: ibUrl || undefined, mediaId: ibMediaId, processed: false, createdAt: new Date().toISOString() }, ...p.inboxItems],
                  }));
                  setIbContent(''); setIbUrl(''); setIbMediaId(undefined);
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-orange-500 px-4 py-2 text-xs font-semibold text-slate-950"
              >
                <Plus className="h-3.5 w-3.5" /> Capture
              </button>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {data.inboxItems.map((item) => (
              <Card key={item.id} className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="rounded bg-orange-500/20 px-2 py-0.5 font-mono text-[10px] text-orange-300">{item.kind}</span>
                  <button type="button" onClick={() => updateData((p) => ({ ...p, inboxItems: p.inboxItems.filter((x) => x.id !== item.id) }))} className="text-slate-500 hover:text-rose-400">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-sm font-medium">{item.content}</p>
                {item.url && <a href={item.url} target="_blank" rel="noreferrer" className="block truncate text-sky-400 underline">{item.url}</a>}
                {item.mediaId && <MediaViewer mediaId={item.mediaId} kind="image" className="max-h-36 rounded-lg object-cover" />}
                <div className="flex gap-2 border-t border-white/10 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date().toISOString();
                      updateData((p) => ({
                        ...p,
                        tasks: [{ id: uid('tsk'), title: item.content || 'Inbox Task', priority: 'medium', dueDate: today, recurrence: 'none', category: 'Inbox', subtasks: [], completed: false, createdAt: now, updatedAt: now }, ...p.tasks],
                        inboxItems: p.inboxItems.filter((x) => x.id !== item.id),
                      }));
                    }}
                    className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] hover:bg-orange-500/25"
                  >
                    → Move to Task
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date().toISOString();
                      updateData((p) => ({
                        ...p,
                        notes: [{ id: uid('nt'), title: item.content.slice(0, 60) || 'Inbox Idea', content: item.content, category: 'Quick Note', tags: [], stage: 'RAW IDEA', favourite: false, archived: false, mediaIds: item.mediaId ? [item.mediaId] : [], createdAt: now, updatedAt: now }, ...p.notes],
                        inboxItems: p.inboxItems.filter((x) => x.id !== item.id),
                      }));
                    }}
                    className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] hover:bg-pink-500/25"
                  >
                    → Move to Ideas
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
