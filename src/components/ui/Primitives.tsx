import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Cloud, CloudOff, Loader2, AlertTriangle, X } from 'lucide-react';
import type { SyncState } from '../../types/lifeos';
import { resolveMediaUrl } from '../../services/mediaService';

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({ children, className = '', onClick }) => (
  <div
    onClick={onClick}
    className={`os-card p-5 transition-colors duration-200 ${onClick ? 'cursor-pointer hover:border-sky-400/30' : ''} ${className}`}
  >
    {children}
  </div>
);

export const TiltCard: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  return (
    <div
      ref={ref}
      onMouseMove={(e) => {
        if (!ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        setTilt({ rx: -y * 5, ry: x * 5 });
      }}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: 'transform 180ms ease-out',
      }}
      className={`os-card ${className}`}
    >
      {children}
    </div>
  );
};

export const ProgressRing: React.FC<{
  value: number; // 0-100
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
  sublabel?: string;
}> = ({ value, size = 84, strokeWidth = 7, color = '#38BDF8', label, sublabel }) => {
  const clamped = Math.max(0, Math.min(100, value));
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="transparent"
          stroke="currentColor"
          strokeOpacity={0.1}
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="transparent"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.85, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-sm font-semibold tabular-nums">{label ?? `${Math.round(clamped)}%`}</span>
        {sublabel && <span className="text-[10px] text-slate-400">{sublabel}</span>}
      </div>
    </div>
  );
};

export const AnimatedNumber: React.FC<{
  value: number;
  formatter?: (val: number) => string;
  className?: string;
}> = ({ value, formatter = (v) => Math.round(v).toLocaleString('en-IN'), className = '' }) => {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const diff = value - start;
    if (diff === 0) return;
    const duration = 450;
    const startTs = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTs) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(start + diff * eased);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prevRef.current = value;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span className={`tabular-nums ${className}`}>{formatter(display)}</span>;
};

export const Skeleton: React.FC<{ className?: string }> = ({ className = 'h-6 w-full' }) => (
  <div className={`animate-pulse rounded-lg bg-slate-400/10 ${className}`} />
);

export const SyncIndicator: React.FC<{
  state: SyncState;
  isCloudConnected: boolean;
  onRetry?: () => void;
}> = ({ state, isCloudConnected, onRetry }) => {
  const config: Record<SyncState, { icon: React.ReactNode; label: string; cls: string }> = {
    saved: {
      icon: isCloudConnected ? <Cloud className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />,
      label: isCloudConnected ? 'Synced' : 'Saved locally',
      cls: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    },
    saving: {
      icon: <Loader2 className="h-3.5 w-3.5 animate-spin" />,
      label: 'Saving…',
      cls: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
    },
    syncing: {
      icon: <Loader2 className="h-3.5 w-3.5 animate-spin" />,
      label: 'Syncing…',
      cls: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
    },
    offline: {
      icon: <CloudOff className="h-3.5 w-3.5" />,
      label: 'Offline (Draft safe)',
      cls: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    },
    error: {
      icon: <AlertTriangle className="h-3.5 w-3.5" />,
      label: 'Sync error — retry',
      cls: 'text-rose-400 bg-rose-500/10 border-rose-500/20 cursor-pointer',
    },
  };

  const current = config[state];
  return (
    <button
      type="button"
      onClick={state === 'error' || !isCloudConnected ? onRetry : undefined}
      title={isCloudConnected ? 'Cloud & IndexedDB sync status' : 'Stored locally in IndexedDB'}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${current.cls}`}
    >
      {current.icon}
      <span className="hidden sm:inline">{current.label}</span>
    </button>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, maxWidth = 'max-w-xl', children }) => (
  <AnimatePresence>
    {open && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className={`relative z-10 w-full ${maxWidth} max-h-[88vh] overflow-y-auto os-card p-6`}
        >
          <div className="mb-4 flex items-start justify-between gap-4 border-b border-white/10 pb-3">
            <div>
              <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
              {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {children}
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

export const MediaViewer: React.FC<{
  mediaId?: string;
  fallbackSrc?: string;
  kind: 'image' | 'audio' | 'video';
  alt?: string;
  className?: string;
}> = ({ mediaId, fallbackSrc, kind, alt = 'Media', className = '' }) => {
  const [url, setUrl] = useState<string | null>(fallbackSrc || null);

  useEffect(() => {
    let active = true;
    if (mediaId) {
      resolveMediaUrl(mediaId).then((resolved) => {
        if (active && resolved) setUrl(resolved);
      });
    } else if (fallbackSrc) {
      setUrl(fallbackSrc);
    }
    return () => {
      active = false;
    };
  }, [mediaId, fallbackSrc]);

  if (!url) return null;
  if (kind === 'image') {
    return <img src={url} alt={alt} className={className} loading="lazy" />;
  }
  if (kind === 'audio') {
    return <audio src={url} controls className={`w-full ${className}`} />;
  }
  return <video src={url} controls playsInline className={`w-full rounded-xl ${className}`} />;
};
