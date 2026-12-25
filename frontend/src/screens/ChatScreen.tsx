import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MiniParticleAvatar } from '../components/MiniParticleAvatar';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  bullets?: { label: string; detail: string }[];
  citations?: string[];
  trace?: { icon: string; colorClass: string; text: string }[];
}

const MODELS = [
  { name: 'Aether RAG', tier: '4o', desc: 'Balanced vector + tool retrieval' },
  { name: 'Aether Deep', tier: 'R1', desc: 'Multi-hop document synthesis' },
  { name: 'Aether Fast', tier: 'mini', desc: 'Low-latency quick lookups' },
];

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'm1',
    role: 'user',
    text: 'Summarize Q4 launch blockers and move my 14:00 design sync.',
  },
  {
    id: 'm2',
    role: 'assistant',
    text: 'Here is the current status from your indexed workspace docs and calendar:',
    bullets: [
      {
        label: 'API latency sign-off:',
        detail: 'Final load-test threshold for the Jan 14 release is pending QA sign-off by Friday.',
      },
      {
        label: '14:00 Design Sync moved:',
        detail: 'Rescheduled to tomorrow at 09:30 with the 3-point Q4 summary attached.',
      },
    ],
    citations: ['Q4_Roadmap.pdf · p.4', 'Meeting_Notes.md · #3'],
    trace: [
      { icon: 'search', colorClass: 'text-primary', text: 'Vector Search: 4 passages in Q4_Roadmap.pdf' },
      { icon: 'event_available', colorClass: 'text-tertiary', text: 'Calendar Tool: Moved 14:00 sync to 09:30 tomorrow' },
    ],
  },
];

export function ChatScreen() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState(MODELS[0]);
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachedSources, setAttachedSources] = useState(['Q4_Roadmap.pdf', 'Meeting_Notes.md']);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [emptyView, setEmptyView] = useState(false);
  const [traceOpenId, setTraceOpenId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, 'up' | 'down' | null>>({});
  const [input, setInput] = useState('');
  const [pulseKey, setPulseKey] = useState(0);

  const toggleSource = (name: string) => {
    setAttachedSources((prev) => (prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]));
  };

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setEmptyView(false);
    setPulseKey((k) => k + 1);
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    const assistantMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      role: 'assistant',
      text: `Grounded response using ${attachedSources.length ? attachedSources.join(', ') : 'local memory'} (${selectedModel.name} ${selectedModel.tier}):`,
      bullets: [
        { label: 'Context matched:', detail: `Retrieved relevant passages for "${trimmed}".` },
        { label: 'Next step:', detail: 'Backend LangGraph orchestration will stream live tokens in Phase 4.' },
      ],
      citations: attachedSources.length ? attachedSources : ['Local Memory'],
    };
    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput('');
  };

  return (
    <div className="min-h-screen w-full bg-background text-on-surface flex flex-col relative overflow-x-hidden">
      {/* ChatGPT-Style Top Bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between px-page-margin py-gutter-md bg-background/90 backdrop-blur-md border-b border-outline-variant/50">
        <button
          type="button"
          aria-label="Open chat history"
          onClick={() => setDrawerOpen(true)}
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container text-on-surface border border-outline-variant transition-colors duration-state-change hover:bg-surface-container-high"
        >
          <span className="material-symbols-outlined text-title-md">menu</span>
        </button>

        <div className="relative">
          <button
            type="button"
            aria-expanded={modelOpen}
            onClick={() => setModelOpen((o) => !o)}
            className="inline-flex items-center gap-gutter-xs rounded-full bg-surface-container border border-outline-variant px-gutter-md py-gutter-xs hover:bg-surface-container-high transition-colors duration-state-change"
          >
            <span className="font-headline text-title-md text-on-surface">{selectedModel.name}</span>
            <span className="font-label text-label-sm text-primary">{selectedModel.tier}</span>
            <span className="material-symbols-outlined text-body-md text-on-surface-variant" aria-hidden="true">
              keyboard_arrow_down
            </span>
          </button>

          {modelOpen && (
            <div className="absolute left-1/2 -translate-x-1/2 mt-gutter-sm w-60 rounded-lg bg-surface-container border border-outline-variant p-gutter-xs flex flex-col gap-gutter-xs z-30">
              {MODELS.map((m) => {
                const active = m.name === selectedModel.name;
                return (
                  <button
                    key={m.name}
                    type="button"
                    onClick={() => {
                      setSelectedModel(m);
                      setModelOpen(false);
                    }}
                    className={`w-full text-left rounded-md px-gutter-md py-gutter-sm flex items-center justify-between ${
                      active ? 'bg-surface-container-high' : 'hover:bg-surface-container-high'
                    }`}
                  >
                    <div className="flex flex-col">
                      <span className="font-title text-title-md text-on-surface">
                        {m.name} {m.tier}
                      </span>
                      <span className="font-label text-label-sm text-on-surface-variant">{m.desc}</span>
                    </div>
                    {active && <span className="material-symbols-outlined text-body-md text-primary">check</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center gap-gutter-xs">
          <button
            type="button"
            aria-label="New chat"
            onClick={() => {
              setMessages([]);
              setEmptyView(true);
            }}
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container text-on-surface border border-outline-variant transition-colors duration-state-change hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-title-md">edit_square</span>
          </button>
          <Link
            to="/"
            aria-label="Back to Particle Hub"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container text-on-surface-variant border border-outline-variant transition-colors duration-state-change hover:text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-title-md">blur_on</span>
          </Link>
        </div>
      </header>

      {/* Slide-Over Chat History & Knowledge Sidebar */}
      {drawerOpen && (
        <aside aria-label="Chat history" className="fixed inset-0 z-30 flex">
          <div className="fixed inset-0 bg-background/75 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-10 w-[290px] max-w-[82vw] min-h-screen bg-surface-container-low border-r border-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-lg">
              <div className="flex items-center justify-between">
                <span className="font-headline text-headline-md text-on-surface">Aether</span>
                <button
                  type="button"
                  aria-label="Close history"
                  onClick={() => setDrawerOpen(false)}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                >
                  <span className="material-symbols-outlined text-title-md">close</span>
                </button>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant px-gutter-sm">TODAY</span>
                <button
                  type="button"
                  onClick={() => {
                    setMessages(INITIAL_MESSAGES);
                    setEmptyView(false);
                    setDrawerOpen(false);
                  }}
                  className="w-full text-left rounded-lg bg-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-on-surface"
                >
                  Q4 launch blockers &amp; sync
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="w-full text-left rounded-lg px-gutter-md py-gutter-sm font-body text-body-md text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                >
                  Morning inbox triage
                </button>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant px-gutter-sm">YESTERDAY</span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="w-full text-left rounded-lg px-gutter-md py-gutter-sm font-body text-body-md text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                >
                  Competitor pricing scan
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="w-full text-left rounded-lg px-gutter-md py-gutter-sm font-body text-body-md text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                >
                  Q4 expense reconciliation
                </button>
              </div>

              <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-outline-variant">
                <span className="font-label text-label-sm text-on-surface-variant px-gutter-sm">INDEXED KNOWLEDGE</span>
                <div className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs">
                  <span className="material-symbols-outlined text-body-md text-primary" aria-hidden="true">
                    description
                  </span>
                  <span className="font-body text-body-sm text-on-surface">Q4_Roadmap.pdf</span>
                </div>
                <div className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs">
                  <span className="material-symbols-outlined text-body-md text-tertiary" aria-hidden="true">
                    notes
                  </span>
                  <span className="font-body text-body-sm text-on-surface">Meeting_Notes.md</span>
                </div>
              </div>
            </div>

            <Link
              to="/tasks"
              className="flex items-center justify-between rounded-lg bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm hover:border-primary transition-colors"
            >
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-title-md text-primary" aria-hidden="true">
                  checklist
                </span>
                <span className="font-body text-body-md text-on-surface">Autonomous Tasks</span>
              </div>
              <span className="font-label text-label-sm text-primary">3</span>
            </Link>
          </div>
        </aside>
      )}

      {/* Main Conversation Thread */}
      <main className="flex-1 flex flex-col px-page-margin py-gutter-lg gap-gutter-lg">
        {emptyView ? (
          <section aria-label="New chat" className="flex-1 flex flex-col items-center justify-center gap-gutter-lg py-gutter-xl">
            <div className="w-24 h-24 rounded-full bg-surface-container-lowest border border-outline-variant overflow-hidden flex items-center justify-center">
              <MiniParticleAvatar pulseKey={pulseKey} />
            </div>
            <h1 className="font-headline text-headline-md text-on-surface text-center">What can I help with?</h1>
            <div className="w-full flex flex-col gap-gutter-sm">
              {[
                { label: 'Summarize Q4 launch blockers', prompt: 'Summarize Q4 launch blockers from Q4_Roadmap.pdf', color: 'text-primary' },
                { label: 'Reschedule my 14:00 design sync', prompt: 'Move my 14:00 design sync to tomorrow morning', color: 'text-tertiary' },
                { label: 'Draft executive update from notes', prompt: 'Draft a 3-bullet executive update from Meeting_Notes.md', color: 'text-secondary' },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => sendMessage(item.prompt)}
                  className="w-full text-left rounded-lg bg-surface-container border border-outline-variant p-gutter-md hover:border-primary transition-colors flex items-center justify-between gap-gutter-sm"
                >
                  <span className="font-body text-body-md text-on-surface">{item.label}</span>
                  <span className={`material-symbols-outlined text-body-md ${item.color}`} aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : (
          <section aria-label="Conversation" className="flex-1 flex flex-col gap-gutter-lg">
            {messages.map((msg) =>
              msg.role === 'user' ? (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-xl bg-surface-container-high border border-outline-variant px-gutter-lg py-gutter-md">
                    <p className="font-body text-body-md text-on-surface text-pretty">{msg.text}</p>
                  </div>
                </div>
              ) : (
                <article key={msg.id} className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-sm">
                      <div className="w-8 h-8 rounded-full bg-surface-container-lowest border border-outline-variant overflow-hidden flex-shrink-0">
                        <MiniParticleAvatar pulseKey={pulseKey} />
                      </div>
                      <span className="font-title text-title-md text-on-surface">Aether</span>
                    </div>
                    {msg.trace && (
                      <button
                        type="button"
                        aria-expanded={traceOpenId === msg.id}
                        onClick={() => setTraceOpenId((id) => (id === msg.id ? null : msg.id))}
                        className="inline-flex items-center gap-gutter-xs rounded-full bg-surface-container border border-outline-variant px-gutter-sm py-gutter-xs font-label text-label-sm text-primary hover:bg-surface-container-high transition-colors"
                      >
                        <span>Searched 2 sources · 1.4s</span>
                        <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                          expand_more
                        </span>
                      </button>
                    )}
                  </div>

                  {msg.trace && traceOpenId === msg.id && (
                    <div className="rounded-lg bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                      {msg.trace.map((t) => (
                        <div key={t.text} className="flex items-center gap-gutter-sm">
                          <span className={`material-symbols-outlined text-body-sm ${t.colorClass}`} aria-hidden="true">
                            {t.icon}
                          </span>
                          <span className="font-label text-label-sm text-on-surface-variant">{t.text}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-col gap-gutter-sm pl-gutter-xs">
                    <p className="font-body text-body-md text-on-surface text-pretty">{msg.text}</p>
                    {msg.bullets && (
                      <ul className="flex flex-col gap-gutter-sm list-disc pl-gutter-lg">
                        {msg.bullets.map((b) => (
                          <li key={b.label} className="font-body text-body-md text-on-surface text-pretty">
                            <span className="font-semibold text-on-surface">{b.label}</span> {b.detail}
                          </li>
                        ))}
                      </ul>
                    )}

                    {msg.citations && (
                      <div className="flex flex-wrap items-center gap-gutter-xs pt-gutter-xs">
                        {msg.citations.map((c, idx) => (
                          <span
                            key={c}
                            className={`rounded-full bg-surface-container border border-outline-variant px-gutter-sm py-gutter-xs font-label text-label-sm ${
                              idx % 2 === 0 ? 'text-primary' : 'text-tertiary'
                            }`}
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-gutter-xs pt-gutter-xs">
                      <button
                        type="button"
                        aria-label="Copy response"
                        onClick={() => {
                          navigator.clipboard?.writeText(msg.text);
                          setCopiedId(msg.id);
                          window.setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="inline-flex items-center gap-gutter-xs px-gutter-xs h-8 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
                      >
                        <span className="material-symbols-outlined text-body-md">content_copy</span>
                        {copiedId === msg.id && <span className="font-label text-label-sm text-primary">Copied</span>}
                      </button>
                      <button
                        type="button"
                        aria-label="Good response"
                        onClick={() => setFeedback((f) => ({ ...f, [msg.id]: f[msg.id] === 'up' ? null : 'up' }))}
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors ${
                          feedback[msg.id] === 'up'
                            ? 'text-primary bg-surface-container'
                            : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                        }`}
                      >
                        <span className="material-symbols-outlined text-body-md">thumb_up</span>
                      </button>
                      <button
                        type="button"
                        aria-label="Bad response"
                        onClick={() => setFeedback((f) => ({ ...f, [msg.id]: f[msg.id] === 'down' ? null : 'down' }))}
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors ${
                          feedback[msg.id] === 'down'
                            ? 'text-error bg-surface-container'
                            : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                        }`}
                      >
                        <span className="material-symbols-outlined text-body-md">thumb_down</span>
                      </button>
                      <Link
                        to="/voice"
                        aria-label="Read aloud in Voice Mode"
                        className="inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
                      >
                        <span className="material-symbols-outlined text-body-md">volume_up</span>
                      </Link>
                      <button
                        type="button"
                        aria-label="Regenerate response"
                        onClick={() => setPulseKey((k) => k + 1)}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
                      >
                        <span className="material-symbols-outlined text-body-md">refresh</span>
                      </button>
                    </div>
                  </div>
                </article>
              )
            )}
          </section>
        )}
      </main>

      {/* Sticky Bottom Composer */}
      <footer className="sticky bottom-0 z-20 bg-background/90 backdrop-blur-md px-page-margin pt-gutter-xs pb-gutter-md flex flex-col gap-gutter-xs">
        {attachOpen && (
          <div className="rounded-lg bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm mb-gutter-xs">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-on-surface-variant">ATTACH KNOWLEDGE OR TOOL</span>
              <Link to="/knowledge" className="font-label text-label-sm text-primary hover:underline">
                Manage Base
              </Link>
            </div>
            <div className="flex flex-wrap gap-gutter-xs">
              {[
                { name: 'Q4_Roadmap.pdf', icon: 'description' },
                { name: 'Meeting_Notes.md', icon: 'notes' },
                { name: 'Web Grounding', icon: 'public' },
              ].map((src) => {
                const active = attachedSources.includes(src.name);
                return (
                  <button
                    key={src.name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleSource(src.name)}
                    className={
                      active
                        ? 'inline-flex items-center gap-gutter-xs rounded-full bg-surface-container-highest border border-primary text-primary px-gutter-sm py-gutter-xs font-label text-label-sm'
                        : 'inline-flex items-center gap-gutter-xs rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant px-gutter-sm py-gutter-xs font-label text-label-sm'
                    }
                  >
                    <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                      {src.icon}
                    </span>
                    <span>{src.name}</span>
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
          className="rounded-xl bg-surface-container border border-outline-variant px-gutter-lg pt-gutter-md pb-gutter-sm flex flex-col gap-gutter-sm focus-within:border-primary transition-colors duration-state-change"
        >
          <label className="w-full">
            <span className="sr-only font-label text-label-lg">Message</span>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Message Aether..."
              className="w-full bg-transparent border-0 p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:ring-0"
            />
          </label>

          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                aria-label="Attach file or source"
                onClick={() => setAttachOpen((o) => !o)}
                className="inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md">add</span>
              </button>
              <button
                type="button"
                onClick={() => setAttachOpen((o) => !o)}
                className="inline-flex items-center gap-gutter-xs rounded-full bg-surface-container-high px-gutter-sm py-gutter-xs text-primary transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  tune
                </span>
                <span className="font-label text-label-lg">RAG</span>
              </button>
            </div>

            <div className="flex items-center gap-gutter-sm">
              <Link
                to="/voice"
                aria-label="Switch to voice mode"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md">mic</span>
              </Link>
              <button
                type="submit"
                aria-label="Send message"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container-highest text-on-surface hover:bg-primary hover:text-on-primary transition-colors duration-state-change ease-state-change active:scale-95"
              >
                <span className="material-symbols-outlined text-title-md">arrow_upward</span>
              </button>
            </div>
          </div>
        </form>
        <p className="font-label text-label-sm text-on-surface-variant text-center">
          Aether can make mistakes. Verify cited sources.
        </p>
      </footer>
    </div>
  );
}
