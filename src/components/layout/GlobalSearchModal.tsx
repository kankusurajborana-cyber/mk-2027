import React, { useMemo, useState } from 'react';
import {
  Search,
  ArrowRight,
  CheckSquare,
  FileText,
  Globe2,
  CarFront,
  BookOpen,
  Wallet,
  Sparkles,
  Users,
} from 'lucide-react';
import { Modal } from '../ui/Primitives';
import { useLifeOS } from '../../hooks/useLifeOS';
import type { ModuleId } from '../../types/lifeos';
import { formatINR } from '../../utils/formatters';

interface SearchResult {
  id: string;
  title: string;
  subtitle: string;
  module: ModuleId;
  badge: string;
}

export const GlobalSearchModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { data, setActiveModule } = useLifeOS();
  const [query, setQuery] = useState('');

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResult[] = [];

    data.tasks.forEach((t) => {
      if (!q || t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)) {
        list.push({ id: t.id, title: t.title, subtitle: `Due ${t.dueDate} · ${t.category}`, module: 'productivity', badge: 'Task' });
      }
    });
    data.notes.forEach((n) => {
      if (!q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)) {
        list.push({ id: n.id, title: n.title, subtitle: `${n.category} · ${n.stage}`, module: 'ideas', badge: 'Idea' });
      }
    });
    data.travelPlaces.forEach((p) => {
      if (!q || p.name.toLowerCase().includes(q) || p.country.toLowerCase().includes(q) || p.city.toLowerCase().includes(q)) {
        list.push({ id: p.id, title: p.name, subtitle: `${p.city}, ${p.country} · ${p.category}`, module: 'travel', badge: 'Earth' });
      }
    });
    data.dreams.forEach((d) => {
      if (!q || d.title.toLowerCase().includes(q) || d.description.toLowerCase().includes(q)) {
        list.push({ id: d.id, title: d.title, subtitle: `${d.progress}% progress · ${d.category}`, module: 'dream-garage', badge: 'Dream' });
      }
    });
    data.transactions.forEach((tx) => {
      if (!q || tx.title.toLowerCase().includes(q) || tx.category.toLowerCase().includes(q)) {
        list.push({ id: tx.id, title: tx.title, subtitle: `${formatINR(tx.amount)} · ${tx.date}`, module: 'finance', badge: 'Finance' });
      }
    });
    data.lifeTimeline.forEach((ev) => {
      if (!q || ev.title.toLowerCase().includes(q) || ev.description.toLowerCase().includes(q)) {
        list.push({ id: ev.id, title: ev.title, subtitle: `${ev.date} · ${ev.category}`, module: 'personal-dev', badge: 'Timeline' });
      }
    });
    data.contacts.forEach((c) => {
      if (!q || c.name.toLowerCase().includes(q) || c.relation.toLowerCase().includes(q)) {
        list.push({ id: c.id, title: c.name, subtitle: `${c.relation} · Follow-up ${c.followUpDate || 'none'}`, module: 'productivity', badge: 'Contact' });
      }
    });
    data.journalEntries.forEach((j) => {
      if (!q || j.highlights.toLowerCase().includes(q) || j.thoughts.toLowerCase().includes(q)) {
        list.push({ id: j.id, title: `Journal · ${j.date}`, subtitle: j.highlights.slice(0, 72), module: 'memories', badge: 'Journal' });
      }
    });

    return list.slice(0, 16);
  }, [data, query]);

  const iconForBadge = (badge: string) => {
    switch (badge) {
      case 'Task': return <CheckSquare className="h-4 w-4 text-orange-400" />;
      case 'Idea': return <FileText className="h-4 w-4 text-pink-400" />;
      case 'Earth': return <Globe2 className="h-4 w-4 text-cyan-400" />;
      case 'Dream': return <CarFront className="h-4 w-4 text-lime-400" />;
      case 'Finance': return <Wallet className="h-4 w-4 text-emerald-400" />;
      case 'Timeline': return <Sparkles className="h-4 w-4 text-purple-400" />;
      case 'Contact': return <Users className="h-4 w-4 text-amber-400" />;
      default: return <BookOpen className="h-4 w-4 text-teal-400" />;
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="CARPEDIUM Command Search" subtitle="Jump instantly to any record across all modules">
      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tasks, BMW M4, timeline, contacts, INR expenses, notes..."
          className="os-input w-full py-2.5 pl-10 pr-4 text-sm"
        />
      </div>

      <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
        {results.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">No matching records found.</p>
        ) : (
          results.map((r) => (
            <button
              key={`${r.badge}-${r.id}`}
              type="button"
              onClick={() => {
                setActiveModule(r.module);
                onClose();
              }}
              className="flex w-full items-center justify-between rounded-xl border border-transparent px-3 py-2.5 text-left transition hover:border-white/10 hover:bg-white/[0.04]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5">
                  {iconForBadge(r.badge)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{r.title}</p>
                  <p className="truncate text-xs text-slate-400">{r.subtitle}</p>
                </div>
              </div>
              <div className="ml-3 flex shrink-0 items-center gap-2">
                <span className="rounded-md bg-white/5 px-2 py-0.5 text-[10px] font-mono text-slate-400">
                  {r.badge}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
              </div>
            </button>
          ))
        )}
      </div>
    </Modal>
  );
};
