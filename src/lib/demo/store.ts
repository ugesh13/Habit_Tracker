// Client-side data layer for the no-login demo (/demo). Nothing here touches Supabase or the network:
// everything lives in the browser's localStorage (falling back to memory if storage is unavailable).
import { format, subDays } from 'date-fns';
import { computeHabitStreak } from '../logic/streaks';
import type { CheckIn, EnergyLevel, Habit } from '@/lib/types/database';

export const DEMO_STORAGE_KEY = 'rhythm:demo:v1';
export const DEMO_CHANGE_EVENT = 'rhythm:demo-change';
const DEMO_USER = 'demo-user';
const HISTORY_DAYS = 35;

export interface DemoState {
  seededOn: string; // yyyy-MM-dd the history was generated for
  habits: Habit[];
  checkIns: CheckIn[];
  energy: { entry_date: string; level: EnergyLevel }[];
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const fmt = (d: Date) => format(d, 'yyyy-MM-dd');

function habit(
  n: number,
  now: Date,
  p: Pick<Habit, 'title' | 'icon' | 'color' | 'recurrence_type' | 'time_block'> & Partial<Habit>
): Habit {
  const ts = now.toISOString();
  return {
    id: `demo-habit-${n}`,
    user_id: DEMO_USER,
    description: null,
    kind: 'build',
    goal_type: 'yes_no',
    goal_target: null,
    goal_unit: null,
    recurrence_days: null,
    times_per_week: null,
    start_date: fmt(subDays(now, HISTORY_DAYS)),
    end_date: null,
    notes: null,
    is_archived: false,
    is_paused: false,
    streak_saver_credits: 1,
    sort_order: n,
    created_at: ts,
    updated_at: ts,
    ...p,
  };
}

export function demoHabits(now: Date): Habit[] {
  return [
    habit(1, now, { title: 'Morning stretch', icon: 'sun', color: '#5d8065', recurrence_type: 'daily', time_block: 'morning' }),
    habit(2, now, { title: 'Read 20 pages', icon: 'book', color: '#8a6f4e', recurrence_type: 'daily', time_block: 'evening', goal_type: 'count', goal_target: 20, goal_unit: 'pages' }),
    habit(3, now, { title: 'Deep work block', icon: 'focus', color: '#4a6fa5', recurrence_type: 'weekdays', time_block: 'morning', goal_type: 'duration', goal_target: 90, goal_unit: 'min' }),
    habit(4, now, { title: 'Gym session', icon: 'dumbbell', color: '#b5654a', recurrence_type: 'custom_days', recurrence_days: [1, 3, 5], time_block: 'afternoon' }),
    habit(5, now, { title: 'Drink 2L water', icon: 'water', color: '#3f8fa8', recurrence_type: 'daily', time_block: 'anytime', goal_type: 'numeric', goal_target: 2, goal_unit: 'L' }),
    habit(6, now, { title: 'Call a friend', icon: 'phone', color: '#9a6aa8', recurrence_type: 'times_per_week', times_per_week: 2, time_block: 'evening' }),
  ];
}

// Deterministic "did I do it that day" so the seed looks human but never changes between loads.
// Misses are rare and (for the daily habits) never land on yesterday, so streaks are alive and today's tap extends them.
function wasDone(habitIdx: number, daysAgo: number): boolean {
  if (daysAgo === 0) return false;
  if (daysAgo <= 3 + habitIdx) return true;
  return ((daysAgo * 7 + habitIdx * 13) % 10) < 7;
}

export function createDemoState(now: Date = new Date()): DemoState {
  const habits = demoHabits(now);
  const checkIns: CheckIn[] = [];
  habits.forEach((h, idx) => {
    for (let ago = HISTORY_DAYS; ago >= 1; ago--) {
      const day = subDays(now, ago);
      const dow = day.getDay();
      const scheduled =
        h.recurrence_type === 'weekdays' ? dow >= 1 && dow <= 5
        : h.recurrence_type === 'custom_days' ? (h.recurrence_days ?? []).includes(dow)
        : true;
      if (!scheduled || !wasDone(idx, ago)) continue;
      // times_per_week habit: only some days carry a log.
      if (h.recurrence_type === 'times_per_week' && ago % 3 !== 0) continue;
      checkIns.push(makeCheckIn(h, fmt(day), now));
    }
  });
  return { seededOn: fmt(now), habits, checkIns, energy: [{ entry_date: fmt(now), level: 'steady' }] };
}

function makeCheckIn(h: Habit, entryDate: string, now: Date): CheckIn {
  return {
    id: `demo-ci-${h.id}-${entryDate}`,
    user_id: DEMO_USER,
    habit_id: h.id,
    entry_date: entryDate,
    status: 'complete',
    value: h.goal_type === 'yes_no' ? null : h.goal_target,
    note: null,
    created_at: now.toISOString(),
  };
}

const memoryFallback: Record<string, string> = {};
const memoryStorage: StorageLike = {
  getItem: (k) => memoryFallback[k] ?? null,
  setItem: (k, v) => { memoryFallback[k] = v; },
  removeItem: (k) => { delete memoryFallback[k]; },
};

function defaultStorage(): StorageLike {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem('__rhythm_probe', '1');
      window.localStorage.removeItem('__rhythm_probe');
      return window.localStorage;
    }
  } catch {
    // Private mode / blocked storage: keep the demo working in memory for this tab.
  }
  return memoryStorage;
}

function notify() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(DEMO_CHANGE_EVENT));
}

function save(state: DemoState, storage: StorageLike) {
  storage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
}

function isValid(s: unknown): s is DemoState {
  const o = s as DemoState;
  return !!o && Array.isArray(o.habits) && Array.isArray(o.checkIns) && Array.isArray(o.energy) && typeof o.seededOn === 'string';
}

/** Reads the demo state, seeding it on first visit, after corrupt data, or when the seeded day is stale. */
export function loadDemoState(storage: StorageLike = defaultStorage(), now: Date = new Date()): DemoState {
  try {
    const raw = storage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValid(parsed) && parsed.seededOn === fmt(now)) return parsed;
    }
  } catch {
    // fall through to a fresh seed
  }
  const fresh = createDemoState(now);
  save(fresh, storage);
  return fresh;
}

export function resetDemoState(storage: StorageLike = defaultStorage(), now: Date = new Date()): DemoState {
  const fresh = createDemoState(now);
  save(fresh, storage);
  notify();
  return fresh;
}

/** Marks a habit done (or undoes it) on a date. Returns the updated state. */
export function setDemoCheckIn(
  habitId: string,
  entryDate: string,
  complete: boolean,
  value?: number,
  storage: StorageLike = defaultStorage(),
  now: Date = new Date()
): DemoState {
  const state = loadDemoState(storage, now);
  const h = state.habits.find((x) => x.id === habitId);
  if (!h) return state;
  const rest = state.checkIns.filter((c) => !(c.habit_id === habitId && c.entry_date === entryDate));
  const checkIns = complete ? [...rest, { ...makeCheckIn(h, entryDate, now), value: value ?? makeCheckIn(h, entryDate, now).value }] : rest;
  const next = { ...state, checkIns };
  save(next, storage);
  notify();
  return next;
}

export function setDemoEnergy(
  entryDate: string,
  level: EnergyLevel,
  storage: StorageLike = defaultStorage(),
  now: Date = new Date()
): DemoState {
  const state = loadDemoState(storage, now);
  const next = { ...state, energy: [...state.energy.filter((e) => e.entry_date !== entryDate), { entry_date: entryDate, level }] };
  save(next, storage);
  notify();
  return next;
}

export function deleteDemoHabit(habitId: string, storage: StorageLike = defaultStorage(), now: Date = new Date()): DemoState {
  const state = loadDemoState(storage, now);
  const next = {
    ...state,
    habits: state.habits.filter((h) => h.id !== habitId),
    checkIns: state.checkIns.filter((c) => c.habit_id !== habitId),
  };
  save(next, storage);
  notify();
  return next;
}


/**
 * Current streak for the demo UI. A habit not yet logged today keeps its streak alive until the day ends,
 * so we count back from yesterday in that case (computeHabitStreak alone would show 0 every morning).
 */
export function demoCurrentStreak(habit: Habit, allCheckIns: CheckIn[], asOf: Date): number {
  const checkIns = allCheckIns.filter((c) => c.habit_id === habit.id);
  const today = computeHabitStreak({ habit, checkIns, asOf }).currentStreak;
  if (today > 0) return today;
  const doneToday = checkIns.some((c) => c.habit_id === habit.id && c.entry_date === fmt(asOf) && (c.status === 'complete' || c.status === 'streak_saved'));
  return doneToday ? 0 : computeHabitStreak({ habit, checkIns, asOf: subDays(asOf, 1) }).currentStreak;
}
