import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MiniParticleAvatar } from '../components/MiniParticleAvatar';
import { BottomNav } from '../components/BottomNav';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  bullets?: { label: string; detail: string }[];
  citations?: string[];
  details?: string[];
}

const MODES = [
  { name: 'Balanced', desc: 'Great for everyday help' },
  { name: 'Deep', desc: 'Best for long documents' },
  { name: 'Quick', desc: 'Fast, short answers' },
];

const ASSISTANT_TOOLS = ['Smart Search', 'Read Files', 'Web Lookup'] as const;
const SAVED_FILES = [
  { name: 'Work Plan.pdf', icon: 'description', colorClass: 'text-primary' },
  { name: 'Meeting Notes', icon: 'notes', colorClass: 'text-tertiary' },
] as const;

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'm1',
    role: 'user',
    text: 'Summarize my launch plan and move the 2:00 PM sync.',
  },
  {
    id: 'm2',
    role: 'assistant',
    text: 'Here is what I found in your saved items:',
    bullets: [
      { label: 'Launch date:', detail: 'Ready for Jan 14 after final review on Friday.' },
      { label: 'Design sync:', detail: 'Moved from 2:00 PM to 9:30 AM tomorrow.' },
    ],
    citations: ['Work Plan.pdf', 'Meeting Notes'],
    details: ['Checked Work Plan.pdf (page 4)', 'Updated tomorrow’s 9:30 AM slot'],
  },
];

export function ChatScreen() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [modeOpen, setModeOpen] = useState(false);
  const [selectedMode, setSelectedMode] = useState(MODES[0]);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [activeTools, setActiveTools] = useState<string[]>(['Smart Search', 'Read Files']);
  const [attachedSources, setAttachedSources] = useState<string[]>(['Work Plan.pdf', 'Meeting Notes']);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [emptyView, setEmptyView] = useState(false);
  const [detailsOpenId, setDetailsOpenId] = useState<string | null>(null);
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

  const toggleTool = (tool: string) => {
    setActiveTools((prev) => (prev.includes(tool) ? prev.filter((t) => t !== tool) : [...prev, tool]));
  };

  const toggleSource = (name: string) => {
    setAttachedSources((prev) => (prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]));
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isThinking || !isOnline) return;
    clearThinkingTimers();
    setEmptyView(false);
    setToolsOpen(false);
    setPulseKey((k) => k + 1);
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    const nextHistory = [...messages, userMsg].slice(-10).map((m) => ({
      role: m.role,
      content: m.text,
    }));
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);
    setThinkingLabel('Thinking...');

    thinkingTimersRef.current.push(
      window.setTimeout(() => {
        setThinkingLabel('Checking your question...');
      }, 900)
    );

    const apiBase =
      (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ||
      'http://127.0.0.1:8000';

    try {
      const res = await fetch(`${apiBase}/api/v1/chat/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          mode: selectedMode.name,
          history: nextHistory.slice(0, -1),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.reply) {
        throw new Error(data?.error?.message || 'Unable to reply right now.');
      }
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: data.reply,
      };
      setMessages((prev) => [...prev, assistantMsg]);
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
        <button
          type="button"
          aria-label="Open chat history"
          onClick={() => setDrawerOpen(true)}
          className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container text-on-surface border border-outline-variant hover:bg-surface-container-high transition-colors"
        >
          <span className="material-symbols-outlined text-title-md">menu</span>
        </button>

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
            <div className="absolute left-1/2 -translate-x-1/2 mt-gutter-xs w-52 rounded-lg bg-surface-container border border-outline-variant p-1 flex flex-col gap-1 z-30">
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
          onClick={() => {
            setMessages([]);
            setEmptyView(true);
          }}
          className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container text-on-surface border border-outline-variant hover:bg-surface-container-high transition-colors"
        >
          <span className="material-symbols-outlined text-title-md">edit_square</span>
        </button>
      </header>

      {/* Slide-Over History */}
      {drawerOpen && (
        <aside aria-label="Chat history" className="fixed inset-0 z-30 flex">
          <div className="fixed inset-0 bg-background/75 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-10 w-[270px] max-w-[82vw] min-h-[100dvh] bg-surface-container-low border-r border-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <span className="font-headline text-headline-md text-on-surface">Chats</span>
                <button
                  type="button"
                  aria-label="Close history"
                  onClick={() => setDrawerOpen(false)}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                >
                  <span className="material-symbols-outlined text-title-md">close</span>
                </button>
              </div>

              <div className="flex flex-col gap-1">
                <span className="font-label text-[11px] text-on-surface-variant px-2">TODAY</span>
                <button
                  type="button"
                  onClick={() => {
                    setMessages(INITIAL_MESSAGES);
                    setEmptyView(false);
                    setDrawerOpen(false);
                  }}
                  className="w-full text-left rounded-lg bg-surface-container px-3 py-2 font-body text-body-sm text-on-surface"
                >
                  Launch plan &amp; sync
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="w-full text-left rounded-lg px-3 py-2 font-body text-body-sm text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                >
                  Morning summary
                </button>
              </div>

              <div className="flex flex-col gap-1">
                <span className="font-label text-[11px] text-on-surface-variant px-2">YESTERDAY</span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="w-full text-left rounded-lg px-3 py-2 font-body text-body-sm text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                >
                  Monthly expenses
                </button>
              </div>
            </div>

            <Link
              to="/tasks"
              onClick={() => setDrawerOpen(false)}
              className="flex items-center justify-between rounded-lg bg-surface-container border border-outline-variant px-3 py-2 hover:border-primary transition-colors"
            >
              <span className="font-body text-body-sm text-on-surface">Daily</span>
              <span className="font-label text-label-sm text-primary">→</span>
            </Link>
          </div>
        </aside>
      )}

      {/* Offline notice (Chat only; all other tabs work offline) */}
      {!isOnline && (
        <div className="mx-page-margin mt-gutter-xs rounded-lg bg-surface-container border border-primary/40 px-3 py-2 flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px] text-primary shrink-0">wifi_off</span>
          <span className="font-body text-[12px] text-on-surface-variant">
            You’re offline. Chat needs internet — Daily, Alarms, Notes, Library &amp; Music work offline.
          </span>
        </div>
      )}

      {/* Conversation */}
      <main className="flex-1 flex flex-col px-page-margin py-gutter-md gap-gutter-md">
        {emptyView ? (
          <section className="flex-1 flex flex-col items-center justify-center gap-gutter-md py-gutter-xl">
            <div className="w-20 h-20 rounded-full bg-surface-container-lowest border border-outline-variant overflow-hidden flex items-center justify-center">
              <MiniParticleAvatar pulseKey={pulseKey} />
            </div>
            <h1 className="font-headline text-headline-md text-on-surface text-center">How can I help?</h1>
            <div className="w-full flex flex-col gap-gutter-xs">
              {['Summarize my launch plan', 'Move my 2:00 PM sync', 'Draft a quick update'].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="w-full text-left rounded-lg bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm hover:border-primary transition-colors flex items-center justify-between"
                >
                  <span className="font-body text-body-sm text-on-surface">{q}</span>
                  <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : (
          <section className="flex-1 flex flex-col gap-gutter-md">
            {messages.map((msg) =>
              msg.role === 'user' ? (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[84%] rounded-xl bg-surface-container-high border border-outline-variant px-gutter-md py-gutter-sm">
                    <p className="font-body text-body-sm text-on-surface text-pretty">{msg.text}</p>
                  </div>
                </div>
              ) : (
                <article key={msg.id} className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-xs">
                      <div className="w-7 h-7 rounded-full bg-surface-container-lowest border border-outline-variant overflow-hidden flex-shrink-0">
                        <MiniParticleAvatar pulseKey={pulseKey} />
                      </div>
                      <span className="font-title text-body-sm font-semibold text-on-surface">ZIV Mini</span>
                    </div>
                    {msg.details && (
                      <button
                        type="button"
                        onClick={() => setDetailsOpenId((id) => (id === msg.id ? null : msg.id))}
                        className="inline-flex items-center gap-0.5 rounded-full bg-surface-container border border-outline-variant px-2 py-0.5 font-label text-[11px] text-primary"
                      >
                        <span>2 sources</span>
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          expand_more
                        </span>
                      </button>
                    )}
                  </div>

                  {msg.details && detailsOpenId === msg.id && (
                    <div className="rounded-lg bg-surface-container-low border border-outline-variant p-gutter-sm flex flex-col gap-1">
                      {msg.details.map((d) => (
                        <span key={d} className="font-label text-[11px] text-on-surface-variant">
                          • {d}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-col gap-gutter-xs pl-1">
                    <p className="font-body text-body-sm text-on-surface text-pretty">{msg.text}</p>
                    {msg.bullets && (
                      <ul className="flex flex-col gap-1 list-disc pl-gutter-lg">
                        {msg.bullets.map((b) => (
                          <li key={b.label} className="font-body text-body-sm text-on-surface text-pretty">
                            <span className="font-semibold">{b.label}</span> {b.detail}
                          </li>
                        ))}
                      </ul>
                    )}
                    {msg.citations && (
                      <div className="flex flex-wrap items-center gap-1 pt-0.5">
                        {msg.citations.map((c, idx) => (
                          <span
                            key={c}
                            className={`rounded-full bg-surface-container border border-outline-variant px-2 py-0.5 font-label text-[11px] ${
                              idx % 2 === 0 ? 'text-primary' : 'text-tertiary'
                            }`}
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    )}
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

            {/* Live Thinking Indicator */}
            {isThinking && (
              <article aria-live="polite" className="flex flex-col gap-gutter-xs">
                <div className="flex items-center gap-gutter-xs">
                  <div className="w-7 h-7 rounded-full bg-surface-container-lowest border border-primary/50 overflow-hidden flex-shrink-0 shadow-[0_0_12px_rgba(255,184,112,0.22)]">
                    <MiniParticleAvatar pulseKey={pulseKey} />
                  </div>
                  <span className="font-title text-body-sm font-semibold text-on-surface">ZIV Mini</span>
                  <span className="inline-flex items-center rounded-full bg-primary-container text-on-primary-container px-2 py-0.5 font-label text-[10px] tracking-wide">
                    THINKING
                  </span>
                </div>
                <div className="w-fit max-w-[85%] rounded-2xl bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant animate-pulse">
                    {thinkingLabel}
                  </span>
                </div>
              </article>
            )}
          </section>
        )}
      </main>

      {/* Prompt Box moved from Home page */}
      <div className="px-page-margin pb-gutter-xs flex flex-col gap-gutter-xs">
        {toolsOpen && (
          <div className="rounded-lg bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-on-surface-variant">HELPERS &amp; FILES</span>
              <button
                type="button"
                aria-label="Close helpers"
                onClick={() => setToolsOpen(false)}
                className="text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-body-md">close</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-gutter-xs">
              {ASSISTANT_TOOLS.map((tool) => {
                const pressed = activeTools.includes(tool);
                return (
                  <button
                    key={tool}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => toggleTool(tool)}
                    className={
                      pressed
                        ? 'rounded-full bg-surface-container-highest border border-primary text-primary px-3 py-1 font-label text-label-sm'
                        : 'rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant px-3 py-1 font-label text-label-sm'
                    }
                  >
                    {tool}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-gutter-xs pt-gutter-xs border-t border-outline-variant">
              {SAVED_FILES.map((src) => {
                const pressed = attachedSources.includes(src.name);
                return (
                  <button
                    key={src.name}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => toggleSource(src.name)}
                    className={
                      pressed
                        ? 'inline-flex items-center gap-1 rounded-full bg-surface-container-high border border-outline-variant text-on-surface px-3 py-1 font-label text-label-sm'
                        : 'inline-flex items-center gap-1 rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant opacity-60 px-3 py-1 font-label text-label-sm'
                    }
                  >
                    <span className={`material-symbols-outlined text-[14px] ${src.colorClass}`} aria-hidden="true">
                      {src.icon}
                    </span>
                    {src.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="rounded-xl bg-surface-container border border-outline-variant px-gutter-md pt-gutter-sm pb-gutter-xs flex flex-col gap-gutter-xs focus-within:border-primary transition-colors"
        >
          <label className="w-full">
            <span className="sr-only">Ask ZIV Mini</span>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything..."
              className="w-full bg-transparent border-0 p-1 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:ring-0"
            />
          </label>

          <div className="flex items-center justify-between gap-gutter-xs">
            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                aria-label="Add file"
                onClick={() => setToolsOpen(true)}
                className="inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
              >
                <span className="material-symbols-outlined text-title-md">add</span>
              </button>
              <button
                type="button"
                aria-expanded={toolsOpen}
                onClick={() => setToolsOpen((o) => !o)}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  tune
                </span>
                <span className="font-label text-label-sm">
                  {attachedSources.length ? `${attachedSources.length} files` : 'Files'}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-gutter-xs">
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
          </div>
        </form>
      </div>

      <BottomNav />
    </div>
  );
}
