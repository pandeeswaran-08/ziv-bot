import { useEffect, useRef, useState } from 'react';
import { BottomNav } from '../components/BottomNav';
import { nativeBridge } from '../services/nativeBridge';

type ViewTab = 'tasks' | 'routine' | 'alarm' | 'spending';
type TaskStatus = 'open' | 'done';

interface TaskItem {
  id: string;
  title: string;
  status: TaskStatus;
  description: string;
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
  date: string;
}

interface ScreenTimeApp {
  name: string;
  minutes: number;
}

interface ScreenTimeState {
  permissionGranted: boolean;
  totalMinutes: number;
  apps: ScreenTimeApp[];
}

interface AlarmItem {
  id: number;
  time: string;
  label: string;
  songName: string;
  songUri: string;
  enabled: boolean;
}

const CATEGORIES = ['Food', 'Travel', 'Bills', 'Shopping', 'Other'] as const;
const CATEGORY_COLORS: Record<ExpenseItem['category'], string> = {
  Food: 'bg-primary',
  Travel: 'bg-tertiary',
  Bills: 'bg-success',
  Shopping: 'bg-secondary',
  Other: 'bg-outline',
};

function formatDuration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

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

export function TasksScreen() {
  const [view, setView] = useState<ViewTab>('routine');
  const [tasks, setTasks] = useState<TaskItem[]>(() => loadSaved('ziv-tasks-v2', []));
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTaskTitle, setEditTaskTitle] = useState('');
  const [editTaskDesc, setEditTaskDesc] = useState('');

  const [routines, setRoutines] = useState<RoutineItem[]>(() => loadSaved('ziv-routines-v2', []));
  const [newRoutine, setNewRoutine] = useState('');
  const [newRoutineTime, setNewRoutineTime] = useState('7:00 AM');
  const [editingRoutineId, setEditingRoutineId] = useState<string | null>(null);
  const [editRoutineTitle, setEditRoutineTitle] = useState('');
  const [editRoutineTime, setEditRoutineTime] = useState('');

  const [expenses, setExpenses] = useState<ExpenseItem[]>(() => loadSaved('ziv-expenses-v2', []));
  const [budget, setBudget] = useState<number>(() => loadSaved('ziv-budget-v2', 10000));
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState(String(budget));
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseItem['category']>('Food');

  const [alarms, setAlarms] = useState<AlarmItem[]>(() => loadSaved('ziv-alarms-v2', []));
  const [alarmTime, setAlarmTime] = useState('07:00');
  const [alarmLabel, setAlarmLabel] = useState('');
  const [alarmSongName, setAlarmSongName] = useState('Default alarm tone');
  const [alarmSongUri, setAlarmSongUri] = useState('');
  const [playingAlarmId, setPlayingAlarmId] = useState<number | null>(null);
  const webAudioInputRef = useRef<HTMLInputElement | null>(null);
  const webAudioPlayerRef = useRef<HTMLAudioElement | null>(null);

  const [screenTime, setScreenTime] = useState<ScreenTimeState>({
    permissionGranted: false,
    totalMinutes: 0,
    apps: [],
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('ziv-tasks-v2', JSON.stringify(tasks));
      window.localStorage.setItem('ziv-routines-v2', JSON.stringify(routines));
      window.localStorage.setItem('ziv-expenses-v2', JSON.stringify(expenses));
      window.localStorage.setItem('ziv-budget-v2', JSON.stringify(budget));
      window.localStorage.setItem('ziv-alarms-v2', JSON.stringify(alarms));
    } catch {
      // ignore storage errors
    }
  }, [tasks, routines, expenses, budget, alarms]);

  useEffect(() => {
    const unsubscribe = nativeBridge.subscribe((event) => {
      if (event.type === 'screen_time' && event.payload) {
        const p = event.payload;
        setScreenTime({
          permissionGranted: Boolean(p.permissionGranted),
          totalMinutes: typeof p.totalMinutes === 'number' ? p.totalMinutes : 0,
          apps: Array.isArray(p.apps) ? (p.apps as ScreenTimeApp[]) : [],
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

  // Stop any alarm preview when leaving the screen
  useEffect(() => {
    return () => {
      if (nativeBridge.isAndroidApp()) nativeBridge.stopAlarmSong();
      webAudioPlayerRef.current?.pause();
    };
  }, []);

  const routineDoneCount = routines.filter((r) => r.done).length;
  const routinePct = routines.length ? Math.round((routineDoneCount / routines.length) * 100) : 0;

  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const remainingBudget = budget - totalSpent;
  const budgetPct = budget > 0 ? Math.min(100, Math.round((totalSpent / budget) * 100)) : 0;

  const categoryTotals = CATEGORIES.map((cat) => ({
    category: cat,
    total: expenses.filter((e) => e.category === cat).reduce((s, e) => s + e.amount, 0),
  }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);

  const openTaskCount = tasks.filter((t) => t.status === 'open').length;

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

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    setTasks((prev) => [
      { id: `t-${Date.now()}`, title, description: newTaskDesc.trim(), status: 'open' },
      ...prev,
    ]);
    setNewTaskTitle('');
    setNewTaskDesc('');
  };

  const addExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!amt || amt <= 0) return;
    setExpenses((prev) => [
      { id: `e-${Date.now()}`, category: expCategory, amount: Math.round(amt), date: new Date().toLocaleDateString('en-IN') },
      ...prev,
    ]);
    setExpAmount('');
  };

  const handlePickSong = () => {
    if (nativeBridge.isAndroidApp()) nativeBridge.pickAudio();
    else webAudioInputRef.current?.click();
  };

  const handleTogglePreview = (alarm: AlarmItem) => {
    if (playingAlarmId === alarm.id) {
      if (nativeBridge.isAndroidApp()) nativeBridge.stopAlarmSong();
      webAudioPlayerRef.current?.pause();
      webAudioPlayerRef.current = null;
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
    const label = alarmLabel.trim() || 'Alarm';
    setAlarms((prev) => [
      { id, time: alarmTime, label, songName: alarmSongName, songUri: alarmSongUri, enabled: true },
      ...prev,
    ]);
    if (nativeBridge.isAndroidApp()) {
      nativeBridge.scheduleAlarm(id, Number(hStr), Number(mStr), label, alarmSongUri);
    }
    setAlarmLabel('');
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col justify-between relative overflow-x-hidden">
      <header className="sticky top-0 z-20 flex flex-col gap-gutter-xs px-page-margin pt-gutter-sm pb-gutter-xs bg-background/90 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-gutter-sm">
            <span className="font-headline text-headline-md text-on-surface">Daily</span>
            {view === 'alarm' && alarms.filter((a) => a.enabled).length > 0 && (
              <span className="rounded-full bg-surface-container border border-outline-variant px-2.5 py-0.5 font-label text-label-sm text-primary tabular-nums">
                {alarms.filter((a) => a.enabled).length} ON
              </span>
            )}
            {view === 'tasks' && openTaskCount > 0 && (
              <span className="rounded-full bg-surface-container border border-outline-variant px-2.5 py-0.5 font-label text-label-sm text-primary tabular-nums">
                {openTaskCount} OPEN
              </span>
            )}
          </div>
        </div>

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
            {/* Progress Ring Card */}
            <section className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex items-center justify-between gap-gutter-md shadow-sm">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-[11px] tracking-wider text-on-surface-variant">TODAY’S ROUTINE</span>
                <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                  {routineDoneCount} / {routines.length} done
                </span>
                <span className="font-body text-[12px] text-on-surface-variant">
                  {routines.length === 0
                    ? 'Add your daily habits below'
                    : routines.length - routineDoneCount === 0
                    ? 'All complete for today'
                    : `${routines.length - routineDoneCount} left`}
                </span>
              </div>
              <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
                  <circle cx="28" cy="28" r="23" fill="none" className="stroke-surface-container-highest" strokeWidth="4.5" />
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

            {/* Screen Time (Real Android Data Only) */}
            <section className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-2 shadow-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-baseline gap-2">
                  <span className="font-headline text-headline-md text-on-surface tabular-nums">
                    {screenTime.permissionGranted ? formatDuration(screenTime.totalMinutes) : '—'}
                  </span>
                  <span className="font-label text-[11px] tracking-wider text-on-surface-variant">SCREEN TIME</span>
                </div>
                {nativeBridge.isAndroidApp() ? (
                  !screenTime.permissionGranted ? (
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
                  )
                ) : (
                  <span className="font-label text-[10px] text-on-surface-variant">ANDROID APP</span>
                )}
              </div>

              {screenTime.permissionGranted && screenTime.apps.length > 0 ? (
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
                          <span className="font-label text-[11px] text-on-surface-variant tabular-nums ml-1">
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
              ) : (
                <p className="font-body text-[12px] text-on-surface-variant">
                  {nativeBridge.isAndroidApp()
                    ? 'Allow usage access to monitor your daily screen-on time.'
                    : 'Install the Android app to see real screen-on time.'}
                </p>
              )}
            </section>

            {/* Add Routine */}
            <form
              onSubmit={addRoutine}
              className="rounded-xl bg-surface-container border border-outline-variant p-1.5 flex items-center gap-1.5 focus-within:border-primary transition-colors shadow-sm"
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
              <button type="submit" className="shrink-0 rounded-lg bg-primary text-on-primary px-3.5 py-1.5 font-label text-label-sm">
                Add
              </button>
            </form>

            {/* Routine List */}
            <section className="flex flex-col gap-gutter-xs">
              {routines.length === 0 ? (
                <div className="rounded-xl bg-surface-container border border-dashed border-outline-variant p-6 text-center">
                  <p className="font-body text-body-sm text-on-surface-variant">No routines yet. Add one above.</p>
                </div>
              ) : (
                routines.map((item) => {
                  const isEditing = editingRoutineId === item.id;
                  if (isEditing) {
                    return (
                      <div key={item.id} className="rounded-lg bg-surface-container border border-primary/60 p-gutter-sm flex flex-col gap-gutter-xs">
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
                            className="font-label text-[12px] text-error"
                          >
                            Delete
                          </button>
                          <div className="flex items-center gap-1">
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
                                    r.id === item.id ? { ...r, title: t, time: editRoutineTime.trim() || r.time } : r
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
                      className="rounded-lg bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm shadow-sm"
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
                          <span className={`font-body text-body-sm truncate ${item.done ? 'line-through text-on-surface-variant' : 'text-on-surface'}`}>
                            {item.title}
                          </span>
                          <span className="font-label text-[11px] text-on-surface-variant tabular-nums">{item.time}</span>
                        </div>
                      </button>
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
                  );
                })
              )}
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
            <form onSubmit={addAlarm} className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm shadow-sm">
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
                  className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high border border-outline-variant px-3 py-1.5 font-label text-[12px] text-on-surface min-w-0 max-w-[68%]"
                >
                  <span className="material-symbols-outlined text-[16px] text-primary shrink-0">music_note</span>
                  <span className="truncate">{alarmSongName}</span>
                </button>
                <button type="submit" className="rounded-full bg-primary text-on-primary px-4 py-1.5 font-label text-label-sm shrink-0">
                  Set
                </button>
              </div>
            </form>

            <section className="flex flex-col gap-gutter-xs">
              {alarms.length === 0 ? (
                <div className="rounded-xl bg-surface-container border border-dashed border-outline-variant p-6 text-center">
                  <p className="font-body text-body-sm text-on-surface-variant">No alarms set yet.</p>
                </div>
              ) : (
                alarms.map((alarm) => {
                  const isPlaying = playingAlarmId === alarm.id;
                  return (
                    <article key={alarm.id} className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs shadow-sm">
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
                              if (alarm.enabled) nativeBridge.cancelAlarm(alarm.id);
                              else {
                                const [hStr, mStr] = alarm.time.split(':');
                                nativeBridge.scheduleAlarm(alarm.id, Number(hStr), Number(mStr), alarm.label, alarm.songUri);
                              }
                            }
                          }}
                          className={`rounded-full px-3 py-1 font-label text-[11px] shrink-0 ${
                            alarm.enabled ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface-variant'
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
                            className="inline-flex items-center justify-center w-7 h-7 rounded-full text-on-surface-variant hover:text-error"
                          >
                            <span className="material-symbols-outlined text-[16px]">delete</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </section>
          </>
        )}

        {view === 'spending' && (
          <>
            <section className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs shadow-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-[11px] text-on-surface-variant">MONTHLY SPENDING</span>
                <button
                  type="button"
                  onClick={() => {
                    setBudgetInput(String(budget));
                    setEditingBudget((b) => !b);
                  }}
                  className="font-label text-[11px] text-primary"
                >
                  {editingBudget ? 'Cancel' : 'Edit budget'}
                </button>
              </div>
              {editingBudget && (
                <div className="flex items-center gap-1 py-1">
                  <input
                    type="number"
                    min="1"
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    className="flex-1 rounded-lg bg-surface-container-low border border-outline-variant px-2.5 py-1.5 font-body text-body-sm text-on-surface focus:border-primary focus:ring-0"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const n = Number(budgetInput);
                      if (n > 0) setBudget(Math.round(n));
                      setEditingBudget(false);
                    }}
                    className="rounded-lg bg-primary text-on-primary px-3 py-1.5 font-label text-[12px]"
                  >
                    Save
                  </button>
                </div>
              )}
              <div className="flex items-baseline gap-2">
                <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                  ₹{totalSpent.toLocaleString('en-IN')}
                </span>
                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  / ₹{budget.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden mt-1">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${remainingBudget >= 0 ? 'bg-primary' : 'bg-error'}`}
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
              <span className={`font-label text-[11px] tabular-nums ${remainingBudget >= 0 ? 'text-success' : 'text-error'}`}>
                {remainingBudget >= 0
                  ? `₹${remainingBudget.toLocaleString('en-IN')} remaining`
                  : `₹${Math.abs(remainingBudget).toLocaleString('en-IN')} over budget`}
              </span>
            </section>

            <form onSubmit={addExpense} className="rounded-xl bg-surface-container border border-outline-variant p-1.5 flex items-center gap-1.5 shadow-sm">
              <input
                type="number"
                min="1"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder="₹ Amount"
                className="flex-1 min-w-0 bg-transparent border-0 px-2.5 py-1.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:ring-0"
              />
              <select
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value as ExpenseItem['category'])}
                className="rounded-lg bg-surface-container-low border border-outline-variant px-2 py-1.5 font-label text-[11px] text-on-surface focus:border-primary focus:ring-0"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button type="submit" className="shrink-0 rounded-lg bg-primary text-on-primary px-3.5 py-1.5 font-label text-label-sm">
                Add
              </button>
            </form>

            {categoryTotals.length > 0 ? (
              <section className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-2 shadow-sm">
                <span className="font-label text-[11px] text-on-surface-variant">BY CATEGORY</span>
                {categoryTotals.map((cat) => {
                  const share = totalSpent ? Math.round((cat.total / totalSpent) * 100) : 0;
                  return (
                    <div key={cat.category} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-body text-on-surface">{cat.category}</span>
                        <span className="font-label text-on-surface-variant tabular-nums">
                          ₹{cat.total.toLocaleString('en-IN')} · {share}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                        <div className={`h-full rounded-full ${CATEGORY_COLORS[cat.category]}`} style={{ width: `${share}%` }} />
                      </div>
                    </div>
                  );
                })}
              </section>
            ) : (
              <div className="rounded-xl bg-surface-container border border-dashed border-outline-variant p-6 text-center">
                <p className="font-body text-body-sm text-on-surface-variant">No expenses recorded yet.</p>
              </div>
            )}

            {expenses.length > 0 && (
              <section className="flex flex-col gap-1">
                {expenses.map((exp) => (
                  <div key={exp.id} className="rounded-lg bg-surface-container border border-outline-variant px-3 py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${CATEGORY_COLORS[exp.category]}`} />
                      <span className="font-body text-body-sm text-on-surface">{exp.category}</span>
                      <span className="font-label text-[11px] text-on-surface-variant">{exp.date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-label text-body-sm text-on-surface tabular-nums">₹{exp.amount.toLocaleString('en-IN')}</span>
                      <button
                        type="button"
                        aria-label="Delete expense"
                        onClick={() => setExpenses((prev) => prev.filter((x) => x.id !== exp.id))}
                        className="text-on-surface-variant hover:text-error"
                      >
                        <span className="material-symbols-outlined text-[15px]">close</span>
                      </button>
                    </div>
                  </div>
                ))}
              </section>
            )}
          </>
        )}

        {view === 'tasks' && (
          <>
            <form onSubmit={addTask} className="rounded-xl bg-surface-container border border-outline-variant p-gutter-sm flex flex-col gap-1.5 shadow-sm">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add a task..."
                className="w-full bg-transparent border-0 p-1 font-title text-body-md text-on-surface placeholder:text-on-surface-variant focus:ring-0"
              />
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                  placeholder="Optional details..."
                  className="flex-1 bg-transparent border-0 p-1 font-body text-body-sm text-on-surface-variant placeholder:text-on-surface-variant/70 focus:ring-0"
                />
                <button type="submit" className="rounded-full bg-primary text-on-primary px-4 py-1 font-label text-label-sm">
                  Add
                </button>
              </div>
            </form>

            <section className="flex flex-col gap-gutter-xs">
              {tasks.length === 0 ? (
                <div className="rounded-xl bg-surface-container border border-dashed border-outline-variant p-6 text-center">
                  <p className="font-body text-body-sm text-on-surface-variant">No tasks yet. Add one above.</p>
                </div>
              ) : (
                tasks.map((task) => {
                  const isEditing = editingTaskId === task.id;
                  if (isEditing) {
                    return (
                      <article key={task.id} className="rounded-lg bg-surface-container border border-primary/60 p-gutter-md flex flex-col gap-gutter-xs">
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
                        <div className="flex items-center justify-between pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setTasks((prev) => prev.filter((x) => x.id !== task.id));
                              setEditingTaskId(null);
                            }}
                            className="font-label text-[12px] text-error"
                          >
                            Delete
                          </button>
                          <div className="flex items-center gap-1">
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
                                    item.id === task.id ? { ...item, title: t, description: editTaskDesc.trim() } : item
                                  )
                                );
                                setEditingTaskId(null);
                              }}
                              className="rounded-full bg-primary text-on-primary px-3 py-1 font-label text-[12px]"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  }

                  return (
                    <article
                      key={task.id}
                      className="rounded-lg bg-surface-container border border-outline-variant p-gutter-md flex items-start justify-between gap-2 shadow-sm"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setTasks((prev) =>
                            prev.map((t) =>
                              t.id === task.id ? { ...t, status: t.status === 'done' ? 'open' : 'done' } : t
                            )
                          )
                        }
                        className="flex-1 flex items-start gap-2.5 text-left min-w-0"
                      >
                        <span
                          className={`mt-0.5 inline-flex items-center justify-center w-5 h-5 rounded-full border shrink-0 ${
                            task.status === 'done'
                              ? 'bg-primary border-primary text-on-primary'
                              : 'border-outline text-transparent'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[14px]">check</span>
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className={`font-title text-body-md font-semibold ${task.status === 'done' ? 'line-through text-on-surface-variant' : 'text-on-surface'}`}>
                            {task.title}
                          </span>
                          {task.description && (
                            <span className="font-body text-body-sm text-on-surface-variant">{task.description}</span>
                          )}
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label={`Edit ${task.title}`}
                        onClick={() => {
                          setEditingTaskId(task.id);
                          setEditTaskTitle(task.title);
                          setEditTaskDesc(task.description);
                        }}
                        className="inline-flex items-center justify-center w-7 h-7 rounded-full text-on-surface-variant hover:text-on-surface"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit</span>
                      </button>
                    </article>
                  );
                })
              )}
            </section>
          </>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
