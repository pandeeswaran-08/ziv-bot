import { useState } from 'react';
import { Link } from 'react-router-dom';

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
  orderLabel?: string;
  linkTo?: { to: string; label: string };
}

const INITIAL_NOTES: NoteCard[] = [
  {
    id: 'n1',
    title: 'Q4 Launch Supplies & Print',
    pinned: true,
    tags: ['reminder', 'pdf', 'order'],
    reminder: 'Today, 17:00',
    attachment: { label: 'Q4_Roadmap.pdf', icon: 'picture_as_pdf' },
    checklist: [
      { id: 'c1', label: 'Confirm 25 print decks', checked: true },
      { id: 'c2', label: 'Order espresso beans (2kg)', checked: false },
      { id: 'c3', label: 'Approve courier dispatch', checked: false },
    ],
    orderLabel: 'Order from note',
    linkTo: { to: '/chat', label: 'Ask Aether' },
  },
  {
    id: 'n2',
    title: 'Design Sync Follow-up',
    tags: ['reminder', 'pdf'],
    reminder: 'Tomorrow, 09:30',
    attachment: { label: 'Meeting_Notes.md', icon: 'notes' },
    body: 'Send 3-point API latency summary from Q4_Roadmap.pdf p.4 before QA sign-off.',
  },
  {
    id: 'n3',
    title: 'Office & Desk Restock',
    tags: ['reminder', 'order'],
    reminder: 'Fri, 11:00',
    checklist: [
      { id: 'c4', label: 'USB-C dock (x2)', checked: false },
      { id: 'c5', label: 'A4 matte paper', checked: true },
    ],
    orderLabel: 'Place order',
    linkTo: { to: '/tasks', label: 'View in Tasks' },
  },
];

export function NotesPdfsScreen() {
  const [notes, setNotes] = useState<NoteCard[]>(INITIAL_NOTES);
  const [filter, setFilter] = useState('all');
  const [titleInput, setTitleInput] = useState('');
  const [bodyInput, setBodyInput] = useState('');
  const [attachPdf, setAttachPdf] = useState(false);
  const [attachRem, setAttachRem] = useState(false);

  const visibleNotes = filter === 'all' ? notes : notes.filter((n) => n.tags.includes(filter));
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
    if (attachPdf) tags.push('pdf');
    setNotes((prev) => [
      {
        id: `n-${Date.now()}`,
        title: title || 'Quick Note',
        tags,
        reminder: attachRem ? 'Today, 18:00' : undefined,
        attachment: attachPdf ? { label: 'Q4_Roadmap.pdf', icon: 'picture_as_pdf' } : undefined,
        body: body || undefined,
      },
      ...prev,
    ]);
    setTitleInput('');
    setBodyInput('');
    setAttachPdf(false);
    setAttachRem(false);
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
          <span className="font-headline text-headline-md text-on-surface">Notes &amp; PDFs</span>
          <span className="inline-flex items-center rounded-full bg-surface-container border border-outline-variant px-gutter-sm py-gutter-xs font-label text-label-sm text-primary tabular-nums">
            {reminderCount} REMINDERS
          </span>
        </div>

        <Link
          to="/knowledge"
          aria-label="Open Knowledge Base"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container text-on-surface-variant border border-outline-variant transition-colors duration-state-change hover:text-on-surface hover:bg-surface-container-high"
        >
          <span className="material-symbols-outlined text-title-md">database</span>
        </Link>
      </header>

      <main className="flex-1 flex flex-col px-page-margin pb-gutter-xl gap-gutter-md">
        {/* Quick Note + PDF + Reminder Capture Box */}
        <section aria-label="Take a note" className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm focus-within:border-primary transition-colors">
          <form onSubmit={handleSave} className="flex flex-col gap-gutter-sm">
            <label className="w-full">
              <span className="sr-only font-label text-label-lg">Note title or order</span>
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder="Take a note, checklist, or order..."
                className="w-full bg-transparent border-0 p-0 font-title text-title-md text-on-surface placeholder:text-on-surface-variant focus:ring-0"
              />
            </label>
            <label className="w-full">
              <span className="sr-only font-label text-label-lg">Details</span>
              <input
                type="text"
                value={bodyInput}
                onChange={(e) => setBodyInput(e.target.value)}
                placeholder="Add items, reminder time, or attach PDF..."
                className="w-full bg-transparent border-0 p-0 font-body text-body-sm text-on-surface-variant placeholder:text-on-surface-variant/70 focus:ring-0"
              />
            </label>

            <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-outline-variant/60">
              <div className="flex items-center gap-gutter-xs">
                <button
                  type="button"
                  aria-pressed={attachPdf}
                  onClick={() => setAttachPdf((v) => !v)}
                  className={`inline-flex items-center gap-gutter-xs rounded-full px-gutter-sm py-gutter-xs transition-colors ${
                    attachPdf
                      ? 'bg-surface-container-highest text-primary'
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                  }`}
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    picture_as_pdf
                  </span>
                  <span className="font-label text-label-sm">+ PDF</span>
                </button>
                <button
                  type="button"
                  aria-pressed={attachRem}
                  onClick={() => setAttachRem((v) => !v)}
                  className={`inline-flex items-center gap-gutter-xs rounded-full px-gutter-sm py-gutter-xs transition-colors ${
                    attachRem
                      ? 'bg-surface-container-highest text-primary'
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                  }`}
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    notifications_active
                  </span>
                  <span className="font-label text-label-sm">Remind</span>
                </button>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-gutter-xs rounded-full bg-primary text-on-primary px-gutter-md py-gutter-xs font-label text-label-lg hover:opacity-90 transition-opacity"
              >
                <span>Save</span>
              </button>
            </div>
          </form>
        </section>

        {/* Filter Chips */}
        <section aria-label="Filter notes" className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar pr-gutter-md">
          {[
            { id: 'all', label: 'All' },
            { id: 'reminder', label: 'Reminders' },
            { id: 'pdf', label: 'PDF + Notes' },
            { id: 'order', label: 'Orders' },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={
                  active
                    ? 'flex-shrink-0 rounded-full bg-surface-container-highest border border-primary text-primary px-gutter-md py-gutter-xs font-label text-label-sm'
                    : 'flex-shrink-0 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant px-gutter-md py-gutter-xs font-label text-label-sm'
                }
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </section>

        {/* Notes + PDF + Order Cards */}
        <section aria-label="Saved notes" className="flex flex-col gap-gutter-sm">
          {visibleNotes.map((note) => (
            <article
              key={note.id}
              className="rounded-xl bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm"
            >
              <div className="flex items-start justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md text-on-surface text-balance">{note.title}</h2>
                {note.pinned && (
                  <span className="material-symbols-outlined text-body-md text-primary flex-shrink-0" aria-label="Pinned">
                    push_pin
                  </span>
                )}
              </div>

              {(note.reminder || note.attachment) && (
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  {note.reminder && (
                    <span className="inline-flex items-center gap-gutter-xs rounded-full bg-primary-container text-on-primary-container px-gutter-sm py-gutter-xs font-label text-label-sm tabular-nums">
                      <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                        notifications_active
                      </span>
                      <span>{note.reminder}</span>
                    </span>
                  )}
                  {note.attachment && (
                    <span className="inline-flex items-center gap-gutter-xs rounded-full bg-surface-container-high border border-outline-variant text-tertiary px-gutter-sm py-gutter-xs font-label text-label-sm">
                      <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                        {note.attachment.icon}
                      </span>
                      <span>{note.attachment.label}</span>
                    </span>
                  )}
                </div>
              )}

              {note.body && <p className="font-body text-body-sm text-on-surface-variant text-pretty">{note.body}</p>}

              {note.checklist && (
                <div className="flex flex-col gap-gutter-xs py-gutter-xs">
                  {note.checklist.map((item) => (
                    <label key={item.id} className="flex items-center gap-gutter-sm cursor-pointer">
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

              {note.orderLabel && note.linkTo && (
                <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant/60">
                  <button
                    type="button"
                    className="inline-flex items-center gap-gutter-xs rounded-full bg-primary text-on-primary px-gutter-md py-gutter-xs font-label text-label-sm hover:opacity-90 transition-opacity"
                  >
                    <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                      shopping_bag
                    </span>
                    <span>{note.orderLabel}</span>
                  </button>
                  <Link to={note.linkTo.to} className="font-label text-label-sm text-on-surface-variant hover:text-on-surface">
                    {note.linkTo.label}
                  </Link>
                </div>
              )}
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
