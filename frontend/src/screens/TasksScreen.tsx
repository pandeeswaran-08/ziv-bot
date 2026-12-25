import { useEffect, useRef, useState } from 'react';
import { MiniParticleAvatar } from '../components/MiniParticleAvatar';
import { BottomNav } from '../components/BottomNav';
import { nativeBridge } from '../services/nativeBridge';

type ViewTab = 'tasks' | 'routine' | 'alarm' | 'spending';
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

interface RoutineItem {
  id: string;
  title: string;
  time: string;
  streak: number;
  done: boolean;
}

interface ExpenseItem {
  id: string;
  category: 'Food' | 'Travel' | 'Bills' | 'Shopping' | 'Other';
  amount: number;
}

const INITIAL_TASKS: TaskItem[] = [
  {
    id: 't1',
    title: 'Flight check-in ready',
    status: 'approval',
    badge: 'ACTION',
    badgeColor: 'text-tertiary',
    description: 'Seat 14A available for tomorrow at 7:45 AM.',
  },
  {
    id: 't2',
    title: 'Monthly expense check',
    status: 'running',
    badge: '3/5',
    badgeColor: 'text-primary tabular-nums',
    description: 'Matching 12 receipts with your December list.',
    progress: 60,
  },
  {
    id: 't3',
    title: 'Morning inbox sort',
    status: 'done',
    badge: '09:14',
    badgeColor: 'text-success tabular-nums',
    description: 'Sorted 14 emails and drafted 2 replies.',
  },
];

const INITIAL_ROUTINES: RoutineItem[] = [
  { id: 'r1', title: 'Morning walk', time: '6:30 AM', streak: 12, done: true },
  { id: 'r2', title: 'Water & breakfast', time: '7:30 AM', streak: 8, done: true },
  { id: 'r3', title: 'Deep focus work', time: '9:00 AM', streak: 5, done: true },
  { id: 'r4', title: 'Evening workout', time: '6:00 PM', streak: 4, done: false },
  { id: 'r5', title: 'Read before sleep', time: '10:30 PM', streak: 6, done: false },
];

const WEEK_HISTORY = [
  { day: 'M', pct: 80 },
  { day: 'T', pct: 100 },
  { day: 'W', pct: 60 },
  { day: 'T', pct: 80 },
  { day: 'F', pct: 100 },
  { day: 'S', pct: 40 },
];

const MONTHLY_HISTORY = [
  { month: 'Jul', amount: 16200 },
  { month: 'Aug', amount: 19400 },
  { month: 'Sep', amount: 15800 },
  { month: 'Oct', amount: 22100 },
  { month: 'Nov', amount: 17900 },
];

const CATEGORY_COLORS: Record<ExpenseItem['category'], string> = {
  Food: 'bg-primary',
  Travel: 'bg-tertiary',
  Bills: 'bg-success',
  Shopping: 'bg-secondary',
  Other: 'bg-outline',
};

const INITIAL_EXPENSES: ExpenseItem[] = [
  { id: 'e1', category: 'Food', amount: 6200 },
  { id: 'e2', category: 'Travel', amount: 4100 },
  { id: 'e3', category: 'Bills', amount: 3850 },
  { id: 'e4', category: 'Shopping', amount: 2800 },
  { id: 'e5', category: 'Other', amount: 1500 },
];

interface ScreenTimeApp {
  name: string;
  minutes: number;
}

interface ScreenTimeState {
  permissionGranted: boolean;
  totalMinutes: number;
  apps: ScreenTimeApp[];
  isPreview: boolean;
}

const PREVIEW_SCREEN_TIME: ScreenTimeState = {
  permissionGranted: true,
  totalMinutes: 222,
  isPreview: true,
  apps: [
    { name: 'Instagram', minutes: 74 },
    { name: 'YouTube', minutes: 62 },
    { name: 'WhatsApp', minutes: 48 },
    { name: 'Chrome', minutes: 38 },
  ],
};

function formatDuration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

interface AlarmItem {
  id: number;
  time: string; // HH:mm
  label: string;
  songName: string;
  songUri: string;
  enabled: boolean;
}

const INITIAL_ALARMS: AlarmItem[] = [
  {
    id: 2101,
    time: '06:30',
    label: 'Morning walk',
    songName: 'Default alarm tone',
    songUri: '',
    enabled: true,
  },
];

function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${String(h12).padStart(2, '0')}:${mStr} ${suffix}`;
}

function loadSaved<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const MONTHLY_BUDGET = 25000;

export function TasksScreen() {
  const [view, setView] = useState<ViewTab>('routine');
  const [filter, setFilter] = useState<'all' | TaskStatus>('all');
  const [tasks, setTasks] = useState<TaskItem[]>(() => loadSaved('ziv-tasks', INITIAL_TASKS));
  const [routines, setRoutines] = useState<RoutineItem[]>(() => loadSaved('ziv-routines', INITIAL_ROUTINES));
  const [newRoutine, setNewRoutine] = useState('');
  const [newRoutineTime, setNewRoutineTime] = useState('8:00 PM');
  const [editingRoutineId, setEditingRoutineId] = useState<string | null>(null);
  const [editRoutineTitle, setEditRoutineTitle] = useState('');
  const [editRoutineTime, setEditRoutineTime] = useState('');

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTaskTitle, setEditTaskTitle] = useState('');
  const [editTaskDesc, setEditTaskDesc] = useState('');

  const [screenTime, setScreenTime] = useState<ScreenTimeState>(
    nativeBridge.isAndroidApp()
      ? { permissionGranted: false, totalMinutes: 0, apps: [], isPreview: false }
      : PREVIEW_SCREEN_TIME
  );

  useEffect(() => {
    const unsubscribe = nativeBridge.subscribe((event) => {
      if (event.type === 'screen_time' && event.payload) {
        const p = event.payload;
        setScreenTime({
          permissionGranted: Boolean(p.permissionGranted),
          totalMinutes: typeof p.totalMinutes === 'number' ? p.totalMinutes : 0,
          apps: Array.isArray(p.apps) ? (p.apps as ScreenTimeApp[]) : [],
          isPreview: false,
        });
      }
      if (event.type === 'audio_selected' && event.payload) {
        const name = typeof event.payload.name === 'string' ? event.payload.name : 'Selected song';
        const uri = typeof event.payload.uri === 'string' ? event.payload.uri : '';
        setAlarmSongName(name);
        setAlarmSongUri(uri);
      }
    });
    if (nativeBridge.isAndroidApp()) {
      const fetchNow = () => nativeBridge.getScreenTime();
      fetchNow();
      document.addEventListener('visibilitychange', fetchNow);
      return () => {
        unsubscribe();
        document.removeEventListener('visibilitychange', fetchNow);
      };
    }
    return unsubscribe;
  }, []);

  const handlePickSong = () => {
    if (nativeBridge.isAndroidApp()) {
      nativeBridge.pickAudio();
    } else {
      webAudioInputRef.current?.click();
    }
  };

  const handleTogglePreview = (alarm: AlarmItem) => {
    if (playingAlarmId === alarm.id) {
      if (nativeBridge.isAndroidApp()) {
        nativeBridge.stopAlarmSong();
      } else {
        webAudioPlayerRef.current?.pause();
        webAudioPlayerRef.current = null;
      }
      setPlayingAlarmId(null);
      return;
    }
    if (nativeBridge.isAndroidApp()) {
      nativeBridge.previewAlarmSong(alarm.songUri);
      setPlayingAlarmId(alarm.id);
    } else if (alarm.songUri) {
      webAudioPlayerRef.current?.pause();
      const audio = new Audio(alarm.songUri);
      audio.play().catch(() => {});
      webAudioPlayerRef.current = audio;
      setPlayingAlarmId(alarm.id);
    }
  };

  const addAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    const id = Math.floor(Date.now() % 100000);
    const [hStr, mStr] = alarmTime.split(':');
    const hour = Number(hStr);
    const minute = Number(mStr);
    const label = alarmLabel.trim() || 'Alarm';
    const next: AlarmItem = {
      id,
      time: alarmTime,
      label,
      songName: alarmSongName,
      songUri: alarmSongUri,
      enabled: true,
    };
    setAlarms((prev) => [next, ...prev]);
    if (nativeBridge.isAndroidApp()) {
      nativeBridge.scheduleAlarm(id, hour, minute, label, alarmSongUri);
    }
    setAlarmLabel('');
  };

  const [expenses, setExpenses] = useState<ExpenseItem[]>(() => loadSaved('ziv-expenses', INITIAL_EXPENSES));
  const [selectedMonth, setSelectedMonth] = useState('Dec');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseItem['category']>('Food');

  const [alarms, setAlarms] = useState<AlarmItem[]>(() => loadSaved('ziv-alarms', INITIAL_ALARMS));

  useEffect(() => {
    try {
      window.localStorage.setItem('ziv-tasks', JSON.stringify(tasks));
      window.localStorage.setItem('ziv-routines', JSON.stringify(routines));
      window.localStorage.setItem('ziv-expenses', JSON.stringify(expenses));
      window.localStorage.setItem('ziv-alarms', JSON.stringify(alarms));
    } catch {
      // ignore storage quota errors
    }
  }, [tasks, routines, expenses, alarms]);
  const [alarmTime, setAlarmTime] = useState('07:00');
  const [alarmLabel, setAlarmLabel] = useState('Wake up');
  const [alarmSongName, setAlarmSongName] = useState('Default alarm tone');
  const [alarmSongUri, setAlarmSongUri] = useState('');
  const [playingAlarmId, setPlayingAlarmId] = useState<number | null>(null);
  const webAudioInputRef = useRef<HTMLInputElement | null>(null);
  const webAudioPlayerRef = useRef<HTMLAudioElement | null>(null);

  const visibleTasks = filter === 'all' ? tasks : tasks.filter((t) => t.status === filter);
  const activeCount = tasks.filter((t) => t.status !== 'done').length;

  const routineDoneCount = routines.filter((r) => r.done).length;
  const routinePct = routines.length ? Math.round((routineDoneCount / routines.length) * 100) : 0;

  const decTotal = expenses.reduce((sum, e) => sum + e.amount, 0);
  const allMonths = [...MONTHLY_HISTORY, { month: 'Dec', amount: decTotal }];
  const maxMonthAmt = Math.max(...allMonths.map((m) => m.amount), 1);
  const selectedMonthAmt = allMonths.find((m) => m.month === selectedMonth)?.amount ?? decTotal;
  const remainingBudget = MONTHLY_BUDGET - decTotal;
  const budgetPct = Math.min(100, Math.round((decTotal / MONTHLY_BUDGET) * 100));

  const categoryTotals = (['Food', 'Travel', 'Bills', 'Shopping', 'Other'] as const)
    .map((cat) => ({
      category: cat,
      total: expenses.filter((e) => e.category === cat).reduce((s, e) => s + e.amount, 0),
    }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);

  const addRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newRoutine.trim();
    if (!title) return;
    setRoutines((prev) => [
      ...prev,
      { id: `r-${Date.now()}`, title, time: newRoutineTime.trim() || 'Anytime', streak: 0, done: false },
    ]);
    setNewRoutine('');
  };

  const addExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!amt || amt <= 0) return;
    setExpenses((prev) => [...prev, { id: `e-${Date.now()}`, category: expCategory, amount: Math.round(amt) }]);
    setSelectedMonth('Dec');
    setExpAmount('');
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col justify-between relative overflow-x-hidden">
      <header className="sticky top-0 z-20 flex flex-col gap-gutter-xs px-page-margin pt-gutter-sm pb-gutter-xs bg-background/90 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-gutter-sm">
            <span className="font-headline text-headline-md text-on-surface">Daily</span>
            {view !== 'routine' && (
              <span className="inline-flex items-center rounded-full bg-surface-container border border-outline-variant px-2.5 py-0.5 font-label text-label-sm text-primary tabular-nums">
                {view === 'alarm'
                  ? `${alarms.filter((a) => a.enabled).length} ON`
                  : view === 'spending'
                  ? `₹${decTotal.toLocaleString('en-IN')}`
                  : `${activeCount} OPEN`}
              </span>
            )}
          </div>
        </div>

        {/* Main Switcher */}
        <div role="tablist" aria-label="Daily views" className="grid grid-cols-4 gap-1 rounded-full bg-surface-container p-1 border border-outline-variant">
          {[
            { id: 'routine', label: 'Routine' },
            { id: 'alarm', label: 'Alarm' },
            { id: 'spending', label: 'Monthly' },
            { id: 'tasks', label: 'Tasks' },
          ].map((tab) => {
            const active = view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setView(tab.id as ViewTab)}
                className={
                  active
                    ? 'rounded-full bg-surface-container-highest text-primary py-1.5 font-label text-label-sm transition-colors'
                    : 'rounded-full text-on-surface-variant py-1.5 font-label text-label-sm hover:text-on-surface transition-colors'
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-sm px-page-margin pb-gutter-md pt-gutter-xs">
        {view === 'routine' && (
          <>
            {/* Routine Progress Summary — Real SVG Ring, No Redundant Bar */}
            <section className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-[11px] tracking-wider text-on-surface-variant">TODAY’S ROUTINE</span>
                <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                  {routineDoneCount} / {routines.length} done
                </span>
                <span className="font-body text-[12px] text-on-surface-variant">
                  {routines.length - routineDoneCount === 0
                    ? 'All habits complete for today'
                    : `${routines.length - routineDoneCount} left to complete`}
                </span>
              </div>
              <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
                  <circle
                    cx="28"
                    cy="28"
                    r="23"
                    fill="none"
                    className="stroke-surface-container-highest"
                    strokeWidth="4.5"
                  />
                  <circle
                    cx="28"
                    cy="28"
                    r="23"
                    fill="none"
                    className="stroke-primary transition-all duration-500"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 23}
                    strokeDashoffset={2 * Math.PI * 23 * (1 - routinePct / 100)}
                  />
                </svg>
                <span className="absolute font-headline text-[13px] font-semibold text-primary tabular-nums">
                  {routinePct}%
                </span>
              </div>
            </section>

            {/* Weekly Consistency Chart — Sleek Slim Bars */}
            <section className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label text-[11px] tracking-wider text-on-surface-variant">THIS WEEK</span>
                <span className="inline-flex items-center rounded-full bg-success/10 border border-success/30 px-2 py-0.5 font-label text-[11px] text-success tabular-nums">
                  Avg {Math.round([...WEEK_HISTORY.map((w) => w.pct), routinePct].reduce((a, b) => a + b, 0) / 7)}%
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1 items-end h-[88px] pt-1">
                {[...WEEK_HISTORY, { day: 'Now', pct: routinePct }].map((bar, idx) => {
                  const isToday = idx === 6;
                  return (
                    <div key={`${bar.day}-${idx}`} className="flex flex-col items-center gap-1.5 h-full justify-end">
                      <span
                        className={`font-label text-[10px] leading-none tabular-nums ${
                          isToday ? 'text-primary font-semibold' : 'text-on-surface-variant'
                        }`}
                      >
                        {bar.pct}%
                      </span>
                      <div className="w-3 flex-1 flex items-end bg-surface-container-highest/60 rounded-full overflow-hidden">
                        <div
                          className={`w-full rounded-full transition-all duration-300 ${
                            isToday ? 'bg-primary' : 'bg-tertiary/85'
                          }`}
                          style={{ height: `${Math.max(10, bar.pct)}%` }}
                        />
                      </div>
                      <span
                        className={`font-label text-[10px] leading-none ${
                          isToday ? 'text-primary font-semibold' : 'text-on-surface-variant'
                        }`}
                      >
                        {bar.day}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Screen Time Card — Compact Color-Coded Bars */}
            <section className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-baseline gap-2">
                  <span className="font-headline text-headline-md text-on-surface tabular-nums">
                    {screenTime.permissionGranted ? formatDuration(screenTime.totalMinutes) : 'Not enabled'}
                  </span>
                  <span className="font-label text-[11px] tracking-wider text-on-surface-variant">SCREEN TIME</span>
                </div>
                {screenTime.isPreview ? (
                  <span className="rounded-full bg-surface-container-high border border-outline-variant px-2 py-0.5 font-label text-[10px] tracking-wide text-on-surface-variant">
                    PREVIEW
                  </span>
                ) : !screenTime.permissionGranted ? (
                  <button
                    type="button"
                    onClick={() => nativeBridge.openUsageAccessSettings()}
                    className="rounded-full bg-primary text-on-primary px-3 py-1 font-label text-label-sm"
                  >
                    Enable
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => nativeBridge.getScreenTime()}
                    className="inline-flex items-center gap-1 rounded-full bg-surface-container-high border border-outline-variant px-2.5 py-0.5 font-label text-[11px] text-primary"
                  >
                    <span className="material-symbols-outlined text-[13px]">refresh</span>
                    Refresh
                  </button>
                )}
              </div>

              {screenTime.permissionGranted && screenTime.apps.length > 0 && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 pt-2 border-t border-outline-variant/40">
                  {screenTime.apps.map((app, i) => {
                    const max = screenTime.apps[0]?.minutes || 1;
                    const pct = Math.max(10, Math.round((app.minutes / max) * 100));
                    const barColor =
                      i === 0 ? 'bg-primary' : i === 1 ? 'bg-tertiary' : i === 2 ? 'bg-success' : 'bg-secondary';
                    return (
                      <div key={app.name} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-body text-on-surface truncate">{app.name}</span>
                          <span className="font-label text-[11px] text-on-surface-variant tabular-nums shrink-0 ml-1">
                            {formatDuration(app.minutes)}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {!screenTime.permissionGranted && !screenTime.isPreview && (
                <p className="font-body text-[12px] text-on-surface-variant">
                  Allow usage access in Settings to track daily screen-on time on your phone.
                </p>
              )}
            </section>

            {/* Add Routine — Tight Single Bar */}
            <form
              onSubmit={addRoutine}
              className="rounded-xl bg-surface-container border border-outline-variant p-1.5 flex items-center gap-1.5 focus-within:border-primary transition-colors"
            >
              <input
                type="text"
                value={newRoutine}
                onChange={(e) => setNewRoutine(e.target.value)}
                placeholder="Add daily habit..."
                className="flex-1 min-w-0 bg-transparent border-0 px-2.5 py-1.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:ring-0"
              />
              <input
                type="text"
                value={newRoutineTime}
                onChange={(e) => setNewRoutineTime(e.target.value)}
                aria-label="Routine time"
                className="w-[74px] shrink-0 rounded-lg bg-surface-container-low border border-outline-variant px-2 py-1.5 text-center font-label text-[11px] text-on-surface-variant focus:border-primary focus:ring-0"
              />
              <button
                type="submit"
                className="shrink-0 rounded-lg bg-primary text-on-primary px-3.5 py-1.5 font-label text-label-sm"
              >
                Add
              </button>
            </form>

            {/* Routine Checklist */}
            <section className="flex flex-col gap-gutter-xs">
              {routines.map((item) => {
                const isEditing = editingRoutineId === item.id;
                if (isEditing) {
                  return (
                    <div
                      key={item.id}
                      className="rounded-lg bg-surface-container border border-primary/60 p-gutter-sm flex flex-col gap-gutter-xs"
                    >
                      <div className="flex items-center gap-gutter-xs">
                        <input
                          type="text"
                          value={editRoutineTitle}
                          onChange={(e) => setEditRoutineTitle(e.target.value)}
                          className="flex-1 rounded-md bg-surface-container-low border border-outline-variant px-2.5 py-1.5 font-body text-body-sm text-on-surface focus:border-primary focus:ring-0"
                        />
                        <input
                          type="text"
                          value={editRoutineTime}
                          onChange={(e) => setEditRoutineTime(e.target.value)}
                          className="w-20 rounded-md bg-surface-container-low border border-outline-variant px-2 py-1.5 font-body text-[12px] text-on-surface focus:border-primary focus:ring-0"
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => {
                            setRoutines((prev) => prev.filter((r) => r.id !== item.id));
                            setEditingRoutineId(null);
                          }}
                          className="font-label text-[12px] text-error hover:underline"
                        >
                          Delete
                        </button>
                        <div className="flex items-center gap-gutter-xs">
                          <button
                            type="button"
                            onClick={() => setEditingRoutineId(null)}
                            className="rounded-full bg-surface-container-high text-on-surface-variant px-3 py-1 font-label text-[12px]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const t = editRoutineTitle.trim();
                              if (!t) return;
                              setRoutines((prev) =>
                                prev.map((r) =>
                                  r.id === item.id
                                    ? { ...r, title: t, time: editRoutineTime.trim() || r.time }
                                    : r
                                )
                              );
                              setEditingRoutineId(null);
                            }}
                            className="rounded-full bg-primary text-on-primary px-3 py-1 font-label text-[12px]"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={item.id}
                    className="w-full rounded-lg bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm hover:border-primary/60 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setRoutines((prev) =>
                          prev.map((r) => (r.id === item.id ? { ...r, done: !r.done } : r))
                        )
                      }
                      className="flex-1 flex items-center gap-gutter-sm min-w-0 text-left"
                    >
                      <span
                        className={`inline-flex items-center justify-center w-5 h-5 rounded-full border shrink-0 ${
                          item.done
                            ? 'bg-primary border-primary text-on-primary'
                            : 'border-outline text-transparent'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[14px]">check</span>
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span
                          className={`font-body text-body-sm truncate ${
                            item.done ? 'line-through text-on-surface-variant' : 'text-on-surface'
                          }`}
                        >
                          {item.title}
                        </span>
                        <span className="font-label text-[11px] text-on-surface-variant tabular-nums">{item.time}</span>
                      </div>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="rounded-full bg-surface-container-high px-2 py-0.5 font-label text-[11px] text-primary tabular-nums">
                        {item.streak}d
                      </span>
                      <button
                        type="button"
                        aria-label={`Edit ${item.title}`}
                        onClick={() => {
                          setEditingRoutineId(item.id);
                          setEditRoutineTitle(item.title);
                          setEditRoutineTime(item.time);
                        }}
                        className="inline-flex items-center justify-center w-7 h-7 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </section>
          </>
        )}

        {view === 'alarm' && (
          <>
            <input
              ref={webAudioInputRef}
              type="file"
              accept="audio/*"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setAlarmSongName(file.name);
                setAlarmSongUri(URL.createObjectURL(file));
              }}
            />

            {/* Set New Alarm */}
            <form
              onSubmit={addAlarm}
              className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm"
            >
              <span className="font-label text-[11px] text-on-surface-variant">NEW ALARM</span>
              <div className="flex items-center gap-gutter-xs">
                <input
                  type="time"
                  value={alarmTime}
                  onChange={(e) => setAlarmTime(e.target.value)}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 font-headline text-title-md text-on-surface focus:border-primary focus:ring-0"
                />
                <input
                  type="text"
                  value={alarmLabel}
                  onChange={(e) => setAlarmLabel(e.target.value)}
                  placeholder="Alarm label"
                  className="flex-1 rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-0"
                />
              </div>

              <div className="flex items-center justify-between gap-gutter-xs pt-1 border-t border-outline-variant/40">
                <button
                  type="button"
                  onClick={handlePickSong}
                  className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high border border-outline-variant px-3 py-1.5 font-label text-[12px] text-on-surface hover:border-primary transition-colors min-w-0 max-w-[68%]"
                >
                  <span className="material-symbols-outlined text-[16px] text-primary shrink-0">music_note</span>
                  <span className="truncate">{alarmSongName}</span>
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-primary text-on-primary px-4 py-1.5 font-label text-label-sm shrink-0"
                >
                  Set
                </button>
              </div>
            </form>

            {/* Saved Alarms List */}
            <section className="flex flex-col gap-gutter-xs">
              {alarms.map((alarm) => {
                const isPlaying = playingAlarmId === alarm.id;
                return (
                  <article
                    key={alarm.id}
                    className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs"
                  >
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <div className="flex flex-col min-w-0">
                        <span className="font-headline text-headline-md text-on-surface tabular-nums">
                          {formatTime12h(alarm.time)}
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant truncate">{alarm.label}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAlarms((prev) =>
                            prev.map((a) => (a.id === alarm.id ? { ...a, enabled: !a.enabled } : a))
                          );
                          if (nativeBridge.isAndroidApp()) {
                            if (alarm.enabled) {
                              nativeBridge.cancelAlarm(alarm.id);
                            } else {
                              const [hStr, mStr] = alarm.time.split(':');
                              nativeBridge.scheduleAlarm(alarm.id, Number(hStr), Number(mStr), alarm.label, alarm.songUri);
                            }
                          }
                        }}
                        className={`rounded-full px-3 py-1 font-label text-[11px] shrink-0 ${
                          alarm.enabled
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-container-high text-on-surface-variant'
                        }`}
                      >
                        {alarm.enabled ? 'ON' : 'OFF'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-gutter-xs pt-1 border-t border-outline-variant/40">
                      <span className="inline-flex items-center gap-1 font-label text-[11px] text-tertiary truncate">
                        <span className="material-symbols-outlined text-[14px]">music_note</span>
                        <span className="truncate">{alarm.songName}</span>
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleTogglePreview(alarm)}
                          className="rounded-full bg-surface-container-high border border-outline-variant px-2.5 py-0.5 font-label text-[11px] text-on-surface"
                        >
                          {isPlaying ? 'Stop' : 'Play'}
                        </button>
                        <button
                          type="button"
                          aria-label="Delete alarm"
                          onClick={() => {
                            if (isPlaying) handleTogglePreview(alarm);
                            if (nativeBridge.isAndroidApp()) nativeBridge.cancelAlarm(alarm.id);
                            setAlarms((prev) => prev.filter((a) => a.id !== alarm.id));
                          }}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-full text-on-surface-variant hover:text-error hover:bg-surface-container-high"
                        >
                          <span className="material-symbols-outlined text-[16px]">delete</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          </>
        )}

        {view === 'spending' && (
          <>
            {/* Monthly Summary */}
            <section className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-label text-[11px] text-on-surface-variant">DECEMBER SPENDING</span>
                <span
                  className={`font-label text-[11px] tabular-nums ${
                    remainingBudget >= 0 ? 'text-success' : 'text-error'
                  }`}
                >
                  {remainingBudget >= 0
                    ? `₹${remainingBudget.toLocaleString('en-IN')} left`
                    : `₹${Math.abs(remainingBudget).toLocaleString('en-IN')} over`}
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                  ₹{decTotal.toLocaleString('en-IN')}
                </span>
                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  / ₹{MONTHLY_BUDGET.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden mt-1">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    remainingBudget >= 0 ? 'bg-primary' : 'bg-error'
                  }`}
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
            </section>

            {/* 6-Month Bar Chart */}
            <section className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-[11px] text-on-surface-variant">6-MONTH TREND</span>
                <span className="inline-flex items-center rounded-full bg-primary-container text-on-primary-container px-2.5 py-0.5 font-label text-[11px] tabular-nums">
                  {selectedMonth} · ₹{selectedMonthAmt.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="grid grid-cols-6 gap-2 items-end h-32 pt-1">
                {allMonths.map((m) => {
                  const pct = Math.max(14, Math.round((m.amount / maxMonthAmt) * 100));
                  const active = m.month === selectedMonth;
                  const shortAmt = `${(m.amount / 1000).toFixed(1)}k`;
                  return (
                    <button
                      key={m.month}
                      type="button"
                      onClick={() => setSelectedMonth(m.month)}
                      className="flex flex-col items-center gap-1 h-full justify-end"
                    >
                      <span
                        className={`font-label text-[10px] tabular-nums ${
                          active ? 'text-primary font-semibold' : 'text-on-surface-variant'
                        }`}
                      >
                        {shortAmt}
                      </span>
                      <div className="w-5 flex-1 flex items-end bg-surface-container-highest/55 rounded-full overflow-hidden">
                        <div
                          className={`w-full rounded-full transition-all duration-300 ${
                            active ? 'bg-primary' : 'bg-tertiary/65 hover:bg-tertiary'
                          }`}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span
                        className={`font-label text-[11px] ${
                          active ? 'text-primary font-semibold' : 'text-on-surface-variant'
                        }`}
                      >
                        {m.month}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Category Breakdown */}
            <section className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <span className="font-label text-[11px] text-on-surface-variant">BY CATEGORY</span>
              <div className="flex flex-col gap-2">
                {categoryTotals.map((cat) => {
                  const share = decTotal ? Math.round((cat.total / decTotal) * 100) : 0;
                  return (
                    <div key={cat.category} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-body text-on-surface">{cat.category}</span>
                        <span className="font-label text-on-surface-variant tabular-nums">
                          ₹{cat.total.toLocaleString('en-IN')} · {share}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                        <div
                          className={`h-full rounded-full ${CATEGORY_COLORS[cat.category]}`}
                          style={{ width: `${share}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Quick Add Expense */}
            <form onSubmit={addExpense} className="flex items-center gap-gutter-xs">
              <input
                type="number"
                min="1"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder="₹ Amount"
                className="flex-1 rounded-lg bg-surface-container border border-outline-variant px-3 py-2 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-0"
              />
              <select
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value as ExpenseItem['category'])}
                className="rounded-lg bg-surface-container border border-outline-variant px-2 py-2 font-body text-[12px] text-on-surface focus:border-primary focus:ring-0"
              >
                {(['Food', 'Travel', 'Bills', 'Shopping', 'Other'] as const).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button type="submit" className="rounded-lg bg-primary text-on-primary px-3 py-2 font-label text-label-sm">
                Add
              </button>
            </form>
          </>
        )}

        {view === 'tasks' && (
          <>
            <section className="rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-sm flex items-center gap-gutter-sm">
              <div className="relative w-12 h-12 shrink-0 rounded-DEFAULT bg-background overflow-hidden">
                <MiniParticleAvatar />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-title text-body-sm font-semibold text-on-surface">Today’s list</span>
                  <span className="font-label text-[11px] text-primary">ACTIVE</span>
                </div>
                <p className="font-body text-[12px] text-on-surface-variant truncate">
                  Tracking receipts and your 2:00 PM slot.
                </p>
              </div>
            </section>

            <div className="flex items-center gap-gutter-xs overflow-x-auto no-scrollbar">
              {[
                { id: 'all', label: 'All' },
                { id: 'approval', label: 'To confirm' },
                { id: 'running', label: 'In progress' },
                { id: 'done', label: 'Done' },
              ].map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id as 'all' | TaskStatus)}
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

            <section className="flex flex-col gap-gutter-sm">
              {visibleTasks.map((task) => {
                const isEditing = editingTaskId === task.id;
                if (isEditing) {
                  return (
                    <article
                      key={task.id}
                      className="rounded-lg bg-surface-container border border-primary/60 p-gutter-md flex flex-col gap-gutter-xs"
                    >
                      <input
                        type="text"
                        value={editTaskTitle}
                        onChange={(e) => setEditTaskTitle(e.target.value)}
                        className="w-full rounded-md bg-surface-container-low border border-outline-variant px-2.5 py-1.5 font-title text-body-md text-on-surface focus:border-primary focus:ring-0"
                      />
                      <input
                        type="text"
                        value={editTaskDesc}
                        onChange={(e) => setEditTaskDesc(e.target.value)}
                        className="w-full rounded-md bg-surface-container-low border border-outline-variant px-2.5 py-1.5 font-body text-body-sm text-on-surface-variant focus:border-primary focus:ring-0"
                      />
                      <div className="flex items-center justify-end gap-gutter-xs pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingTaskId(null)}
                          className="rounded-full bg-surface-container-high text-on-surface-variant px-3 py-1 font-label text-[12px]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const t = editTaskTitle.trim();
                            if (!t) return;
                            setTasks((prev) =>
                              prev.map((item) =>
                                item.id === task.id
                                  ? { ...item, title: t, description: editTaskDesc.trim() }
                                  : item
                              )
                            );
                            setEditingTaskId(null);
                          }}
                          className="rounded-full bg-primary text-on-primary px-3 py-1 font-label text-[12px]"
                        >
                          Save
                        </button>
                      </div>
                    </article>
                  );
                }

                return (
                  <article
                    key={task.id}
                    className={`rounded-lg ${
                      task.status === 'done' ? 'bg-surface-container-low' : 'bg-surface-container'
                    } border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs`}
                  >
                    <header className="flex items-center justify-between gap-gutter-sm">
                      <h3 className="font-title text-body-md font-semibold text-on-surface">{task.title}</h3>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className={`font-label text-[11px] ${task.badgeColor}`}>{task.badge}</span>
                        <button
                          type="button"
                          aria-label={`Edit ${task.title}`}
                          onClick={() => {
                            setEditingTaskId(task.id);
                            setEditTaskTitle(task.title);
                            setEditTaskDesc(task.description);
                          }}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
                        >
                          <span className="material-symbols-outlined text-[16px]">edit</span>
                        </button>
                      </div>
                    </header>
                    <p className="font-body text-body-sm text-on-surface-variant text-pretty">{task.description}</p>
                    {typeof task.progress === 'number' && (
                      <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden mt-1">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${task.progress}%` }} />
                      </div>
                    )}
                    {task.status === 'approval' && (
                      <footer className="flex items-center gap-gutter-xs pt-gutter-xs">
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
                          className="rounded-full bg-primary text-on-primary px-4 py-1.5 font-label text-label-sm"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setTasks((prev) => prev.filter((t) => t.id !== task.id))}
                          className="rounded-full bg-surface-container-high text-on-surface px-4 py-1.5 font-label text-label-sm"
                        >
                          Dismiss
                        </button>
                      </footer>
                    )}
                  </article>
                );
              })}
            </section>
          </>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
