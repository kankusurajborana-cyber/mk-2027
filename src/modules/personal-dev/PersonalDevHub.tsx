import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  ClipboardCheck,
  Compass,
  Heart,
  ImagePlus,
  Plus,
  Scale,
  Search,
  Shield,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { Line } from 'react-chartjs-2';
import '../../utils/chartSetup';
import { useLifeOS } from '../../hooks/useLifeOS';
import { useAuth } from '../../auth/AuthContext';
import { saveMediaFile } from '../../services/mediaService';
import { todayISO, uid } from '../../utils/formatters';
import { Card, MediaViewer } from '../../components/ui/Primitives';
import { SelfImprovementModule } from '../self-improvement/SelfImprovementModule';
import type { LifePrinciple, LifeTimelineEvent, MoodEnergyEntry } from '../../types/lifeos';

type DevTab =
  | 'training'
  | 'timeline'
  | 'gratitude'
  | 'mood'
  | 'decisions'
  | 'weekly-review'
  | 'principles';

export const PersonalDevHub: React.FC = () => {
  const { data, updateData } = useLifeOS();
  const { user } = useAuth();
  const [tab, setTab] = useState<DevTab>('training');
  const today = todayISO();

  // 01. Life Timeline state
  const [tlTitle, setTlTitle] = useState('');
  const [tlDate, setTlDate] = useState(today);
  const [tlCategory, setTlCategory] = useState<LifeTimelineEvent['category']>('Milestone');
  const [tlDesc, setTlDesc] = useState('');
  const [tlImportant, setTlImportant] = useState(true);
  const [tlMediaId, setTlMediaId] = useState<string | undefined>();
  const [tlSearch, setTlSearch] = useState('');
  const [tlFilter, setTlFilter] = useState<'ALL' | LifeTimelineEvent['category']>('ALL');
  const tlFileRef = useRef<HTMLInputElement | null>(null);

  // 02. Gratitude state
  const [grDate, setGrDate] = useState(today);
  const [gr1, setGr1] = useState('');
  const [gr2, setGr2] = useState('');
  const [gr3, setGr3] = useState('');
  const [grRefl, setGrRefl] = useState('');

  // 03. Mood & Energy state
  const [moodSel, setMoodSel] = useState<MoodEnergyEntry['mood']>('Focused');
  const [moodScore, setMoodScore] = useState(8);
  const [energyLevel, setEnergyLevel] = useState(8);
  const [moodNotes, setMoodNotes] = useState('');
  const [moodRange, setMoodRange] = useState<'weekly' | 'monthly'>('weekly');

  // 04. Decision Journal state
  const [decTitle, setDecTitle] = useState('');
  const [decSit, setDecSit] = useState('');
  const [decOpt, setDecOpt] = useState('');
  const [decReason, setDecReason] = useState('');
  const [decExpected, setDecExpected] = useState('');
  const [decActual, setDecActual] = useState('');
  const [decLessons, setDecLessons] = useState('');

  // 05. Weekly Review state
  const [wrWeek, setWrWeek] = useState(today);
  const [wrAchieved, setWrAchieved] = useState('');
  const [wrLearned, setWrLearned] = useState('');
  const [wrMistakes, setWrMistakes] = useState('');
  const [wrImprove, setWrImprove] = useState('');
  const [wrNext, setWrNext] = useState('');

  // 06. Life Principles state
  const [lpTitle, setLpTitle] = useState('');
  const [lpCat, setLpCat] = useState<LifePrinciple['category']>('Rule');
  const [lpDesc, setLpDesc] = useState('');

  const filteredTimeline = useMemo(() => {
    const q = tlSearch.trim().toLowerCase();
    return data.lifeTimeline
      .filter((ev) => {
        if (tlFilter !== 'ALL' && ev.category !== tlFilter) return false;
        if (q && !ev.title.toLowerCase().includes(q) && !ev.description.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data.lifeTimeline, tlSearch, tlFilter]);

  const moodChartData = useMemo(() => {
    const limit = moodRange === 'weekly' ? 7 : 30;
    const logs = data.moodEnergyLogs.slice(0, limit).reverse();
    return {
      labels: logs.map((l) => l.date.slice(5)),
      datasets: [
        {
          label: 'Mood (1-10)',
          data: logs.map((l) => l.moodScore),
          borderColor: '#A855F7',
          backgroundColor: 'rgba(168,85,247,0.2)',
          fill: true,
          tension: 0.35,
        },
        {
          label: 'Energy (1-10)',
          data: logs.map((l) => l.energyLevel),
          borderColor: '#38BDF8',
          backgroundColor: 'rgba(56,189,248,0.12)',
          fill: true,
          tension: 0.35,
        },
      ],
    };
  }, [data.moodEnergyLogs, moodRange]);

  const handleUploadTimelinePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const id = await saveMediaFile(file, file.name, file.type, user?.id);
    setTlMediaId(id);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Purple Colour Identity Banner */}
      <div className="os-card border-purple-500/30 bg-gradient-to-r from-purple-500/20 via-fuchsia-500/10 to-indigo-500/10 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-purple-300">
              PERSONAL DEVELOPMENT · PURPLE SYSTEM
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Self-Mastery, Reflection &amp; Life Principles
            </h1>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {[
              { id: 'training' as const, label: 'Voice / Face / Body', icon: <Sparkles className="h-3.5 w-3.5" /> },
              { id: 'timeline' as const, label: '01 Timeline', icon: <Compass className="h-3.5 w-3.5" /> },
              { id: 'gratitude' as const, label: '02 Gratitude', icon: <Heart className="h-3.5 w-3.5" /> },
              { id: 'mood' as const, label: '03 Mood & Energy', icon: <Activity className="h-3.5 w-3.5" /> },
              { id: 'decisions' as const, label: '04 Decisions', icon: <Scale className="h-3.5 w-3.5" /> },
              { id: 'weekly-review' as const, label: '05 Weekly Review', icon: <ClipboardCheck className="h-3.5 w-3.5" /> },
              { id: 'principles' as const, label: '06 Principles', icon: <Shield className="h-3.5 w-3.5" /> },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-medium transition ${
                  tab === item.id
                    ? 'bg-purple-500 text-white shadow-lg shadow-purple-500/25'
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

      {tab === 'training' && <SelfImprovementModule />}

      {/* 01. LIFE TIMELINE */}
      {tab === 'timeline' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5 space-y-4 border-purple-500/25">
            <h2 className="font-display text-lg font-semibold text-purple-200">Add Life Timeline Event</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!tlTitle.trim()) return;
                updateData((prev) => ({
                  ...prev,
                  lifeTimeline: [
                    {
                      id: uid('lt'),
                      title: tlTitle.trim(),
                      date: tlDate,
                      category: tlCategory,
                      description: tlDesc.trim(),
                      important: tlImportant,
                      mediaId: tlMediaId,
                    },
                    ...prev.lifeTimeline,
                  ],
                }));
                setTlTitle('');
                setTlDesc('');
                setTlMediaId(undefined);
              }}
              className="space-y-3"
            >
              <input required value={tlTitle} onChange={(e) => setTlTitle(e.target.value)} placeholder="Milestone or moment title..." className="os-input w-full px-3.5 py-2 text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={tlDate} onChange={(e) => setTlDate(e.target.value)} className="os-input px-3 py-2 text-xs" />
                <select value={tlCategory} onChange={(e) => setTlCategory(e.target.value as LifeTimelineEvent['category'])} className="os-input px-3 py-2 text-xs">
                  <option value="Milestone">Milestone</option>
                  <option value="Achievement">Achievement</option>
                  <option value="Experience">Experience</option>
                  <option value="Turning Point">Turning Point</option>
                  <option value="Travel">Travel</option>
                </select>
              </div>
              <textarea rows={3} value={tlDesc} onChange={(e) => setTlDesc(e.target.value)} placeholder="Story & significance..." className="os-input w-full p-3 text-xs" />
              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-slate-300">
                  <input type="checkbox" checked={tlImportant} onChange={(e) => setTlImportant(e.target.checked)} />
                  Mark as Important Moment
                </label>
                <button type="button" onClick={() => tlFileRef.current?.click()} className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-purple-300">
                  <ImagePlus className="h-3.5 w-3.5" /> {tlMediaId ? 'Photo Attached' : 'Add Photo'}
                </button>
                <input ref={tlFileRef} type="file" accept="image/*" onChange={handleUploadTimelinePhoto} className="hidden" />
              </div>
              <button type="submit" className="w-full rounded-xl bg-purple-500 py-2.5 text-xs font-semibold text-white hover:bg-purple-400">
                Save to Life Timeline
              </button>
            </form>
          </Card>

          <Card className="lg:col-span-7 space-y-4 border-purple-500/20">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input value={tlSearch} onChange={(e) => setTlSearch(e.target.value)} placeholder="Search timeline..." className="os-input w-full py-2 pl-9 pr-3 text-xs" />
              </div>
              <select value={tlFilter} onChange={(e) => setTlFilter(e.target.value as 'ALL' | LifeTimelineEvent['category'])} className="os-input px-3 py-2 text-xs">
                <option value="ALL">All Categories</option>
                <option value="Milestone">Milestone</option>
                <option value="Achievement">Achievement</option>
                <option value="Experience">Experience</option>
                <option value="Turning Point">Turning Point</option>
                <option value="Travel">Travel</option>
              </select>
            </div>
            <div className="relative space-y-4 border-l-2 border-purple-500/40 pl-5 max-h-[520px] overflow-y-auto pr-1">
              {filteredTimeline.map((ev) => (
                <div key={ev.id} className="relative rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs">
                  <span className="absolute -left-[27px] top-4 h-3 w-3 rounded-full bg-purple-400 ring-4 ring-[#090B14]" />
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] text-purple-300">{ev.date} · {ev.category}</span>
                      <h3 className="mt-0.5 flex items-center gap-1.5 text-sm font-bold">
                        {ev.title}
                        {ev.important && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />}
                      </h3>
                    </div>
                    <button type="button" onClick={() => updateData((p) => ({ ...p, lifeTimeline: p.lifeTimeline.filter((x) => x.id !== ev.id) }))} className="text-slate-500 hover:text-rose-400">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-1.5 text-slate-300">{ev.description}</p>
                  {ev.mediaId && <MediaViewer mediaId={ev.mediaId} kind="image" className="mt-2 max-h-40 rounded-lg object-cover" />}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* 02. GRATITUDE JOURNAL */}
      {tab === 'gratitude' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5 space-y-4 border-purple-500/25">
            <h2 className="font-display text-lg font-semibold text-purple-200">Three Daily Gratitudes</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!gr1.trim() && !gr2.trim() && !gr3.trim()) return;
                updateData((prev) => ({
                  ...prev,
                  gratitudeEntries: [
                    { id: uid('gr'), date: grDate, items: [gr1.trim(), gr2.trim(), gr3.trim()], reflection: grRefl.trim() },
                    ...prev.gratitudeEntries.filter((x) => x.date !== grDate),
                  ],
                }));
                setGr1('');
                setGr2('');
                setGr3('');
                setGrRefl('');
              }}
              className="space-y-3"
            >
              <input type="date" value={grDate} onChange={(e) => setGrDate(e.target.value)} className="os-input w-full px-3 py-2 text-xs" />
              <input required value={gr1} onChange={(e) => setGr1(e.target.value)} placeholder="1. First thing I am grateful for..." className="os-input w-full px-3 py-2 text-xs" />
              <input required value={gr2} onChange={(e) => setGr2(e.target.value)} placeholder="2. Second thing I am grateful for..." className="os-input w-full px-3 py-2 text-xs" />
              <input required value={gr3} onChange={(e) => setGr3(e.target.value)} placeholder="3. Third thing I am grateful for..." className="os-input w-full px-3 py-2 text-xs" />
              <textarea rows={2} value={grRefl} onChange={(e) => setGrRefl(e.target.value)} placeholder="Optional evening reflection..." className="os-input w-full p-2.5 text-xs" />
              <button type="submit" className="w-full rounded-xl bg-purple-500 py-2.5 text-xs font-semibold text-white">Save Gratitude Entry</button>
            </form>
          </Card>

          <Card className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-purple-500/10 p-3">
                <p className="font-mono text-xl font-bold text-purple-300">{data.gratitudeEntries.length}</p>
                <p className="text-[11px] text-slate-400">Days Logged</p>
              </div>
              <div className="rounded-xl bg-fuchsia-500/10 p-3">
                <p className="font-mono text-xl font-bold text-fuchsia-300">{data.gratitudeEntries.length * 3}</p>
                <p className="text-[11px] text-slate-400">Gratitudes Recorded</p>
              </div>
              <div className="rounded-xl bg-emerald-500/10 p-3">
                <p className="font-mono text-xl font-bold text-emerald-300">{data.gratitudeEntries[0]?.date || '—'}</p>
                <p className="text-[11px] text-slate-400">Latest Entry</p>
              </div>
            </div>
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {data.gratitudeEntries.map((g) => (
                <div key={g.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-xs space-y-1.5">
                  <div className="flex justify-between font-mono text-[10px] text-purple-300">
                    <span>{g.date}</span>
                    <button type="button" onClick={() => updateData((p) => ({ ...p, gratitudeEntries: p.gratitudeEntries.filter((x) => x.id !== g.id) }))} className="text-slate-500 hover:text-rose-400">Delete</button>
                  </div>
                  {g.items.map((it, idx) => it && <p key={idx} className="text-slate-200">{idx + 1}. {it}</p>)}
                  {g.reflection && <p className="italic text-slate-400">{g.reflection}</p>}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* 03. MOOD & ENERGY TRACKER */}
      {tab === 'mood' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-lg font-semibold text-purple-200">Daily Mood &amp; Energy Check-In</h2>
            <div className="flex flex-wrap gap-1.5">
              {(['Energized', 'Focused', 'Calm', 'Grateful', 'Tired', 'Stressed'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMoodSel(m)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium ${
                    moodSel === m ? 'bg-purple-500 text-white' : 'bg-white/5 text-slate-300'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <div>
              <div className="flex justify-between text-xs">
                <span>Mood Score</span><span className="font-mono text-purple-300">{moodScore}/10</span>
              </div>
              <input type="range" min={1} max={10} value={moodScore} onChange={(e) => setMoodScore(Number(e.target.value))} className="w-full accent-purple-400" />
            </div>
            <div>
              <div className="flex justify-between text-xs">
                <span>Energy Level</span><span className="font-mono text-sky-300">{energyLevel}/10</span>
              </div>
              <input type="range" min={1} max={10} value={energyLevel} onChange={(e) => setEnergyLevel(Number(e.target.value))} className="w-full accent-sky-400" />
            </div>
            <textarea rows={2} value={moodNotes} onChange={(e) => setMoodNotes(e.target.value)} placeholder="Sleep, nutrition, focus triggers..." className="os-input w-full p-2.5 text-xs" />
            <button
              type="button"
              onClick={() => {
                updateData((prev) => ({
                  ...prev,
                  moodEnergyLogs: [
                    { id: uid('me'), date: today, mood: moodSel, moodScore, energyLevel, notes: moodNotes.trim() },
                    ...prev.moodEnergyLogs.filter((l) => l.date !== today),
                  ],
                }));
                setMoodNotes('');
              }}
              className="w-full rounded-xl bg-purple-500 py-2.5 text-xs font-semibold text-white"
            >
              Log Today&apos;s Mood &amp; Energy
            </button>
          </Card>

          <Card className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold">Mood &amp; Energy Trends</h3>
              <div className="inline-flex rounded-xl border border-white/10 p-0.5 text-xs">
                {(['weekly', 'monthly'] as const).map((r) => (
                  <button key={r} type="button" onClick={() => setMoodRange(r)} className={`rounded-lg px-3 py-1 capitalize ${moodRange === r ? 'bg-purple-500 text-white' : 'text-slate-400'}`}>
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-60 w-full">
              <Line
                data={moodChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    y: { min: 0, max: 10, ticks: { color: '#94A3B8' }, grid: { color: 'rgba(255,255,255,0.06)' } },
                    x: { ticks: { color: '#94A3B8' }, grid: { display: false } },
                  },
                }}
              />
            </div>
          </Card>
        </div>
      )}

      {/* 04. DECISION JOURNAL */}
      {tab === 'decisions' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5 space-y-3">
            <h2 className="font-display text-lg font-semibold text-purple-200">Record High-Impact Decision</h2>
            <input value={decTitle} onChange={(e) => setDecTitle(e.target.value)} placeholder="Decision title..." className="os-input w-full px-3 py-2 text-xs" />
            <textarea rows={2} value={decSit} onChange={(e) => setDecSit(e.target.value)} placeholder="Situation & context..." className="os-input w-full p-2.5 text-xs" />
            <textarea rows={2} value={decOpt} onChange={(e) => setDecOpt(e.target.value)} placeholder="Available options..." className="os-input w-full p-2.5 text-xs" />
            <textarea rows={2} value={decReason} onChange={(e) => setDecReason(e.target.value)} placeholder="Reasoning & mental model..." className="os-input w-full p-2.5 text-xs" />
            <input value={decExpected} onChange={(e) => setDecExpected(e.target.value)} placeholder="Expected result..." className="os-input w-full px-3 py-2 text-xs" />
            <input value={decActual} onChange={(e) => setDecActual(e.target.value)} placeholder="Actual outcome (update later)..." className="os-input w-full px-3 py-2 text-xs" />
            <input value={decLessons} onChange={(e) => setDecLessons(e.target.value)} placeholder="Lessons learned..." className="os-input w-full px-3 py-2 text-xs" />
            <button
              type="button"
              onClick={() => {
                if (!decTitle.trim()) return;
                updateData((prev) => ({
                  ...prev,
                  decisionJournal: [
                    {
                      id: uid('dec'),
                      date: today,
                      title: decTitle.trim(),
                      situation: decSit,
                      options: decOpt,
                      reasoning: decReason,
                      expectedResult: decExpected,
                      actualOutcome: decActual,
                      lessonsLearned: decLessons,
                    },
                    ...prev.decisionJournal,
                  ],
                }));
                setDecTitle(''); setDecSit(''); setDecOpt(''); setDecReason(''); setDecExpected(''); setDecActual(''); setDecLessons('');
              }}
              className="w-full rounded-xl bg-purple-500 py-2.5 text-xs font-semibold text-white"
            >
              Save Decision Record
            </button>
          </Card>

          <Card className="lg:col-span-7 space-y-3 max-h-[600px] overflow-y-auto">
            <h3 className="font-display text-base font-semibold">Decision Archive ({data.decisionJournal.length})</h3>
            {data.decisionJournal.map((d) => (
              <div key={d.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <h4 className="font-bold text-sm text-purple-200">{d.title}</h4>
                  <button type="button" onClick={() => updateData((p) => ({ ...p, decisionJournal: p.decisionJournal.filter((x) => x.id !== d.id) }))} className="text-slate-500 hover:text-rose-400">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="font-mono text-[10px] text-slate-400">{d.date}</p>
                <p><strong className="text-slate-300">Situation:</strong> {d.situation}</p>
                <p><strong className="text-slate-300">Options:</strong> {d.options}</p>
                <p><strong className="text-slate-300">Reasoning:</strong> {d.reasoning}</p>
                <p><strong className="text-sky-300">Expected:</strong> {d.expectedResult}</p>
                <input
                  value={d.actualOutcome}
                  onChange={(e) => updateData((p) => ({ ...p, decisionJournal: p.decisionJournal.map((x) => x.id === d.id ? { ...x, actualOutcome: e.target.value } : x) }))}
                  placeholder="Update actual outcome..."
                  className="os-input w-full px-2.5 py-1 text-xs"
                />
                <input
                  value={d.lessonsLearned}
                  onChange={(e) => updateData((p) => ({ ...p, decisionJournal: p.decisionJournal.map((x) => x.id === d.id ? { ...x, lessonsLearned: e.target.value } : x) }))}
                  placeholder="Lessons learned..."
                  className="os-input w-full px-2.5 py-1 text-xs"
                />
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* 05. WEEKLY SELF-REVIEW */}
      {tab === 'weekly-review' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6 space-y-3">
            <h2 className="font-display text-lg font-semibold text-purple-200">Weekly Self-Review Protocol</h2>
            <input type="date" value={wrWeek} onChange={(e) => setWrWeek(e.target.value)} className="os-input w-full px-3 py-2 text-xs" />
            <textarea rows={2} value={wrAchieved} onChange={(e) => setWrAchieved(e.target.value)} placeholder="1. What did I achieve this week?" className="os-input w-full p-2.5 text-xs" />
            <textarea rows={2} value={wrLearned} onChange={(e) => setWrLearned(e.target.value)} placeholder="2. What did I learn?" className="os-input w-full p-2.5 text-xs" />
            <textarea rows={2} value={wrMistakes} onChange={(e) => setWrMistakes(e.target.value)} placeholder="3. What mistakes did I make?" className="os-input w-full p-2.5 text-xs" />
            <textarea rows={2} value={wrImprove} onChange={(e) => setWrImprove(e.target.value)} placeholder="4. What should I improve?" className="os-input w-full p-2.5 text-xs" />
            <textarea rows={2} value={wrNext} onChange={(e) => setWrNext(e.target.value)} placeholder="5. What are my top priorities next week?" className="os-input w-full p-2.5 text-xs" />
            <button
              type="button"
              onClick={() => {
                if (!wrAchieved.trim()) return;
                updateData((prev) => ({
                  ...prev,
                  weeklyReviews: [
                    { id: uid('wr'), weekOf: wrWeek, achieved: wrAchieved, learned: wrLearned, mistakes: wrMistakes, improve: wrImprove, nextPriorities: wrNext },
                    ...prev.weeklyReviews,
                  ],
                }));
                setWrAchieved(''); setWrLearned(''); setWrMistakes(''); setWrImprove(''); setWrNext('');
              }}
              className="w-full rounded-xl bg-purple-500 py-2.5 text-xs font-semibold text-white"
            >
              Complete Weekly Review
            </button>
          </Card>

          <Card className="lg:col-span-6 space-y-3 max-h-[560px] overflow-y-auto">
            <h3 className="font-display text-base font-semibold">Past Reviews ({data.weeklyReviews.length})</h3>
            {data.weeklyReviews.map((r) => (
              <div key={r.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs space-y-1.5">
                <p className="font-mono text-[10px] text-purple-300">Week of {r.weekOf}</p>
                <p><strong>Achieved:</strong> {r.achieved}</p>
                <p><strong>Learned:</strong> {r.learned}</p>
                <p><strong>Mistakes:</strong> {r.mistakes}</p>
                <p><strong>Improve:</strong> {r.improve}</p>
                <p className="text-emerald-300"><strong>Next Week Priorities:</strong> {r.nextPriorities}</p>
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* 06. MY LIFE PRINCIPLES */}
      {tab === 'principles' && (
        <div className="space-y-4">
          <Card className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-purple-200">Personal Code &amp; Life Principles</h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              <input value={lpTitle} onChange={(e) => setLpTitle(e.target.value)} placeholder="Principle title (e.g., Protect Morning Focus)" className="os-input sm:col-span-2 px-3 py-2 text-xs" />
              <select value={lpCat} onChange={(e) => setLpCat(e.target.value as LifePrinciple['category'])} className="os-input px-3 py-2 text-xs">
                <option value="Rule">Rule</option>
                <option value="Mindset">Mindset</option>
                <option value="Value">Value</option>
                <option value="Boundary">Boundary</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  if (!lpTitle.trim()) return;
                  updateData((prev) => ({
                    ...prev,
                    lifePrinciples: [{ id: uid('lp'), title: lpTitle.trim(), category: lpCat, description: lpDesc.trim() }, ...prev.lifePrinciples],
                  }));
                  setLpTitle(''); setLpDesc('');
                }}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-purple-500 px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add Principle
              </button>
            </div>
            <input value={lpDesc} onChange={(e) => setLpDesc(e.target.value)} placeholder="Why this non-negotiable rule matters..." className="os-input w-full px-3 py-2 text-xs" />
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {data.lifePrinciples.map((lp) => (
              <Card key={lp.id} className="border-purple-500/25 bg-gradient-to-br from-purple-500/10 to-transparent space-y-2">
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-purple-500/20 px-2 py-0.5 font-mono text-[10px] text-purple-300">{lp.category}</span>
                  <button type="button" onClick={() => updateData((p) => ({ ...p, lifePrinciples: p.lifePrinciples.filter((x) => x.id !== lp.id) }))} className="text-slate-500 hover:text-rose-400">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <h3 className="flex items-center gap-1.5 font-display text-base font-bold">
                  <Award className="h-4 w-4 text-purple-400" /> {lp.title}
                </h3>
                <p className="text-xs text-slate-300">{lp.description}</p>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
