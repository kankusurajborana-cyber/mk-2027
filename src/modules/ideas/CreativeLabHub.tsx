import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
} from '@xyflow/react';
import {
  Brush,
  Download,
  Eraser,
  Lightbulb,
  Network,
  Pencil,
  Plus,
  Quote,
  Redo2,
  Star,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useLifeOS } from '../../hooks/useLifeOS';
import { triggerDownload } from '../../services/exportService';
import { uid } from '../../utils/formatters';
import { Card } from '../../components/ui/Primitives';
import { IdeasModule } from './IdeasModule';

type CreativeTab = 'notes' | 'mindmap' | 'sketchpad' | 'quotes';

export const CreativeLabHub: React.FC = () => {
  const { data, updateData } = useLifeOS();
  const [tab, setTab] = useState<CreativeTab>('notes');

  // === 26. MIND MAP CREATOR ===
  const activeMap = data.mindMaps[0] || {
    id: 'mm_default',
    title: 'CARPEDIUM Mind Map',
    nodes: [{ id: 'mn_root', label: 'Central Idea', notes: '', color: '#EC4899', x: 240, y: 80 }],
    edges: [],
    updatedAt: new Date().toISOString(),
  };

  const initialNodes: Node[] = activeMap.nodes.map((n) => ({
    id: n.id,
    position: { x: n.x, y: n.y },
    data: { label: `${n.label}${n.notes ? `\n${n.notes}` : ''}` },
    style: {
      background: '#131829',
      color: '#F8FAFC',
      border: `2px solid ${n.color}`,
      borderRadius: '14px',
      padding: '10px 14px',
      fontSize: '12px',
      fontWeight: 600,
      whiteSpace: 'pre-wrap',
    },
  }));

  const initialEdges: Edge[] = activeMap.edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    animated: true,
    style: { stroke: '#EC4899', strokeWidth: 2 },
  }));

  const [rfNodes, setRfNodes, onNodesChange] = useNodesState(initialNodes);
  const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [mmLabel, setMmLabel] = useState('');
  const [mmNotes, setMmNotes] = useState('');
  const [mmColor, setMmColor] = useState('#EC4899');

  const syncMindMapToStore = useCallback(
    (nextNodes: Node[], nextEdges: Edge[]) => {
      updateData((prev) => ({
        ...prev,
        mindMaps: [
          {
            ...activeMap,
            updatedAt: new Date().toISOString(),
            nodes: nextNodes.map((n) => ({
              id: n.id,
              label: String(n.data.label || '').split('\n')[0],
              notes: String(n.data.label || '').split('\n').slice(1).join('\n'),
              color: String(n.style?.borderColor || '#EC4899').replace('2px solid ', ''),
              x: Math.round(n.position.x),
              y: Math.round(n.position.y),
            })),
            edges: nextEdges.map((e) => ({ id: e.id, source: e.source, target: e.target })),
          },
          ...prev.mindMaps.filter((m) => m.id !== activeMap.id),
        ],
      }));
    },
    [activeMap, updateData]
  );

  const onConnect = useCallback(
    (params: Connection) => {
      setRfEdges((eds) => {
        const next = addEdge({ ...params, animated: true, style: { stroke: '#EC4899', strokeWidth: 2 } }, eds);
        syncMindMapToStore(rfNodes, next);
        return next;
      });
    },
    [rfNodes, setRfEdges, syncMindMapToStore]
  );

  const addMindMapNode = () => {
    if (!mmLabel.trim()) return;
    const node: Node = {
      id: uid('mn'),
      position: { x: 120 + (rfNodes.length % 4) * 140, y: 120 + Math.floor(rfNodes.length / 4) * 110 },
      data: { label: mmNotes.trim() ? `${mmLabel.trim()}\n${mmNotes.trim()}` : mmLabel.trim() },
      style: {
        background: '#131829',
        color: '#F8FAFC',
        border: `2px solid ${mmColor}`,
        borderRadius: '14px',
        padding: '10px 14px',
        fontSize: '12px',
        fontWeight: 600,
        whiteSpace: 'pre-wrap',
      },
    };
    const next = [...rfNodes, node];
    setRfNodes(next);
    syncMindMapToStore(next, rfEdges);
    setMmLabel('');
    setMmNotes('');
  };

  const exportMindMapJSON = () => {
    const blob = new Blob([JSON.stringify(activeMap, null, 2)], { type: 'application/json' });
    triggerDownload(blob, `carpedium-mindmap-${Date.now()}.json`);
  };

  // === 27. DIGITAL SKETCHPAD ===
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tool, setTool] = useState<'pencil' | 'brush' | 'eraser'>('brush');
  const [strokeColor, setStrokeColor] = useState('#EC4899');
  const [strokeSize, setStrokeSize] = useState(4);
  const drawingRef = useRef(false);
  const [sketchUndo, setSketchUndo] = useState<string[]>([]);
  const [sketchRedo, setSketchRedo] = useState<string[]>([]);

  useEffect(() => {
    if (tab !== 'sketchpad' || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (sketchUndo.length === 0) {
      ctx.fillStyle = '#0B0E18';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      setSketchUndo([canvas.toDataURL()]);
    }
  }, [tab, sketchUndo.length]);

  const pushSketchSnapshot = () => {
    if (!canvasRef.current) return;
    const snap = canvasRef.current.toDataURL();
    setSketchUndo((u) => [...u.slice(-19), snap]);
    setSketchRedo([]);
  };

  const restoreCanvasDataUrl = (url: string) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = url;
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const onPointerDownCanvas = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    const pt = getCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = tool === 'eraser' ? '#0B0E18' : strokeColor;
    ctx.lineWidth = tool === 'pencil' ? Math.max(1.5, strokeSize * 0.5) : tool === 'eraser' ? strokeSize * 3 : strokeSize * 1.5;
  };

  const onPointerMoveCanvas = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const onPointerUpCanvas = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    pushSketchSnapshot();
  };

  // === 28. QUOTE COLLECTION ===
  const [qtText, setQtText] = useState('');
  const [qtAuthor, setQtAuthor] = useState('');
  const [qtCat, setQtCat] = useState('Mindset');

  return (
    <div className="space-y-6">
      {/* Pink & Violet Colour Identity Banner */}
      <div className="os-card border-pink-500/30 bg-gradient-to-r from-pink-500/20 via-violet-500/15 to-fuchsia-500/10 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-pink-300">
              IDEAS &amp; CREATIVITY · PINK &amp; VIOLET SYSTEM
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Notes Pipeline, Mind Maps, Digital Sketchpad &amp; Quotes
            </h1>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {[
              { id: 'notes' as const, label: 'Ideas & Notes', icon: <Lightbulb className="h-3.5 w-3.5" /> },
              { id: 'mindmap' as const, label: '26 Mind Map', icon: <Network className="h-3.5 w-3.5" /> },
              { id: 'sketchpad' as const, label: '27 Sketchpad', icon: <Brush className="h-3.5 w-3.5" /> },
              { id: 'quotes' as const, label: '28 Quotes', icon: <Quote className="h-3.5 w-3.5" /> },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-medium transition ${
                  tab === item.id
                    ? 'bg-gradient-to-r from-pink-500 to-violet-500 text-white shadow'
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

      {tab === 'notes' && <IdeasModule />}

      {/* 26. MIND MAP CREATOR */}
      {tab === 'mindmap' && (
        <div className="space-y-4">
          <Card className="flex flex-wrap items-center gap-2 border-pink-500/25">
            <input value={mmLabel} onChange={(e) => setMmLabel(e.target.value)} placeholder="Node title..." className="os-input w-44 px-3 py-2 text-xs" />
            <input value={mmNotes} onChange={(e) => setMmNotes(e.target.value)} placeholder="Optional node note..." className="os-input flex-1 min-w-[160px] px-3 py-2 text-xs" />
            <input type="color" value={mmColor} onChange={(e) => setMmColor(e.target.value)} className="h-9 w-12 rounded-xl border border-white/10 bg-transparent" />
            <button type="button" onClick={addMindMapNode} className="inline-flex items-center gap-1 rounded-xl bg-pink-500 px-4 py-2 text-xs font-semibold text-white">
              <Plus className="h-3.5 w-3.5" /> Add Node
            </button>
            <button type="button" onClick={exportMindMapJSON} className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-3 py-2 text-xs">
              <Download className="h-3.5 w-3.5" /> Export Map
            </button>
          </Card>

          <Card className="h-[520px] p-1 overflow-hidden border-pink-500/20">
            <ReactFlow
              nodes={rfNodes}
              edges={rfEdges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeDragStop={() => syncMindMapToStore(rfNodes, rfEdges)}
              fitView
            >
              <Background color="rgba(236,72,153,0.12)" gap={20} />
              <Controls />
            </ReactFlow>
          </Card>
          <p className="text-[11px] text-slate-400">
            Drag nodes to rearrange, drag from bottom/top handles to connect nodes, and scroll to zoom.
          </p>
        </div>
      )}

      {/* 27. DIGITAL SKETCHPAD */}
      {tab === 'sketchpad' && (
        <Card className="space-y-4 border-pink-500/25">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'pencil', label: 'Pencil', icon: <Pencil className="h-3.5 w-3.5" /> },
                  { id: 'brush', label: 'Brush', icon: <Brush className="h-3.5 w-3.5" /> },
                  { id: 'eraser', label: 'Eraser', icon: <Eraser className="h-3.5 w-3.5" /> },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTool(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium ${
                    tool === t.id ? 'bg-pink-500 text-white' : 'bg-white/5 text-slate-300'
                  }`}
                >
                  {t.icon} {t.label}
                </button>
              ))}
              <input type="color" value={strokeColor} onChange={(e) => setStrokeColor(e.target.value)} className="h-8 w-10 rounded-lg bg-transparent" />
              <input type="range" min={1} max={18} value={strokeSize} onChange={(e) => setStrokeSize(Number(e.target.value))} className="w-24 accent-pink-400" />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={sketchUndo.length <= 1}
                onClick={() => {
                  if (sketchUndo.length <= 1) return;
                  const current = sketchUndo[sketchUndo.length - 1];
                  const prev = sketchUndo[sketchUndo.length - 2];
                  setSketchUndo((u) => u.slice(0, -1));
                  setSketchRedo((r) => [...r, current]);
                  restoreCanvasDataUrl(prev);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 px-3 py-1.5 text-xs disabled:opacity-35"
              >
                <Undo2 className="h-3.5 w-3.5" /> Undo
              </button>
              <button
                type="button"
                disabled={sketchRedo.length === 0}
                onClick={() => {
                  if (sketchRedo.length === 0) return;
                  const next = sketchRedo[sketchRedo.length - 1];
                  setSketchRedo((r) => r.slice(0, -1));
                  setSketchUndo((u) => [...u, next]);
                  restoreCanvasDataUrl(next);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 px-3 py-1.5 text-xs disabled:opacity-35"
              >
                <Redo2 className="h-3.5 w-3.5" /> Redo
              </button>
              <button
                type="button"
                onClick={() => {
                  const ctx = canvasRef.current?.getContext('2d');
                  if (!ctx || !canvasRef.current) return;
                  ctx.fillStyle = '#0B0E18';
                  ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
                  pushSketchSnapshot();
                }}
                className="rounded-xl border border-rose-500/30 px-3 py-1.5 text-xs text-rose-300"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  canvasRef.current?.toBlob((blob) => {
                    if (blob) triggerDownload(blob, `carpedium-sketch-${Date.now()}.png`);
                  }, 'image/png');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-pink-500 px-4 py-1.5 text-xs font-semibold text-white"
              >
                <Download className="h-3.5 w-3.5" /> Save PNG
              </button>
            </div>
          </div>

          <canvas
            ref={canvasRef}
            width={1000}
            height={520}
            onPointerDown={onPointerDownCanvas}
            onPointerMove={onPointerMoveCanvas}
            onPointerUp={onPointerUpCanvas}
            onPointerLeave={onPointerUpCanvas}
            className="w-full touch-none rounded-2xl border border-white/15 bg-[#0B0E18] cursor-crosshair"
          />
        </Card>
      )}

      {/* 28. QUOTE COLLECTION */}
      {tab === 'quotes' && (
        <div className="space-y-4">
          <Card className="grid grid-cols-1 gap-2 sm:grid-cols-5">
            <input value={qtText} onChange={(e) => setQtText(e.target.value)} placeholder="Save an inspiring quote..." className="os-input sm:col-span-2 px-3 py-2 text-xs" />
            <input value={qtAuthor} onChange={(e) => setQtAuthor(e.target.value)} placeholder="Author" className="os-input px-3 py-2 text-xs" />
            <input value={qtCat} onChange={(e) => setQtCat(e.target.value)} placeholder="Category" className="os-input px-3 py-2 text-xs" />
            <button
              type="button"
              onClick={() => {
                if (!qtText.trim()) return;
                updateData((p) => ({
                  ...p,
                  quotes: [{ id: uid('qt'), text: qtText.trim(), author: qtAuthor.trim() || 'Personal', category: qtCat, favourite: false }, ...p.quotes],
                }));
                setQtText(''); setQtAuthor('');
              }}
              className="rounded-xl bg-pink-500 px-4 py-2 text-xs font-semibold text-white"
            >
              Save Quote
            </button>
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {data.quotes.map((q) => (
              <Card key={q.id} className="border-pink-500/20 bg-gradient-to-br from-pink-500/10 to-transparent space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="rounded bg-pink-500/20 px-2 py-0.5 font-mono text-[10px] text-pink-300">{q.category}</span>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => updateData((p) => ({ ...p, quotes: p.quotes.map((x) => x.id === q.id ? { ...x, favourite: !x.favourite } : x) }))}>
                      <Star className={`h-3.5 w-3.5 ${q.favourite ? 'fill-amber-400 text-amber-400' : 'text-slate-400'}`} />
                    </button>
                    <button type="button" onClick={() => updateData((p) => ({ ...p, quotes: p.quotes.filter((x) => x.id !== q.id) }))} className="text-slate-500 hover:text-rose-400">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="font-serif text-base italic text-slate-100">&ldquo;{q.text}&rdquo;</p>
                <p className="text-slate-400">— {q.author}</p>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
