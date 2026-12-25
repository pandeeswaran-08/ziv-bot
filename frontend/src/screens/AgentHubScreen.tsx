import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ParticleBust } from '../components/ParticleBust';
import { BottomNav } from '../components/BottomNav';
import { useTheme } from '../components/ThemeContext';
import { useAuth } from '../components/AuthContext';

export function AgentHubScreen() {
  const { isDark, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();
  const [rippleKey, setRippleKey] = useState(0);

  return (
    <div className="min-h-[100dvh] w-full flex flex-col justify-between relative overflow-x-hidden">
      {/* Compact Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between px-page-margin py-gutter-sm bg-background/85 backdrop-blur-md">
        <span className="font-headline text-headline-md text-on-surface tracking-tight">ZIV Mini</span>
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
          <button
            type="button"
            aria-label={`Sign out (${user?.name ?? 'Account'})`}
            onClick={signOut}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container text-on-surface-variant border border-outline-variant transition-colors duration-state-change hover:text-error hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-title-md">logout</span>
          </button>
        </div>
      </header>

      {/* Main Content — Clean Centerpiece */}
      <main className="flex-1 flex flex-col px-page-margin pb-gutter-md gap-gutter-md">
        <section
          aria-label="ZIV Mini visual"
          onClick={() => setRippleKey((k) => k + 1)}
          className="relative flex-1 min-h-[340px] flex items-center justify-center rounded-xl bg-surface-container-lowest border border-outline-variant/60 overflow-hidden cursor-pointer"
        >
          <ParticleBust
            state="idle"
            rippleKey={rippleKey}
            rippleStrength={0.9}
            slotClassName="relative w-full h-[320px] pointer-events-none"
          />
        </section>

        <section className="flex flex-col items-center gap-gutter-sm pb-gutter-xs">
          <div className="flex items-center justify-center flex-wrap gap-gutter-xs">
            <Link
              to="/chat"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary text-on-primary px-4 py-2 font-label text-label-sm shadow-sm"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                forum
              </span>
              <span>Chat</span>
            </Link>
            <Link
              to="/voice"
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-container border border-outline-variant px-4 py-2 font-label text-label-sm text-on-surface hover:border-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[16px] text-tertiary" aria-hidden="true">
                mic
              </span>
              <span>Voice</span>
            </Link>
            <Link
              to="/tasks"
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-container border border-outline-variant px-4 py-2 font-label text-label-sm text-on-surface hover:border-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                insights
              </span>
              <span>Daily</span>
            </Link>
            <Link
              to="/music"
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-container border border-outline-variant px-4 py-2 font-label text-label-sm text-on-surface hover:border-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                music_note
              </span>
              <span>Music</span>
            </Link>
          </div>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
