import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ThreeAmbientCanvas } from '../3d/ThreeAmbientCanvas';

export const IntroLoader: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const start = performance.now();
    const duration = 1250;
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min(100, ((now - start) / duration) * 100);
      setProgress(p);
      if (p < 100) {
        raf = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          setVisible(false);
          setTimeout(onComplete, 350);
        }, 180);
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
          transition={{ duration: 0.4, ease: 'easeInOut' }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#090B10] text-[#F4F6FA]"
        >
          <ThreeAmbientCanvas className="absolute inset-0" particleCount={140} accentHex={0x38bdf8} />
          <div className="relative z-10 flex flex-col items-center px-6 text-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-white/15 bg-white/[0.03] shadow-2xl backdrop-blur-xl"
            >
              <svg viewBox="0 0 64 64" className="h-11 w-11" fill="none">
                <circle cx="32" cy="32" r="26" stroke="#38BDF8" strokeOpacity="0.3" strokeWidth="1.2" />
                <path d="M16 42V22L26 35L36 22V42" stroke="#F4F6FA" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M42 22V42M42 32L50 22M44 30L51 42" stroke="#E2B76E" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.45 }}
            >
              <p className="font-mono text-[11px] tracking-[0.38em] text-sky-400/90 uppercase">
                MK 2027
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-[0.14em] sm:text-4xl">
                MY LIFE OS
              </h1>
              <p className="mt-2.5 text-xs tracking-[0.22em] text-slate-400 uppercase">
                BUILD YOURSELF. TRACK YOUR JOURNEY. LIVE YOUR DREAMS.
              </p>
            </motion.div>

            <div className="mt-9 w-56 overflow-hidden rounded-full bg-white/10 p-[1px]">
              <div
                className="h-1 rounded-full bg-gradient-to-r from-sky-400 via-slate-200 to-[#E2B76E] transition-all duration-75"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-3 font-mono text-[10px] text-slate-500">
              INITIALIZING LOCAL VAULT &amp; SYNC ENGINE · {Math.round(progress)}%
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
