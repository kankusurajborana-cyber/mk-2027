import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CarFront,
  CheckCircle2,
  Circle,
  Gauge,
  ImagePlus,
  Plus,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  Upload,
} from 'lucide-react';
import { useLifeOS } from '../../hooks/useLifeOS';
import { useAuth } from '../../auth/AuthContext';
import { saveMediaFile } from '../../services/mediaService';
import { formatCurrency, todayISO, uid } from '../../utils/formatters';
import { MediaViewer, Modal, TiltCard } from '../../components/ui/Primitives';
import type { DreamItem } from '../../types/lifeos';
import bmwM4LimeImg from '../../assets/images/bmw-m4-lime.jpg';
import bmwM4DreamImg from '../../assets/images/bmw-m4-dream.jpg';
import dreamHorizonImg from '../../assets/images/dream-horizon.jpg';

export const DreamsModule: React.FC = () => {
  const { data, updateData } = useLifeOS();
  const { user } = useAuth();
  const [selectedDreamId, setSelectedDreamId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState('Wealth');
  const [newCurrency, setNewCurrency] = useState(data.profile.currency || 'INR');
  const [newTargetAmt, setNewTargetAmt] = useState('');
  const [newDate, setNewDate] = useState('2028-12-31');

  const [milestoneDraft, setMilestoneDraft] = useState('');
  const [actionDraft, setActionDraft] = useState('');
  const [historyNoteDraft, setHistoryNoteDraft] = useState('');

  const selectedDream = data.dreams.find((d) => d.id === selectedDreamId) || null;

  const toggleDreamCompletion = (dream: DreamItem) => {
    const nextDone = !dream.completed;
    updateData((prev) => ({
      ...prev,
      dreams: prev.dreams.map((d) =>
        d.id === dream.id
          ? {
              ...d,
              completed: nextDone,
              completedAt: nextDone ? new Date().toISOString() : undefined,
              achievementHistory: nextDone
                ? [...(d.achievementHistory || []), { date: todayISO(), note: 'Dream marked COMPLETED!' }]
                : d.achievementHistory,
              updatedAt: new Date().toISOString(),
            }
          : d
      ),
    }));
  };

  const updateDream = (id: string, patch: Partial<DreamItem>) => {
    updateData((prev) => ({
      ...prev,
      dreams: prev.dreams.map((d) =>
        d.id === id ? { ...d, ...patch, updatedAt: new Date().toISOString() } : d
      ),
    }));
  };

  const handleUploadDreamImage = async (dreamId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const mediaId = await saveMediaFile(file, file.name, file.type, user?.id);
    updateDream(dreamId, { imageMediaId: mediaId });
    e.target.value = '';
  };

  const handleCreateDream = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const now = new Date().toISOString();
    const target = newTargetAmt ? Number(newTargetAmt) : undefined;
    updateData((prev) => ({
      ...prev,
      dreams: [
        {
          id: uid('drm'),
          title: newTitle.trim(),
          description: newDesc.trim() || 'Personal life goal.',
          category: newCategory,
          currency: newCurrency,
          targetAmount: target,
          currentSaved: 0,
          targetDate: newDate,
          progress: 0,
          milestones: [],
          actionSteps: [],
          achievementHistory: [],
          completed: false,
          createdAt: now,
          updatedAt: now,
        },
        ...prev.dreams,
      ],
    }));
    setNewTitle('');
    setNewDesc('');
    setNewTargetAmt('');
    setCreateOpen(false);
  };

  const resolveImage = (dream: DreamItem) => {
    if (dream.presetImage === 'bmw-m4-lime') return bmwM4LimeImg;
    if (dream.presetImage === 'bmw-m4-dream') return bmwM4DreamImg;
    if (dream.presetImage === 'dream-horizon') return dreamHorizonImg;
    return null;
  };

  const completedDreamsCount = data.dreams.filter((d) => d.completed).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-lime-400">
            CARPEDIUM DREAM GARAGE &amp; GOALS
          </span>
          <h1 className="font-display text-2xl font-bold tracking-tight">Dream Garage &amp; Life Vision</h1>
          <p className="text-xs text-slate-400">
            {completedDreamsCount} achieved · {data.dreams.length - completedDreamsCount} future goals in pursuit. Nothing is claimed owned or achieved until you mark it completed.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-lime-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-lime-300 transition"
        >
          <Plus className="h-4 w-4" /> Add Dream
        </button>
      </div>

      {/* Compact Dark Luxury CARPEDIUM Dream Garage — BMW M4 Lime Green */}
      {data.dreams
        .filter((d) => d.isBmwM4Card)
        .map((bmw) => {
          const finPct =
            bmw.targetAmount && bmw.targetAmount > 0
              ? Math.min(100, Math.round(((bmw.currentSaved || 0) / bmw.targetAmount) * 100))
              : bmw.progress;
          return (
            <TiltCard
              key={bmw.id}
              className={`relative overflow-hidden border bg-gradient-to-br from-[#0B0E11] via-[#07090C] to-[#111810] p-0 ${
                bmw.completed ? 'border-lime-400 shadow-lg shadow-lime-400/20' : 'border-lime-400/35'
              }`}
            >
              <div className="h-1 w-full bg-gradient-to-r from-lime-400 via-emerald-400 to-lime-500" />
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Car Photo Bay */}
                <div className="relative min-h-[230px] lg:col-span-5 overflow-hidden bg-black">
                  {bmw.imageMediaId ? (
                    <MediaViewer mediaId={bmw.imageMediaId} kind="image" className="h-full w-full object-cover" />
                  ) : (
                    <img src={bmwM4LimeImg} alt="BMW M4 — Lime Green" className="h-full w-full object-cover" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <div className="absolute left-3.5 top-3.5 flex items-center gap-1.5 rounded-lg border border-lime-400/40 bg-black/75 px-2.5 py-1 font-mono text-[10px] tracking-widest text-lime-300 backdrop-blur">
                    <CarFront className="h-3.5 w-3.5" /> DREAM GARAGE
                  </div>
                  <label className="absolute bottom-3 left-3.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/20 bg-black/75 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur hover:border-lime-400">
                    <Upload className="h-3.5 w-3.5 text-lime-400" /> Upload Your Exact M4 Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleUploadDreamImage(bmw.id, e)}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Compact Telemetry & Milestones */}
                <div className="flex flex-col justify-between p-5 lg:col-span-7 space-y-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
                        Estimated Target Date · {bmw.targetDate}
                      </p>
                      <h2 className="mt-0.5 font-display text-xl font-extrabold text-white">
                        {bmw.title}
                      </h2>
                      <p className="mt-1 text-xs text-slate-300">{bmw.description}</p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 font-mono text-[10px] font-semibold ${
                        bmw.completed
                          ? 'bg-lime-400 text-slate-950'
                          : 'border border-lime-400/40 bg-lime-400/10 text-lime-300'
                      }`}
                    >
                      {bmw.completed ? 'DREAM ACHIEVED!' : 'FUTURE GOAL · NOT YET OWNED'}
                    </span>
                  </div>

                  {bmw.completed && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="flex items-center gap-2 rounded-xl border border-lime-400/50 bg-lime-400/15 px-3.5 py-2 text-xs font-semibold text-lime-200"
                    >
                      <Trophy className="h-4 w-4 text-lime-300" />
                      Congratulations! You unlocked the BMW M4 — Lime Green milestone!
                    </motion.div>
                  )}

                  {bmw.targetAmount && (
                    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 text-slate-300">
                          <Gauge className="h-4 w-4 text-lime-400" /> Purchase Target &amp; Savings
                        </span>
                        <span className="font-mono font-semibold text-lime-300">
                          {formatCurrency(bmw.currentSaved || 0, bmw.currency)} /{' '}
                          {formatCurrency(bmw.targetAmount, bmw.currency)}
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${bmw.completed ? 100 : finPct}%` }}
                          transition={{ duration: 0.85, ease: 'easeOut' }}
                          className="h-full rounded-full bg-gradient-to-r from-lime-400 via-emerald-400 to-lime-300"
                        />
                      </div>
                      <div className="flex justify-between font-mono text-[10px] text-slate-400">
                        <span>{finPct}% funded</span>
                        <span>{bmw.milestones.filter((m) => m.done).length}/{bmw.milestones.length} milestones</span>
                      </div>
                    </div>
                  )}

                  {bmw.notes && (
                    <p className="rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-[11px] text-slate-300">
                      <strong className="text-lime-300">Notes:</strong> {bmw.notes}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setSelectedDreamId(bmw.id)}
                      className="rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-medium text-white hover:bg-white/[0.1]"
                    >
                      Milestones, Notes &amp; History
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleDreamCompletion(bmw)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        bmw.completed
                          ? 'bg-lime-400 text-slate-950'
                          : 'border border-lime-400/40 bg-lime-400/15 text-lime-300 hover:bg-lime-400/25'
                      }`}
                    >
                      <Trophy className="h-3.5 w-3.5" />
                      {bmw.completed ? 'Marked Completed' : 'Mark Completed'}
                    </button>
                  </div>
                </div>
              </div>
            </TiltCard>
          );
        })}

      {/* All Other Dreams Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {data.dreams
          .filter((d) => !d.isBmwM4Card)
          .map((dream) => {
            const img = resolveImage(dream);
            const pct =
              dream.targetAmount && dream.targetAmount > 0
                ? Math.min(100, Math.round(((dream.currentSaved || 0) / dream.targetAmount) * 100))
                : dream.progress;

            return (
              <TiltCard key={dream.id} className="flex flex-col justify-between overflow-hidden border-purple-500/20 p-0">
                {(dream.imageMediaId || img) && (
                  <div className="relative h-36 w-full overflow-hidden">
                    {dream.imageMediaId ? (
                      <MediaViewer mediaId={dream.imageMediaId} kind="image" className="h-full w-full object-cover" />
                    ) : (
                      <img src={img!} alt={dream.title} className="h-full w-full object-cover" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#101423] to-transparent" />
                  </div>
                )}

                <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-purple-500/15 px-2 py-0.5 font-mono text-[10px] text-purple-300">
                        {dream.category}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 font-mono text-[10px] ${
                          dream.completed
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-white/5 text-slate-400'
                        }`}
                      >
                        {dream.completed ? 'ACHIEVED' : `Target ${dream.targetDate}`}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-bold">{dream.title}</h3>
                    <p className="text-xs leading-relaxed text-slate-400">{dream.description}</p>
                  </div>

                  <div className="space-y-2">
                    {dream.targetAmount ? (
                      <div className="flex justify-between font-mono text-[11px]">
                        <span className="text-slate-400">Financial Target</span>
                        <span className="text-emerald-300">
                          {formatCurrency(dream.currentSaved || 0, dream.currency, true)} /{' '}
                          {formatCurrency(dream.targetAmount, dream.currency, true)}
                        </span>
                      </div>
                    ) : (
                      <div className="flex justify-between font-mono text-[11px]">
                        <span className="text-slate-400">Progress</span>
                        <span className="text-sky-300">{pct}%</span>
                      </div>
                    )}
                    <div className="h-2 overflow-hidden rounded-full bg-white/10">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${dream.completed ? 100 : pct}%` }}
                        transition={{ duration: 0.7 }}
                        className={`h-full rounded-full ${
                          dream.completed
                            ? 'bg-emerald-400'
                            : 'bg-gradient-to-r from-purple-400 via-sky-400 to-emerald-400'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/10 pt-3">
                    <button
                      type="button"
                      onClick={() => setSelectedDreamId(dream.id)}
                      className="text-xs font-medium text-sky-400 hover:underline"
                    >
                      Details &amp; Steps ({dream.milestones.length + dream.actionSteps.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleDreamCompletion(dream)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                        dream.completed
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-white/5 text-slate-300 hover:bg-emerald-500/15 hover:text-emerald-300'
                      }`}
                    >
                      {dream.completed ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Target className="h-3.5 w-3.5" />}
                      {dream.completed ? 'Achieved' : 'Complete'}
                    </button>
                  </div>
                </div>
              </TiltCard>
            );
          })}
      </div>

      {/* Dream Detail Modal */}
      <Modal
        open={Boolean(selectedDream)}
        onClose={() => setSelectedDreamId(null)}
        title={selectedDream?.title || 'Dream Details'}
        maxWidth="max-w-2xl"
      >
        {selectedDream && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="text-[11px] text-slate-400">Currency</label>
                <select
                  value={selectedDream.currency}
                  onChange={(e) => updateDream(selectedDream.id, { currency: e.target.value })}
                  className="os-input mt-1 w-full px-3 py-2 text-xs"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Current Saved</label>
                <input
                  type="number"
                  value={selectedDream.currentSaved ?? 0}
                  onChange={(e) => {
                    const saved = Number(e.target.value) || 0;
                    const pct =
                      selectedDream.targetAmount && selectedDream.targetAmount > 0
                        ? Math.min(100, Math.round((saved / selectedDream.targetAmount) * 100))
                        : selectedDream.progress;
                    updateDream(selectedDream.id, { currentSaved: saved, progress: pct });
                  }}
                  className="os-input mt-1 w-full px-3 py-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Target Amount</label>
                <input
                  type="number"
                  value={selectedDream.targetAmount ?? ''}
                  onChange={(e) => {
                    const target = e.target.value ? Number(e.target.value) : undefined;
                    const pct =
                      target && target > 0
                        ? Math.min(100, Math.round(((selectedDream.currentSaved || 0) / target) * 100))
                        : selectedDream.progress;
                    updateDream(selectedDream.id, { targetAmount: target, progress: pct });
                  }}
                  className="os-input mt-1 w-full px-3 py-2 font-mono text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[11px] text-slate-400">Estimated Target Date</label>
                <input
                  type="date"
                  value={selectedDream.targetDate}
                  onChange={(e) => updateDream(selectedDream.id, { targetDate: e.target.value })}
                  className="os-input mt-1 w-full px-3 py-2 text-xs"
                />
              </div>
              <div className="flex items-end">
                <label className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2 text-xs hover:bg-white/10">
                  <ImagePlus className="h-3.5 w-3.5 text-lime-400" /> Upload Custom Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUploadDreamImage(selectedDream.id, e)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="text-[11px] text-slate-400">Personal Notes</label>
              <textarea
                rows={2}
                value={selectedDream.notes || ''}
                onChange={(e) => updateDream(selectedDream.id, { notes: e.target.value })}
                placeholder="Specifications, motivation, or personal milestones..."
                className="os-input mt-1 w-full p-2.5 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2 rounded-xl border border-white/10 p-3">
                <p className="text-xs font-semibold text-lime-300">Financial &amp; Life Milestones</p>
                {selectedDream.milestones.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      updateDream(selectedDream.id, {
                        milestones: selectedDream.milestones.map((item) =>
                          item.id === m.id ? { ...item, done: !item.done } : item
                        ),
                      })
                    }
                    className="flex w-full items-center gap-2 text-left text-xs"
                  >
                    {m.done ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <Circle className="h-3.5 w-3.5 text-slate-500" />}
                    <span className={m.done ? 'line-through text-slate-500' : ''}>{m.title}</span>
                  </button>
                ))}
                <div className="flex gap-1.5 pt-1">
                  <input
                    value={milestoneDraft}
                    onChange={(e) => setMilestoneDraft(e.target.value)}
                    placeholder="Add milestone..."
                    className="os-input flex-1 px-2.5 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!milestoneDraft.trim()) return;
                      updateDream(selectedDream.id, {
                        milestones: [...selectedDream.milestones, { id: uid('ms'), title: milestoneDraft.trim(), done: false }],
                      });
                      setMilestoneDraft('');
                    }}
                    className="rounded-lg bg-white/10 px-2.5 py-1 text-xs"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-white/10 p-3">
                <p className="text-xs font-semibold text-sky-400">Action Steps</p>
                {selectedDream.actionSteps.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() =>
                      updateDream(selectedDream.id, {
                        actionSteps: selectedDream.actionSteps.map((item) =>
                          item.id === a.id ? { ...item, done: !item.done } : item
                        ),
                      })
                    }
                    className="flex w-full items-center gap-2 text-left text-xs"
                  >
                    {a.done ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <Circle className="h-3.5 w-3.5 text-slate-500" />}
                    <span className={a.done ? 'line-through text-slate-500' : ''}>{a.title}</span>
                  </button>
                ))}
                <div className="flex gap-1.5 pt-1">
                  <input
                    value={actionDraft}
                    onChange={(e) => setActionDraft(e.target.value)}
                    placeholder="Add action step..."
                    className="os-input flex-1 px-2.5 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!actionDraft.trim()) return;
                      updateDream(selectedDream.id, {
                        actionSteps: [...selectedDream.actionSteps, { id: uid('as'), title: actionDraft.trim(), done: false }],
                      });
                      setActionDraft('');
                    }}
                    className="rounded-lg bg-white/10 px-2.5 py-1 text-xs"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Achievement History Log */}
            <div className="space-y-2 rounded-xl border border-white/10 p-3">
              <p className="text-xs font-semibold text-amber-300">Progress &amp; Achievement History</p>
              <div className="max-h-24 space-y-1 overflow-y-auto text-[11px]">
                {(selectedDream.achievementHistory || []).map((h, i) => (
                  <p key={i} className="text-slate-300">
                    <span className="font-mono text-slate-500">{h.date}</span> — {h.note}
                  </p>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input
                  value={historyNoteDraft}
                  onChange={(e) => setHistoryNoteDraft(e.target.value)}
                  placeholder="Log milestone update..."
                  className="os-input flex-1 px-2.5 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!historyNoteDraft.trim()) return;
                    updateDream(selectedDream.id, {
                      achievementHistory: [
                        ...(selectedDream.achievementHistory || []),
                        { date: todayISO(), note: historyNoteDraft.trim() },
                      ],
                    });
                    setHistoryNoteDraft('');
                  }}
                  className="rounded-lg bg-white/10 px-2.5 py-1 text-xs"
                >
                  Log
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={() => {
                  updateData((prev) => ({
                    ...prev,
                    dreams: prev.dreams.filter((d) => d.id !== selectedDream.id),
                  }));
                  setSelectedDreamId(null);
                }}
                className="inline-flex items-center gap-1 text-xs text-rose-400 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Dream
              </button>
              <button
                type="button"
                onClick={() => setSelectedDreamId(null)}
                className="rounded-xl bg-lime-400 px-4 py-2 text-xs font-bold text-slate-950"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Dream Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Personal Dream">
        <form onSubmit={handleCreateDream} className="space-y-4">
          <input
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Dream title..."
            className="os-input w-full px-3.5 py-2.5 text-sm"
          />
          <textarea
            rows={3}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Describe this dream..."
            className="os-input w-full px-3.5 py-2 text-xs"
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Category" className="os-input px-3 py-2 text-xs" />
            <select value={newCurrency} onChange={(e) => setNewCurrency(e.target.value)} className="os-input px-3 py-2 text-xs">
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
            </select>
            <input type="number" value={newTargetAmt} onChange={(e) => setNewTargetAmt(e.target.value)} placeholder="Target Amt" className="os-input px-3 py-2 font-mono text-xs" />
            <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="os-input px-3 py-2 text-xs" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 text-xs text-slate-400">Cancel</button>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-lime-400 px-5 py-2 text-xs font-bold text-slate-950">
              <Sparkles className="h-3.5 w-3.5" /> Add Dream
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
