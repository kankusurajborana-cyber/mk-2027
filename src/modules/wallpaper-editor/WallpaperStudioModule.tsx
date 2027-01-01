import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Clock,
  Download,
  Eye,
  EyeOff,
  ImagePlus,
  Layers,
  Palette,
  Plus,
  Radio,
  Redo2,
  Share2,
  Shuffle,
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
import type {
  ClockCategory,
  WallpaperClockConfig,
  WallpaperDesign,
  WallpaperResolution,
  WallpaperTextLayer,
} from '../../types/lifeos';
import {
  CLOCK_TEMPLATES,
  DEFAULT_CLOCK_CONFIG,
  randomizeClockWallpaper,
  TIMEZONE_OPTIONS,
} from './clockPresets';
import { exportWallpaperHighResPNG, WALLPAPER_GRADIENTS } from './clockRenderer';
import { ClockPreviewOverlay } from './ClockPreviewOverlay';
import { LiveWallpaperModal } from './LiveWallpaperModal';
import bmwM4WallpaperImg from '../../assets/images/bmw-m4-wallpaper.jpg';
import bmwM4DreamImg from '../../assets/images/bmw-m4-dream.jpg';
import bmwM4LimeImg from '../../assets/images/bmw-m4-lime.jpg';
import dreamHorizonImg from '../../assets/images/dream-horizon.jpg';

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

  const baseSaved = data.wallpaperDesigns[0];
  const initialDesign: WallpaperDesign = {
    id: baseSaved?.id || 'wp_default',
    name: baseSaved?.name || 'CARPEDIUM M4 — Lime Focus',
    backgroundMode: baseSaved?.backgroundMode || 'preset',
    presetId: baseSaved?.presetId || 'bmw-lime',
    gradientId: baseSaved?.gradientId || 'obsidian-gold',
    uploadedMediaId: baseSaved?.uploadedMediaId,
    imageZoom: baseSaved?.imageZoom ?? 1,
    imageOffsetX: baseSaved?.imageOffsetX ?? 0,
    imageOffsetY: baseSaved?.imageOffsetY ?? 0,
    blur: baseSaved?.blur ?? 0,
    vignette: baseSaved?.vignette ?? 0.4,
    ambientGlow: baseSaved?.ambientGlow ?? 0.25,
    exportResolution: baseSaved?.exportResolution || '1440x3200',
    clock: { ...DEFAULT_CLOCK_CONFIG, ...(baseSaved?.clock || {}) },
    layers: baseSaved?.layers || [],
    updatedAt: baseSaved?.updatedAt || new Date().toISOString(),
  };

  const [design, setDesign] = useState<WallpaperDesign>(initialDesign);
  const [history, setHistory] = useState<WallpaperDesign[]>([initialDesign]);
  const [historyIdx, setHistoryIdx] = useState(0);

  const [inspectorTab, setInspectorTab] = useState<'clock' | 'background' | 'layers'>('clock');
  const [collectionCat, setCollectionCat] = useState<'all' | ClockCategory>('all');
  const [selectedLayerId, setSelectedLayerId] = useState<string>(initialDesign.layers[0]?.id || '');
  const [selectedClockNode, setSelectedClockNode] = useState<'time' | 'date' | null>('time');
  const [uploadedSrc, setUploadedSrc] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [liveModalOpen, setLiveModalOpen] = useState(false);

  // Live device clock ticking every second
  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const previewRef = useRef<HTMLDivElement | null>(null);
  const dragTargetRef = useRef<{ kind: 'layer'; id: string } | { kind: 'time' } | { kind: 'date' } | null>(null);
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

  const clock: WallpaperClockConfig = {
    ...DEFAULT_CLOCK_CONFIG,
    ...(design.clock || {}),
  };

  const updateClock = (patch: Partial<WallpaperClockConfig>) => {
    commitDesign({
      ...design,
      clock: { ...clock, ...patch },
    });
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

  const activeGradient =
    WALLPAPER_GRADIENTS.find((g) => g.id === design.gradientId) || WALLPAPER_GRADIENTS[0];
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
      y: 78,
      fontSize: 20,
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
    setInspectorTab('layers');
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
    const target = dragTargetRef.current;
    if (!target || !previewRef.current) return;
    const rect = previewRef.current.getBoundingClientRect();
    const x = Math.round(Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.round(Math.max(6, Math.min(94, ((e.clientY - rect.top) / rect.height) * 100)));

    setDesign((prev) => {
      const prevClock = { ...DEFAULT_CLOCK_CONFIG, ...(prev.clock || {}) };
      if (target.kind === 'time') {
        return { ...prev, clock: { ...prevClock, timeX: x, timeY: y } };
      }
      if (target.kind === 'date') {
        return { ...prev, clock: { ...prevClock, dateX: x, dateY: y } };
      }
      return {
        ...prev,
        layers: prev.layers.map((l) => (l.id === target.id ? { ...l, x, y } : l)),
      };
    });
  };

  const handlePointerUpPreview = () => {
    if (dragTargetRef.current) {
      dragTargetRef.current = null;
      commitDesign(design);
    }
  };

  const handleExportPNG = async () => {
    setExporting(true);
    try {
      const res = design.exportResolution || '1440x3200';
      const blob = await exportWallpaperHighResPNG(design, activeBgImage, now);
      if (blob) {
        triggerDownload(blob, `carpedium-clock-${res}-${Date.now()}.png`);
      }
    } finally {
      setExporting(false);
    }
  };

  const handleRandomise = () => {
    const next = randomizeClockWallpaper(design);
    commitDesign(next);
  };

  const exportRes = design.exportResolution || '1440x3200';
  const previewAspectClass = exportRes === '1440x3200' ? 'h-[620px] w-[279px]' : 'h-[568px] w-[320px]';

  return (
    <div className="space-y-6">
      {/* Colourful Studio Header */}
      <div className="os-card border-fuchsia-500/30 bg-gradient-to-r from-fuchsia-500/20 via-purple-500/15 to-sky-500/15 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-fuchsia-300">
              CARPEDIUM CLOCK WALLPAPER STUDIO · 1440×3200 &amp; 2160×3840 PNG
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Clock Wallpaper Studio
            </h1>
            <p className="text-xs text-slate-300">
              Live editing canvas separated from the native high-resolution PNG export renderer. Drag Time, Date, or Quotes independently.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRandomise}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-500 via-purple-500 to-sky-500 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-purple-500/20 hover:opacity-95 transition"
            >
              <Shuffle className="h-3.5 w-3.5" /> Randomise Design
            </button>

            <button
              type="button"
              onClick={() => setLiveModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-lime-400/50 bg-lime-400/20 px-3.5 py-2 text-xs font-bold text-lime-200 hover:bg-lime-400/30 transition"
            >
              <Share2 className="h-3.5 w-3.5" /> Set on Lock / Home Screen
            </button>

            <button
              type="button"
              onClick={() => setLiveModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-400/40 bg-purple-500/15 px-3 py-2 text-xs font-semibold text-purple-200 hover:bg-purple-500/25 transition"
            >
              <Radio className="h-3.5 w-3.5" /> Live APK
            </button>

            <button
              type="button"
              onClick={undo}
              disabled={historyIdx <= 0}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-2.5 py-2 text-xs disabled:opacity-35 hover:bg-white/10"
              title="Undo"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={historyIdx >= history.length - 1}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-2.5 py-2 text-xs disabled:opacity-35 hover:bg-white/10"
              title="Redo"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>

            <select
              value={exportRes}
              onChange={(e) =>
                commitDesign({ ...design, exportResolution: e.target.value as WallpaperResolution })
              }
              aria-label="Export Resolution"
              className="os-input px-2.5 py-2 font-mono text-xs"
            >
              <option value="1440x3200">1440 × 3200 (QHD+)</option>
              <option value="2160x3840">2160 × 3840 (4K UHD)</option>
            </select>

            <button
              type="button"
              disabled={exporting}
              onClick={handleExportPNG}
              className="inline-flex items-center gap-1.5 rounded-xl bg-lime-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-lime-300 transition shadow-lg shadow-lime-400/20"
            >
              <Download className="h-4 w-4" />
              {exporting ? `Rendering ${exportRes}...` : `Export PNG (${exportRes})`}
            </button>
          </div>
        </div>
      </div>

      {/* CLOCK DESIGN COLLECTION */}
      <Card className="space-y-3 border-purple-500/25">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-1.5 font-display text-sm font-bold text-purple-200">
              <Clock className="h-4 w-4 text-purple-400" /> Clock Design Collection ({CLOCK_TEMPLATES.length} Styles)
            </h2>
          </div>
          <div className="flex flex-wrap gap-1 text-[11px]">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'digital', label: 'Digital' },
                { id: 'analogue', label: 'Analogue' },
                { id: 'minimal', label: 'Minimalist' },
                { id: 'neon', label: 'Neon' },
                { id: 'automotive', label: 'Luxury Auto' },
              ] as const
            ).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCollectionCat(c.id)}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  collectionCat === c.id
                    ? 'bg-purple-500 text-white'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {CLOCK_TEMPLATES.filter((t) => collectionCat === 'all' || t.category === collectionCat).map(
            (tpl) => {
              const active = clock.templateId === tpl.id && clock.enabled;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => updateClock({ enabled: true, ...tpl.defaults })}
                  className={`min-w-[175px] shrink-0 rounded-xl border p-3 text-left transition ${
                    active
                      ? 'border-lime-400/70 bg-gradient-to-br from-purple-500/20 to-lime-400/10'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-slate-950"
                      style={{ background: tpl.accentHex }}
                    >
                      {tpl.badge}
                    </span>
                    {active && <span className="font-mono text-[9px] text-lime-300">ACTIVE</span>}
                  </div>
                  <p className="mt-2 font-display text-xs font-bold">{tpl.name}</p>
                  <p className="mt-0.5 line-clamp-2 text-[10px] text-slate-400">{tpl.description}</p>
                </button>
              );
            }
          )}
        </div>
      </Card>

      {/* Main 3-Column Studio Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Controls */}
        <Card className="lg:col-span-4 space-y-4 max-h-[760px] overflow-y-auto">
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1 text-xs">
            {[
              { id: 'clock' as const, label: 'Clock', icon: <Clock className="h-3.5 w-3.5" /> },
              { id: 'background' as const, label: 'Backdrop', icon: <Palette className="h-3.5 w-3.5" /> },
              { id: 'layers' as const, label: 'Text', icon: <Layers className="h-3.5 w-3.5" /> },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setInspectorTab(t.id)}
                className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 font-medium ${
                  inspectorTab === t.id ? 'bg-purple-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          {inspectorTab === 'clock' && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <span className="font-semibold">Show Integrated Clock</span>
                <input
                  type="checkbox"
                  checked={clock.enabled}
                  onChange={(e) => updateClock({ enabled: e.target.checked })}
                  className="h-4 w-4 accent-lime-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-slate-400">Format</label>
                  <div className="mt-1 grid grid-cols-2 gap-1 rounded-xl border border-white/10 p-0.5">
                    {(['12h', '24h'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => updateClock({ timeFormat: fmt })}
                        className={`rounded-lg py-1 font-mono text-[11px] uppercase ${
                          clock.timeFormat === fmt ? 'bg-sky-500 text-slate-950 font-bold' : 'text-slate-400'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] text-slate-400">Date Style</label>
                  <select
                    value={clock.dateFormatStyle}
                    onChange={(e) =>
                      updateClock({ dateFormatStyle: e.target.value as WallpaperClockConfig['dateFormatStyle'] })
                    }
                    className="os-input mt-1 w-full px-2.5 py-1.5 text-xs"
                  >
                    <option value="full">Weekday · Month DD · YYYY</option>
                    <option value="compact">Weekday · MMM DD</option>
                    <option value="numeric">DDD · DD/MM/YYYY</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] text-slate-400">Time Zone</label>
                <select
                  value={clock.timezone}
                  onChange={(e) => updateClock({ timezone: e.target.value })}
                  className="os-input mt-1 w-full px-2.5 py-2 text-xs"
                >
                  {TIMEZONE_OPTIONS.map((tz) => (
                    <option key={tz.id} value={tz.id}>{tz.label}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/[0.02] p-3">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={clock.showSeconds} onChange={(e) => updateClock({ showSeconds: e.target.checked })} />
                  Show Seconds
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={clock.showDate} onChange={(e) => updateClock({ showDate: e.target.checked })} />
                  Show Date
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={clock.showWeekday} onChange={(e) => updateClock({ showWeekday: e.target.checked })} />
                  Weekday
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={clock.showMonth} onChange={(e) => updateClock({ showMonth: e.target.checked })} />
                  Month
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-slate-400">Clock Font</label>
                  <select
                    value={clock.fontFamily}
                    onChange={(e) =>
                      updateClock({ fontFamily: e.target.value as WallpaperClockConfig['fontFamily'] })
                    }
                    className="os-input mt-1 w-full px-2.5 py-1.5 text-xs"
                  >
                    <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                    <option value="Playfair Display">Playfair Display</option>
                    <option value="JetBrains Mono">JetBrains Mono</option>
                    <option value="Inter">Inter</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="text-[10px] text-slate-400">Time</label>
                    <input
                      type="color"
                      value={clock.color}
                      onChange={(e) => updateClock({ color: e.target.value })}
                      className="mt-1 h-8 w-full rounded-lg bg-transparent"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400">Date/Acc</label>
                    <input
                      type="color"
                      value={clock.secondaryColor}
                      onChange={(e) => updateClock({ secondaryColor: e.target.value })}
                      className="mt-1 h-8 w-full rounded-lg bg-transparent"
                    />
                  </div>
                </div>
              </div>

              {/* Gradient & Shadow Controls */}
              <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 font-medium">
                    <input type="checkbox" checked={clock.useGradient} onChange={(e) => updateClock({ useGradient: e.target.checked })} />
                    Clock Gradient Effect
                  </label>
                  {clock.useGradient && (
                    <div className="flex gap-1.5">
                      <input type="color" value={clock.gradientFrom} onChange={(e) => updateClock({ gradientFrom: e.target.value })} className="h-6 w-7 rounded bg-transparent" />
                      <input type="color" value={clock.gradientTo} onChange={(e) => updateClock({ gradientTo: e.target.value })} className="h-6 w-7 rounded bg-transparent" />
                    </div>
                  )}
                </div>
                <label className="flex items-center gap-2 font-medium">
                  <input type="checkbox" checked={clock.shadow} onChange={(e) => updateClock({ shadow: e.target.checked })} />
                  Clock Shadow / Neon Glow
                </label>
                {clock.shadow && (
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={clock.shadowIntensity}
                    onChange={(e) => updateClock({ shadowIntensity: Number(e.target.value) })}
                    className="w-full accent-purple-400"
                  />
                )}
              </div>

              {/* Size, Scale & Independent Position Sliders */}
              {[
                { label: 'Time Size', val: clock.timeFontSize, min: 22, max: 90, step: 1, key: 'timeFontSize' as const },
                { label: 'Date Size', val: clock.dateFontSize, min: 9, max: 28, step: 1, key: 'dateFontSize' as const },
                { label: 'Analogue / Dial Scale', val: clock.clockScale, min: 0.65, max: 1.45, step: 0.05, key: 'clockScale' as const },
                { label: 'Clock Opacity', val: clock.opacity, min: 0.2, max: 1, step: 0.05, key: 'opacity' as const },
                { label: 'Time X (%)', val: clock.timeX, min: 8, max: 92, step: 1, key: 'timeX' as const },
                { label: 'Time Y (%)', val: clock.timeY, min: 8, max: 92, step: 1, key: 'timeY' as const },
                { label: 'Date X (%)', val: clock.dateX, min: 8, max: 92, step: 1, key: 'dateX' as const },
                { label: 'Date Y (%)', val: clock.dateY, min: 8, max: 92, step: 1, key: 'dateY' as const },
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
                    onChange={(e) => updateClock({ [ctrl.key]: Number(e.target.value) })}
                    className="w-full accent-lime-400"
                  />
                </div>
              ))}
            </div>
          )}

          {inspectorTab === 'background' && (
            <div className="space-y-4">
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
                        design.presetId === p.id ? 'border-lime-400' : 'border-white/10'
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
                  {WALLPAPER_GRADIENTS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => commitDesign({ ...design, gradientId: g.id })}
                      className={`rounded-xl border p-2 text-left text-[11px] ${
                        design.gradientId === g.id ? 'border-lime-400' : 'border-white/10'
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

              <div className="space-y-3 border-t border-white/10 pt-3 text-xs">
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
            </div>
          )}

          {inspectorTab === 'layers' && (
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap gap-1.5">
                {QUOTE_PRESETS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => addTextLayer(q)}
                    className="rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] text-slate-300 hover:border-purple-400/40"
                  >
                    + {q.slice(0, 20)}…
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => addTextLayer()}
                className="flex w-full items-center justify-center gap-1 rounded-xl bg-purple-500/20 py-2 font-semibold text-purple-200 hover:bg-purple-500/30"
              >
                <Plus className="h-3.5 w-3.5" /> Add Custom Text Layer
              </button>
            </div>
          )}
        </Card>

        {/* Center: Live Editing Canvas inside Phone Bezel */}
        <div className="lg:col-span-4 flex flex-col items-center justify-center space-y-2.5">
          <div className="flex items-center gap-2 font-mono text-[10px] text-slate-400">
            <span className="rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-300">
              LIVE PREVIEW · {now.toLocaleTimeString()}
            </span>
            <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5">
              EXPORT {exportRes}
            </span>
          </div>

          <div className="rounded-[44px] border-[6px] border-slate-800 bg-black p-2 shadow-2xl">
            <div
              ref={previewRef}
              onPointerMove={handlePointerMovePreview}
              onPointerUp={handlePointerUpPreview}
              onPointerLeave={handlePointerUpPreview}
              className={`relative ${previewAspectClass} select-none overflow-hidden rounded-[34px] bg-[#090B14] transition-all duration-200`}
              style={
                design.backgroundMode === 'gradient'
                  ? { background: `linear-gradient(155deg, ${activeGradient.from}, ${activeGradient.via}, ${activeGradient.to})` }
                  : undefined
              }
            >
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

              {design.ambientGlow > 0 && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `radial-gradient(circle at 50% 25%, rgba(168,85,247,${design.ambientGlow * 0.4}), transparent 70%)`,
                  }}
                />
              )}

              {design.vignette > 0 && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `radial-gradient(circle, transparent 35%, rgba(0,0,0,${design.vignette}) 100%)`,
                  }}
                />
              )}

              {/* Live Draggable Time & Date Overlay */}
              <ClockPreviewOverlay
                clock={clock}
                now={now}
                selectedTarget={selectedClockNode}
                onPointerDownTime={(e) => {
                  e.stopPropagation();
                  setSelectedClockNode('time');
                  dragTargetRef.current = { kind: 'time' };
                }}
                onPointerDownDate={(e) => {
                  e.stopPropagation();
                  setSelectedClockNode('date');
                  dragTargetRef.current = { kind: 'date' };
                }}
              />

              {/* Custom Text Layers */}
              {design.layers
                .filter((l) => l.visible)
                .map((layer) => (
                  <div
                    key={layer.id}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedClockNode(null);
                      setSelectedLayerId(layer.id);
                      dragTargetRef.current = { kind: 'layer', id: layer.id };
                    }}
                    className={`absolute z-10 cursor-move px-2 whitespace-nowrap ${
                      selectedLayerId === layer.id && !selectedClockNode ? 'ring-1 ring-sky-400/70 rounded' : ''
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
          <p className="text-center text-[11px] text-slate-400">
            Drag Time, Date, or custom Text anywhere on the phone canvas.
          </p>
        </div>

        {/* Right: Layer Management & Text Inspector */}
        <Card className="lg:col-span-4 space-y-5 max-h-[760px] overflow-y-auto">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 font-display text-sm font-semibold">
              <Sparkles className="h-4 w-4 text-pink-400" /> Text Layers ({design.layers.length})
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
                  <button type="button" onClick={(e) => { e.stopPropagation(); moveLayer(idx, -1); }} className="p-1 text-slate-400 hover:text-white">
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button type="button" onClick={(e) => { e.stopPropagation(); moveLayer(idx, 1); }} className="p-1 text-slate-400 hover:text-white">
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button type="button" onClick={(e) => { e.stopPropagation(); updateLayer(layer.id, { visible: !layer.visible }); }} className="p-1 text-slate-400 hover:text-white">
                    {layer.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      commitDesign({ ...design, layers: design.layers.filter((l) => l.id !== layer.id) });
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
              <h4 className="font-display text-sm font-semibold">Selected Text Layer</h4>
              <input
                value={selectedLayer.text}
                onChange={(e) => updateLayer(selectedLayer.id, { text: e.target.value })}
                className="os-input w-full px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={selectedLayer.fontFamily}
                  onChange={(e) => updateLayer(selectedLayer.id, { fontFamily: e.target.value as WallpaperTextLayer['fontFamily'] })}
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

      <LiveWallpaperModal
        open={liveModalOpen}
        onClose={() => setLiveModalOpen(false)}
        design={design}
        activeBgImage={activeBgImage}
        now={now}
      />
    </div>
  );
};
