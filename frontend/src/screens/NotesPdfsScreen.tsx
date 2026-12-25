import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav';

interface NoteCheckItem {
  id: string;
  label: string;
  checked: boolean;
}

interface NoteCard {
  id: string;
  title: string;
  pinned?: boolean;
  tags: string[];
  reminder?: string;
  attachment?: { label: string; icon: string };
  checklist?: NoteCheckItem[];
  body?: string;
  linkTo?: { to: string; label: string };
}

const INITIAL_NOTES: NoteCard[] = [
  {
    id: 'n1',
    title: 'Launch Supplies',
    pinned: true,
    tags: ['reminder', 'file', 'order'],
    reminder: 'Today, 5:00 PM',
    attachment: { label: 'Work Plan.pdf', icon: 'picture_as_pdf' },
    checklist: [
      { id: 'c1', label: 'Confirm 25 print decks', checked: true },
      { id: 'c2', label: 'Order coffee beans (2kg)', checked: false },
    ],
    linkTo: { to: '/chat', label: 'Ask ZIV Mini' },
  },
  {
    id: 'n2',
    title: 'Design Sync Follow-up',
    tags: ['reminder', 'file'],
    reminder: 'Tomorrow, 9:30 AM',
    attachment: { label: 'Meeting Notes', icon: 'notes' },
    body: 'Share the 3-point update before tomorrow’s meeting.',
  },
  {
    id: 'n3',
    title: 'Desk Restock',
    tags: ['reminder', 'order'],
    reminder: 'Fri, 11:00 AM',
    checklist: [
      { id: 'c4', label: 'USB-C hub (x2)', checked: false },
      { id: 'c5', label: 'A4 paper', checked: true },
    ],
    linkTo: { to: '/tasks', label: 'View tasks' },
  },
];

export function NotesPdfsScreen() {
  const [notes, setNotes] = useState<NoteCard[]>(() => {
    try {
      const saved = window.localStorage.getItem('ziv-notes');
      return saved ? (JSON.parse(saved) as NoteCard[]) : INITIAL_NOTES;
    } catch {
      return INITIAL_NOTES;
    }
  });
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [bodyInput, setBodyInput] = useState('');
  const [attachFile, setAttachFile] = useState(false);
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

  const toggleCheck = (noteId: string, checkId: string) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id !== noteId
          ? n
          : {
              ...n,
              checklist: n.checklist?.map((c) => (c.id === checkId ? { ...c, checked: !c.checked } : c)),
            }
      )
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const title = titleInput.trim();
    const body = bodyInput.trim();
    if (!title && !body) return;
    const tags: string[] = [];
    if (attachRem) tags.push('reminder');
    if (attachFile) tags.push('file');
    setNotes((prev) => [
      {
        id: `n-${Date.now()}`,
        title: title || 'Quick Note',
        tags,
        reminder: attachRem ? 'Today, 6:00 PM' : undefined,
        attachment: attachFile ? { label: 'Work Plan.pdf', icon: 'picture_as_pdf' } : undefined,
        body: body || undefined,
      },
      ...prev,
    ]);
    setTitleInput('');
    setBodyInput('');
    setAttachFile(false);
    setAttachRem(false);
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col justify-between relative overflow-x-hidden">
      <header className="sticky top-0 z-20 flex items-center justify-between px-page-margin py-gutter-sm bg-background/90 backdrop-blur-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="font-headline text-headline-md text-on-surface">Notes</span>
          <span className="inline-flex items-center rounded-full bg-surface-container border border-outline-variant px-2.5 py-0.5 font-label text-label-sm text-primary tabular-nums">
            {reminderCount} REMINDERS
          </span>
        </div>
      </header>

      <main className="flex-1 flex flex-col px-page-margin pb-gutter-md gap-gutter-sm">
        {/* Quick Capture */}
        <section className="rounded-xl bg-surface-container border border-outline-variant p-gutter-sm flex flex-col gap-gutter-xs focus-within:border-primary transition-colors">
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
              placeholder="Details or reminder..."
              className="w-full bg-transparent border-0 p-1 font-body text-body-sm text-on-surface-variant placeholder:text-on-surface-variant/70 focus:ring-0"
            />
            <div className="flex items-center justify-between pt-gutter-xs border-t border-outline-variant/50">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setAttachFile((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] ${
                    attachFile ? 'bg-surface-container-highest text-primary' : 'text-on-surface-variant hover:bg-surface-container-high'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">attach_file</span>
                  <span>File</span>
                </button>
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
              </div>
              <button
                type="submit"
                className="rounded-full bg-primary text-on-primary px-4 py-1 font-label text-label-sm"
              >
                Save
              </button>
            </div>
          </form>
        </section>

        {/* Search & Filter Chips */}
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
          <div className="flex items-center gap-gutter-xs overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: 'All' },
            { id: 'reminder', label: 'Reminders' },
            { id: 'file', label: 'With files' },
            { id: 'order', label: 'Lists' },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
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
          </div>
        </section>

        {/* Notes List */}
        <section className="flex flex-col gap-gutter-sm">
          {visibleNotes.map((note) => (
            <article
              key={note.id}
              className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs"
            >
              <div className="flex items-start justify-between gap-gutter-sm">
                <h2 className="font-title text-body-md font-semibold text-on-surface">{note.title}</h2>
                <div className="flex items-center gap-1 shrink-0">
                  {note.pinned && (
                    <span className="material-symbols-outlined text-[16px] text-primary" aria-label="Pinned">
                      push_pin
                    </span>
                  )}
                  <button
                    type="button"
                    aria-label={`Delete ${note.title}`}
                    onClick={() => setNotes((prev) => prev.filter((x) => x.id !== note.id))}
                    className="inline-flex items-center justify-center w-6 h-6 rounded-full text-on-surface-variant hover:text-error"
                  >
                    <span className="material-symbols-outlined text-[15px]">close</span>
                  </button>
                </div>
              </div>

              {(note.reminder || note.attachment) && (
                <div className="flex flex-wrap items-center gap-1">
                  {note.reminder && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary-container text-on-primary-container px-2 py-0.5 font-label text-[11px] tabular-nums">
                      <span className="material-symbols-outlined text-[13px]">notifications</span>
                      {note.reminder}
                    </span>
                  )}
                  {note.attachment && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface-container-high border border-outline-variant text-tertiary px-2 py-0.5 font-label text-[11px]">
                      <span className="material-symbols-outlined text-[13px]">{note.attachment.icon}</span>
                      {note.attachment.label}
                    </span>
                  )}
                </div>
              )}

              {note.body && <p className="font-body text-body-sm text-on-surface-variant">{note.body}</p>}

              {note.checklist && (
                <div className="flex flex-col gap-1">
                  {note.checklist.map((item) => (
                    <label key={item.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() => toggleCheck(note.id, item.id)}
                        className="rounded border-outline bg-surface-container-high text-primary focus:ring-0"
                      />
                      <span
                        className={`font-body text-body-sm ${
                          item.checked ? 'text-on-surface-variant line-through' : 'text-on-surface'
                        }`}
                      >
                        {item.label}
                      </span>
                    </label>
                  ))}
                </div>
              )}

              {note.linkTo && (
                <div className="flex justify-end pt-1 border-t border-outline-variant/40">
                  <Link to={note.linkTo.to} className="font-label text-[12px] text-primary hover:underline">
                    {note.linkTo.label} →
                  </Link>
                </div>
              )}
            </article>
          ))}
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
