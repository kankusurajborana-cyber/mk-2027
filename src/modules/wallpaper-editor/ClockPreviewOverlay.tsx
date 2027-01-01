import React from 'react';
import type { WallpaperClockConfig } from '../../types/lifeos';
import { getFormattedClockParts } from './clockPresets';

interface ClockPreviewOverlayProps {
  clock: WallpaperClockConfig;
  now: Date;
  selectedTarget: 'time' | 'date' | null;
  onPointerDownTime: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerDownDate: (e: React.PointerEvent<HTMLDivElement>) => void;
}

export const ClockPreviewOverlay: React.FC<ClockPreviewOverlayProps> = ({
  clock,
  now,
  selectedTarget,
  onPointerDownTime,
  onPointerDownDate,
}) => {
  if (!clock.enabled) return null;
  const parts = getFormattedClockParts(now, clock);

  const textShadowStyle = clock.shadow
    ? clock.category === 'neon'
      ? `0 0 ${Math.round(18 * clock.shadowIntensity)}px ${clock.secondaryColor}`
      : `0 ${Math.round(4 * clock.shadowIntensity)}px ${Math.round(16 * clock.shadowIntensity)}px rgba(0,0,0,0.85)`
    : 'none';

  const gradientTextStyle: React.CSSProperties = clock.useGradient
    ? {
        backgroundImage: `linear-gradient(135deg, ${clock.gradientFrom}, ${clock.gradientTo})`,
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        color: 'transparent',
      }
    : {
        color: clock.color,
      };

  const renderTimeVisual = () => {
    // Analogue Minimal / Chronograph
    if (clock.templateId === 'analogue-minimal' || clock.templateId === 'analogue-chronograph') {
      const size = Math.round(132 * clock.clockScale);
      const isChrono = clock.templateId === 'analogue-chronograph';
      const hourDeg = ((parts.hours12 % 12) + parts.minutes / 60) * 30;
      const minDeg = (parts.minutes + parts.seconds / 60) * 6;
      const secDeg = parts.seconds * 6;

      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 140 140"
          style={{ filter: clock.shadow ? `drop-shadow(0 6px 14px rgba(0,0,0,${clock.shadowIntensity}))` : undefined }}
        >
          <defs>
            <linearGradient id="dialGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={clock.useGradient ? clock.gradientFrom : clock.color} />
              <stop offset="100%" stopColor={clock.useGradient ? clock.gradientTo : clock.secondaryColor} />
            </linearGradient>
          </defs>
          <circle
            cx="70"
            cy="70"
            r="64"
            fill={isChrono ? 'rgba(9,11,20,0.68)' : 'rgba(15,23,42,0.42)'}
            stroke="url(#dialGrad)"
            strokeWidth={isChrono ? '3' : '2'}
          />
          {isChrono && (
            <circle cx="70" cy="70" r="56" fill="none" stroke={clock.secondaryColor} strokeOpacity="0.45" strokeWidth="1" />
          )}
          {Array.from({ length: 60 }, (_, i) => {
            const isHour = i % 5 === 0;
            if (!isChrono && !isHour) return null;
            const ang = (i * 6 * Math.PI) / 180;
            const r1 = isHour ? 50 : 56;
            const r2 = 60;
            return (
              <line
                key={i}
                x1={70 + Math.sin(ang) * r1}
                y1={70 - Math.cos(ang) * r1}
                x2={70 + Math.sin(ang) * r2}
                y2={70 - Math.cos(ang) * r2}
                stroke={isHour ? clock.color : clock.secondaryColor}
                strokeWidth={isHour ? '2.2' : '1'}
              />
            );
          })}
          {/* Hour Hand */}
          <line
            x1="70"
            y1="70"
            x2={70 + Math.sin((hourDeg * Math.PI) / 180) * 32}
            y2={70 - Math.cos((hourDeg * Math.PI) / 180) * 32}
            stroke={clock.color}
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Minute Hand */}
          <line
            x1="70"
            y1="70"
            x2={70 + Math.sin((minDeg * Math.PI) / 180) * 46}
            y2={70 - Math.cos((minDeg * Math.PI) / 180) * 46}
            stroke={clock.color}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Second Hand */}
          {clock.showSeconds && (
            <line
              x1={70 - Math.sin((secDeg * Math.PI) / 180) * 10}
              y1={70 + Math.cos((secDeg * Math.PI) / 180) * 10}
              x2={70 + Math.sin((secDeg * Math.PI) / 180) * 52}
              y2={70 - Math.cos((secDeg * Math.PI) / 180) * 52}
              stroke={clock.secondaryColor}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          )}
          <circle cx="70" cy="70" r="3.8" fill={clock.secondaryColor} />
        </svg>
      );
    }

    // Neon HUD Ring / BMW M4 Tachometer Gauge
    if (clock.templateId === 'neon-hud-ring' || clock.templateId === 'auto-m4-tachometer') {
      const isAuto = clock.templateId === 'auto-m4-tachometer';
      const size = Math.round(140 * clock.clockScale);
      const r = 58;
      const circ = 2 * Math.PI * r;
      const frac = clock.showSeconds ? parts.seconds / 60 : parts.minutes / 60;
      const dashLen = isAuto ? circ * 0.75 : circ;
      const fillLen = dashLen * Math.max(0.05, frac);

      return (
        <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
          <svg width={size} height={size} viewBox="0 0 140 140">
            <defs>
              <linearGradient id="hudGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={clock.useGradient ? clock.gradientFrom : clock.color} />
                <stop offset="100%" stopColor={clock.useGradient ? clock.gradientTo : clock.secondaryColor} />
              </linearGradient>
            </defs>
            <circle cx="70" cy="70" r="62" fill="rgba(7,10,18,0.62)" />
            <circle
              cx="70"
              cy="70"
              r={r}
              fill="none"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={`${dashLen} ${circ}`}
              transform={isAuto ? 'rotate(135 70 70)' : 'rotate(-90 70 70)'}
            />
            <circle
              cx="70"
              cy="70"
              r={r}
              fill="none"
              stroke="url(#hudGrad)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={`${fillLen} ${circ}`}
              transform={isAuto ? 'rotate(135 70 70)' : 'rotate(-90 70 70)'}
            />
            {isAuto && (
              <g>
                <rect x="49" y="34" width="14" height="2.5" fill="#38BDF8" />
                <rect x="63" y="34" width="14" height="2.5" fill="#1D4ED8" />
                <rect x="77" y="34" width="14" height="2.5" fill="#FB7185" />
              </g>
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span
              className="font-bold leading-none tabular-nums"
              style={{
                fontFamily: clock.fontFamily,
                fontSize: `${Math.round(clock.timeFontSize * 0.72)}px`,
                ...gradientTextStyle,
                textShadow: textShadowStyle,
              }}
            >
              {parts.timeMain}
            </span>
            {(clock.showSeconds || parts.period) && (
              <span
                className="mt-1 font-mono text-[11px] font-semibold"
                style={{ color: clock.secondaryColor }}
              >
                {[clock.showSeconds ? `:${parts.secondsStr}` : '', parts.period].filter(Boolean).join(' ')}
              </span>
            )}
          </div>
        </div>
      );
    }

    // Stacked Two-Line Digital
    if (clock.templateId === 'digital-stacked') {
      return (
        <div className="text-center leading-[0.88] tabular-nums" style={{ fontFamily: clock.fontFamily }}>
          <div style={{ fontSize: `${clock.timeFontSize}px`, fontWeight: 800, ...gradientTextStyle, textShadow: textShadowStyle }}>
            <div>{parts.hoursStr}</div>
            <div>{parts.minutesStr}</div>
          </div>
          {(clock.showSeconds || parts.period) && (
            <div className="mt-1 font-mono text-xs font-semibold" style={{ color: clock.secondaryColor }}>
              {[clock.showSeconds ? `${parts.secondsStr}s` : '', parts.period].filter(Boolean).join(' · ')}
            </div>
          )}
        </div>
      );
    }

    // Digital Classic, Glass Pill, Minimalist Editorial/Vertical, Neon Cyber, Lime Carbon
    const mainStr = clock.showSeconds ? `${parts.timeMain}:${parts.secondsStr}` : parts.timeMain;
    const displayStr = parts.period ? `${mainStr} ${parts.period}` : mainStr;

    return (
      <div
        className={`text-center whitespace-nowrap tabular-nums ${
          clock.templateId === 'digital-glass-pill'
            ? 'rounded-3xl border border-white/25 bg-slate-950/55 px-5 py-3 backdrop-blur-md'
            : ''
        }`}
      >
        <div
          style={{
            fontFamily: clock.fontFamily,
            fontSize: `${clock.timeFontSize}px`,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: clock.templateId === 'minimal-editorial' ? '2px' : '-0.5px',
            ...gradientTextStyle,
            textShadow: textShadowStyle,
          }}
        >
          {displayStr}
        </div>
        {clock.templateId === 'auto-lime-carbon' && (
          <div className="mx-auto mt-1.5 h-[3px] w-36 rounded-full" style={{ background: clock.secondaryColor }} />
        )}
        {clock.templateId === 'minimal-vertical' && (
          <div className="mx-auto mt-2 h-[1.5px] w-16" style={{ background: clock.secondaryColor }} />
        )}
      </div>
    );
  };

  return (
    <>
      {/* Draggable Time Node */}
      <div
        onPointerDown={onPointerDownTime}
        style={{
          left: `${clock.timeX}%`,
          top: `${clock.timeY}%`,
          transform: 'translate(-50%, -50%)',
          opacity: clock.opacity,
        }}
        className={`absolute z-10 cursor-move select-none rounded-xl p-1 transition-shadow ${
          selectedTarget === 'time' ? 'ring-2 ring-lime-400/80' : 'hover:ring-1 hover:ring-white/40'
        }`}
        title="Drag to move Clock"
      >
        {renderTimeVisual()}
      </div>

      {/* Independent Draggable Date Node */}
      {clock.showDate && parts.dateLine && (
        <div
          onPointerDown={onPointerDownDate}
          style={{
            left: `${clock.dateX}%`,
            top: `${clock.dateY}%`,
            transform: 'translate(-50%, -50%)',
            opacity: clock.opacity,
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: `${clock.dateFontSize}px`,
            color: clock.secondaryColor || clock.color,
            textShadow: textShadowStyle,
          }}
          className={`absolute z-10 cursor-move select-none whitespace-nowrap rounded-lg px-2 py-0.5 font-semibold tracking-widest ${
            selectedTarget === 'date' ? 'ring-2 ring-sky-400/80' : 'hover:ring-1 hover:ring-white/40'
          }`}
          title="Drag to move Date independently"
        >
          {parts.dateLine}
        </div>
      )}
    </>
  );
};
