import React, { useMemo, useRef, useState } from 'react';
import { BookOpen, Calendar as CalendarIcon, ImagePlus, Plus, Search, Trash2 } from 'lucide-react';
import { useLifeOS } from '../../hooks/useLifeOS';
import { useAuth } from '../../auth/AuthContext';
import { saveMediaFile } from '../../services/mediaService';
import { todayISO, uid } from '../../utils/formatters';
import { Card, MediaViewer } from '../../components/ui/Primitives';
import type { JournalEntry } from '../../types/lifeos';

export const JournalModule: React.FC = () => {
  const { data, updateData } = useLifeOS();
  const { user } = useAuth();
  const [selectedId, setSelectedId] = useState<string>(data.journalEntries[0]?.id || '');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const photoRef = useRef<HTMLInputElement | null>(null);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.journalEntries
      .filter((e) => {
        if (dateFilter && e.date !== dateFilter) return false;
        if (
          q &&
          !e.highlights.toLowerCase().includes(q) &&
          !e.learned.toLowerCase().includes(q) &&
          !e.thoughts.toLowerCase().includes(q) &&
          !e.bestMoment.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  }, [data.journalEntries, search, dateFilter]);

  const activeEntry =
    data.journalEntries.find((e) => e.id === selectedId) || filteredEntries[0] || null;

  const createEntryForDate = (targetDate = todayISO()) => {
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const entry: JournalEntry = {
      id: uid('jrn'),
      date: targetDate,
      time,
      highlights: '',
      learned: '',
      achieved: '',
      improve: '',
      bestMoment: '',
      thoughts: '',
      mediaIds: [],
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    updateData((prev) => ({ ...prev, journalEntries: [entry, ...prev.journalEntries] }));
    setSelectedId(entry.id);
    setDateFilter('');
  };

  const updateEntry = (id: string, patch: Partial<JournalEntry>) => {
    updateData((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.map((e) =>
        e.id === id ? { ...e, ...patch, updatedAt: new Date().toISOString() } : e
      ),
    }));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!activeEntry || !e.target.files?.length) return;
    const files = Array.from(e.target.files);
    const ids: string[] = [];
    for (const f of files) {
      const id = await saveMediaFile(f, f.name, f.type, user?.id);
      ids.push(id);
    }
    updateEntry(activeEntry.id, { mediaIds: [...activeEntry.mediaIds, ...ids] });
    e.target.value = '';
  };

  const entryDatesSet = useMemo(() => new Set(data.journalEntries.map((e) => e.date)), [data.journalEntries]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Daily Personal Journal</h1>
          <p className="text-xs text-slate-400">
            Structured daily reflection with automatic saving, photo memories, and searchable history.
          </p>
        </div>

        <button
          type="button"
          onClick={() => createEntryForDate(todayISO())}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
        >
          <Plus className="h-4 w-4" /> New Entry ({todayISO()})
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Calendar Picker, Search & Entry List */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search diary history..."
                className="os-input w-full py-2 pl-9 pr-3 text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-sky-400" />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="os-input flex-1 px-2.5 py-1.5 text-xs"
              />
              {dateFilter && (
                <button
                  type="button"
                  onClick={() => setDateFilter('')}
                  className="text-xs text-sky-400 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1 pt-1">
              {Array.from(entryDatesSet)
                .sort((a, b) => b.localeCompare(a))
                .slice(0, 8)
                .map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDateFilter(dateFilter === d ? '' : d)}
                    className={`rounded-md px-2 py-0.5 font-mono text-[10px] ${
                      dateFilter === d ? 'bg-sky-500 text-slate-950 font-semibold' : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    {d.slice(5)}
                  </button>
                ))}
            </div>
          </Card>

          <Card className="space-y-2 max-h-[520px] overflow-y-auto">
            {filteredEntries.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 space-y-2">
                <p>No journal entries found.</p>
                {dateFilter && (
                  <button
                    type="button"
                    onClick={() => createEntryForDate(dateFilter)}
                    className="text-sky-400 underline"
                  >
                    Create entry for {dateFilter}
                  </button>
                )}
              </div>
            ) : (
              filteredEntries.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSelectedId(entry.id)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    activeEntry?.id === entry.id
                      ? 'border-sky-400/40 bg-sky-500/10'
                      : 'border-white/5 bg-white/[0.02] hover:border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[10px] text-sky-400">
                    <span>{entry.date}</span>
                    <span>{entry.time}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-200">
                    {entry.highlights || entry.thoughts || 'Blank reflection...'}
                  </p>
                </button>
              ))
            )}
          </Card>
        </div>

        {/* Right: Structured Daily Reflection Editor */}
        <Card className="lg:col-span-8 space-y-4">
          {!activeEntry ? (
            <div className="py-20 text-center text-xs text-slate-400">
              <BookOpen className="mx-auto mb-2 h-8 w-8 opacity-40" />
              Select an entry or start a new reflection for today.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={activeEntry.date}
                    onChange={(e) => updateEntry(activeEntry.id, { date: e.target.value })}
                    className="os-input px-2.5 py-1.5 font-mono text-xs"
                  />
                  <input
                    type="time"
                    value={activeEntry.time}
                    onChange={(e) => updateEntry(activeEntry.id, { time: e.target.value })}
                    className="os-input px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => photoRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs hover:bg-white/[0.08]"
                  >
                    <ImagePlus className="h-3.5 w-3.5 text-sky-400" /> Add Photos
                  </button>
                  <input
                    ref={photoRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      updateData((prev) => ({
                        ...prev,
                        journalEntries: prev.journalEntries.filter((e) => e.id !== activeEntry.id),
                      }));
                      setSelectedId('');
                    }}
                    className="rounded-xl p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400"
                    title="Delete entry"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  { key: 'highlights' as const, label: "Today's Highlights", placeholder: 'What stood out today?' },
                  { key: 'learned' as const, label: 'What I Learned', placeholder: 'Insights, skills, or lessons...' },
                  { key: 'achieved' as const, label: 'What I Achieved', placeholder: 'Wins, completed work, progress...' },
                  { key: 'improve' as const, label: 'What I Should Improve', placeholder: 'Honest adjustment for tomorrow...' },
                ].map((field) => (
                  <div key={field.key} className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300">{field.label}</label>
                    <textarea
                      rows={3}
                      value={activeEntry[field.key]}
                      onChange={(e) => updateEntry(activeEntry.id, { [field.key]: e.target.value })}
                      placeholder={field.placeholder}
                      className="os-input w-full p-3 text-xs leading-relaxed"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#E2B76E]">Best Moment</label>
                <input
                  value={activeEntry.bestMoment}
                  onChange={(e) => updateEntry(activeEntry.id, { bestMoment: e.target.value })}
                  placeholder="The single moment worth remembering..."
                  className="os-input w-full px-3.5 py-2.5 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Personal Thoughts</label>
                <textarea
                  rows={5}
                  value={activeEntry.thoughts}
                  onChange={(e) => updateEntry(activeEntry.id, { thoughts: e.target.value })}
                  placeholder="Unfiltered private reflection..."
                  className="os-input w-full p-3.5 text-sm leading-relaxed"
                />
              </div>

              {activeEntry.mediaIds.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {activeEntry.mediaIds.map((mid) => (
                    <div key={mid} className="group relative overflow-hidden rounded-xl border border-white/10">
                      <MediaViewer mediaId={mid} kind="image" className="h-32 w-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          updateEntry(activeEntry.id, {
                            mediaIds: activeEntry.mediaIds.filter((id) => id !== mid),
                          })
                        }
                        className="absolute right-2 top-2 rounded-lg bg-black/70 p-1 text-rose-400 opacity-0 group-hover:opacity-100 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </Card>
      </div>
    </div>
  );
};
