import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ParticleBust } from '../components/ParticleBust';
import { BottomNav } from '../components/BottomNav';
import { useTheme } from '../components/ThemeContext';
import { useAuth } from '../components/AuthContext';

const QUICK_CARDS = [
  {
    to: '/chat',
    title: 'Chat',
    subtitle: 'Ask anything',
    icon: 'forum',
    accent: 'text-primary bg-primary/15 border-primary/30',
  },
  {
    to: '/voice',
    title: 'Voice',
    subtitle: 'Talk hands-free',
    icon: 'mic',
    accent: 'text-tertiary bg-tertiary/15 border-tertiary/30',
  },
  {
    to: '/tasks',
    title: 'Daily',
    subtitle: 'Routine & alarms',
    icon: 'insights',
    accent: 'text-success bg-success/15 border-success/30',
  },
  {
    to: '/music',
    title: 'Music',
    subtitle: 'Playlists & audio',
    icon: 'music_note',
    accent: 'text-secondary bg-secondary/15 border-secondary/30',
  },
] as const;

export function AgentHubScreen() {
  const { isDark, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [rippleKey, setRippleKey] = useState(0);

  return (
    <div className="min-h-[100dvh] w-full flex flex-col justify-between relative overflow-x-hidden">
      {/* Compact Header with Cloud Logo */}
      <header className="sticky top-0 z-20 flex items-center justify-between px-page-margin py-gutter-sm bg-background/85 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-primary/15 border border-primary/35 text-primary">
            <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="currentColor" aria-hidden="true">
              <path d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z" />
            </svg>
          </span>
          <span className="font-headline text-headline-md text-on-surface tracking-tight">ZIV Mini</span>
        </div>
        <div className="flex items-center gap-gutter-xs">
          <button
            type="button"
            aria-label={isDark ? 'Switch to day mode' : 'Switch to night mode'}
            onClick={toggleTheme}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container text-primary border border-outline-variant transition-colors duration-state-change hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-title-md">
              {isDark ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
          <Link
            to="/profile"
            aria-label={`Profile (${user?.name ?? 'Account'})`}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container text-on-surface-variant border border-outline-variant transition-colors duration-state-change hover:text-primary hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-title-md">person</span>
          </Link>
        </div>
      </header>

      {/* Main Content — Centerpiece + Optimized 2x2 Quick Cards */}
      <main className="flex-1 flex flex-col px-page-margin pb-gutter-sm gap-gutter-md">
        <section
          aria-label="ZIV Mini visual"
          onClick={() => setRippleKey((k) => k + 1)}
          className="relative flex-1 min-h-[260px] flex items-center justify-center rounded-2xl bg-surface-container-lowest border border-outline-variant/60 overflow-hidden cursor-pointer"
        >
          <ParticleBust
            state="idle"
            rippleKey={rippleKey}
            rippleStrength={0.9}
            slotClassName="relative w-full h-[250px] pointer-events-none"
          />
        </section>

        <section aria-label="Quick access" className="grid grid-cols-2 gap-2.5">
          {QUICK_CARDS.map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className="group rounded-2xl bg-surface-container border border-outline-variant p-3.5 flex flex-col gap-2.5 shadow-sm hover:border-primary/60 transition-all active:scale-[0.98]"
            >
              <div className="flex items-center justify-between">
                <span className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border ${card.accent}`}>
                  <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                    {card.icon}
                  </span>
                </span>
                <span className="material-symbols-outlined text-[16px] text-on-surface-variant group-hover:text-primary transition-colors">
                  arrow_outward
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-title text-body-md font-semibold text-on-surface leading-tight">
                  {card.title}
                </span>
                <span className="font-label text-[11px] text-on-surface-variant mt-0.5">
                  {card.subtitle}
                </span>
              </div>
            </Link>
          ))}
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
