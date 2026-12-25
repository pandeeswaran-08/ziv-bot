import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MiniParticleAvatar } from '../components/MiniParticleAvatar';
import { BottomNav } from '../components/BottomNav';
import { API_BASE_URL } from '../services/apiConfig';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const MODES = [
  { name: 'Balanced', desc: 'Great for everyday help' },
  { name: 'Deep', desc: 'Best for detailed answers' },
  { name: 'Quick', desc: 'Fast, short answers' },
];

export function ChatScreen() {
  const [modeOpen, setModeOpen] = useState(false);
  const [selectedMode, setSelectedMode] = useState(MODES[0]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [pulseKey, setPulseKey] = useState(0);
  const [isThinking, setIsThinking] = useState(false);
  const [thinkingLabel, setThinkingLabel] = useState('Thinking...');
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const thinkingTimersRef = useRef<number[]>([]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const clearThinkingTimers = () => {
    thinkingTimersRef.current.forEach((id) => window.clearTimeout(id));
    thinkingTimersRef.current = [];
  };

  useEffect(() => () => clearThinkingTimers(), []);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isThinking || !isOnline) return;
    clearThinkingTimers();
    setPulseKey((k) => k + 1);
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    const historyPayload = messages.slice(-10).map((m) => ({
      role: m.role,
      content: m.text,
    }));
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);
    setThinkingLabel('Thinking...');

    thinkingTimersRef.current.push(
      window.setTimeout(() => setThinkingLabel('Checking your question...'), 900)
    );

    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/chat/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          mode: selectedMode.name,
          history: historyPayload,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.reply) {
        throw new Error(data?.error?.message || 'Unable to reply right now.');
      }
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now() + 1}`, role: 'assistant', text: data.reply },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach ZIV Mini right now.';
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now() + 1}`,
          role: 'assistant',
          text: `${msg} Make sure your connection is active and try again.`,
        },
      ]);
    } finally {
      clearThinkingTimers();
      setIsThinking(false);
      setPulseKey((k) => k + 1);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col relative overflow-x-hidden">
      {/* Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between px-page-margin py-gutter-sm bg-background/90 backdrop-blur-md border-b border-outline-variant/40">
        <Link
          to="/"
          aria-label="Back to home"
          className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container text-on-surface border border-outline-variant hover:bg-surface-container-high transition-colors"
        >
          <span className="material-symbols-outlined text-title-md">arrow_back</span>
        </Link>

        <div className="relative">
          <button
            type="button"
            aria-expanded={modeOpen}
            onClick={() => setModeOpen((o) => !o)}
            className="inline-flex items-center gap-1 rounded-full bg-surface-container border border-outline-variant px-3 py-1 hover:bg-surface-container-high transition-colors"
          >
            <span className="font-headline text-body-md font-semibold text-on-surface">ZIV Mini</span>
            <span className="font-label text-label-sm text-primary">{selectedMode.name}</span>
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant" aria-hidden="true">
              keyboard_arrow_down
            </span>
          </button>

          {modeOpen && (
            <div className="absolute left-1/2 -translate-x-1/2 mt-gutter-xs w-52 rounded-lg bg-surface-container border border-outline-variant p-1 flex flex-col gap-1 z-30 shadow-md">
              {MODES.map((m) => {
                const active = m.name === selectedMode.name;
                return (
                  <button
                    key={m.name}
                    type="button"
                    onClick={() => {
                      setSelectedMode(m);
                      setModeOpen(false);
                    }}
                    className={`w-full text-left rounded-md px-3 py-2 flex items-center justify-between ${
                      active ? 'bg-surface-container-high' : 'hover:bg-surface-container-high'
                    }`}
                  >
                    <div className="flex flex-col">
                      <span className="font-title text-body-sm font-semibold text-on-surface">{m.name}</span>
                      <span className="font-label text-[11px] text-on-surface-variant">{m.desc}</span>
                    </div>
                    {active && <span className="material-symbols-outlined text-[16px] text-primary">check</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          aria-label="New chat"
          onClick={() => setMessages([])}
          className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container text-on-surface border border-outline-variant hover:bg-surface-container-high transition-colors"
        >
          <span className="material-symbols-outlined text-title-md">edit_square</span>
        </button>
      </header>

      {/* Offline Notice */}
      {!isOnline && (
        <div className="mx-page-margin mt-gutter-xs rounded-lg bg-surface-container border border-primary/40 px-3 py-2 flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px] text-primary shrink-0">wifi_off</span>
          <span className="font-body text-[12px] text-on-surface-variant">
            You’re offline. Chat needs internet — Daily, Alarms, Notes &amp; Music work offline.
          </span>
        </div>
      )}

      {/* Conversation */}
      <main className="flex-1 flex flex-col px-page-margin py-gutter-md gap-gutter-md">
        {messages.length === 0 ? (
          <section className="flex-1 flex flex-col items-center justify-center gap-gutter-md py-gutter-xl text-center">
            <div className="w-20 h-20 rounded-full bg-surface-container-lowest border border-outline-variant overflow-hidden flex items-center justify-center">
              <MiniParticleAvatar pulseKey={pulseKey} />
            </div>
            <h1 className="font-headline text-headline-md text-on-surface">How can I help?</h1>
            <p className="font-body text-body-sm text-on-surface-variant max-w-[260px]">
              Ask anything in English, Tamil, or Tanglish.
            </p>
          </section>
        ) : (
          <section className="flex-1 flex flex-col gap-gutter-md">
            {messages.map((msg) =>
              msg.role === 'user' ? (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[84%] rounded-xl bg-surface-container-high border border-outline-variant px-gutter-md py-gutter-sm">
                    <p className="font-body text-body-sm text-on-surface text-pretty whitespace-pre-wrap">{msg.text}</p>
                  </div>
                </div>
              ) : (
                <article key={msg.id} className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center gap-gutter-xs">
                    <div className="w-7 h-7 rounded-full bg-surface-container-lowest border border-outline-variant overflow-hidden flex-shrink-0">
                      <MiniParticleAvatar pulseKey={pulseKey} />
                    </div>
                    <span className="font-title text-body-sm font-semibold text-on-surface">ZIV Mini</span>
                  </div>
                  <div className="flex flex-col gap-gutter-xs pl-1">
                    <p className="font-body text-body-sm text-on-surface text-pretty whitespace-pre-wrap">{msg.text}</p>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Copy"
                        onClick={() => {
                          navigator.clipboard?.writeText(msg.text);
                          setCopiedId(msg.id);
                          window.setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="inline-flex items-center gap-1 px-1.5 h-7 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                      >
                        <span className="material-symbols-outlined text-[16px]">content_copy</span>
                        {copiedId === msg.id && <span className="font-label text-[11px] text-primary">Copied</span>}
                      </button>
                      <Link
                        to="/voice"
                        aria-label="Listen"
                        className="inline-flex items-center justify-center w-7 h-7 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                      >
                        <span className="material-symbols-outlined text-[16px]">volume_up</span>
                      </Link>
                    </div>
                  </div>
                </article>
              )
            )}

            {isThinking && (
              <article aria-live="polite" className="flex flex-col gap-gutter-xs">
                <div className="flex items-center gap-gutter-xs">
                  <div className="w-7 h-7 rounded-full bg-surface-container-lowest border border-primary/50 overflow-hidden flex-shrink-0">
                    <MiniParticleAvatar pulseKey={pulseKey} />
                  </div>
                  <span className="font-title text-body-sm font-semibold text-on-surface">ZIV Mini</span>
                  <span className="inline-flex items-center rounded-full bg-primary-container text-on-primary-container px-2 py-0.5 font-label text-[10px]">
                    THINKING
                  </span>
                </div>
                <div className="w-fit max-w-[85%] rounded-2xl bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant animate-pulse">{thinkingLabel}</span>
                </div>
              </article>
            )}
          </section>
        )}
      </main>

      {/* Prompt Box */}
      <div className="px-page-margin pb-gutter-xs">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="rounded-xl bg-surface-container border border-outline-variant px-gutter-md pt-gutter-sm pb-gutter-xs flex flex-col gap-gutter-xs focus-within:border-primary transition-colors shadow-sm"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything..."
            className="w-full bg-transparent border-0 p-1 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:ring-0"
          />
          <div className="flex items-center justify-end gap-gutter-xs">
            <Link
              to="/voice"
              aria-label="Voice mode"
              className="inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
            >
              <span className="material-symbols-outlined text-title-md">mic</span>
            </Link>
            <button
              type="submit"
              disabled={isThinking || !isOnline}
              aria-label="Send"
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-on-primary transition-transform active:scale-95 disabled:opacity-45"
            >
              <span className="material-symbols-outlined text-title-md">
                {isThinking ? 'hourglass_top' : 'arrow_upward'}
              </span>
            </button>
          </div>
        </form>
      </div>

      <BottomNav />
    </div>
  );
}
