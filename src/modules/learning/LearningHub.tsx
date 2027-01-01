import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  GitBranch,
  GraduationCap,
  Layers,
  Mic,
  Pause,
  Play,
  Plus,
  RotateCw,
  Square,
  Trash2,
} from 'lucide-react';
import { useLifeOS } from '../../hooks/useLifeOS';
import { useAuth } from '../../auth/AuthContext';
import { resolveMediaUrl, saveMediaFile } from '../../services/mediaService';
import { triggerDownload } from '../../services/exportService';
import { formatDuration, uid } from '../../utils/formatters';
import { Card, MediaViewer } from '../../components/ui/Primitives';
import type { SkillNodeItem } from '../../types/lifeos';

type LearnTab = 'flashcards' | 'vocabulary' | 'skills' | 'reading' | 'voice-memos';

export const LearningHub: React.FC = () => {
  const { data, updateData } = useLifeOS();
  const { user } = useAuth();
  const [tab, setTab] = useState<LearnTab>('flashcards');

  // 13. Flashcards
  const [fcDeck, setFcDeck] = useState('System Design');
  const [fcQ, setFcQ] = useState('');
  const [fcA, setFcA] = useState('');
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // 14. Vocabulary
  const [vWord, setVWord] = useState('');
  const [vMeaning, setVMeaning] = useState('');
  const [vExample, setVExample] = useState('');
  const [vPron, setVPron] = useState('');

  // 15. Skill Tree
  const [skName, setSkName] = useState('');
  const [skDomain, setSkDomain] = useState('Engineering');
  const [skLevel, setSkLevel] = useState<SkillNodeItem['level']>('Beginner');

  // 16. Reading & Highlights
  const [bkTitle, setBkTitle] = useState('');
  const [bkAuthor, setBkAuthor] = useState('');
  const [bkPages, setBkPages] = useState('260');

  // 17. Voice Memo Library (Record, Pause, Resume, Playback, Rename, Categorize, Delete, Download)
  const [memoTitle, setMemoTitle] = useState('Quick Learning Note');
  const [memoCategory, setMemoCategory] = useState('Study');
  const [recState, setRecState] = useState<'idle' | 'recording' | 'paused'>('idle');
  const [recSec, setRecSec] = useState(0);
  const [recError, setRecError] = useState<string | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const startVoiceMemo = async () => {
    setRecError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setRecError('Audio recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const mediaId = await saveMediaFile(blob, `memo-${Date.now()}.webm`, blob.type, user?.id);
        updateData((prev) => ({
          ...prev,
          voiceMemos: [
            {
              id: uid('vm'),
              title: memoTitle.trim() || `Voice Memo ${prev.voiceMemos.length + 1}`,
              category: memoCategory,
              durationSec: recSec || 1,
              mediaId,
              createdAt: new Date().toISOString(),
            },
            ...prev.voiceMemos,
          ],
        }));
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) window.clearInterval(timerRef.current);
        setRecState('idle');
        setRecSec(0);
      };
      mediaRecRef.current = recorder;
      recorder.start(250);
      setRecSec(0);
      setRecState('recording');
      timerRef.current = window.setInterval(() => setRecSec((s) => s + 1), 1000);
    } catch (err) {
      setRecError(err instanceof Error ? err.message : 'Microphone permission denied.');
    }
  };

  const pauseVoiceMemo = () => {
    if (mediaRecRef.current?.state === 'recording') {
      mediaRecRef.current.pause();
      if (timerRef.current) window.clearInterval(timerRef.current);
      setRecState('paused');
    }
  };

  const resumeVoiceMemo = () => {
    if (mediaRecRef.current?.state === 'paused') {
      mediaRecRef.current.resume();
      timerRef.current = window.setInterval(() => setRecSec((s) => s + 1), 1000);
      setRecState('recording');
    }
  };

  const stopVoiceMemo = () => {
    if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive') {
      mediaRecRef.current.stop();
    }
  };

  const activeCard = data.flashcards[cardIdx % Math.max(1, data.flashcards.length)];

  return (
    <div className="space-y-6">
      {/* Indigo Colour Identity Banner */}
      <div className="os-card border-indigo-500/30 bg-gradient-to-r from-indigo-500/20 via-blue-500/10 to-violet-500/10 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-indigo-300">
              LEARNING ACADEMY · INDIGO SYSTEM
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Flashcards, Vocabulary, Skill Tree, Reading &amp; Voice Memos
            </h1>
          </div>

          <div className="flex flex-wrap gap-1.5 text-xs">
            {[
              { id: 'flashcards' as const, label: '13 Flashcards', icon: <Layers className="h-3.5 w-3.5" /> },
              { id: 'vocabulary' as const, label: '14 Vocabulary', icon: <GraduationCap className="h-3.5 w-3.5" /> },
              { id: 'skills' as const, label: '15 Skill Tree', icon: <GitBranch className="h-3.5 w-3.5" /> },
              { id: 'reading' as const, label: '16 Reading & Quotes', icon: <BookOpen className="h-3.5 w-3.5" /> },
              { id: 'voice-memos' as const, label: '17 Voice Memos', icon: <Mic className="h-3.5 w-3.5" /> },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-medium transition ${
                  tab === item.id
                    ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/25'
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

      {/* 13. SMART FLASHCARDS */}
      {tab === 'flashcards' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7 flex flex-col items-center justify-center space-y-5 p-8 border-indigo-500/25">
            {!activeCard ? (
              <p className="py-12 text-xs text-slate-400">Create a flashcard on the right to start practicing.</p>
            ) : (
              <>
                <span className="rounded-full bg-indigo-500/20 px-3 py-1 font-mono text-[10px] text-indigo-300">
                  DECK: {activeCard.deck} · CARD {(cardIdx % data.flashcards.length) + 1}/{data.flashcards.length}
                </span>
                <div
                  onClick={() => setFlipped((f) => !f)}
                  className="flex min-h-[210px] w-full cursor-pointer flex-col items-center justify-center rounded-2xl border border-indigo-400/30 bg-gradient-to-br from-indigo-500/15 to-blue-500/5 p-8 text-center transition hover:border-indigo-400/60"
                >
                  <p className="font-mono text-[10px] uppercase tracking-widest text-indigo-300 mb-2">
                    {flipped ? 'ANSWER (CLICK TO FLIP)' : 'QUESTION (CLICK TO REVEAL)'}
                  </p>
                  <p className="font-display text-lg font-semibold leading-relaxed">
                    {flipped ? activeCard.answer : activeCard.question}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => setFlipped((f) => !f)} className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-xs">
                    <RotateCw className="h-3.5 w-3.5" /> Flip
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFlipped(false);
                      setCardIdx((i) => i + 1);
                    }}
                    className="rounded-xl bg-indigo-500 px-5 py-2 text-xs font-semibold text-white"
                  >
                    Next Card
                  </button>
                </div>
              </>
            )}
          </Card>

          <Card className="lg:col-span-5 space-y-3">
            <h3 className="font-display text-base font-semibold">Create Smart Flashcard</h3>
            <input value={fcDeck} onChange={(e) => setFcDeck(e.target.value)} placeholder="Deck name..." className="os-input w-full px-3 py-2 text-xs" />
            <textarea rows={2} value={fcQ} onChange={(e) => setFcQ(e.target.value)} placeholder="Question..." className="os-input w-full p-2.5 text-xs" />
            <textarea rows={3} value={fcA} onChange={(e) => setFcA(e.target.value)} placeholder="Answer..." className="os-input w-full p-2.5 text-xs" />
            <button
              type="button"
              onClick={() => {
                if (!fcQ.trim() || !fcA.trim()) return;
                updateData((p) => ({
                  ...p,
                  flashcards: [{ id: uid('fc'), deck: fcDeck.trim() || 'General', question: fcQ.trim(), answer: fcA.trim(), confidence: 3 }, ...p.flashcards],
                }));
                setFcQ(''); setFcA('');
              }}
              className="w-full rounded-xl bg-indigo-500 py-2 text-xs font-semibold text-white"
            >
              Add Flashcard
            </button>
          </Card>
        </div>
      )}

      {/* 14. VOCABULARY BUILDER */}
      {tab === 'vocabulary' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4 space-y-3">
            <h3 className="font-display text-base font-semibold text-indigo-200">Add English Word</h3>
            <input value={vWord} onChange={(e) => setVWord(e.target.value)} placeholder="Word..." className="os-input w-full px-3 py-2 text-xs" />
            <input value={vPron} onChange={(e) => setVPron(e.target.value)} placeholder="Pronunciation note (e.g., uh-TIK-yoo-lit)" className="os-input w-full px-3 py-2 text-xs" />
            <textarea rows={2} value={vMeaning} onChange={(e) => setVMeaning(e.target.value)} placeholder="Meaning..." className="os-input w-full p-2.5 text-xs" />
            <input value={vExample} onChange={(e) => setVExample(e.target.value)} placeholder="Example sentence..." className="os-input w-full px-3 py-2 text-xs" />
            <button
              type="button"
              onClick={() => {
                if (!vWord.trim() || !vMeaning.trim()) return;
                updateData((p) => ({
                  ...p,
                  vocabulary: [{ id: uid('voc'), word: vWord.trim(), meaning: vMeaning.trim(), example: vExample.trim(), pronunciation: vPron.trim() || undefined, mastered: false, createdAt: new Date().toISOString() }, ...p.vocabulary],
                }));
                setVWord(''); setVMeaning(''); setVExample(''); setVPron('');
              }}
              className="w-full rounded-xl bg-indigo-500 py-2 text-xs font-semibold text-white"
            >
              Save Word
            </button>
          </Card>

          <Card className="lg:col-span-8 space-y-2.5 max-h-[520px] overflow-y-auto">
            {data.vocabulary.map((v) => (
              <div key={v.id} className="flex items-start justify-between rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-indigo-200">{v.word}</span>
                    {v.pronunciation && <span className="font-mono text-[11px] text-slate-400">/{v.pronunciation}/</span>}
                    <button
                      type="button"
                      onClick={() => updateData((p) => ({ ...p, vocabulary: p.vocabulary.map((x) => x.id === v.id ? { ...x, mastered: !x.mastered } : x) }))}
                      className={`rounded px-2 py-0.5 text-[10px] ${v.mastered ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-400'}`}
                    >
                      {v.mastered ? 'Mastered' : 'Learning'}
                    </button>
                  </div>
                  <p className="text-slate-200">{v.meaning}</p>
                  {v.example && <p className="italic text-slate-400">&ldquo;{v.example}&rdquo;</p>}
                </div>
                <button type="button" onClick={() => updateData((p) => ({ ...p, vocabulary: p.vocabulary.filter((x) => x.id !== v.id) }))} className="text-slate-500 hover:text-rose-400">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* 15. VISUAL SKILL TREE */}
      {tab === 'skills' && (
        <div className="space-y-4">
          <Card className="flex flex-wrap gap-2">
            <input value={skName} onChange={(e) => setSkName(e.target.value)} placeholder="Skill name..." className="os-input flex-1 min-w-[180px] px-3 py-2 text-xs" />
            <input value={skDomain} onChange={(e) => setSkDomain(e.target.value)} placeholder="Domain (e.g., Engineering)" className="os-input w-40 px-3 py-2 text-xs" />
            <select value={skLevel} onChange={(e) => setSkLevel(e.target.value as SkillNodeItem['level'])} className="os-input px-3 py-2 text-xs">
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
              <option value="Completed">Completed</option>
            </select>
            <button
              type="button"
              onClick={() => {
                if (!skName.trim()) return;
                updateData((p) => ({
                  ...p,
                  skillTree: [{ id: uid('sk'), name: skName.trim(), domain: skDomain, level: skLevel, progress: skLevel === 'Completed' ? 100 : 25, milestones: [] }, ...p.skillTree],
                }));
                setSkName('');
              }}
              className="rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white"
            >
              + Add Skill
            </button>
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {(['Beginner', 'Intermediate', 'Advanced', 'Completed'] as const).map((tier) => (
              <Card key={tier} className="space-y-3 border-indigo-500/20">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="font-mono text-xs font-bold text-indigo-300">{tier.toUpperCase()}</span>
                  <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">
                    {data.skillTree.filter((s) => s.level === tier).length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {data.skillTree
                    .filter((s) => s.level === tier)
                    .map((sk) => (
                      <div key={sk.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs space-y-2">
                        <div className="flex justify-between">
                          <p className="font-semibold">{sk.name}</p>
                          <button type="button" onClick={() => updateData((p) => ({ ...p, skillTree: p.skillTree.filter((x) => x.id !== sk.id) }))} className="text-slate-500 hover:text-rose-400">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                        <p className="text-[10px] text-indigo-300">{sk.domain} · {sk.progress}%</p>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={sk.progress}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            const nextLvl: SkillNodeItem['level'] = val >= 100 ? 'Completed' : val >= 70 ? 'Advanced' : val >= 35 ? 'Intermediate' : 'Beginner';
                            updateData((p) => ({ ...p, skillTree: p.skillTree.map((x) => x.id === sk.id ? { ...x, progress: val, level: nextLvl } : x) }));
                          }}
                          className="w-full accent-indigo-400"
                        />
                        {sk.milestones.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => updateData((p) => ({
                              ...p,
                              skillTree: p.skillTree.map((x) => x.id === sk.id ? { ...x, milestones: x.milestones.map((ms) => ms.id === m.id ? { ...ms, done: !ms.done } : ms) } : x),
                            }))}
                            className="flex items-center gap-1.5 text-[11px]"
                          >
                            <CheckCircle2 className={`h-3 w-3 ${m.done ? 'text-emerald-400' : 'text-slate-500'}`} />
                            <span className={m.done ? 'line-through text-slate-500' : ''}>{m.title}</span>
                          </button>
                        ))}
                      </div>
                    ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* 16. READING & HIGHLIGHTS */}
      {tab === 'reading' && (
        <div className="space-y-4">
          <Card className="flex flex-wrap gap-2">
            <input value={bkTitle} onChange={(e) => setBkTitle(e.target.value)} placeholder="Book title..." className="os-input flex-1 min-w-[180px] px-3 py-2 text-xs" />
            <input value={bkAuthor} onChange={(e) => setBkAuthor(e.target.value)} placeholder="Author" className="os-input w-40 px-3 py-2 text-xs" />
            <input type="number" value={bkPages} onChange={(e) => setBkPages(e.target.value)} placeholder="Pages" className="os-input w-24 px-3 py-2 font-mono text-xs" />
            <button
              type="button"
              onClick={() => {
                if (!bkTitle.trim()) return;
                updateData((p) => ({
                  ...p,
                  books: [{ id: uid('bk'), title: bkTitle.trim(), author: bkAuthor.trim() || 'Author', totalPages: Number(bkPages) || 250, currentPage: 0, status: 'Reading', keyTakeaways: '', favoriteQuote: '' }, ...p.books],
                }));
                setBkTitle(''); setBkAuthor('');
              }}
              className="rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white"
            >
              <Plus className="inline h-3.5 w-3.5" /> Add Book
            </button>
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {data.books.map((bk) => {
              const pct = bk.totalPages > 0 ? Math.min(100, Math.round((bk.currentPage / bk.totalPages) * 100)) : 0;
              return (
                <Card key={bk.id} className="space-y-3 border-indigo-500/20 text-xs">
                  <div className="flex justify-between">
                    <div>
                      <h3 className="font-display text-base font-bold">{bk.title}</h3>
                      <p className="text-slate-400">{bk.author} · {bk.currentPage}/{bk.totalPages} pages ({pct}%)</p>
                    </div>
                    <button type="button" onClick={() => updateData((p) => ({ ...p, books: p.books.filter((x) => x.id !== bk.id) }))} className="text-slate-500 hover:text-rose-400">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={bk.totalPages}
                    value={bk.currentPage}
                    onChange={(e) => {
                      const pg = Number(e.target.value);
                      updateData((p) => ({ ...p, books: p.books.map((x) => x.id === bk.id ? { ...x, currentPage: pg, status: pg >= x.totalPages ? 'Completed' : 'Reading' } : x) }));
                    }}
                    className="w-full accent-indigo-400"
                  />
                  <input
                    value={bk.favoriteQuote || ''}
                    onChange={(e) => updateData((p) => ({ ...p, books: p.books.map((x) => x.id === bk.id ? { ...x, favoriteQuote: e.target.value } : x) }))}
                    placeholder="Highlight / Favorite quotation from this book..."
                    className="os-input w-full px-3 py-2 text-xs italic"
                  />
                  <textarea
                    rows={2}
                    value={bk.keyTakeaways}
                    onChange={(e) => updateData((p) => ({ ...p, books: p.books.map((x) => x.id === bk.id ? { ...x, keyTakeaways: e.target.value } : x) }))}
                    placeholder="Key lessons learned..."
                    className="os-input w-full p-2.5 text-xs"
                  />
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* 17. VOICE MEMO LIBRARY */}
      {tab === 'voice-memos' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5 space-y-4 border-indigo-500/25">
            <h2 className="font-display text-lg font-semibold text-indigo-200">Voice Memo Studio</h2>
            <input value={memoTitle} onChange={(e) => setMemoTitle(e.target.value)} placeholder="Memo title..." className="os-input w-full px-3 py-2 text-xs" />
            <select value={memoCategory} onChange={(e) => setMemoCategory(e.target.value)} className="os-input w-full px-3 py-2 text-xs">
              <option value="Study">Study</option>
              <option value="Idea">Idea</option>
              <option value="Reflection">Reflection</option>
              <option value="Speech">Speech</option>
            </select>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-400/25 bg-indigo-500/10 p-4">
              <span className="font-mono text-2xl font-bold tabular-nums">{formatDuration(recSec)}</span>
              <div className="flex flex-wrap gap-2">
                {recState === 'idle' && (
                  <button type="button" onClick={startVoiceMemo} className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white">
                    <Mic className="h-3.5 w-3.5" /> Record
                  </button>
                )}
                {recState === 'recording' && (
                  <>
                    <button type="button" onClick={pauseVoiceMemo} className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-950">
                      <Pause className="h-3.5 w-3.5" /> Pause
                    </button>
                    <button type="button" onClick={stopVoiceMemo} className="inline-flex items-center gap-1 rounded-xl bg-rose-500 px-3 py-2 text-xs font-semibold text-white">
                      <Square className="h-3.5 w-3.5" /> Save
                    </button>
                  </>
                )}
                {recState === 'paused' && (
                  <>
                    <button type="button" onClick={resumeVoiceMemo} className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950">
                      <Play className="h-3.5 w-3.5" /> Resume
                    </button>
                    <button type="button" onClick={stopVoiceMemo} className="inline-flex items-center gap-1 rounded-xl bg-rose-500 px-3 py-2 text-xs font-semibold text-white">
                      <Square className="h-3.5 w-3.5" /> Save
                    </button>
                  </>
                )}
              </div>
            </div>
            {recError && <p className="text-xs text-amber-400">{recError}</p>}
          </Card>

          <Card className="lg:col-span-7 space-y-3 max-h-[520px] overflow-y-auto">
            <h3 className="font-display text-base font-semibold">Saved Voice Memos ({data.voiceMemos.length})</h3>
            {data.voiceMemos.length === 0 ? (
              <p className="py-12 text-center text-xs text-slate-400">Record a voice memo to play, rename, categorize, or download it.</p>
            ) : (
              data.voiceMemos.map((vm) => (
                <div key={vm.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      value={vm.title}
                      onChange={(e) => updateData((p) => ({ ...p, voiceMemos: p.voiceMemos.map((x) => x.id === vm.id ? { ...x, title: e.target.value } : x) }))}
                      className="os-input px-2.5 py-1 text-xs font-semibold flex-1"
                    />
                    <select
                      value={vm.category}
                      onChange={(e) => updateData((p) => ({ ...p, voiceMemos: p.voiceMemos.map((x) => x.id === vm.id ? { ...x, category: e.target.value } : x) }))}
                      className="os-input px-2 py-1 text-[11px]"
                    >
                      <option value="Study">Study</option>
                      <option value="Idea">Idea</option>
                      <option value="Reflection">Reflection</option>
                      <option value="Speech">Speech</option>
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        const url = await resolveMediaUrl(vm.mediaId);
                        if (url) {
                          const blob = await fetch(url).then((r) => r.blob());
                          triggerDownload(blob, `${vm.title.replace(/[^a-z0-9]/gi, '_')}.webm`);
                        }
                      }}
                      className="rounded-lg bg-white/10 p-1.5 text-indigo-300 hover:bg-white/20"
                      title="Download Audio"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => updateData((p) => ({ ...p, voiceMemos: p.voiceMemos.filter((x) => x.id !== vm.id) }))} className="p-1.5 text-slate-500 hover:text-rose-400">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <MediaViewer mediaId={vm.mediaId} kind="audio" />
                </div>
              ))
            )}
          </Card>
        </div>
      )}
    </div>
  );
};
