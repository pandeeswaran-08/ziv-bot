import { useEffect, useState } from 'react';
import { BottomNav } from '../components/BottomNav';

interface LibraryItem {
  id: string;
  name: string;
  category: 'docs' | 'notes' | 'links';
  icon: string;
  iconColor: string;
  meta: string;
  summary: string;
  updated: string;
  preview: string;
  active: boolean;
}

const INITIAL_ITEMS: LibraryItem[] = [
  {
    id: 's1',
    name: 'Work Plan.pdf',
    category: 'docs',
    icon: 'description',
    iconColor: 'text-primary',
    meta: '18 pages',
    summary: 'Jan 14 milestones, launch checklist, and team dates.',
    updated: 'Today, 9:10 AM',
    preview: '"Final review scheduled for Friday before the Jan 14 launch."',
    active: true,
  },
  {
    id: 's2',
    name: 'Meeting Notes',
    category: 'notes',
    icon: 'notes',
    iconColor: 'text-tertiary',
    meta: 'Personal note',
    summary: 'Weekly decisions, follow-ups, and reminders.',
    updated: 'Today, 8:45 AM',
    preview: '"Move the 2:00 PM design sync to 9:30 AM tomorrow."',
    active: true,
  },
  {
    id: 's3',
    name: 'Expense Sheet',
    category: 'docs',
    icon: 'table_chart',
    iconColor: 'text-secondary',
    meta: '6 sheets',
    summary: 'December receipts and monthly budget summary.',
    updated: 'Yesterday',
    preview: '"12 receipts matched; 2 waiting for your confirmation."',
    active: true,
  },
  {
    id: 's4',
    name: 'Travel Guide',
    category: 'links',
    icon: 'bookmark',
    iconColor: 'text-tertiary',
    meta: 'Saved link',
    summary: 'Flight timings, hotel address, and local checklist.',
    updated: '2 days ago',
    preview: '"Departure tomorrow at 7:45 AM · Terminal 2."',
    active: true,
  },
];

export function KnowledgeBaseScreen() {
  const [items, setItems] = useState<LibraryItem[]>(() => {
    try {
      const saved = window.localStorage.getItem('ziv-library');
      return saved ? (JSON.parse(saved) as LibraryItem[]) : INITIAL_ITEMS;
    } catch {
      return INITIAL_ITEMS;
    }
  });
  const [filter, setFilter] = useState<'all' | 'docs' | 'notes' | 'links'>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [syncLabel, setSyncLabel] = useState('UP TO DATE');

  useEffect(() => {
    try {
      window.localStorage.setItem('ziv-library', JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  const visibleItems = filter === 'all' ? items : items.filter((s) => s.category === filter);
  const activeCount = items.filter((s) => s.active).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newItemName.trim();
    if (!val) return;
    setItems((prev) => [
      {
        id: `s-${Date.now()}`,
        name: val,
        category: val.endsWith('.pdf') ? 'docs' : val.includes('http') ? 'links' : 'notes',
        icon: val.endsWith('.pdf') ? 'description' : val.includes('http') ? 'bookmark' : 'notes',
        iconColor: 'text-primary',
        meta: 'Saved item',
        summary: 'Ready to use in chat and quick search.',
        updated: 'Just now',
        preview: '"Added to your personal library."',
        active: true,
      },
      ...prev,
    ]);
    setNewItemName('');
    setAddOpen(false);
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col justify-between relative overflow-x-hidden">
      <header className="sticky top-0 z-20 flex items-center justify-between px-page-margin py-gutter-sm bg-background/90 backdrop-blur-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="font-headline text-headline-md text-on-surface">Library</span>
          <span className="inline-flex items-center rounded-full bg-surface-container border border-outline-variant px-2.5 py-0.5 font-label text-label-sm text-primary tabular-nums">
            {activeCount} SAVED
          </span>
        </div>

        <button
          type="button"
          aria-label="Add item"
          onClick={() => setAddOpen((o) => !o)}
          className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container text-on-surface border border-outline-variant hover:bg-surface-container-high transition-colors"
        >
          <span className="material-symbols-outlined text-title-md">add</span>
        </button>
      </header>

      <main className="flex-1 flex flex-col px-page-margin pb-gutter-md gap-gutter-sm">
        {/* Compact Summary Card */}
        <section className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col">
            <span className="font-label text-[11px] text-on-surface-variant">YOUR LIBRARY</span>
            <span className="font-headline text-title-md text-on-surface tabular-nums">
              {items.length} personal items
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSyncLabel('REFRESHED')}
            className="inline-flex items-center gap-1 rounded-full bg-primary-container text-on-primary-container px-3 py-1 font-label text-[11px]"
          >
            <span className="material-symbols-outlined text-[14px]">sync</span>
            <span>{syncLabel}</span>
          </button>
        </section>

        {/* Add Drawer */}
        {addOpen && (
          <form onSubmit={handleAdd} className="rounded-lg bg-surface-container-low border border-primary/50 p-gutter-sm flex items-center gap-gutter-xs">
            <input
              type="text"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              placeholder="File name, note, or link..."
              className="flex-1 rounded-lg bg-surface-container border border-outline-variant px-3 py-2 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-0"
            />
            <button type="submit" className="rounded-lg bg-primary text-on-primary px-4 py-2 font-label text-label-sm">
              Add
            </button>
          </form>
        )}

        {/* Filter Chips */}
        <section className="flex items-center gap-gutter-xs overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: 'All' },
            { id: 'docs', label: 'Files' },
            { id: 'notes', label: 'Notes' },
            { id: 'links', label: 'Links' },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as 'all' | 'docs' | 'notes' | 'links')}
                className={
                  active
                    ? 'shrink-0 rounded-full bg-surface-container-highest border border-primary text-primary px-3 py-1 font-label text-label-sm'
                    : 'shrink-0 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant px-3 py-1 font-label text-label-sm'
                }
              >
                {tab.label}
              </button>
            );
          })}
        </section>

        {/* Items List */}
        <section className="flex flex-col gap-gutter-sm">
          {visibleItems.map((item) => {
            const open = expandedId === item.id;
            return (
              <article key={item.id} className="rounded-lg bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                <div className="flex items-start justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm">
                    <span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface-container-high ${item.iconColor}`}>
                      <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                    </span>
                    <div className="flex flex-col">
                      <h2 className="font-title text-body-md font-semibold text-on-surface">{item.name}</h2>
                      <span className="font-label text-[11px] text-on-surface-variant">{item.meta}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, active: !x.active } : x)))
                    }
                    className={
                      item.active
                        ? 'rounded-full bg-primary-container text-on-primary-container px-2.5 py-0.5 font-label text-[11px]'
                        : 'rounded-full bg-surface-container-high text-on-surface-variant px-2.5 py-0.5 font-label text-[11px]'
                    }
                  >
                    {item.active ? 'ON' : 'OFF'}
                  </button>
                </div>

                <p className="font-body text-body-sm text-on-surface-variant">{item.summary}</p>

                <div className="flex items-center justify-between pt-1 border-t border-outline-variant/40">
                  <span className="font-label text-[11px] text-on-surface-variant">{item.updated}</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setExpandedId((id) => (id === item.id ? null : item.id))}
                      className="font-label text-[12px] text-primary hover:underline"
                    >
                      {open ? 'Hide' : 'Preview'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                      className="font-label text-[12px] text-on-surface-variant hover:text-error"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                {open && (
                  <div className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-sm">
                    <p className="font-body text-[12px] text-on-surface-variant">{item.preview}</p>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
