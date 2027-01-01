import type {
  WallpaperClockConfig,
  WallpaperDesign,
  WallpaperResolution,
} from '../../types/lifeos';
import { getFormattedClockParts } from './clockPresets';

export const WALLPAPER_GRADIENTS: Array<{
  id: string;
  label: string;
  from: string;
  via: string;
  to: string;
}> = [
  { id: 'obsidian-gold', label: 'Obsidian Gold', from: '#090B10', via: '#141926', to: '#2C2214' },
  { id: 'midnight-sky', label: 'Midnight Sky', from: '#070B14', via: '#0E1F38', to: '#0B1320' },
  { id: 'carbon-slate', label: 'Carbon Titanium', from: '#0B0D11', via: '#1C222D', to: '#090B10' },
  { id: 'alpine-emerald', label: 'Deep Emerald', from: '#06110E', via: '#0D2922', to: '#090B10' },
  { id: 'twilight-steel', label: 'Twilight Steel', from: '#0F172A', via: '#1E293B', to: '#090B10' },
  { id: 'aurora-purple', label: 'Aurora Violet', from: '#120824', via: '#1E103C', to: '#090B14' },
];

export function parseResolution(res: WallpaperResolution = '1440x3200'): { W: number; H: number } {
  if (res === '2160x3840') return { W: 2160, H: 3840 };
  return { W: 1440, H: 3200 };
}

function makeFillStyle(
  ctx: CanvasRenderingContext2D,
  clock: WallpaperClockConfig,
  cx: number,
  cy: number,
  span: number
): string | CanvasGradient {
  if (!clock.useGradient) return clock.color;
  const g = ctx.createLinearGradient(cx - span / 2, cy - span / 3, cx + span / 2, cy + span / 3);
  g.addColorStop(0, clock.gradientFrom || clock.color);
  g.addColorStop(1, clock.gradientTo || clock.secondaryColor);
  return g;
}

function applyClockShadow(ctx: CanvasRenderingContext2D, clock: WallpaperClockConfig, scale: number) {
  if (!clock.shadow) return;
  const isNeon = clock.category === 'neon';
  ctx.shadowColor = isNeon
    ? clock.secondaryColor || '#22D3EE'
    : `rgba(0, 0, 0, ${Math.min(0.95, 0.35 + clock.shadowIntensity * 0.6)})`;
  ctx.shadowBlur = Math.round((isNeon ? 24 : 16) * clock.shadowIntensity * scale);
  ctx.shadowOffsetY = isNeon ? 0 : Math.round(5 * clock.shadowIntensity * scale);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function renderClockToCanvas(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  clock: WallpaperClockConfig,
  now: Date
) {
  if (!clock.enabled) return;
  const parts = getFormattedClockParts(now, clock);
  const scale = W / 320;
  const tx = (clock.timeX / 100) * W;
  const ty = (clock.timeY / 100) * H;
  const dx = (clock.dateX / 100) * W;
  const dy = (clock.dateY / 100) * H;

  const tSize = Math.round(clock.timeFontSize * scale);
  const dSize = Math.round(clock.dateFontSize * scale);

  // 1. Render Time Widget by Template
  ctx.save();
  ctx.globalAlpha = clock.opacity;
  applyClockShadow(ctx, clock, scale);

  if (clock.templateId === 'analogue-minimal' || clock.templateId === 'analogue-chronograph') {
    const radius = Math.round(64 * clock.clockScale * scale);
    const isChrono = clock.templateId === 'analogue-chronograph';

    // Dial backdrop
    ctx.beginPath();
    ctx.arc(tx, ty, radius, 0, Math.PI * 2);
    ctx.fillStyle = isChrono ? 'rgba(9, 11, 20, 0.68)' : 'rgba(15, 23, 42, 0.42)';
    ctx.fill();

    // Outer bezel
    ctx.lineWidth = Math.round((isChrono ? 3 : 2) * scale);
    ctx.strokeStyle = makeFillStyle(ctx, clock, tx, ty, radius * 2);
    ctx.stroke();

    if (isChrono) {
      ctx.beginPath();
      ctx.arc(tx, ty, radius * 0.88, 0, Math.PI * 2);
      ctx.lineWidth = Math.round(1 * scale);
      ctx.strokeStyle = clock.secondaryColor;
      ctx.globalAlpha = clock.opacity * 0.5;
      ctx.stroke();
      ctx.globalAlpha = clock.opacity;
    }

    // Hour & minute ticks
    for (let i = 0; i < 60; i++) {
      const angle = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const isHour = i % 5 === 0;
      if (!isChrono && !isHour) continue;
      const inner = radius * (isHour ? 0.78 : 0.88);
      const outer = radius * 0.94;
      ctx.beginPath();
      ctx.moveTo(tx + Math.cos(angle) * inner, ty + Math.sin(angle) * inner);
      ctx.lineTo(tx + Math.cos(angle) * outer, ty + Math.sin(angle) * outer);
      ctx.lineWidth = Math.round((isHour ? 2.4 : 1) * scale);
      ctx.strokeStyle = isHour ? clock.color : clock.secondaryColor;
      ctx.stroke();
    }

    // Hour hand
    const hourAngle = (((parts.hours12 % 12) + parts.minutes / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + Math.cos(hourAngle) * radius * 0.5, ty + Math.sin(hourAngle) * radius * 0.5);
    ctx.lineWidth = Math.round(4.2 * scale);
    ctx.lineCap = 'round';
    ctx.strokeStyle = clock.color;
    ctx.stroke();

    // Minute hand
    const minAngle = ((parts.minutes + parts.seconds / 60) / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + Math.cos(minAngle) * radius * 0.72, ty + Math.sin(minAngle) * radius * 0.72);
    ctx.lineWidth = Math.round(2.6 * scale);
    ctx.strokeStyle = clock.color;
    ctx.stroke();

    // Optional second hand
    if (clock.showSeconds) {
      const secAngle = (parts.seconds / 60) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(tx - Math.cos(secAngle) * radius * 0.14, ty - Math.sin(secAngle) * radius * 0.14);
      ctx.lineTo(tx + Math.cos(secAngle) * radius * 0.8, ty + Math.sin(secAngle) * radius * 0.8);
      ctx.lineWidth = Math.round(1.5 * scale);
      ctx.strokeStyle = clock.secondaryColor;
      ctx.stroke();
    }

    // Center pinion
    ctx.beginPath();
    ctx.arc(tx, ty, Math.round(4 * scale), 0, Math.PI * 2);
    ctx.fillStyle = clock.secondaryColor;
    ctx.fill();
  } else if (clock.templateId === 'neon-hud-ring' || clock.templateId === 'auto-m4-tachometer') {
    const isAuto = clock.templateId === 'auto-m4-tachometer';
    const radius = Math.round(68 * clock.clockScale * scale);

    // Subtle dark backing
    ctx.beginPath();
    ctx.arc(tx, ty, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(7, 10, 18, 0.62)';
    ctx.fill();

    // Track ring
    const startA = isAuto ? Math.PI * 0.75 : -Math.PI / 2;
    const spanA = isAuto ? Math.PI * 1.5 : Math.PI * 2;
    ctx.beginPath();
    ctx.arc(tx, ty, radius * 0.9, startA, startA + spanA);
    ctx.lineWidth = Math.round(5 * scale);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.stroke();

    // Progress arc driven by seconds/minutes
    const frac = clock.showSeconds ? parts.seconds / 60 : parts.minutes / 60;
    ctx.beginPath();
    ctx.arc(tx, ty, radius * 0.9, startA, startA + spanA * Math.max(0.05, frac));
    ctx.lineWidth = Math.round(5 * scale);
    ctx.strokeStyle = makeFillStyle(ctx, clock, tx, ty, radius * 2);
    ctx.stroke();

    if (isAuto) {
      // BMW M tricolor hairline micro-accent inside gauge
      const barW = Math.round(14 * scale);
      const barH = Math.round(2.5 * scale);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(tx - barW * 1.5, ty - radius * 0.5, barW, barH);
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(tx - barW * 0.5, ty - radius * 0.5, barW, barH);
      ctx.fillStyle = '#FB7185';
      ctx.fillRect(tx + barW * 0.5, ty - radius * 0.5, barW, barH);
    }

    // Center digital readout
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${tSize}px "${clock.fontFamily}", sans-serif`;
    ctx.fillStyle = makeFillStyle(ctx, clock, tx, ty, radius * 1.6);
    ctx.fillText(parts.timeMain, tx, ty - (clock.showSeconds || parts.period ? 6 * scale : 0));

    if (clock.showSeconds || parts.period) {
      ctx.font = `600 ${Math.round(12 * scale)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = clock.secondaryColor;
      const sub = [clock.showSeconds ? `:${parts.secondsStr}` : '', parts.period].filter(Boolean).join(' ');
      ctx.fillText(sub, tx, ty + 24 * scale);
    }
  } else if (clock.templateId === 'digital-stacked') {
    const lineH = Math.round(tSize * 0.9);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${tSize}px "${clock.fontFamily}", sans-serif`;
    ctx.fillStyle = makeFillStyle(ctx, clock, tx, ty, tSize * 2);
    ctx.fillText(parts.hoursStr, tx, ty - lineH * 0.5);
    ctx.fillText(parts.minutesStr, tx, ty + lineH * 0.5);
    if (clock.showSeconds || parts.period) {
      ctx.font = `600 ${Math.round(13 * scale)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = clock.secondaryColor;
      ctx.fillText(
        [clock.showSeconds ? `${parts.secondsStr}s` : '', parts.period].filter(Boolean).join(' · '),
        tx,
        ty + lineH * 1.15
      );
    }
  } else {
    // Classic, Glass Pill, Editorial, Vertical Split, Neon Cyber, Lime Carbon
    const mainStr = clock.showSeconds ? `${parts.timeMain}:${parts.secondsStr}` : parts.timeMain;
    const displayStr = parts.period ? `${mainStr} ${parts.period}` : mainStr;
    ctx.font = `800 ${tSize}px "${clock.fontFamily}", sans-serif`;
    const measuredW = ctx.measureText(displayStr).width;

    if (clock.templateId === 'digital-glass-pill') {
      const padX = Math.round(22 * scale);
      const padY = Math.round(14 * scale);
      const boxW = measuredW + padX * 2;
      const boxH = tSize + padY * 2;
      drawRoundedRect(ctx, tx - boxW / 2, ty - boxH / 2, boxW, boxH, Math.round(24 * scale));
      ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
      ctx.fill();
      ctx.lineWidth = Math.round(1.5 * scale);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.stroke();
    } else if (clock.templateId === 'auto-lime-carbon') {
      const barW = Math.max(measuredW, 140 * scale);
      ctx.fillStyle = clock.secondaryColor;
      ctx.fillRect(tx - barW / 2, ty + tSize * 0.56, barW, Math.round(3 * scale));
    } else if (clock.templateId === 'minimal-vertical') {
      ctx.fillStyle = clock.secondaryColor;
      ctx.fillRect(tx - 32 * scale, ty + tSize * 0.56, 64 * scale, Math.round(1.5 * scale));
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = makeFillStyle(ctx, clock, tx, ty, measuredW);
    ctx.fillText(displayStr, tx, ty);
  }
  ctx.restore();

  // 2. Render Independent Date Element
  if (clock.showDate && parts.dateLine) {
    ctx.save();
    ctx.globalAlpha = clock.opacity;
    applyClockShadow(ctx, clock, scale);
    ctx.font = `600 ${dSize}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = clock.secondaryColor || clock.color;
    ctx.fillText(parts.dateLine, dx, dy);
    ctx.restore();
  }
}

export async function exportWallpaperHighResPNG(
  design: WallpaperDesign,
  activeBgImage: string,
  now: Date,
  includeClock = true
): Promise<Blob | null> {
  const resolution: WallpaperResolution = design.exportResolution || '1440x3200';
  const { W, H } = parseResolution(resolution);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const activeGradient =
    WALLPAPER_GRADIENTS.find((g) => g.id === design.gradientId) || WALLPAPER_GRADIENTS[0];

  // 1. Background at full native resolution
  if (design.backgroundMode === 'gradient') {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, activeGradient.from);
    grad.addColorStop(0.5, activeGradient.via);
    grad.addColorStop(1, activeGradient.to);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = '#090B14';
    ctx.fillRect(0, 0, W, H);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Background image failed to load'));
      img.src = activeBgImage;
    });

    ctx.save();
    if (design.blur > 0) {
      ctx.filter = `blur(${Math.round(design.blur * (W / 320))}px)`;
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

  // 2. Ambient glow
  if (design.ambientGlow > 0) {
    const glow = ctx.createRadialGradient(W * 0.5, H * 0.25, 60, W * 0.5, H * 0.25, W * 0.85);
    glow.addColorStop(0, `rgba(168, 85, 247, ${design.ambientGlow * 0.4})`);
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

  // 4. Render Clock & Date at native W x H resolution
  if (includeClock && design.clock) {
    renderClockToCanvas(ctx, W, H, design.clock, now);
  }

  // 5. Render Custom Text Layers scaled natively to W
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
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = Math.round(16 * scale);
        ctx.shadowOffsetY = Math.round(4 * scale);
      }
      const px = (layer.x / 100) * W;
      const py = (layer.y / 100) * H;
      ctx.fillText(layer.text, px, py);
      ctx.restore();
    });

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}
