import { useState } from 'react';
import { Link } from 'react-router-dom';

interface KnowledgeSource {
  id: string;
  name: string;
  category: 'pdf' | 'notes' | 'web';
  icon: string;
  iconColor: string;
  stats: string;
  summary: string;
  updated: string;
  chunkPreview: string;
  active: boolean;
}

const INITIAL_SOURCES: KnowledgeSource[] = [
  {
    id: 's1',
    name: 'Q4_Roadmap.pdf',
    category: 'pdf',
    icon: 'description',
    iconColor: 'text-primary',
    stats: '412 chunks · 18 pages',
    summary: 'Jan 14 launch milestones, API latency targets, and QA sign-off schedule.',
    updated: 'Updated today, 09:10',
    chunkPreview: '#4: "Load-test p95 latency must stay under 180ms before Jan 14 production cutover."',
    active: true,
  },
  {
    id: 's2',
    name: 'Meeting_Notes.md',
    category: 'notes',
    icon: 'notes',
    iconColor: 'text-tertiary',
    stats: '186 chunks · Markdown',
    summary: 'Weekly design sync decisions, action items, and stakeholder sign-offs.',
    updated: 'Updated today, 08:45',
    chunkPreview: '#3: "Move 14:00 design sync to 09:30 tomorrow with 3-point Q4 summary attached."',
    active: true,
  },
  {
    id: 's3',
    name: 'Finance_Q4_Ledger.xlsx',
    category: 'pdf',
    icon: 'table_chart',
    iconColor: 'text-secondary',
    stats: '524 chunks · 6 sheets',
    summary: 'December corporate card transactions and scanned receipt reconciliation.',
    updated: 'Updated yesterday',
    chunkPreview: '#12: "12 scanned receipts matched against Dec ledger; 2 pending approval."',
    active: true,
  },
  {
    id: 's4',
    name: 'API_Architecture_Spec',
    category: 'web',
    icon: 'public',
    iconColor: 'text-tertiary',
    stats: '162 chunks · Web',
    summary: 'Internal gateway rate-limit and SSE streaming protocol specifications.',
    updated: 'Updated 2d ago',
    chunkPreview: '#7: "SSE tokens flush on newline boundaries with heartbeat every 15s."',
    active: true,
  },
];

export function KnowledgeBaseScreen() {
  const [sources, setSources] = useState<KnowledgeSource[]>(INITIAL_SOURCES);
  const [filter, setFilter] = useState<'all' | 'pdf' | 'notes' | 'web'>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [newSourceName, setNewSourceName] = useState('');
  const [expandedChunkId, setExpandedChunkId] = useState<string | null>(null);
  const [syncLabel, setSyncLabel] = useState('SYNCED · 2M AGO');

  const visibleSources = filter === 'all' ? sources : sources.filter((s) => s.category === filter);
  const activeCount = sources.filter((s) => s.active).length;

  const handleAddSource = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newSourceName.trim();
    if (!val) return;
    setSources((prev) => [
      {
        id: `s-${Date.now()}`,
        name: val,
        category: val.endsWith('.pdf') ? 'pdf' : val.endsWith('.md') ? 'notes' : 'web',
        icon: val.endsWith('.pdf') ? 'description' : val.endsWith('.md') ? 'notes' : 'public',
        iconColor: 'text-primary',
        stats: '24 chunks · Pending embed',
        summary: 'Queued for CPU embedding and vector indexing.',
        updated: 'Just now',
        chunkPreview: '#1: "Initial passage extracted and queued for indexing."',
        active: true,
      },
      ...prev,
    ]);
    setNewSourceName('');
    setAddOpen(false);
  };

  return (
    <div className="min-h-screen w-full bg-background text-on-surface flex flex-col justify-between relative overflow-x-hidden">
      <header className="sticky top-0 z-20 flex items-center justify-between px-page-margin py-gutter-md bg-background/90 backdrop-blur-md">
        <div className="flex items-center gap-gutter-sm">
          <Link
            to="/"
            aria-label="Back to Agent Hub"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-title-md">arrow_back</span>
          </Link>
          <span className="font-headline text-headline-md text-on-surface">Knowledge</span>
          <span className="inline-flex items-center rounded-full bg-surface-container border border-outline-variant px-gutter-sm py-gutter-xs font-label text-label-sm text-primary tabular-nums">
            {activeCount} INDEXED
          </span>
        </div>

        <div className="flex items-center gap-gutter-xs">
          <Link
            to="/chat"
            aria-label="Open ChatGPT view"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container text-on-surface-variant border border-outline-variant transition-colors duration-state-change hover:text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-title-md">forum</span>
          </Link>
          <button
            type="button"
            aria-label="Add knowledge source"
            onClick={() => setAddOpen((o) => !o)}
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container text-on-surface border border-outline-variant transition-colors duration-state-change hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-title-md">add</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col px-page-margin pb-gutter-xl gap-gutter-md">
        {/* Vector Index Health Summary Card */}
        <section aria-label="Vector index summary" className="rounded-xl bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant">VECTOR STORE</span>
              <h1 className="font-headline text-headline-md text-on-surface tabular-nums">1,284 chunks</h1>
            </div>
            <span className="inline-flex items-center gap-gutter-xs rounded-full bg-primary-container text-on-primary-container px-gutter-sm py-gutter-xs font-label text-label-sm">
              {syncLabel}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-on-surface-variant">EMBEDDING</span>
              <span className="font-body text-body-md text-on-surface">384-dim</span>
            </div>
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-on-surface-variant">RETRIEVAL</span>
              <span className="font-body text-body-md text-on-surface">Hybrid RRF</span>
            </div>
            <div className="flex justify-end items-center">
              <button
                type="button"
                onClick={() => setSyncLabel('SYNCED · JUST NOW')}
                className="inline-flex items-center gap-gutter-xs rounded-full bg-surface-container-high border border-outline-variant px-gutter-md py-gutter-xs font-label text-label-sm text-primary hover:border-primary transition-colors"
              >
                <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                  sync
                </span>
                <span>Re-index</span>
              </button>
            </div>
          </div>
        </section>

        {/* Add Source Quick Drawer */}
        {addOpen && (
          <section aria-label="Add source" className="rounded-lg bg-surface-container-low border border-primary/50 p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-title text-title-md text-on-surface">Index new source</span>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setAddOpen(false)}
                className="text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-body-md">close</span>
              </button>
            </div>
            <form onSubmit={handleAddSource} className="flex items-center gap-gutter-sm">
              <label className="flex-1">
                <span className="sr-only font-label text-label-lg">File or URL</span>
                <input
                  type="text"
                  value={newSourceName}
                  onChange={(e) => setNewSourceName(e.target.value)}
                  placeholder="Paste URL or filename (e.g. Sprint_Specs.md)"
                  className="w-full rounded-lg bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-0"
                />
              </label>
              <button type="submit" className="rounded-lg bg-primary text-on-primary px-gutter-md py-gutter-sm font-label text-label-lg">
                <span>Index</span>
              </button>
            </form>
          </section>
        )}

        {/* Category Filter Chips */}
        <section aria-label="Filter sources" className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: 'All' },
            { id: 'pdf', label: 'PDFs' },
            { id: 'notes', label: 'Notes' },
            { id: 'web', label: 'Web' },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as 'all' | 'pdf' | 'notes' | 'web')}
                className={
                  active
                    ? 'rounded-full bg-surface-container-highest border border-primary text-primary px-gutter-md py-gutter-xs font-label text-label-sm'
                    : 'rounded-full bg-surface-container border border-outline-variant text-on-surface-variant px-gutter-md py-gutter-xs font-label text-label-sm'
                }
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </section>

        {/* Indexed Sources List */}
        <section aria-label="Indexed sources" className="flex flex-col gap-gutter-sm">
          {visibleSources.map((src) => {
            const chunkOpen = expandedChunkId === src.id;
            return (
              <article key={src.id} className="rounded-lg bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                <div className="flex items-start justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm">
                    <span className={`inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface-container-high ${src.iconColor}`}>
                      <span className="material-symbols-outlined text-title-md">{src.icon}</span>
                    </span>
                    <div className="flex flex-col">
                      <h2 className="font-title text-title-md text-on-surface">{src.name}</h2>
                      <span className="font-label text-label-sm text-on-surface-variant tabular-nums">{src.stats}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-pressed={src.active}
                    onClick={() =>
                      setSources((prev) => prev.map((item) => (item.id === src.id ? { ...item, active: !item.active } : item)))
                    }
                    className={
                      src.active
                        ? 'flex-shrink-0 rounded-full bg-primary-container text-on-primary-container px-gutter-sm py-gutter-xs font-label text-label-sm'
                        : 'flex-shrink-0 rounded-full bg-surface-container-high text-on-surface-variant px-gutter-sm py-gutter-xs font-label text-label-sm'
                    }
                  >
                    <span>{src.active ? 'ACTIVE' : 'PAUSED'}</span>
                  </button>
                </div>

                <p className="font-body text-body-sm text-on-surface-variant text-pretty">{src.summary}</p>

                <div className="flex items-center justify-between pt-gutter-xs border-t border-outline-variant/60">
                  <span className="font-label text-label-sm text-on-surface-variant tabular-nums">{src.updated}</span>
                  <button
                    type="button"
                    onClick={() => setExpandedChunkId((id) => (id === src.id ? null : src.id))}
                    className="font-label text-label-sm text-primary hover:underline"
                  >
                    {chunkOpen ? 'Hide chunks' : 'Inspect chunks'}
                  </button>
                </div>

                {chunkOpen && (
                  <div className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-sm">
                    <p className="font-label text-label-sm text-on-surface-variant text-pretty">{src.chunkPreview}</p>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      </main>
    </div>
  );
}
