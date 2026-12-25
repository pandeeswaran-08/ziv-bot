import { useEffect, useState } from 'react';

interface SplashScreenProps {
  onDone: () => void;
}

export function SplashScreen({ onDone }: SplashScreenProps) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 950);
    const doneTimer = window.setTimeout(onDone, 1300);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div
      className={`fixed inset-0 z-50 bg-background flex flex-col items-center justify-center gap-4 transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="relative flex items-center justify-center">
        <div className="w-24 h-24 rounded-3xl bg-primary/15 border border-primary/40 flex items-center justify-center shadow-[0_0_40px_rgba(255,184,112,0.22)] animate-pulse">
          <svg
            viewBox="0 0 24 24"
            className="w-12 h-12 text-primary"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z" />
          </svg>
        </div>
      </div>
      <div className="flex flex-col items-center gap-1">
        <span className="font-headline text-headline-lg text-on-surface tracking-tight">ZIV Mini</span>
        <span className="font-label text-[11px] tracking-widest text-on-surface-variant uppercase">
          Personal Assistant
        </span>
      </div>
    </div>
  );
}
