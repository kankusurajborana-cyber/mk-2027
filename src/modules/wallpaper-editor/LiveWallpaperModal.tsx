import React, { useEffect, useState } from 'react';
import { Code2, Download, Info, Maximize2, Smartphone, X } from 'lucide-react';
import type { WallpaperDesign } from '../../types/lifeos';
import { DEFAULT_CLOCK_CONFIG } from './clockPresets';
import { ClockPreviewOverlay } from './ClockPreviewOverlay';
import { WALLPAPER_GRADIENTS } from './clockRenderer';
import { triggerDownload } from '../../services/exportService';
import { Modal } from '../../components/ui/Primitives';

function generateAndroidKotlinService(design: WallpaperDesign): string {
  const clock = design.clock || DEFAULT_CLOCK_CONFIG;
  return `package com.carpedium.livewallpaper

import android.graphics.*
import android.os.Handler
import android.os.Looper
import android.service.wallpaper.WallpaperService
import android.view.SurfaceHolder
import java.text.SimpleDateFormat
import java.util.*

/**
 * CARPEDIUM Live Clock WallpaperService for Android
 * Template: ${clock.templateId} (${clock.category})
 * Drop this into an Android Studio project and declare the WallpaperService in AndroidManifest.xml.
 */
class CarpediumClockWallpaperService : WallpaperService() {
    override fun onCreateEngine(): Engine = ClockEngine()

    inner class ClockEngine : Engine() {
        private val handler = Handler(Looper.getMainLooper())
        private val timeFormatPattern = "${clock.timeFormat === '12h' ? (clock.showSeconds ? 'hh:mm:ss a' : 'hh:mm a') : clock.showSeconds ? 'HH:mm:ss' : 'HH:mm'}"
        private val tzId = "${clock.timezone === 'local' ? '' : clock.timezone}"
        private var visible = false

        private val drawRunner = object : Runnable {
            override fun run() {
                drawFrame()
                if (visible) handler.postDelayed(this, ${clock.showSeconds ? 1000 : 15000})
            }
        }

        override fun onVisibilityChanged(isVisible: Boolean) {
            visible = isVisible
            handler.removeCallbacks(drawRunner)
            if (visible) handler.post(drawRunner)
        }

        override fun onSurfaceDestroyed(holder: SurfaceHolder) {
            super.onSurfaceDestroyed(holder)
            visible = false
            handler.removeCallbacks(drawRunner)
        }

        private fun drawFrame() {
            val holder = surfaceHolder
            var canvas: Canvas? = null
            try {
                canvas = holder.lockCanvas()
                if (canvas != null) {
                    val w = canvas.width.toFloat()
                    val h = canvas.height.toFloat()
                    canvas.drawColor(Color.parseColor("#090B14"))

                    val now = Date()
                    val tz = if (tzId.isNotEmpty()) TimeZone.getTimeZone(tzId) else TimeZone.getDefault()
                    val timeFmt = SimpleDateFormat(timeFormatPattern, Locale.US).apply { timeZone = tz }
                    val dateFmt = SimpleDateFormat("EEEE · MMM dd", Locale.US).apply { timeZone = tz }

                    val timePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        textSize = w * ${(clock.timeFontSize / 320).toFixed(3)}f
                        typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
                        textAlign = Paint.Align.CENTER
                        color = Color.parseColor("${clock.color}")
                        ${clock.shadow ? `setShadowLayer(24f, 0f, 8f, Color.BLACK)` : ''}
                    }
                    canvas.drawText(timeFmt.format(now), w * ${(clock.timeX / 100).toFixed(2)}f, h * ${(clock.timeY / 100).toFixed(2)}f, timePaint)

                    ${
                      clock.showDate
                        ? `val datePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        textSize = w * ${(clock.dateFontSize / 320).toFixed(3)}f
                        textAlign = Paint.Align.CENTER
                        color = Color.parseColor("${clock.secondaryColor}")
                    }
                    canvas.drawText(dateFmt.format(now).uppercase(), w * ${(clock.dateX / 100).toFixed(2)}f, h * ${(clock.dateY / 100).toFixed(2)}f, datePaint)`
                        : ''
                    }
                }
            } finally {
                if (canvas != null) holder.unlockCanvasAndPost(canvas)
            }
        }
    }
}
`;
}

export const LiveWallpaperModal: React.FC<{
  open: boolean;
  onClose: () => void;
  design: WallpaperDesign;
  activeBgImage: string;
  now: Date;
}> = ({ open, onClose, design, activeBgImage, now }) => {
  const [fullscreenLive, setFullscreenLive] = useState(false);
  const clock = design.clock || DEFAULT_CLOCK_CONFIG;
  const activeGradient =
    WALLPAPER_GRADIENTS.find((g) => g.id === design.gradientId) || WALLPAPER_GRADIENTS[0];

  // Request Screen Wake Lock while in Live Clock StandBy Mode
  useEffect(() => {
    if (!fullscreenLive) return;
    let sentinel: { release: () => Promise<void> } | null = null;
    const nav = navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } };
    nav.wakeLock?.request('screen').then((s) => {
      sentinel = s;
    }).catch(() => {});
    return () => {
      sentinel?.release().catch(() => {});
    };
  }, [fullscreenLive]);

  const downloadAndroidKit = () => {
    const kt = generateAndroidKotlinService(design);
    triggerDownload(new Blob([kt], { type: 'text/plain' }), 'CarpediumClockWallpaperService.kt');
    const cfg = JSON.stringify({ design, exportedAt: new Date().toISOString() }, null, 2);
    setTimeout(() => {
      triggerDownload(new Blob([cfg], { type: 'application/json' }), 'carpedium-clock-config.json');
    }, 250);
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
      title="Static vs Live Clock Wallpaper"
      subtitle="Understand PNG export vs real Android live wallpaper options"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4 text-xs">
        <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 p-4 space-y-1.5">
          <p className="flex items-center gap-1.5 font-bold text-sky-300">
            <Info className="h-4 w-4" /> A. Static Clock Wallpaper (PNG Export)
          </p>
          <p className="leading-relaxed text-slate-300">
            A normal PNG image exported from a web browser permanently bakes the current clock reading into pixels at <strong>1440×3200</strong> or <strong>2160×3840</strong>. It looks razor-sharp on any iPhone or Android lock screen, but a static PNG cannot update its time afterwards.
          </p>
        </div>

        <div className="rounded-xl border border-lime-400/30 bg-lime-500/10 p-4 space-y-3">
          <p className="flex items-center gap-1.5 font-bold text-lime-300">
            <Smartphone className="h-4 w-4" /> B. Live Clock Wallpaper Solutions
          </p>
          <p className="leading-relaxed text-slate-300">
            To run a truly ticking live clock wallpaper on Android, Android requires a native <code>WallpaperService</code> app (browsers cannot directly register an OS live wallpaper service). CARPEDIUM gives you two real options right here:
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setFullscreenLive(true)}
              className="flex flex-col items-start gap-1.5 rounded-xl border border-purple-400/35 bg-purple-500/15 p-3.5 text-left hover:bg-purple-500/25 transition"
            >
              <span className="inline-flex items-center gap-1.5 font-bold text-purple-200">
                <Maximize2 className="h-4 w-4" /> Launch PWA Live Clock Mode
              </span>
              <span className="text-[11px] text-slate-300">
                Full-screen live ticking clock using your exact design (great for desk StandBy / charging docks).
              </span>
            </button>

            <button
              type="button"
              onClick={downloadAndroidKit}
              className="flex flex-col items-start gap-1.5 rounded-xl border border-lime-400/35 bg-lime-500/15 p-3.5 text-left hover:bg-lime-500/25 transition"
            >
              <span className="inline-flex items-center gap-1.5 font-bold text-lime-200">
                <Code2 className="h-4 w-4" /> Export Android Live Wallpaper Kit
              </span>
              <span className="text-[11px] text-slate-300">
                Downloads ready-to-compile Kotlin <code>WallpaperService</code> + your exact clock config JSON.
              </span>
            </button>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 font-semibold text-white hover:bg-white/20"
          >
            <Download className="h-3.5 w-3.5 hidden" /> Close
          </button>
        </div>
      </div>
    </Modal>
  );
};
