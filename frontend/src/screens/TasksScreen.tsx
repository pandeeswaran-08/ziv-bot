import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MiniParticleAvatar } from '../components/MiniParticleAvatar';

type TaskStatus = 'approval' | 'running' | 'done';

interface TaskItem {
  id: string;
  title: string;
  status: TaskStatus;
  badge: string;
  badgeColor: string;
  description: string;
  progress?: number;
}

const INITIAL_TASKS: TaskItem[] = [
  {
    id: 't1',
    title: 'Flight check-in ready',
    status: 'approval',
    badge: 'REVIEW',
    badgeColor: 'text-tertiary',
    description: "Window seat 14A available for tomorrow's 07:45 departure. Confirm to lock seat.",
  },
  {
    id: 't2',
    title: 'Q4 expense reconciliation',
    status: 'running',
    badge: '3/5 STEPS',
    badgeColor: 'text-primary tabular-nums',
    description: 'Matching 12 scanned receipts against corporate card transactions from December.',
    progress: 60,
  },
  {
    id: 't3',
    title: 'Morning inbox triage',
    status: 'done',
    badge: '09:14',
    badgeColor: 'text-success tabular-nums',
    description: 'Sorted 14 threads, drafted 2 replies, and flagged 1 calendar conflict for 11:30.',
  },
  {
    id: 't4',
    title: 'Competitor pricing scan',
    status: 'done',
    badge: '08:30',
    badgeColor: 'text-on-surface-variant tabular-nums',
    description: 'Scanned 6 public pricing pages and updated your Q4 strategy brief.',
  },
];

export function TasksScreen() {
  const [filter, setFilter] = useState<'all' | TaskStatus>('all');
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);

  const visibleTasks = filter === 'all' ? tasks : tasks.filter((t) => t.status === filter);
  const activeCount = tasks.filter((t) => t.status !== 'done').length;

  return (
    <div className="min-h-screen w-full bg-background text-on-surface flex flex-col justify-between relative overflow-x-hidden">
      <header className="sticky top-0 z-20 flex items-center justify-between px-page-margin py-gutter-md bg-background/80 backdrop-blur-md">
        <div className="flex items-center gap-gutter-sm">
          <Link
            to="/"
            aria-label="Back to Agent Hub"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-title-md">arrow_back</span>
          </Link>
          <span className="font-headline text-headline-md text-on-surface">Aether</span>
          <span className="inline-flex items-center gap-gutter-xs rounded-full bg-surface-container border border-outline-variant px-gutter-sm py-gutter-xs font-label text-label-sm text-primary tabular-nums">
            {activeCount} ACTIVE
          </span>
        </div>
        <Link
          to="/"
          aria-label="New agent task"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container text-on-surface border border-outline-variant transition-colors duration-state-change ease-state-change hover:bg-surface-container-high"
        >
          <span className="material-symbols-outlined text-title-md">add</span>
        </Link>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-lg px-page-margin pb-gutter-xl">
        {/* Mini Live Agent Status Banner */}
        <section aria-label="Active agent status" className="rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-md flex items-center gap-gutter-md">
          <div className="relative w-16 h-16 shrink-0 rounded-DEFAULT bg-background overflow-hidden">
            <MiniParticleAvatar />
          </div>
          <div className="flex-1 flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-title text-title-md text-on-surface">Autonomous queue</span>
              <span className="font-label text-label-sm text-primary">ANALYSE</span>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant text-pretty">
              Reconciling Q4 receipts and watching your 14:00 calendar slot.
            </p>
          </div>
        </section>

        {/* Filter Chips */}
        <div role="tablist" aria-label="Filter tasks" className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: 'All' },
            { id: 'approval', label: 'Needs approval' },
            { id: 'running', label: 'Running' },
            { id: 'done', label: 'Completed' },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(tab.id as 'all' | TaskStatus)}
                className={
                  active
                    ? 'shrink-0 rounded-full bg-surface-container-highest border border-primary text-primary px-gutter-md py-gutter-xs font-label text-label-sm'
                    : 'shrink-0 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant px-gutter-md py-gutter-xs font-label text-label-sm'
                }
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Task Cards Stack */}
        <section aria-label="Agent tasks" className="flex flex-col gap-gutter-md">
          {visibleTasks.map((task) => (
            <article
              key={task.id}
              className={`rounded-lg ${
                task.status === 'done' ? 'bg-surface-container-low' : 'bg-surface-container'
              } border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md`}
            >
              <header className="flex items-center justify-between gap-gutter-sm">
                <h3 className="font-title text-title-md text-on-surface">{task.title}</h3>
                <span className={`font-label text-label-sm ${task.badgeColor}`}>{task.badge}</span>
              </header>
              <p className="font-body text-body-md text-on-surface-variant text-pretty">{task.description}</p>
              {typeof task.progress === 'number' && (
                <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${task.progress}%` }} />
                </div>
              )}
              {task.status === 'approval' && (
                <footer className="flex items-center gap-gutter-sm pt-gutter-xs">
                  <button
                    type="button"
                    onClick={() =>
                      setTasks((prev) =>
                        prev.map((t) =>
                          t.id === task.id
                            ? { ...t, status: 'done', badge: 'CONFIRMED', badgeColor: 'text-success' }
                            : t
                        )
                      )
                    }
                    className="rounded-full bg-primary text-on-primary px-gutter-lg py-gutter-sm font-label text-label-lg transition-colors duration-state-change hover:bg-on-primary-container"
                  >
                    <span>Confirm seat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTasks((prev) => prev.filter((t) => t.id !== task.id))}
                    className="rounded-full bg-surface-container-high text-on-surface px-gutter-lg py-gutter-sm font-label text-label-lg transition-colors duration-state-change hover:bg-surface-container-highest"
                  >
                    <span>Dismiss</span>
                  </button>
                </footer>
              )}
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
