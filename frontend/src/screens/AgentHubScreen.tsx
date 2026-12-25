import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AGENT_STATES, type AgentStateId, ParticleBust } from '../components/ParticleBust';

const RAG_TOOLS = ['Vector Search', 'Doc Reader', 'Web Grounding'] as const;
const RAG_SOURCES = [
  { name: 'Q4_Roadmap.pdf', icon: 'description', colorClass: 'text-primary' },
  { name: 'Meeting_Notes.md', icon: 'notes', colorClass: 'text-tertiary' },
] as const;

export function AgentHubScreen() {
  const [agentState, setAgentState] = useState<AgentStateId>('idle');
  const [rippleKey, setRippleKey] = useState(0);
  const [rippleStrength, setRippleStrength] = useState(0.9);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [activeTools, setActiveTools] = useState<string[]>(['Vector Search', 'Doc Reader']);
  const [activeSources, setActiveSources] = useState<string[]>(['Q4_Roadmap.pdf', 'Meeting_Notes.md']);
  const [prompt, setPrompt] = useState('');
  const [reply, setReply] = useState<{
    open: boolean;
    stepBadge: string;
    title: string;
    body: string;
    citations: string[];
  }>({
    open: false,
    stepBadge: 'RETRIEVED · 3',
    title: 'Agentic RAG',
    body: 'Searching indexed knowledge base...',
    citations: [],
  });

  const timersRef = useRef<number[]>([]);
  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const triggerRipple = (strength = 0.9) => {
    setRippleStrength(strength);
    setRippleKey((k) => k + 1);
  };

  const currentMeta = AGENT_STATES.find((s) => s.id === agentState) ?? AGENT_STATES[0];

  const toggleTool = (tool: string) => {
    setActiveTools((prev) => (prev.includes(tool) ? prev.filter((t) => t !== tool) : [...prev, tool]));
  };

  const toggleSource = (src: string) => {
    setActiveSources((prev) => (prev.includes(src) ? prev.filter((s) => s !== src) : [...prev, src]));
  };

  const runAgenticRag = (query: string) => {
    clearTimers();
    setToolsOpen(false);
    const sourceLabel = activeSources.length ? activeSources.join(' & ') : 'personal memory';

    setAgentState('research');
    triggerRipple(1.6);
    setReply({
      open: true,
      stepBadge: 'STEP 1 · RETRIEVING',
      title: query,
      body: `Querying vector index across ${sourceLabel}...`,
      citations: [],
    });

    timersRef.current.push(
      window.setTimeout(() => {
        setAgentState('reading');
        triggerRipple(0.9);
        setReply((prev) => ({
          ...prev,
          stepBadge: 'STEP 2 · READING',
          body: 'Inspecting 4 ranked passages and cross-checking dates...',
        }));
      }, 850)
    );

    timersRef.current.push(
      window.setTimeout(() => {
        setAgentState('thinking');
        setReply((prev) => ({
          ...prev,
          stepBadge: 'STEP 3 · SYNTHESIZING',
          body: 'Grounding response against verified chunks...',
        }));
      }, 1750)
    );

    timersRef.current.push(
      window.setTimeout(() => {
        setAgentState('speaking');
        triggerRipple(1.2);
        setReply((prev) => ({
          ...prev,
          stepBadge: 'GROUNDED · 3 CITATIONS',
          body: 'Q4 launch milestone is locked for Jan 14. Your 14:00 design sync was moved to 09:30 tomorrow with the 3-point summary attached.',
          citations: ['Q4_Roadmap.pdf · p.4', 'Meeting_Notes.md · #3', 'Calendar · Today'],
        }));
      }, 2600)
    );
  };

  return (
    <div className="min-h-screen w-full bg-background text-on-surface flex flex-col justify-between relative overflow-x-hidden">
      {/* Top App Shell Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between px-page-margin py-gutter-md bg-background/80 backdrop-blur-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="font-headline text-headline-md text-on-surface">Aether</span>
          <span className="inline-flex items-center gap-gutter-xs rounded-full bg-surface-container border border-outline-variant px-gutter-sm py-gutter-xs font-label text-label-sm text-primary">
            {currentMeta.label.toUpperCase()}
          </span>
        </div>
        <button
          type="button"
          aria-label="Toggle sleep mode"
          onClick={() => {
            setAgentState((s) => (s === 'asleep' ? 'idle' : 'asleep'));
            triggerRipple(0.9);
          }}
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container text-on-surface border border-outline-variant transition-colors duration-state-change ease-state-change hover:bg-surface-container-high"
        >
          <span className="material-symbols-outlined text-title-md">bedtime</span>
        </button>
      </header>

      {/* Centerpiece: Live WebGL Particle Agent */}
      <main className="flex-1 flex flex-col px-page-margin pb-gutter-lg gap-gutter-md">
        <section
          aria-label="Particle Agent"
          className="relative flex-1 min-h-[340px] flex items-center justify-center rounded-xl bg-surface-container-lowest border border-outline-variant/40 overflow-hidden"
        >
          <ParticleBust state={agentState} rippleKey={rippleKey} rippleStrength={rippleStrength} />

          {/* Quick View Switcher */}
          <div className="absolute top-gutter-sm right-gutter-sm z-10 flex items-center gap-gutter-xs">
            <Link
              to="/chat"
              aria-label="Open ChatGPT thread view"
              className="inline-flex items-center gap-gutter-xs rounded-full bg-surface-container/85 backdrop-blur-md border border-outline-variant px-gutter-sm py-gutter-xs font-label text-label-sm text-on-surface-variant hover:text-on-surface hover:border-primary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-body-sm text-primary" aria-hidden="true">
                forum
              </span>
              <span>Chat UI</span>
            </Link>
            <Link
              to="/notes"
              aria-label="Open Keep Notes and PDFs"
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-surface-container/85 backdrop-blur-md border border-outline-variant text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-body-md">sticky_note_2</span>
            </Link>
            <Link
              to="/tasks"
              aria-label="Open autonomous tasks"
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-surface-container/85 backdrop-blur-md border border-outline-variant text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-body-md">checklist</span>
            </Link>
            <Link
              to="/knowledge"
              aria-label="Open Knowledge Base"
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-surface-container/85 backdrop-blur-md border border-outline-variant text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-body-md">database</span>
            </Link>
          </div>

          {/* Live Agentic RAG Response Card */}
          {reply.open && (
            <div className="absolute bottom-gutter-sm left-gutter-sm right-gutter-sm z-10 rounded-lg bg-surface-container/95 backdrop-blur-md border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <span className="shrink-0 rounded-full bg-primary-container text-on-primary-container px-gutter-sm py-gutter-xs font-label text-label-sm">
                    {reply.stepBadge}
                  </span>
                  <span className="font-title text-title-md text-on-surface truncate">{reply.title}</span>
                </div>
                <button
                  type="button"
                  aria-label="Dismiss reply"
                  onClick={() => setReply((prev) => ({ ...prev, open: false }))}
                  className="text-on-surface-variant hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-title-md">close</span>
                </button>
              </div>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty">{reply.body}</p>
              {reply.citations.length > 0 && (
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  {reply.citations.map((c) => (
                    <span
                      key={c}
                      className="rounded-full bg-surface-container-high border border-outline-variant px-gutter-sm py-gutter-xs font-label text-label-sm text-primary"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* State Note + Interactive State Lab Strip */}
        <section aria-label="Agent states" className="flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-gutter-sm px-gutter-xs">
            <p className="font-body text-body-sm text-on-surface-variant text-pretty">{currentMeta.note}</p>
          </div>
          <div role="radiogroup" aria-label="Agent state" className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar py-gutter-xs pr-gutter-md">
            {AGENT_STATES.map((s) => {
              const active = agentState === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setAgentState(s.id);
                    triggerRipple(0.9);
                  }}
                  className={
                    active
                      ? 'shrink-0 inline-flex items-center justify-center rounded-full bg-surface-container-highest border border-primary text-primary px-gutter-md py-gutter-xs font-label text-label-sm transition-colors duration-state-change ease-state-change'
                      : 'shrink-0 inline-flex items-center justify-center rounded-full bg-surface-container border border-outline-variant text-on-surface-variant px-gutter-md py-gutter-xs font-label text-label-sm transition-colors duration-state-change ease-state-change hover:bg-surface-container-high hover:text-on-surface'
                  }
                >
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Prompt Box Section */}
        <section aria-label="Agentic RAG Prompt" className="flex flex-col gap-gutter-sm">
          <h1 className="font-headline text-headline-md text-on-surface text-center">How Can I Help You</h1>

          {/* Quick RAG Starter Prompts */}
          <div className="flex items-center justify-center flex-wrap gap-gutter-xs">
            <button
              type="button"
              onClick={() => runAgenticRag('Summarize Q4 launch blockers')}
              className="inline-flex items-center gap-gutter-xs rounded-full bg-surface-container-low border border-outline-variant px-gutter-md py-gutter-xs font-label text-label-sm text-on-surface-variant hover:text-on-surface hover:border-primary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-body-sm text-primary" aria-hidden="true">
                bolt
              </span>
              <span>Q4 blockers</span>
            </button>
            <button
              type="button"
              onClick={() => runAgenticRag('Move my 14:00 design sync')}
              className="inline-flex items-center gap-gutter-xs rounded-full bg-surface-container-low border border-outline-variant px-gutter-md py-gutter-xs font-label text-label-sm text-on-surface-variant hover:text-on-surface hover:border-primary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-body-sm text-tertiary" aria-hidden="true">
                event
              </span>
              <span>14:00 sync</span>
            </button>
          </div>

          {/* Progressive Disclosure: Tools & Knowledge Drawer */}
          {toolsOpen && (
            <div className="rounded-lg bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-on-surface-variant">AGENTIC RAG TOOLS &amp; SOURCES</span>
                <button
                  type="button"
                  aria-label="Close tools"
                  onClick={() => setToolsOpen(false)}
                  className="text-on-surface-variant hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-body-md">close</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-gutter-sm">
                {RAG_TOOLS.map((tool) => {
                  const pressed = activeTools.includes(tool);
                  return (
                    <button
                      key={tool}
                      type="button"
                      aria-pressed={pressed}
                      onClick={() => toggleTool(tool)}
                      className={
                        pressed
                          ? 'rounded-full bg-surface-container-highest border border-primary text-primary px-gutter-md py-gutter-xs font-label text-label-sm'
                          : 'rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant px-gutter-md py-gutter-xs font-label text-label-sm'
                      }
                    >
                      <span>{tool}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-gutter-sm pt-gutter-xs border-t border-outline-variant">
                {RAG_SOURCES.map((src) => {
                  const pressed = activeSources.includes(src.name);
                  return (
                    <button
                      key={src.name}
                      type="button"
                      aria-pressed={pressed}
                      onClick={() => toggleSource(src.name)}
                      className={
                        pressed
                          ? 'inline-flex items-center gap-gutter-xs rounded-full bg-surface-container-high border border-outline-variant text-on-surface px-gutter-md py-gutter-xs font-label text-label-sm'
                          : 'inline-flex items-center gap-gutter-xs rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant opacity-60 px-gutter-md py-gutter-xs font-label text-label-sm'
                      }
                    >
                      <span className={`material-symbols-outlined text-body-sm ${src.colorClass}`} aria-hidden="true">
                        {src.icon}
                      </span>
                      <span>{src.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Prompt Box Container */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const q = prompt.trim();
              if (!q) return;
              setPrompt('');
              runAgenticRag(q);
            }}
            className="rounded-xl bg-surface-container border border-outline-variant px-gutter-lg pt-gutter-md pb-gutter-sm flex flex-col gap-gutter-sm focus-within:border-primary transition-colors duration-state-change"
          >
            <div className="flex flex-wrap items-center gap-gutter-xs">
              {activeSources.length === 0 ? (
                <span className="inline-flex items-center gap-gutter-xs rounded-full bg-surface-container-high px-gutter-sm py-gutter-xs font-label text-label-sm text-on-surface-variant">
                  <span className="material-symbols-outlined text-body-sm text-on-surface-variant" aria-hidden="true">
                    database
                  </span>
                  <span>No sources attached</span>
                </span>
              ) : (
                activeSources.map((src) => (
                  <span
                    key={src}
                    className="inline-flex items-center gap-gutter-xs rounded-full bg-surface-container-high px-gutter-sm py-gutter-xs font-label text-label-sm text-on-surface"
                  >
                    <span className="material-symbols-outlined text-body-sm text-primary" aria-hidden="true">
                      description
                    </span>
                    <span>{src}</span>
                  </span>
                ))
              )}
            </div>

            <label className="w-full">
              <span className="sr-only font-label text-label-lg">Message</span>
              <input
                type="text"
                value={prompt}
                onChange={(e) => {
                  const val = e.target.value;
                  setPrompt(val);
                  if (agentState === 'idle' && val.trim().length > 0) setAgentState('listening');
                  else if (agentState === 'listening' && val.trim().length === 0) setAgentState('idle');
                  triggerRipple(0.6);
                }}
                placeholder="Message..."
                className="w-full bg-transparent border-0 p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:ring-0"
              />
            </label>

            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  aria-label="Add knowledge source"
                  onClick={() => setToolsOpen(true)}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-title-md">add</span>
                </button>
                <button
                  type="button"
                  aria-expanded={toolsOpen}
                  onClick={() => setToolsOpen((o) => !o)}
                  className="inline-flex items-center gap-gutter-xs rounded-full px-gutter-sm py-gutter-xs text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    tune
                  </span>
                  <span className="font-label text-label-lg">Tools</span>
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
        </section>
      </main>
    </div>
  );
}
