import { useEffect, useState } from 'react';
import { BottomNav } from '../components/BottomNav';

interface NoteCard {
  id: string;
  title: string;
  tags: string[];
  reminder?: string;
  body?: string;
}

export function NotesPdfsScreen() {
  const [notes, setNotes] = useState<NoteCard[]>(() => {
    try {
      const saved = window.localStorage.getItem('ziv-notes');
      return saved ? (JSON.parse(saved) as NoteCard[]) : [];
    } catch {
      return [];
    }
  });
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [bodyInput, setBodyInput] = useState('');
  const [attachRem, setAttachRem] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem('ziv-notes', JSON.stringify(notes));
    } catch {
      // ignore storage errors
    }
  }, [notes]);

  const query = search.trim().toLowerCase();
  const visibleNotes = (filter === 'all' ? notes : notes.filter((n) => n.tags.includes(filter))).filter(
    (n) =>
      !query ||
      n.title.toLowerCase().includes(query) ||
      (n.body?.toLowerCase().includes(query) ?? false)
  );
  const reminderCount = notes.filter((n) => Boolean(n.reminder)).length;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const title = titleInput.trim();
    const body = bodyInput.trim();
    if (!title && !body) return;
    const tags: string[] = [];
    if (attachRem) tags.push('reminder');
    setNotes((prev) => [
      {
        id: `n-${Date.now()}`,
        title: title || 'Quick Note',
        tags,
        reminder: attachRem ? 'Today' : undefined,
        body: body || undefined,
      },
      ...prev,
    ]);
    setTitleInput('');
    setBodyInput('');
    setAttachRem(false);
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col justify-between relative overflow-x-hidden">
      <header className="sticky top-0 z-20 flex items-center justify-between px-page-margin py-gutter-sm bg-background/90 backdrop-blur-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="font-headline text-headline-md text-on-surface">Notes</span>
          {reminderCount > 0 && (
            <span className="inline-flex items-center rounded-full bg-surface-container border border-outline-variant px-2.5 py-0.5 font-label text-label-sm text-primary tabular-nums">
              {reminderCount} REMINDERS
            </span>
          )}
        </div>
      </header>

      <main className="flex-1 flex flex-col px-page-margin pb-gutter-md gap-gutter-sm">
        {/* Quick Capture */}
        <section className="rounded-xl bg-surface-container border border-outline-variant p-gutter-sm flex flex-col gap-gutter-xs focus-within:border-primary transition-colors shadow-sm">
          <form onSubmit={handleSave} className="flex flex-col gap-1">
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              placeholder="Take a note..."
              className="w-full bg-transparent border-0 p-1 font-title text-body-md font-semibold text-on-surface placeholder:text-on-surface-variant focus:ring-0"
            />
            <input
              type="text"
              value={bodyInput}
              onChange={(e) => setBodyInput(e.target.value)}
              placeholder="Details..."
              className="w-full bg-transparent border-0 p-1 font-body text-body-sm text-on-surface-variant placeholder:text-on-surface-variant/70 focus:ring-0"
            />
            <div className="flex items-center justify-between pt-gutter-xs border-t border-outline-variant/50">
              <button
                type="button"
                onClick={() => setAttachRem((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] ${
                  attachRem ? 'bg-surface-container-highest text-primary' : 'text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">notifications</span>
                <span>Remind</span>
              </button>
              <button
                type="submit"
                className="rounded-full bg-primary text-on-primary px-4 py-1 font-label text-label-sm"
              >
                Save
              </button>
            </div>
          </form>
        </section>

        {/* Search & Filter */}
        <section className="flex flex-col gap-gutter-xs">
          <div className="relative flex items-center">
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant absolute left-3 pointer-events-none">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes..."
              className="w-full rounded-full bg-surface-container border border-outline-variant pl-9 pr-3 py-1.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-0"
            />
          </div>
          <div className="flex items-center gap-gutter-xs">
            {[
              { id: 'all', label: 'All' },
              { id: 'reminder', label: 'Reminders' },
            ].map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={
                    active
                      ? 'rounded-full bg-surface-container-highest border border-primary text-primary px-3 py-1 font-label text-label-sm'
                      : 'rounded-full bg-surface-container border border-outline-variant text-on-surface-variant px-3 py-1 font-label text-label-sm'
                  }
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Notes List */}
        <section className="flex flex-col gap-gutter-sm">
          {visibleNotes.length === 0 ? (
            <div className="rounded-xl bg-surface-container border border-dashed border-outline-variant p-8 text-center flex flex-col items-center gap-1">
              <span className="material-symbols-outlined text-[28px] text-on-surface-variant">sticky_note_2</span>
              <p className="font-body text-body-sm text-on-surface-variant">No notes yet. Save your first note above.</p>
            </div>
          ) : (
            visibleNotes.map((note) => (
              <article
                key={note.id}
                className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs shadow-sm"
              >
                <div className="flex items-start justify-between gap-gutter-sm">
                  <h2 className="font-title text-body-md font-semibold text-on-surface">{note.title}</h2>
                  <button
                    type="button"
                    aria-label={`Delete ${note.title}`}
                    onClick={() => setNotes((prev) => prev.filter((x) => x.id !== note.id))}
                    className="inline-flex items-center justify-center w-6 h-6 rounded-full text-on-surface-variant hover:text-error"
                  >
                    <span className="material-symbols-outlined text-[15px]">close</span>
                  </button>
                </div>

                {note.reminder && (
                  <span className="w-fit inline-flex items-center gap-1 rounded-full bg-primary-container text-on-primary-container px-2 py-0.5 font-label text-[11px]">
                    <span className="material-symbols-outlined text-[13px]">notifications</span>
                    {note.reminder}
                  </span>
                )}

                {note.body && <p className="font-body text-body-sm text-on-surface-variant whitespace-pre-wrap">{note.body}</p>}
              </article>
            ))
          )}
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
