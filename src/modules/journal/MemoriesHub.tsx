import React, { useRef, useState } from 'react';
import { Archive, BookOpen, FileBadge, Plus, Trash2, Upload } from 'lucide-react';
import { useLifeOS } from '../../hooks/useLifeOS';
import { useAuth } from '../../auth/AuthContext';
import { saveMediaFile } from '../../services/mediaService';
import { todayISO, uid } from '../../utils/formatters';
import { Card, MediaViewer } from '../../components/ui/Primitives';
import { JournalModule } from './JournalModule';
import type { VaultMemoryItem } from '../../types/lifeos';

export const MemoriesHub: React.FC = () => {
  const { data, updateData } = useLifeOS();
  const { user } = useAuth();
  const [tab, setTab] = useState<'journal' | 'vault'>('journal');

  // 29. Personal Memory Vault
  const [mvTitle, setMvTitle] = useState('');
  const [mvCat, setMvCat] = useState<VaultMemoryItem['category']>('Photograph');
  const [mvDate, setMvDate] = useState(todayISO());
  const [mvDesc, setMvDesc] = useState('');
  const [mvMediaId, setMvMediaId] = useState<string | undefined>();
  const [filterCat, setFilterCat] = useState<'ALL' | VaultMemoryItem['category']>('ALL');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleUploadVaultFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const id = await saveMediaFile(f, f.name, f.type, user?.id);
    setMvMediaId(id);
    if (!mvTitle.trim()) setMvTitle(f.name.replace(/\.[^.]+$/, ''));
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Turquoise Colour Identity Banner */}
      <div className="os-card border-teal-500/30 bg-gradient-to-r from-teal-500/20 via-cyan-500/10 to-emerald-500/10 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-teal-300">
              MEMORIES &amp; ARCHIVE · TURQUOISE SYSTEM
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Daily Journal &amp; Personal Memory Vault
            </h1>
          </div>

          <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.04] p-1 text-xs">
            <button
              type="button"
              onClick={() => setTab('journal')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-medium ${
                tab === 'journal' ? 'bg-teal-400 text-slate-950 font-semibold' : 'text-slate-300'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" /> Daily Journal
            </button>
            <button
              type="button"
              onClick={() => setTab('vault')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-medium ${
                tab === 'vault' ? 'bg-teal-400 text-slate-950 font-semibold' : 'text-slate-300'
              }`}
            >
              <Archive className="h-3.5 w-3.5" /> 29 Memory Vault
            </button>
          </div>
        </div>
      </div>

      {tab === 'journal' && <JournalModule />}

      {/* 29. PERSONAL MEMORY VAULT */}
      {tab === 'vault' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4 space-y-3 border-teal-500/25">
            <h2 className="font-display text-lg font-semibold text-teal-200">Archive Important Item</h2>
            <input value={mvTitle} onChange={(e) => setMvTitle(e.target.value)} placeholder="Title (e.g., Degree Certificate, Flight Ticket)" className="os-input w-full px-3 py-2 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <select value={mvCat} onChange={(e) => setMvCat(e.target.value as VaultMemoryItem['category'])} className="os-input px-3 py-2 text-xs">
                <option value="Photograph">Photograph</option>
                <option value="Certificate">Certificate</option>
                <option value="Ticket">Ticket</option>
                <option value="Document">Document</option>
                <option value="Achievement">Achievement</option>
                <option value="Special Memory">Special Memory</option>
              </select>
              <input type="date" value={mvDate} onChange={(e) => setMvDate(e.target.value)} className="os-input px-3 py-2 text-xs" />
            </div>
            <textarea rows={3} value={mvDesc} onChange={(e) => setMvDesc(e.target.value)} placeholder="Context & why this memory matters..." className="os-input w-full p-2.5 text-xs" />
            <button type="button" onClick={() => fileRef.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-teal-400/40 py-3 text-xs text-teal-300">
              <Upload className="h-4 w-4" /> {mvMediaId ? 'File Attached ✓' : 'Upload Photo / Scan / Document'}
            </button>
            <input ref={fileRef} type="file" accept="image/*,.pdf" onChange={handleUploadVaultFile} className="hidden" />
            <button
              type="button"
              onClick={() => {
                if (!mvTitle.trim()) return;
                updateData((p) => ({
                  ...p,
                  memoryVault: [{ id: uid('mv'), title: mvTitle.trim(), category: mvCat, date: mvDate, description: mvDesc.trim(), mediaId: mvMediaId }, ...p.memoryVault],
                }));
                setMvTitle(''); setMvDesc(''); setMvMediaId(undefined);
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-400 py-2.5 text-xs font-semibold text-slate-950"
            >
              <Plus className="h-3.5 w-3.5" /> Save to Memory Vault
            </button>
          </Card>

          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap gap-1.5 text-xs">
              {(['ALL', 'Photograph', 'Certificate', 'Ticket', 'Document', 'Achievement', 'Special Memory'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilterCat(cat)}
                  className={`rounded-xl px-3 py-1.5 ${filterCat === cat ? 'bg-teal-400 text-slate-950 font-semibold' : 'bg-white/5 text-slate-300'}`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {data.memoryVault
                .filter((m) => filterCat === 'ALL' || m.category === filterCat)
                .map((m) => (
                  <Card key={m.id} className="border-teal-500/20 space-y-2.5 text-xs">
                    {m.mediaId && <MediaViewer mediaId={m.mediaId} kind="image" className="h-40 w-full rounded-xl object-cover" />}
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="inline-flex items-center gap-1 rounded bg-teal-500/15 px-2 py-0.5 font-mono text-[10px] text-teal-300">
                          <FileBadge className="h-3 w-3" /> {m.category} · {m.date}
                        </span>
                        <h3 className="mt-1 font-display text-base font-bold">{m.title}</h3>
                      </div>
                      <button type="button" onClick={() => updateData((p) => ({ ...p, memoryVault: p.memoryVault.filter((x) => x.id !== m.id) }))} className="text-slate-500 hover:text-rose-400">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-slate-300">{m.description}</p>
                  </Card>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
