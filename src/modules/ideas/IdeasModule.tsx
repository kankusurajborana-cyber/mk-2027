import React, { useMemo, useRef, useState } from 'react';
import {
  Archive,
  CheckSquare,
  Heading2,
  ImagePlus,
  LayoutGrid,
  List,
  Plus,
  Search,
  Star,
  Tag,
  Target,
  Trash2,
} from 'lucide-react';
import { useLifeOS } from '../../hooks/useLifeOS';
import { useAuth } from '../../auth/AuthContext';
import { saveMediaFile } from '../../services/mediaService';
import { todayISO, uid } from '../../utils/formatters';
import { Card, MediaViewer } from '../../components/ui/Primitives';
import type { IdeaStage, NoteCategory, NoteItem } from '../../types/lifeos';

const STAGES: IdeaStage[] = ['RAW IDEA', 'EXPLORING', 'PLANNING', 'WORKING', 'COMPLETED'];
const CATEGORIES: NoteCategory[] = [
  'Quick Note',
  'Content Creation',
  'Instagram',
  'YouTube',
  'Business',
  'Future Project',
];

export const IdeasModule: React.FC = () => {
  const { data, updateData, setActiveModule } = useLifeOS();
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState<'editor' | 'pipeline'>('editor');
  const [selectedId, setSelectedId] = useState<string>(data.notes[0]?.id || '');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | NoteCategory>('ALL');
  const [showArchived, setShowArchived] = useState(false);
  const [showFavouritesOnly, setShowFavouritesOnly] = useState(false);
  const [newTagInput, setNewTagInput] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const editorRef = useRef<HTMLTextAreaElement | null>(null);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.notes.filter((n) => {
      if (n.archived !== showArchived) return false;
      if (showFavouritesOnly && !n.favourite) return false;
      if (categoryFilter !== 'ALL' && n.category !== categoryFilter) return false;
      if (
        q &&
        !n.title.toLowerCase().includes(q) &&
        !n.content.toLowerCase().includes(q) &&
        !n.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [data.notes, search, categoryFilter, showArchived, showFavouritesOnly]);

  const activeNote =
    data.notes.find((n) => n.id === selectedId) || filteredNotes[0] || null;

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const createNote = (stage: IdeaStage = 'RAW IDEA') => {
    const now = new Date().toISOString();
    const fresh: NoteItem = {
      id: uid('nt'),
      title: 'Untitled Idea',
      content: '',
      category: categoryFilter === 'ALL' ? 'Quick Note' : categoryFilter,
      tags: [],
      stage,
      favourite: false,
      archived: false,
      mediaIds: [],
      createdAt: now,
      updatedAt: now,
    };
    updateData((prev) => ({ ...prev, notes: [fresh, ...prev.notes] }));
    setSelectedId(fresh.id);
    setViewMode('editor');
  };

  const updateNote = (id: string, patch: Partial<NoteItem>) => {
    updateData((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n
      ),
    }));
  };

  const deleteNote = (id: string) => {
    updateData((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
    if (selectedId === id) setSelectedId('');
  };

  const insertFormat = (prefix: string, suffix = '') => {
    if (!activeNote || !editorRef.current) return;
    const el = editorRef.current;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = activeNote.content.slice(start, end) || 'text';
    const next =
      activeNote.content.slice(0, start) +
      prefix +
      selected +
      suffix +
      activeNote.content.slice(end);
    updateNote(activeNote.id, { content: next });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!activeNote || !e.target.files?.[0]) return;
    const file = e.target.files[0];
    const mediaId = await saveMediaFile(file, file.name, file.type, user?.id);
    updateNote(activeNote.id, { mediaIds: [...activeNote.mediaIds, mediaId] });
    e.target.value = '';
  };

  const convertToTask = (note: NoteItem) => {
    const now = new Date().toISOString();
    const taskId = uid('tsk');
    updateData((prev) => ({
      ...prev,
      tasks: [
        {
          id: taskId,
          title: note.title,
          description: note.content.slice(0, 240),
          priority: 'high',
          dueDate: todayISO(),
          recurrence: 'none',
          category: note.category,
          subtasks: [],
          completed: false,
          createdAt: now,
          updatedAt: now,
        },
        ...prev.tasks,
      ],
      notes: prev.notes.map((n) =>
        n.id === note.id ? { ...n, convertedTaskId: taskId, stage: 'WORKING' } : n
      ),
    }));
    notify('Converted idea into an active Task.');
  };

  const convertToDream = (note: NoteItem) => {
    const now = new Date().toISOString();
    updateData((prev) => ({
      ...prev,
      dreams: [
        {
          id: uid('drm'),
          title: note.title,
          description: note.content || 'Converted from Ideas & Notes.',
          category: note.category,
          currency: prev.profile.currency || 'INR',
          targetDate: '2028-12-31',
          progress: 10,
          milestones: [],
          actionSteps: [],
          completed: false,
          createdAt: now,
          updatedAt: now,
        },
        ...prev.dreams,
      ],
    }));
    notify('Promoted idea to Dreams & Goals.');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Ideas &amp; Notes Vault</h1>
          <p className="text-xs text-slate-400">
            Every keystroke autosaves. Move concepts from Raw Idea to Completed execution.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('editor')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
                viewMode === 'editor' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-400'
              }`}
            >
              <List className="h-3.5 w-3.5" /> Notes Editor
            </button>
            <button
              type="button"
              onClick={() => setViewMode('pipeline')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
                viewMode === 'pipeline' ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-400'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Idea Pipeline
            </button>
          </div>
          <button
            type="button"
            onClick={() => createNote('RAW IDEA')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
          >
            <Plus className="h-4 w-4" /> New Idea
          </button>
        </div>
      </div>

      {toastMsg && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-4 py-2 text-xs text-emerald-200">
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setActiveModule('productivity')} className="underline">
            View Tasks
          </button>
        </div>
      )}

      {/* Search & Filter Strip */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes, tags, or content..."
            className="os-input w-full py-2 pl-9 pr-3 text-xs"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | NoteCategory)}
          className="os-input px-3 py-2 text-xs"
        >
          <option value="ALL">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setShowFavouritesOnly((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs ${
            showFavouritesOnly
              ? 'border-[#E2B76E]/50 bg-[#E2B76E]/15 text-[#E2B76E]'
              : 'border-white/10 text-slate-400'
          }`}
        >
          <Star className="h-3.5 w-3.5" /> Favourites
        </button>
        <button
          type="button"
          onClick={() => setShowArchived((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs ${
            showArchived ? 'border-sky-400/50 bg-sky-500/15 text-sky-300' : 'border-white/10 text-slate-400'
          }`}
        >
          <Archive className="h-3.5 w-3.5" /> {showArchived ? 'Viewing Archive' : 'Archive'}
        </button>
      </div>

      {viewMode === 'pipeline' ? (
        /* ======================== IDEA PIPELINE BOARD ======================== */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-5">
          {STAGES.map((stage) => {
            const items = filteredNotes.filter((n) => n.stage === stage);
            return (
              <div key={stage} className="os-card flex flex-col p-3.5 space-y-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="font-mono text-[11px] font-semibold tracking-wider text-sky-400">
                    {stage}
                  </span>
                  <span className="rounded-md bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                    {items.length}
                  </span>
                </div>
                <div className="space-y-2.5 flex-1">
                  {items.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        setSelectedId(n.id);
                        setViewMode('editor');
                      }}
                      className="cursor-pointer rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs hover:border-sky-400/35 transition space-y-2"
                    >
                      <p className="font-semibold line-clamp-2">{n.title || 'Untitled'}</p>
                      <p className="line-clamp-2 text-[11px] text-slate-400">{n.content}</p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-400">
                          {n.category}
                        </span>
                        <select
                          value={n.stage}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => updateNote(n.id, { stage: e.target.value as IdeaStage })}
                          className="os-input px-1.5 py-0.5 text-[10px]"
                        >
                          {STAGES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => createNote(stage)}
                  className="rounded-xl border border-dashed border-white/15 py-1.5 text-[11px] text-slate-400 hover:text-white"
                >
                  + Add to {stage}
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        /* ======================== SPLIT EDITOR VIEW ======================== */
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-4 space-y-2 max-h-[680px] overflow-y-auto">
            {filteredNotes.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">No notes match your filter.</p>
            ) : (
              filteredNotes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedId(n.id)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    activeNote?.id === n.id
                      ? 'border-sky-400/40 bg-sky-500/10'
                      : 'border-white/5 bg-white/[0.02] hover:border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-semibold">{n.title || 'Untitled Idea'}</p>
                    {n.favourite && <Star className="h-3.5 w-3.5 shrink-0 fill-[#E2B76E] text-[#E2B76E]" />}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-400">{n.content || 'Empty note...'}</p>
                  <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-slate-500">
                    <span>{n.category}</span>
                    <span className="text-sky-400/90">{n.stage}</span>
                  </div>
                </button>
              ))
            )}
          </Card>

          <Card className="lg:col-span-8 space-y-4">
            {!activeNote ? (
              <div className="py-20 text-center text-xs text-slate-400">
                Select an idea or click &ldquo;New Idea&rdquo; to start writing.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={activeNote.category}
                      onChange={(e) => updateNote(activeNote.id, { category: e.target.value as NoteCategory })}
                      className="os-input px-2.5 py-1.5 text-xs"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <select
                      value={activeNote.stage}
                      onChange={(e) => updateNote(activeNote.id, { stage: e.target.value as IdeaStage })}
                      className="os-input px-2.5 py-1.5 font-mono text-xs text-sky-300"
                    >
                      {STAGES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateNote(activeNote.id, { favourite: !activeNote.favourite })}
                      className={`rounded-lg p-1.5 transition ${
                        activeNote.favourite ? 'text-[#E2B76E] bg-[#E2B76E]/10' : 'text-slate-400 hover:bg-white/5'
                      }`}
                      title="Toggle favourite"
                    >
                      <Star className={`h-4 w-4 ${activeNote.favourite ? 'fill-[#E2B76E]' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateNote(activeNote.id, { archived: !activeNote.archived })}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
                      title={activeNote.archived ? 'Unarchive' : 'Archive'}
                    >
                      <Archive className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => convertToTask(activeNote)}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-400/25 bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-sky-300 hover:bg-sky-500/20"
                    >
                      <CheckSquare className="h-3.5 w-3.5" /> To Task
                    </button>
                    <button
                      type="button"
                      onClick={() => convertToDream(activeNote)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E2B76E]/25 bg-[#E2B76E]/10 px-2.5 py-1 text-[11px] font-medium text-[#E2B76E] hover:bg-[#E2B76E]/20"
                    >
                      <Target className="h-3.5 w-3.5" /> To Project/Goal
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteNote(activeNote.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400"
                      title="Delete note"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <input
                  value={activeNote.title}
                  onChange={(e) => updateNote(activeNote.id, { title: e.target.value })}
                  placeholder="Title..."
                  className="w-full bg-transparent font-display text-xl font-bold outline-none placeholder:text-slate-600"
                />

                {/* Rich Formatting Toolbar */}
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.02] p-1.5 text-xs">
                  <button type="button" onClick={() => insertFormat('**', '**')} className="rounded-lg px-2.5 py-1 font-bold hover:bg-white/10">
                    B
                  </button>
                  <button type="button" onClick={() => insertFormat('_', '_')} className="rounded-lg px-2.5 py-1 italic hover:bg-white/10">
                    I
                  </button>
                  <button type="button" onClick={() => insertFormat('\n## ')} className="rounded-lg px-2 py-1 hover:bg-white/10">
                    <Heading2 className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => insertFormat('\n- ')} className="rounded-lg px-2.5 py-1 hover:bg-white/10">
                    • List
                  </button>
                  <button type="button" onClick={() => insertFormat('\n[ ] ')} className="rounded-lg px-2.5 py-1 hover:bg-white/10">
                    ☑ Check
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="ml-auto inline-flex items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1 text-[11px] hover:bg-white/10"
                  >
                    <ImagePlus className="h-3.5 w-3.5 text-sky-400" /> Attach Image
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </div>

                <textarea
                  ref={editorRef}
                  rows={12}
                  value={activeNote.content}
                  onChange={(e) => updateNote(activeNote.id, { content: e.target.value })}
                  placeholder="Write freely... Every edit is automatically saved."
                  className="os-input w-full p-4 text-sm leading-relaxed"
                />

                {/* Tags */}
                <div className="flex flex-wrap items-center gap-2">
                  <Tag className="h-3.5 w-3.5 text-slate-400" />
                  {activeNote.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px]"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() =>
                          updateNote(activeNote.id, {
                            tags: activeNote.tags.filter((t) => t !== tag),
                          })
                        }
                        className="text-slate-400 hover:text-rose-400"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  <input
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newTagInput.trim()) {
                        e.preventDefault();
                        const clean = newTagInput.trim().replace(/^#/, '');
                        if (!activeNote.tags.includes(clean)) {
                          updateNote(activeNote.id, { tags: [...activeNote.tags, clean] });
                        }
                        setNewTagInput('');
                      }
                    }}
                    placeholder="+ Add tag (Enter)"
                    className="os-input px-2.5 py-1 text-[11px]"
                  />
                </div>

                {/* Image Attachments */}
                {activeNote.mediaIds.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {activeNote.mediaIds.map((mid) => (
                      <div key={mid} className="group relative overflow-hidden rounded-xl border border-white/10">
                        <MediaViewer mediaId={mid} kind="image" className="h-32 w-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            updateNote(activeNote.id, {
                              mediaIds: activeNote.mediaIds.filter((id) => id !== mid),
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
      )}
    </div>
  );
};
