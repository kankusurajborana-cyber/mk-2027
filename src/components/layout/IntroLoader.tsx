import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ThreeAmbientCanvas } from '../3d/ThreeAmbientCanvas';

export const IntroLoader: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const start = performance.now();
    const duration = 1150;
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min(100, ((now - start) / duration) * 100);
      setProgress(p);
      if (p < 100) {
        raf = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          setVisible(false);
          setTimeout(onComplete, 320);
        }, 160);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.36, ease: 'easeInOut' }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#090B14] text-[#F8FAFC]"
        >
          <ThreeAmbientCanvas className="absolute inset-0" particleCount={165} accentHex={0xa855f7} />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(168,85,247,0.22),transparent_55%),radial-gradient(circle_at_75%_75%,rgba(16,185,129,0.16),transparent_55%)]" />

          <div className="relative z-10 flex flex-col items-center px-6 text-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.85, rotate: -6 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-white/20 bg-gradient-to-br from-purple-500/25 via-sky-500/20 to-lime-400/20 shadow-2xl backdrop-blur-xl"
            >
              <svg viewBox="0 0 64 64" className="h-11 w-11" fill="none">
                <circle cx="32" cy="32" r="25" stroke="url(#cg)" strokeWidth="2.5" />
                <path d="M40 21C36.5 17.5 30 17 25 20.5C19.5 24.5 19 33 23 39C27 45 35.5 46 41 41" stroke="#F8FAFC" strokeWidth="4" strokeLinecap="round" />
                <circle cx="43" cy="32" r="3.5" fill="#A3E635" />
                <defs>
                  <linearGradient id="cg" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#A855F7" />
                    <stop offset="0.5" stopColor="#38BDF8" />
                    <stop offset="1" stopColor="#84CC16" />
                  </linearGradient>
                </defs>
              </svg>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12, duration: 0.42 }}
            >
              <p className="font-mono text-[11px] tracking-[0.38em] text-purple-300 uppercase">
                PERSONAL LIFE OPERATING SYSTEM
              </p>
              <h1 className="mt-2 font-display text-4xl font-extrabold tracking-[0.16em] text-white sm:text-5xl">
                CARPEDIUM
              </h1>
              <p className="mt-3 text-xs font-medium tracking-[0.26em] text-emerald-300/90 uppercase">
                SEIZE THE DAY. BUILD YOUR FUTURE.
              </p>
            </motion.div>

            <div className="mt-9 w-60 overflow-hidden rounded-full bg-white/10 p-[1px]">
              <div
                className="h-1.5 rounded-full bg-gradient-to-r from-purple-500 via-sky-400 via-emerald-400 to-lime-400 transition-all duration-75"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-3 font-mono text-[10px] text-slate-400">
              HYDRATING LOCAL VAULT &amp; MODULES · {Math.round(progress)}%
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
