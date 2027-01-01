import React, { useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { useLifeOS } from '../../hooks/useLifeOS';
import { todayISO } from '../../utils/formatters';
import { Card } from '../../components/ui/Primitives';

export const CalendarModule: React.FC = () => {
  const { data } = useLifeOS();
  const today = todayISO();
  const [month, setMonth] = useState(today.slice(0, 7));

  const grid = useMemo(() => {
    const [yr, mo] = month.split('-').map(Number);
    const totalDays = new Date(yr, mo, 0).getDate();
    return Array.from({ length: totalDays }, (_, idx) => {
      const dateStr = `${month}-${String(idx + 1).padStart(2, '0')}`;
      return {
        date: dateStr,
        day: idx + 1,
        tasks: data.tasks.filter((t) => t.dueDate === dateStr),
        blocks: data.timeBlocks.filter((b) => b.date === dateStr),
        bills: data.bills.filter((b) => b.dueDate === dateStr),
        journals: data.journalEntries.filter((j) => j.date === dateStr),
        travels: data.travelPlaces.filter((p) => p.visitDate === dateStr),
      };
    });
  }, [month, data]);

  return (
    <div className="space-y-6">
      <div className="os-card border-blue-500/30 bg-gradient-to-r from-blue-500/20 via-indigo-500/10 to-sky-500/10 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-blue-300">
              LIFE CALENDAR · BLUE SYSTEM
            </span>
            <h1 className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight">
              <CalendarDays className="h-6 w-6 text-blue-400" /> Unified Schedule &amp; Events
            </h1>
          </div>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="os-input px-3 py-2 font-mono text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-7">
        {grid.map((cell) => (
          <Card
            key={cell.date}
            className={`min-h-[110px] p-3 text-[11px] ${
              cell.date === today ? 'border-blue-400 bg-blue-500/10' : 'border-blue-500/15'
            }`}
          >
            <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-slate-400">
              <span>{cell.day}</span>
              {cell.date === today && <span className="rounded bg-blue-500 px-1.5 py-0.5 text-[9px] font-bold text-white">TODAY</span>}
            </div>
            <div className="space-y-1">
              {cell.blocks.map((b) => (
                <p key={b.id} className="truncate rounded bg-orange-500/20 px-1.5 py-0.5 text-[10px] text-orange-200">
                  {b.startTime} {b.title}
                </p>
              ))}
              {cell.tasks.map((t) => (
                <p key={t.id} className="truncate rounded bg-blue-500/20 px-1.5 py-0.5 text-[10px] text-blue-200">
                  • {t.title}
                </p>
              ))}
              {cell.bills.map((b) => (
                <p key={b.id} className="truncate rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-200">
                  ₹ {b.title}
                </p>
              ))}
              {cell.travels.map((p) => (
                <p key={p.id} className="truncate rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] text-cyan-200">
                  {p.city}
                </p>
              ))}
              {cell.journals.map((j) => (
                <p key={j.id} className="truncate rounded bg-teal-500/20 px-1.5 py-0.5 text-[10px] text-teal-200">
                  Journal
                </p>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
