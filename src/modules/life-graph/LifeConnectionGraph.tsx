import React, { useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type Edge,
  type Node,
} from '@xyflow/react';
import { ArrowUpRight, Network } from 'lucide-react';
import { useLifeOS } from '../../hooks/useLifeOS';
import { formatINR } from '../../utils/formatters';
import { Card } from '../../components/ui/Primitives';
import type { ModuleId } from '../../types/lifeos';

interface GraphRecordMeta {
  title: string;
  kind: string;
  subtitle: string;
  module: ModuleId;
  color: string;
}

export const LifeConnectionGraph: React.FC = () => {
  const { data, setActiveModule } = useLifeOS();
  const [selectedMeta, setSelectedMeta] = useState<GraphRecordMeta | null>(null);
  const [focusFilter, setFocusFilter] = useState<'all' | 'bmw' | 'wealth' | 'growth'>('all');

  const { nodes, edges } = useMemo(() => {
    const builtNodes: Node[] = [];
    const builtEdges: Edge[] = [];

    const makeNode = (
      id: string,
      x: number,
      y: number,
      meta: GraphRecordMeta
    ): Node => ({
      id,
      position: { x, y },
      data: {
        label: `${meta.kind.toUpperCase()}\n${meta.title}`,
        meta,
      },
      style: {
        background: '#0F1424',
        color: '#F8FAFC',
        border: `2px solid ${meta.color}`,
        borderRadius: '14px',
        padding: '10px 14px',
        fontSize: '11px',
        fontWeight: 600,
        whiteSpace: 'pre-wrap',
        minWidth: 165,
        boxShadow: `0 8px 24px -10px ${meta.color}66`,
      },
    });

    // Core Life Hub Root
    builtNodes.push(
      makeNode('hub_carpedium', 420, 20, {
        title: 'CARPEDIUM LIFE OS',
        kind: 'Core Vision',
        subtitle: `${data.dreams.length} dreams · ${data.projects.length} projects · ${data.tasks.length} tasks`,
        module: 'dashboard',
        color: '#A855F7',
      })
    );

    // 1. Dreams Row (Lime / Purple)
    const filteredDreams = data.dreams.filter((d) => {
      if (focusFilter === 'bmw') return d.isBmwM4Card || d.id === 'drm_travel';
      if (focusFilter === 'wealth') return d.category === 'Wealth' || d.isBmwM4Card;
      if (focusFilter === 'growth') return d.category === 'Personal Development' || d.category === 'Career';
      return true;
    });

    filteredDreams.forEach((d, i) => {
      const nid = `dream_${d.id}`;
      const col = d.isBmwM4Card ? '#84CC16' : '#A855F7';
      builtNodes.push(
        makeNode(nid, 40 + i * 210, 150, {
          title: d.title,
          kind: d.isBmwM4Card ? 'Dream Garage' : 'Dream',
          subtitle: d.completed
            ? 'Marked Completed!'
            : `${d.progress}% progress · Target ${d.targetDate}`,
          module: 'dream-garage',
          color: col,
        })
      );
      builtEdges.push({
        id: `e_hub_${nid}`,
        source: 'hub_carpedium',
        target: nid,
        animated: true,
        style: { stroke: col, strokeWidth: 2 },
      });

      // BMW M4 chain -> Financial Target -> Milestones -> Completion
      if (d.isBmwM4Card) {
        const msNodeId = `ms_${d.id}`;
        builtNodes.push(
          makeNode(msNodeId, 40 + i * 210, 440, {
            title: `Milestones (${d.milestones.filter((m) => m.done).length}/${d.milestones.length})`,
            kind: 'Dream Milestones',
            subtitle: d.milestones.map((m) => `${m.done ? '✓' : '○'} ${m.title}`).join(' · ') || 'No milestones yet',
            module: 'dream-garage',
            color: '#84CC16',
          })
        );
        builtEdges.push({
          id: `e_${nid}_${msNodeId}`,
          source: nid,
          target: msNodeId,
          animated: true,
          style: { stroke: '#84CC16', strokeWidth: 2 },
        });
      }
    });

    // 2. Financial Goals (Emerald)
    data.financialGoals.forEach((fg, i) => {
      const nid = `fgoal_${fg.id}`;
      builtNodes.push(
        makeNode(nid, 40 + i * 230, 300, {
          title: fg.title,
          kind: 'Financial Goal',
          subtitle: `${formatINR(fg.currentAmount, true)} / ${formatINR(fg.targetAmount, true)}`,
          module: 'finance',
          color: '#10B981',
        })
      );
      if (fg.linkedDreamId && builtNodes.some((n) => n.id === `dream_${fg.linkedDreamId}`)) {
        builtEdges.push({
          id: `e_fg_${nid}`,
          source: `dream_${fg.linkedDreamId}`,
          target: nid,
          animated: true,
          style: { stroke: '#10B981', strokeWidth: 2 },
        });
      }
    });

    // 3. Projects & Tasks (Coral / Orange)
    data.projects.forEach((pr, i) => {
      const nid = `proj_${pr.id}`;
      builtNodes.push(
        makeNode(nid, 760 + i * 220, 300, {
          title: pr.title,
          kind: 'Project',
          subtitle: `${pr.status} · Due ${pr.deadline}`,
          module: 'productivity',
          color: '#FB923C',
        })
      );
      if (pr.linkedDreamId && builtNodes.some((n) => n.id === `dream_${pr.linkedDreamId}`)) {
        builtEdges.push({
          id: `e_pr_${nid}`,
          source: `dream_${pr.linkedDreamId}`,
          target: nid,
          animated: true,
          style: { stroke: '#FB923C', strokeWidth: 2 },
        });
      }

      data.tasks
        .filter((t) => t.projectId === pr.id)
        .slice(0, 2)
        .forEach((t, ti) => {
          const tid = `task_${t.id}`;
          builtNodes.push(
            makeNode(tid, 760 + i * 220 + ti * 185, 450, {
              title: t.title,
              kind: 'Task',
              subtitle: t.completed ? 'Completed ✓' : `Due ${t.dueDate} (${t.priority})`,
              module: 'productivity',
              color: '#FB7185',
            })
          );
          builtEdges.push({
            id: `e_t_${tid}`,
            source: nid,
            target: tid,
            animated: !t.completed,
            style: { stroke: '#FB7185', strokeWidth: 1.8 },
          });
        });
    });

    // 4. Ideas (Pink)
    data.notes.slice(0, 3).forEach((nt, i) => {
      const nid = `note_${nt.id}`;
      builtNodes.push(
        makeNode(nid, 300 + i * 210, 580, {
          title: nt.title,
          kind: `Idea · ${nt.stage}`,
          subtitle: nt.category,
          module: 'ideas',
          color: '#EC4899',
        })
      );
      if (nt.linkedDreamId && builtNodes.some((n) => n.id === `dream_${nt.linkedDreamId}`)) {
        builtEdges.push({
          id: `e_nt_${nid}`,
          source: `dream_${nt.linkedDreamId}`,
          target: nid,
          animated: true,
          style: { stroke: '#EC4899', strokeWidth: 1.6 },
        });
      }
    });

    // 5. Skill Tree Learning Milestones (Indigo)
    data.skillTree.slice(0, 3).forEach((sk, i) => {
      const nid = `skill_${sk.id}`;
      builtNodes.push(
        makeNode(nid, 980 + i * 200, 150, {
          title: sk.name,
          kind: `Skill · ${sk.level}`,
          subtitle: `${sk.progress}% mastery`,
          module: 'learning',
          color: '#6366F1',
        })
      );
      if (sk.linkedDreamId && builtNodes.some((n) => n.id === `dream_${sk.linkedDreamId}`)) {
        builtEdges.push({
          id: `e_sk_${nid}`,
          source: `dream_${sk.linkedDreamId}`,
          target: nid,
          animated: true,
          style: { stroke: '#6366F1', strokeWidth: 1.8 },
        });
      }
    });

    // 6. Travel Memories (Ocean Blue) & Achievements (Gold)
    data.travelPlaces.slice(0, 2).forEach((tp, i) => {
      const nid = `travel_${tp.id}`;
      builtNodes.push(
        makeNode(nid, 40 + i * 210, 580, {
          title: `${tp.city}, ${tp.country}`,
          kind: 'Travel Memory',
          subtitle: tp.name,
          module: 'travel',
          color: '#0EA5E9',
        })
      );
      const travelDream = builtNodes.find((n) => n.id === 'dream_drm_travel');
      if (travelDream) {
        builtEdges.push({
          id: `e_tr_${nid}`,
          source: travelDream.id,
          target: nid,
          animated: true,
          style: { stroke: '#0EA5E9', strokeWidth: 1.8 },
        });
      }
    });

    data.achievements.slice(0, 2).forEach((ach, i) => {
      const nid = `ach_${ach.id}`;
      builtNodes.push(
        makeNode(nid, 1020 + i * 200, 580, {
          title: ach.title,
          kind: ach.unlocked ? 'Achievement Unlocked' : 'Achievement',
          subtitle: ach.description,
          module: 'reports',
          color: '#F59E0B',
        })
      );
      builtEdges.push({
        id: `e_ach_${nid}`,
        source: 'hub_carpedium',
        target: nid,
        style: { stroke: '#F59E0B', strokeDasharray: '4 4', strokeWidth: 1.4 },
      });
    });

    return { nodes: builtNodes, edges: builtEdges };
  }, [data, focusFilter]);

  return (
    <div className="space-y-5">
      <div className="os-card border-violet-500/30 bg-gradient-to-r from-violet-500/20 via-sky-500/15 to-lime-500/15 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-violet-300">
              CARPEDIUM SIGNATURE FEATURE · 30
            </span>
            <h1 className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight">
              <Network className="h-6 w-6 text-violet-300" /> Life Connection Graph
            </h1>
            <p className="text-xs text-slate-300">
              Interactive network connecting your Dreams, BMW M4 Garage, Financial Goals, Projects, Tasks, Ideas, Travel &amp; Skills. Click any node to inspect and jump to it.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 text-xs">
            {[
              { id: 'all' as const, label: 'All Connections' },
              { id: 'bmw' as const, label: 'BMW M4 & Travel' },
              { id: 'wealth' as const, label: 'Wealth & Finance' },
              { id: 'growth' as const, label: 'Skills & Career' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFocusFilter(f.id)}
                className={`rounded-xl px-3 py-1.5 font-medium transition ${
                  focusFilter === f.id
                    ? 'bg-violet-500 text-white shadow'
                    : 'border border-white/10 bg-white/[0.05] text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-9 h-[580px] p-1 overflow-hidden border-violet-500/25">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodeClick={(_evt, node) => {
              const meta = (node.data as { meta?: GraphRecordMeta })?.meta;
              if (meta) setSelectedMeta(meta);
            }}
            fitView
          >
            <Background color="rgba(168,85,247,0.12)" gap={24} />
            <Controls />
            <MiniMap
              nodeColor={(n) => String(n.style?.borderColor || '#A855F7').replace('2px solid ', '')}
              style={{ background: '#0B0E18', border: '1px solid rgba(255,255,255,0.12)' }}
            />
          </ReactFlow>
        </Card>

        <Card className="lg:col-span-3 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <h3 className="font-display text-base font-semibold">Node Inspector</h3>
            {selectedMeta ? (
              <div className="space-y-3 rounded-xl border border-white/15 bg-white/[0.03] p-4 text-xs">
                <span
                  className="inline-block rounded px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-950"
                  style={{ background: selectedMeta.color }}
                >
                  {selectedMeta.kind}
                </span>
                <h4 className="font-display text-base font-bold">{selectedMeta.title}</h4>
                <p className="text-slate-300">{selectedMeta.subtitle}</p>
                <button
                  type="button"
                  onClick={() => setActiveModule(selectedMeta.module)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-violet-500 py-2 font-semibold text-white hover:bg-violet-400"
                >
                  Open Connected Module <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Click any node on the interactive network to inspect its live progress and navigate directly to its module.
              </p>
            )}
          </div>

          <div className="space-y-1.5 border-t border-white/10 pt-3 text-[11px]">
            <p className="font-mono text-[10px] uppercase text-slate-400">Legend</p>
            {[
              { label: 'Dream Garage (BMW M4)', col: '#84CC16' },
              { label: 'Personal Dev & Dreams', col: '#A855F7' },
              { label: 'Financial Goals', col: '#10B981' },
              { label: 'Projects & Tasks', col: '#FB923C' },
              { label: 'Ideas & Notes', col: '#EC4899' },
              { label: 'Learning & Skills', col: '#6366F1' },
              { label: 'Travel Memories', col: '#0EA5E9' },
              { label: 'Achievements', col: '#F59E0B' },
            ].map((l) => (
              <div key={l.label} className="flex items-center gap-2 text-slate-300">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: l.col }} />
                <span>{l.label}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
