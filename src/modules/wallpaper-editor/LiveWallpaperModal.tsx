import React, { useEffect, useState } from 'react';
import {
  Download,
  ExternalLink,
  Image as ImageIcon,
  Maximize2,
  Share2,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import type { WallpaperDesign } from '../../types/lifeos';
import { DEFAULT_CLOCK_CONFIG } from './clockPresets';
import { ClockPreviewOverlay } from './ClockPreviewOverlay';
import { exportWallpaperHighResPNG, WALLPAPER_GRADIENTS } from './clockRenderer';
import { triggerDownload } from '../../services/exportService';
import { Modal } from '../../components/ui/Primitives';

function encodeDesignBase64Url(design: WallpaperDesign): string {
  const minimal = {
    vignette: design.vignette,
    clock: design.clock || DEFAULT_CLOCK_CONFIG,
  };
  const json = JSON.stringify(minimal);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export const LiveWallpaperModal: React.FC<{
  open: boolean;
  onClose: () => void;
  design: WallpaperDesign;
  activeBgImage: string;
  now: Date;
}> = ({ open, onClose, design, activeBgImage, now }) => {
  const [fullscreenLive, setFullscreenLive] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const clock = design.clock || DEFAULT_CLOCK_CONFIG;
  const activeGradient =
    WALLPAPER_GRADIENTS.find((g) => g.id === design.gradientId) || WALLPAPER_GRADIENTS[0];

  useEffect(() => {
    if (!fullscreenLive) return;
    let sentinel: { release: () => Promise<void> } | null = null;
    const nav = navigator as unknown as {
      wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> };
    };
    nav.wakeLock
      ?.request('screen')
      .then((s) => {
        sentinel = s;
      })
      .catch(() => {});
    return () => {
      sentinel?.release().catch(() => {});
    };
  }, [fullscreenLive]);

  const handleShareOrSaveStatic = async (includeClock = true) => {
    setStatusNote(null);
    const res = design.exportResolution || '1440x3200';
    const blob = await exportWallpaperHighResPNG(design, activeBgImage, now, includeClock);
    if (!blob) return;

    const filename = includeClock
      ? `carpedium-clock-${res}-${Date.now()}.png`
      : `carpedium-backdrop-${res}-${Date.now()}.png`;
    const file = new File([blob], filename, { type: 'image/png' });

    const nav = navigator as unknown as {
      canShare?: (data: { files?: File[] }) => boolean;
      share?: (data: { files?: File[]; title?: string; text?: string }) => Promise<void>;
    };

    if (includeClock && nav.canShare?.({ files: [file] }) && nav.share) {
      try {
        await nav.share({
          files: [file],
          title: 'CARPEDIUM Clock Wallpaper',
          text: 'Save or set directly on Lock Screen / Home Screen.',
        });
        return;
      } catch {
        // User cancelled or share unavailable; fall back to direct download
      }
    }

    triggerDownload(blob, filename);
    setStatusNote(
      includeClock
        ? `Saved ${res} PNG to your device! Open Photos / Gallery → tap Share / Use as Wallpaper → Lock Screen & Home Screen.`
        : `Saved clean ${res} backdrop PNG (without static clock). Pick it inside the CARPEDIUM Android Live Clock app!`
    );
  };

  const handleSyncToAndroidApp = () => {
    const b64 = encodeDesignBase64Url(design);
    window.location.href = `carpedium://apply?c=${b64}`;
    setStatusNote(
      'Sent your clock design to CARPEDIUM Live Clock on Android. If the app is not installed yet, tap "Download Android Live APK" first.'
    );
  };

  const handleExportConfigJson = () => {
    const cfg = JSON.stringify({ design, exportedAt: new Date().toISOString() }, null, 2);
    triggerDownload(new Blob([cfg], { type: 'application/json' }), 'carpedium-clock-config.json');
    setStatusNote('Downloaded carpedium-clock-config.json — import it in the Android app.');
  };

  if (fullscreenLive) {
    return (
      <div
        className="fixed inset-0 z-[110] flex items-center justify-center overflow-hidden bg-[#090B14]"
        style={
          design.backgroundMode === 'gradient'
            ? { background: `linear-gradient(155deg, ${activeGradient.from}, ${activeGradient.via}, ${activeGradient.to})` }
            : undefined
        }
      >
        {design.backgroundMode !== 'gradient' && (
          <img
            src={activeBgImage}
            alt="Live Wallpaper"
            className="absolute inset-0 h-full w-full object-cover"
            style={{
              transform: `translate(${design.imageOffsetX}%, ${design.imageOffsetY}%) scale(${design.imageZoom})`,
              filter: design.blur > 0 ? `blur(${design.blur}px)` : undefined,
            }}
          />
        )}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle, transparent 35%, rgba(0,0,0,${design.vignette}) 100%)`,
          }}
        />
        <div className="relative h-full w-full max-w-[460px]">
          <ClockPreviewOverlay
            clock={clock}
            now={now}
            selectedTarget={null}
            onPointerDownTime={() => {}}
            onPointerDownDate={() => {}}
          />
        </div>
        <button
          type="button"
          onClick={() => setFullscreenLive(false)}
          className="fixed right-5 top-5 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/60 px-4 py-2 text-xs font-semibold text-white backdrop-blur hover:bg-black/80"
        >
          <X className="h-4 w-4" /> Exit Live Clock Mode
        </button>
      </div>
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Set Wallpaper on Lock Screen & Home Screen"
      subtitle="Direct static wallpaper share OR installable Android Live Clock Wallpaper APK"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4 text-xs">
        {statusNote && (
          <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-2.5 text-emerald-200">
            {statusNote}
          </div>
        )}

        {/* Option A: Direct Lock / Home Screen Static PNG */}
        <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="flex items-center gap-1.5 font-bold text-sky-300">
                <Share2 className="h-4 w-4" /> Option 1 — Set Static Clock Wallpaper (iPhone &amp; Android)
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                Opens your phone&apos;s Share / Save Sheet with the full-res <strong>{design.exportResolution || '1440x3200'}</strong> PNG so you can set it directly on your Lock Screen or Home Screen. *(Static PNGs keep the exported time fixed.)*
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleShareOrSaveStatic(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 font-semibold text-slate-950 hover:bg-sky-400 transition"
          >
            <Share2 className="h-3.5 w-3.5" /> Share / Save Static Wallpaper PNG
          </button>
        </div>

        {/* Option B: Real Installable Android Live Wallpaper APK */}
        <div className="rounded-xl border border-lime-400/40 bg-gradient-to-br from-lime-500/15 via-emerald-500/10 to-transparent p-4 space-y-3">
          <div>
            <p className="flex items-center gap-1.5 font-bold text-lime-300">
              <Smartphone className="h-4 w-4" /> Option 2 — Real Live Ticking Lock &amp; Home Screen (Android APK)
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
              Install the compiled <strong>CARPEDIUM Live Clock</strong> Android app (613 KB) once on your phone — it includes a 1-tap <strong>&ldquo;SET ON LOCK SCREEN / HOME SCREEN&rdquo;</strong> button that runs the live ticking clock natively on Android!
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href="./downloads/carpedium-live-wallpaper.apk"
              download="carpedium-live-wallpaper.apk"
              className="inline-flex items-center gap-1.5 rounded-xl bg-lime-400 px-4 py-2 font-bold text-slate-950 hover:bg-lime-300 transition"
            >
              <Download className="h-3.5 w-3.5" /> Download Android Live APK (613 KB)
            </a>

            <button
              type="button"
              onClick={handleSyncToAndroidApp}
              className="inline-flex items-center gap-1.5 rounded-xl border border-lime-400/40 bg-lime-400/15 px-3.5 py-2 font-semibold text-lime-200 hover:bg-lime-400/25"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Open &amp; Apply in Android App
            </button>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-white/10 pt-2.5">
            <button
              type="button"
              onClick={() => handleShareOrSaveStatic(false)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] text-slate-200 hover:bg-white/10"
            >
              <ImageIcon className="h-3.5 w-3.5 text-emerald-400" /> Save Clean Backdrop (No Clock)
            </button>
            <button
              type="button"
              onClick={handleExportConfigJson}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] text-slate-200 hover:bg-white/10"
            >
              <Sparkles className="h-3.5 w-3.5 text-purple-400" /> Export Clock Config (.json)
            </button>
          </div>
        </div>

        {/* Option C: Fullscreen StandBy Clock Mode */}
        <div className="flex items-center justify-between rounded-xl border border-purple-400/25 bg-purple-500/10 p-3.5">
          <div>
            <p className="font-semibold text-purple-200">Fullscreen PWA Live Clock Mode</p>
            <p className="text-[11px] text-slate-400">Turn your phone screen into a live StandBy desk clock right in the browser.</p>
          </div>
          <button
            type="button"
            onClick={() => setFullscreenLive(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-purple-500 px-3.5 py-2 font-semibold text-white hover:bg-purple-400"
          >
            <Maximize2 className="h-3.5 w-3.5" /> Launch
          </button>
        </div>
      </div>
    </Modal>
  );
};
