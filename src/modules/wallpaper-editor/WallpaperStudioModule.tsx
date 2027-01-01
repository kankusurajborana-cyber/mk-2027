import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  ImagePlus,
  Layers,
  Plus,
  Redo2,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import { useLifeOS } from '../../hooks/useLifeOS';
import { useAuth } from '../../auth/AuthContext';
import { resolveMediaUrl, saveMediaFile } from '../../services/mediaService';
import { triggerDownload } from '../../services/exportService';
import { uid } from '../../utils/formatters';
import { Card } from '../../components/ui/Primitives';
import type { WallpaperDesign, WallpaperTextLayer } from '../../types/lifeos';
import bmwM4WallpaperImg from '../../assets/images/bmw-m4-wallpaper.jpg';
import bmwM4DreamImg from '../../assets/images/bmw-m4-dream.jpg';
import bmwM4LimeImg from '../../assets/images/bmw-m4-lime.jpg';
import dreamHorizonImg from '../../assets/images/dream-horizon.jpg';

const GRADIENTS: Array<{ id: string; label: string; from: string; via: string; to: string }> = [
  { id: 'obsidian-gold', label: 'Obsidian Gold', from: '#090B10', via: '#141926', to: '#2C2214' },
  { id: 'midnight-sky', label: 'Midnight Sky', from: '#070B14', via: '#0E1F38', to: '#0B1320' },
  { id: 'carbon-slate', label: 'Carbon Titanium', from: '#0B0D11', via: '#1C222D', to: '#090B10' },
  { id: 'alpine-emerald', label: 'Deep Emerald', from: '#06110E', via: '#0D2922', to: '#090B10' },
  { id: 'twilight-steel', label: 'Twilight Steel', from: '#0F172A', via: '#1E293B', to: '#090B10' },
];

const QUOTE_PRESETS = [
  'SEIZE THE DAY. BUILD YOUR FUTURE.',
  'DISCIPLINE OUTLASTS MOTIVATION.',
  'SILENT WORK. UNDENIABLE RESULTS.',
  'CARPEDIUM — PERSONAL LIFE OS',
  'STAY FOCUSED. STAY UNSTOPPABLE.',
];

export const WallpaperStudioModule: React.FC = () => {
  const { data, updateData } = useLifeOS();
  const { user } = useAuth();

  const initialDesign: WallpaperDesign = data.wallpaperDesigns[0] || {
    id: 'wp_default',
    name: 'CARPEDIUM M4 — Lime Focus',
    backgroundMode: 'preset',
    presetId: 'bmw-lime',
    gradientId: 'obsidian-gold',
    imageZoom: 1,
    imageOffsetX: 0,
    imageOffsetY: 0,
    blur: 0,
    vignette: 0.45,
    ambientGlow: 0.2,
    layers: [],
    updatedAt: new Date().toISOString(),
  };

  const [design, setDesign] = useState<WallpaperDesign>(initialDesign);
  const [history, setHistory] = useState<WallpaperDesign[]>([initialDesign]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const [selectedLayerId, setSelectedLayerId] = useState<string>(initialDesign.layers[0]?.id || '');
  const [showLockClock, setShowLockClock] = useState(true);
  const [uploadedSrc, setUploadedSrc] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const previewRef = useRef<HTMLDivElement | null>(null);
  const draggingLayerRef = useRef<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (design.uploadedMediaId) {
      resolveMediaUrl(design.uploadedMediaId).then((url) => {
        if (url) setUploadedSrc(url);
      });
    }
  }, [design.uploadedMediaId]);

  const commitDesign = (next: WallpaperDesign) => {
    const stamped = { ...next, updatedAt: new Date().toISOString() };
    setDesign(stamped);
    const sliced = history.slice(0, historyIdx + 1);
    const nextHist = [...sliced, stamped].slice(-25);
    setHistory(nextHist);
    setHistoryIdx(nextHist.length - 1);

    updateData((prev) => ({
      ...prev,
      wallpaperDesigns: [
        stamped,
        ...prev.wallpaperDesigns.filter((w) => w.id !== stamped.id),
      ],
    }));
  };

  const undo = () => {
    if (historyIdx <= 0) return;
    const prevIdx = historyIdx - 1;
    setHistoryIdx(prevIdx);
    setDesign(history[prevIdx]);
  };

  const redo = () => {
    if (historyIdx >= history.length - 1) return;
    const nextIdx = historyIdx + 1;
    setHistoryIdx(nextIdx);
    setDesign(history[nextIdx]);
  };

  const activeGradient = GRADIENTS.find((g) => g.id === design.gradientId) || GRADIENTS[0];
  const presetSrc =
    design.presetId === 'bmw-lime'
      ? bmwM4LimeImg
      : design.presetId === 'bmw-m4'
        ? bmwM4WallpaperImg
        : design.presetId === 'bmw-dream'
          ? bmwM4DreamImg
          : dreamHorizonImg;
  const activeBgImage = design.backgroundMode === 'upload' && uploadedSrc ? uploadedSrc : presetSrc;

  const selectedLayer = design.layers.find((l) => l.id === selectedLayerId) || null;

  const updateLayer = (id: string, patch: Partial<WallpaperTextLayer>) => {
    commitDesign({
      ...design,
      layers: design.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    });
  };

  const addTextLayer = (text = 'NEW VISION') => {
    const layer: WallpaperTextLayer = {
      id: uid('ly'),
      type: 'text',
      text,
      x: 50,
      y: 72,
      fontSize: 24,
      fontFamily: 'Plus Jakarta Sans',
      fontWeight: 700,
      color: '#F4F6FA',
      align: 'center',
      letterSpacing: 3,
      shadow: true,
      visible: true,
      opacity: 0.95,
    };
    commitDesign({ ...design, layers: [...design.layers, layer] });
    setSelectedLayerId(layer.id);
  };

  const moveLayer = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= design.layers.length) return;
    const next = [...design.layers];
    [next[idx], next[target]] = [next[target], next[idx]];
    commitDesign({ ...design, layers: next });
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const mediaId = await saveMediaFile(file, file.name, file.type, user?.id);
    const url = await resolveMediaUrl(mediaId);
    if (url) setUploadedSrc(url);
    commitDesign({
      ...design,
      backgroundMode: 'upload',
      uploadedMediaId: mediaId,
      imageZoom: 1,
      imageOffsetX: 0,
      imageOffsetY: 0,
    });
    e.target.value = '';
  };

  const handlePointerMovePreview = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingLayerRef.current || !previewRef.current) return;
    const rect = previewRef.current.getBoundingClientRect();
    const x = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(5, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100));
    const id = draggingLayerRef.current;
    setDesign((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => (l.id === id ? { ...l, x: Math.round(x), y: Math.round(y) } : l)),
    }));
  };

  const handlePointerUpPreview = () => {
    if (draggingLayerRef.current) {
      draggingLayerRef.current = null;
      commitDesign(design);
    }
  };

  const exportHighResPNG = async () => {
    setExporting(true);
    try {
      const W = 1080;
      const H = 1920;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 1. Background
      if (design.backgroundMode === 'gradient') {
        const grad = ctx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, activeGradient.from);
        grad.addColorStop(0.5, activeGradient.via);
        grad.addColorStop(1, activeGradient.to);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      } else {
        ctx.fillStyle = '#090B10';
        ctx.fillRect(0, 0, W, H);

        const img = new Image();
        img.crossOrigin = 'anonymous';
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Image load error'));
          img.src = activeBgImage;
        });

        ctx.save();
        if (design.blur > 0) {
          ctx.filter = `blur(${design.blur * 3}px)`;
        }
        const imgAspect = img.width / img.height;
        const canvasAspect = W / H;
        let drawW = W;
        let drawH = H;
        if (imgAspect > canvasAspect) {
          drawH = H * design.imageZoom;
          drawW = drawH * imgAspect;
        } else {
          drawW = W * design.imageZoom;
          drawH = drawW / imgAspect;
        }
        const dx = (W - drawW) / 2 + (design.imageOffsetX / 100) * W;
        const dy = (H - drawH) / 2 + (design.imageOffsetY / 100) * H;
        ctx.drawImage(img, dx, dy, drawW, drawH);
        ctx.restore();
      }

      // 2. Ambient radial glow
      if (design.ambientGlow > 0) {
        const glow = ctx.createRadialGradient(W * 0.5, H * 0.25, 40, W * 0.5, H * 0.25, W * 0.85);
        glow.addColorStop(0, `rgba(56, 189, 248, ${design.ambientGlow * 0.45})`);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);
      }

      // 3. Vignette
      if (design.vignette > 0) {
        const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, H * 0.72);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, `rgba(0,0,0,${design.vignette})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
      }

      // 4. Text Layers (scaled from 320px preview width to 1080px export width)
      const scale = W / 320;
      design.layers
        .filter((l) => l.visible)
        .forEach((layer) => {
          ctx.save();
          ctx.globalAlpha = layer.opacity;
          ctx.fillStyle = layer.color;
          ctx.font = `${layer.fontWeight} ${Math.round(layer.fontSize * scale)}px "${layer.fontFamily}", sans-serif`;
          ctx.textAlign = layer.align;
          ctx.textBaseline = 'middle';
          if (layer.shadow) {
            ctx.shadowColor = 'rgba(0,0,0,0.75)';
            ctx.shadowBlur = 18;
            ctx.shadowOffsetY = 6;
          }
          const px = (layer.x / 100) * W;
          const py = (layer.y / 100) * H;
          ctx.fillText(layer.text, px, py);
          ctx.restore();
        });

      canvas.toBlob((blob) => {
        if (blob) {
          triggerDownload(blob, `mk-2027-wallpaper-${Date.now()}.png`);
        }
      }, 'image/png');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-sky-400">
            9:16 HIGH-RESOLUTION MOBILE STUDIO
          </span>
          <h1 className="font-display text-2xl font-bold tracking-tight">Wallpaper Studio</h1>
          <p className="text-xs text-slate-400">
            Design custom 1080×1920 lock-screen wallpapers with BMW M4 presets, typography, effects, and PNG export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={undo}
            disabled={historyIdx <= 0}
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 px-3 py-2 text-xs disabled:opacity-35 hover:bg-white/5"
          >
            <Undo2 className="h-3.5 w-3.5" /> Undo
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={historyIdx >= history.length - 1}
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 px-3 py-2 text-xs disabled:opacity-35 hover:bg-white/5"
          >
            <Redo2 className="h-3.5 w-3.5" /> Redo
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={exportHighResPNG}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Rendering 1080×1920...' : 'Export HD PNG'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Controls */}
        <Card className="lg:col-span-4 space-y-5 max-h-[760px] overflow-y-auto">
          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold">1. Background Source</h3>
            <div className="grid grid-cols-3 gap-1.5 text-xs">
              {(
                [
                  { id: 'preset', label: 'Presets' },
                  { id: 'gradient', label: 'Gradients' },
                  { id: 'upload', label: 'Upload' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => commitDesign({ ...design, backgroundMode: m.id })}
                  className={`rounded-xl py-2 font-medium ${
                    design.backgroundMode === m.id
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'bg-white/5 text-slate-400'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {design.backgroundMode === 'preset' && (
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'bmw-lime' as const, label: 'M4 Lime Garage', img: bmwM4LimeImg },
                  { id: 'bmw-m4' as const, label: 'M4 Studio', img: bmwM4WallpaperImg },
                  { id: 'bmw-dream' as const, label: 'M4 Alpine', img: bmwM4DreamImg },
                  { id: 'dream-horizon' as const, label: 'Lake Como', img: dreamHorizonImg },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => commitDesign({ ...design, presetId: p.id })}
                    className={`overflow-hidden rounded-xl border text-center transition ${
                      design.presetId === p.id ? 'border-sky-400' : 'border-white/10'
                    }`}
                  >
                    <img src={p.img} alt={p.label} className="h-16 w-full object-cover" />
                    <span className="block py-1 text-[10px]">{p.label}</span>
                  </button>
                ))}
              </div>
            )}

            {design.backgroundMode === 'gradient' && (
              <div className="grid grid-cols-2 gap-2">
                {GRADIENTS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => commitDesign({ ...design, gradientId: g.id })}
                    className={`rounded-xl border p-2 text-left text-[11px] ${
                      design.gradientId === g.id ? 'border-sky-400' : 'border-white/10'
                    }`}
                    style={{ background: `linear-gradient(135deg, ${g.from}, ${g.via}, ${g.to})` }}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            )}

            {design.backgroundMode === 'upload' && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 py-4 text-xs text-slate-300 hover:border-sky-400"
              >
                <ImagePlus className="h-4 w-4 text-sky-400" /> Upload Custom Photo
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" onChange={handleUploadPhoto} className="hidden" />
          </div>

          {/* Crop, Zoom, Blur, Vignette, Glow */}
          <div className="space-y-3 border-t border-white/10 pt-4 text-xs">
            <h3 className="font-display text-sm font-semibold">2. Crop &amp; Atmospheric Effects</h3>
            {[
              { label: 'Image Zoom', val: design.imageZoom, min: 1, max: 2.2, step: 0.05, key: 'imageZoom' as const },
              { label: 'Pan Horizontal', val: design.imageOffsetX, min: -40, max: 40, step: 1, key: 'imageOffsetX' as const },
              { label: 'Pan Vertical', val: design.imageOffsetY, min: -40, max: 40, step: 1, key: 'imageOffsetY' as const },
              { label: 'Backdrop Blur', val: design.blur, min: 0, max: 14, step: 1, key: 'blur' as const },
              { label: 'Edge Vignette', val: design.vignette, min: 0, max: 0.9, step: 0.05, key: 'vignette' as const },
              { label: 'Ambient Glow', val: design.ambientGlow, min: 0, max: 0.8, step: 0.05, key: 'ambientGlow' as const },
            ].map((ctrl) => (
              <div key={ctrl.key}>
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>{ctrl.label}</span>
                  <span className="font-mono">{ctrl.val}</span>
                </div>
                <input
                  type="range"
                  min={ctrl.min}
                  max={ctrl.max}
                  step={ctrl.step}
                  value={ctrl.val}
                  onChange={(e) => commitDesign({ ...design, [ctrl.key]: Number(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </div>
            ))}
          </div>

          {/* Motivational Quotes */}
          <div className="space-y-2 border-t border-white/10 pt-4">
            <h3 className="flex items-center gap-1.5 font-display text-sm font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-[#E2B76E]" /> Quick Motivational Quotes
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {QUOTE_PRESETS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => addTextLayer(q)}
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] text-slate-300 hover:border-sky-400/40"
                >
                  + {q.slice(0, 24)}…
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Center: Live 9:16 Phone Preview */}
        <div className="lg:col-span-4 flex flex-col items-center justify-center space-y-3">
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setShowLockClock((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 ${
                showLockClock ? 'border-sky-400/40 bg-sky-500/15 text-sky-300' : 'border-white/10 text-slate-400'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" /> {showLockClock ? 'Hide Lock Clock' : 'Preview Lock Clock'}
            </button>
          </div>

          {/* Phone Bezel */}
          <div className="rounded-[44px] border-[6px] border-slate-800 bg-black p-2 shadow-2xl">
            <div
              ref={previewRef}
              onPointerMove={handlePointerMovePreview}
              onPointerUp={handlePointerUpPreview}
              onPointerLeave={handlePointerUpPreview}
              className="relative h-[568px] w-[320px] select-none overflow-hidden rounded-[34px] bg-[#090B10]"
              style={
                design.backgroundMode === 'gradient'
                  ? { background: `linear-gradient(155deg, ${activeGradient.from}, ${activeGradient.via}, ${activeGradient.to})` }
                  : undefined
              }
            >
              {/* Background Image */}
              {design.backgroundMode !== 'gradient' && (
                <img
                  src={activeBgImage}
                  alt="Wallpaper Background"
                  draggable={false}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                  style={{
                    transform: `translate(${design.imageOffsetX}%, ${design.imageOffsetY}%) scale(${design.imageZoom})`,
                    filter: design.blur > 0 ? `blur(${design.blur}px)` : undefined,
                  }}
                />
              )}

              {/* Ambient Glow */}
              {design.ambientGlow > 0 && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `radial-gradient(circle at 50% 25%, rgba(56,189,248,${design.ambientGlow * 0.45}), transparent 70%)`,
                  }}
                />
              )}

              {/* Vignette */}
              {design.vignette > 0 && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `radial-gradient(circle, transparent 35%, rgba(0,0,0,${design.vignette}) 100%)`,
                  }}
                />
              )}

              {/* Simulated Lock-Screen Clock Overlay (preview only) */}
              {showLockClock && (
                <div className="pointer-events-none absolute inset-x-0 top-10 text-center opacity-45">
                  <p className="font-mono text-[10px] tracking-widest text-white">FRIDAY · JAN 1</p>
                  <p className="font-display text-4xl font-bold tracking-tight text-white">09:41</p>
                </div>
              )}

              {/* Text Layers (draggable directly!) */}
              {design.layers
                .filter((l) => l.visible)
                .map((layer) => (
                  <div
                    key={layer.id}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedLayerId(layer.id);
                      draggingLayerRef.current = layer.id;
                    }}
                    className={`absolute cursor-move px-2 whitespace-nowrap ${
                      selectedLayerId === layer.id ? 'ring-1 ring-sky-400/70 rounded' : ''
                    }`}
                    style={{
                      left: `${layer.x}%`,
                      top: `${layer.y}%`,
                      transform:
                        layer.align === 'center'
                          ? 'translate(-50%, -50%)'
                          : layer.align === 'right'
                            ? 'translate(-100%, -50%)'
                            : 'translate(0, -50%)',
                      fontSize: `${layer.fontSize}px`,
                      fontFamily: layer.fontFamily,
                      fontWeight: layer.fontWeight,
                      color: layer.color,
                      opacity: layer.opacity,
                      letterSpacing: `${layer.letterSpacing}px`,
                      textAlign: layer.align,
                      textShadow: layer.shadow ? '0 4px 18px rgba(0,0,0,0.8)' : 'none',
                    }}
                  >
                    {layer.text}
                  </div>
                ))}

              <div className="pointer-events-none absolute bottom-2 left-1/2 h-1 w-28 -translate-x-1/2 rounded-full bg-white/60" />
            </div>
          </div>
          <p className="text-[11px] text-slate-400">Tip: Drag any text layer directly on the phone preview.</p>
        </div>

        {/* Right: Layer Management & Typography Inspector */}
        <Card className="lg:col-span-4 space-y-5 max-h-[760px] overflow-y-auto">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 font-display text-sm font-semibold">
              <Layers className="h-4 w-4 text-sky-400" /> Layers ({design.layers.length})
            </h3>
            <button
              type="button"
              onClick={() => addTextLayer()}
              className="inline-flex items-center gap-1 rounded-xl bg-sky-500/20 px-3 py-1.5 text-xs font-medium text-sky-300 hover:bg-sky-500/30"
            >
              <Plus className="h-3.5 w-3.5" /> Add Text
            </button>
          </div>

          <div className="space-y-2">
            {design.layers.map((layer, idx) => (
              <div
                key={layer.id}
                onClick={() => setSelectedLayerId(layer.id)}
                className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-xs cursor-pointer ${
                  selectedLayerId === layer.id
                    ? 'border-sky-400/50 bg-sky-500/10'
                    : 'border-white/10 bg-white/[0.02]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Type className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="truncate font-medium">{layer.text || 'Empty layer'}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      moveLayer(idx, -1);
                    }}
                    className="p-1 text-slate-400 hover:text-white"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      moveLayer(idx, 1);
                    }}
                    className="p-1 text-slate-400 hover:text-white"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      updateLayer(layer.id, { visible: !layer.visible });
                    }}
                    className="p-1 text-slate-400 hover:text-white"
                  >
                    {layer.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      commitDesign({
                        ...design,
                        layers: design.layers.filter((l) => l.id !== layer.id),
                      });
                    }}
                    className="p-1 text-slate-400 hover:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {selectedLayer && (
            <div className="space-y-3 border-t border-white/10 pt-4 text-xs">
              <h4 className="font-display text-sm font-semibold">Selected Layer Properties</h4>
              <input
                value={selectedLayer.text}
                onChange={(e) => updateLayer(selectedLayer.id, { text: e.target.value })}
                className="os-input w-full px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={selectedLayer.fontFamily}
                  onChange={(e) =>
                    updateLayer(selectedLayer.id, {
                      fontFamily: e.target.value as WallpaperTextLayer['fontFamily'],
                    })
                  }
                  className="os-input px-2.5 py-2 text-xs"
                >
                  <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                  <option value="Playfair Display">Playfair Display</option>
                  <option value="JetBrains Mono">JetBrains Mono</option>
                  <option value="Inter">Inter</option>
                </select>
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2.5">
                  <span className="text-[11px] text-slate-400">Color</span>
                  <input
                    type="color"
                    value={selectedLayer.color}
                    onChange={(e) => updateLayer(selectedLayer.id, { color: e.target.value })}
                    className="h-6 w-full cursor-pointer bg-transparent"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex rounded-xl border border-white/10 p-0.5">
                  {(
                    [
                      { id: 'left', icon: <AlignLeft className="h-3.5 w-3.5" /> },
                      { id: 'center', icon: <AlignCenter className="h-3.5 w-3.5" /> },
                      { id: 'right', icon: <AlignRight className="h-3.5 w-3.5" /> },
                    ] as const
                  ).map((al) => (
                    <button
                      key={al.id}
                      type="button"
                      onClick={() => updateLayer(selectedLayer.id, { align: al.id })}
                      className={`rounded-lg px-2.5 py-1.5 ${
                        selectedLayer.align === al.id ? 'bg-sky-500 text-slate-950' : 'text-slate-400'
                      }`}
                    >
                      {al.icon}
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-1.5 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={selectedLayer.shadow}
                    onChange={(e) => updateLayer(selectedLayer.id, { shadow: e.target.checked })}
                  />
                  Text Shadow
                </label>
              </div>

              {[
                { label: 'Font Size', val: selectedLayer.fontSize, min: 10, max: 64, step: 1, key: 'fontSize' as const },
                { label: 'X Position (%)', val: selectedLayer.x, min: 5, max: 95, step: 1, key: 'x' as const },
                { label: 'Y Position (%)', val: selectedLayer.y, min: 5, max: 95, step: 1, key: 'y' as const },
                { label: 'Letter Spacing', val: selectedLayer.letterSpacing, min: 0, max: 14, step: 0.5, key: 'letterSpacing' as const },
                { label: 'Opacity', val: selectedLayer.opacity, min: 0.1, max: 1, step: 0.05, key: 'opacity' as const },
              ].map((s) => (
                <div key={s.key}>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>{s.label}</span>
                    <span className="font-mono">{s.val}</span>
                  </div>
                  <input
                    type="range"
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    value={s.val}
                    onChange={(e) => updateLayer(selectedLayer.id, { [s.key]: Number(e.target.value) })}
                    className="w-full accent-sky-400"
                  />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
