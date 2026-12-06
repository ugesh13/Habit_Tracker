import { describe, expect, it } from 'vitest';
import { isHabitScheduledOn } from '../logic/recurrence';
import {
  DEMO_STORAGE_KEY,
  createDemoState,
  deleteDemoHabit,
  demoCurrentStreak,
  loadDemoState,
  resetDemoState,
  setDemoCheckIn,
  setDemoEnergy,
  type StorageLike,
} from './store';

const NOW = new Date(2026, 11, 7, 10, 0, 0); // Mon 7 Dec 2026, local time
const TODAY = '2026-12-07';

function memory(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

const streakOf = (s: ReturnType<typeof createDemoState>, id: string, asOf = NOW) =>
  demoCurrentStreak(s.habits.find((h) => h.id === id)!, s.checkIns, asOf);

describe('createDemoState', () => {
  const s = createDemoState(NOW);

  it('seeds habits covering every recurrence rule', () => {
    expect(new Set(s.habits.map((h) => h.recurrence_type))).toEqual(new Set(['daily', 'weekdays', 'custom_days', 'times_per_week']));
  });

  it('has weeks of history but nothing logged for today', () => {
    expect(s.checkIns.length).toBeGreaterThan(50);
    expect(s.checkIns.some((c) => c.entry_date === TODAY)).toBe(false);
  });

  it('only logs check-ins on days the habit is scheduled', () => {
    for (const c of s.checkIns) {
      const h = s.habits.find((x) => x.id === c.habit_id)!;
      expect(isHabitScheduledOn(h, new Date(`${c.entry_date}T12:00:00`))).toBe(true);
    }
  });

  it('is deterministic', () => {
    expect(createDemoState(NOW)).toEqual(s);
  });
});

describe('demo store', () => {
  it('seeds storage on first load and returns the same data afterwards', () => {
    const st = memory();
    const first = loadDemoState(st, NOW);
    expect(st.data.has(DEMO_STORAGE_KEY)).toBe(true);
    expect(loadDemoState(st, NOW)).toEqual(first);
  });

  it('recovers from corrupt storage', () => {
    const st = memory();
    st.setItem(DEMO_STORAGE_KEY, '{not json');
    expect(loadDemoState(st, NOW).habits.length).toBeGreaterThan(0);
    st.setItem(DEMO_STORAGE_KEY, JSON.stringify({ habits: 1 }));
    expect(loadDemoState(st, NOW).habits.length).toBeGreaterThan(0);
  });

  it('re-seeds when the stored data is from an earlier day', () => {
    const st = memory();
    loadDemoState(st, new Date(2026, 11, 6, 9, 0, 0));
    expect(loadDemoState(st, NOW).seededOn).toBe(TODAY);
  });

  it('checking in extends the streak and undoing restores it', () => {
    const st = memory();
    const before = streakOf(loadDemoState(st, NOW), 'demo-habit-1');
    expect(before).toBeGreaterThan(0);
    const done = setDemoCheckIn('demo-habit-1', TODAY, true, undefined, st, NOW);
    expect(streakOf(done, 'demo-habit-1')).toBe(before + 1);
    const undone = setDemoCheckIn('demo-habit-1', TODAY, false, undefined, st, NOW);
    expect(streakOf(undone, 'demo-habit-1')).toBe(before);
  });

  it('computes each habit\'s streak only from its own check-ins', () => {
    const s = createDemoState(NOW);
    // Seed: Morning stretch was done the 3 days before today, then missed on day 4.
    expect(streakOf(s, 'demo-habit-1')).toBe(3);
    expect(streakOf(s, 'demo-habit-1')).toBeLessThan(10);
  });

  it('persists check-ins across reloads and does not duplicate them', () => {
    const st = memory();
    setDemoCheckIn('demo-habit-2', TODAY, true, 20, st, NOW);
    setDemoCheckIn('demo-habit-2', TODAY, true, 20, st, NOW);
    const reloaded = loadDemoState(st, NOW);
    const today = reloaded.checkIns.filter((c) => c.habit_id === 'demo-habit-2' && c.entry_date === TODAY);
    expect(today).toHaveLength(1);
    expect(today[0].value).toBe(20);
  });

  it('stores energy, deletes habits with their check-ins, and resets everything', () => {
    const st = memory();
    setDemoEnergy(TODAY, 'high', st, NOW);
    expect(loadDemoState(st, NOW).energy).toEqual([{ entry_date: TODAY, level: 'high' }]);
    const afterDelete = deleteDemoHabit('demo-habit-3', st, NOW);
    expect(afterDelete.habits.find((h) => h.id === 'demo-habit-3')).toBeUndefined();
    expect(afterDelete.checkIns.some((c) => c.habit_id === 'demo-habit-3')).toBe(false);
    const reset = resetDemoState(st, NOW);
    expect(reset).toEqual(createDemoState(NOW));
    expect(loadDemoState(st, NOW)).toEqual(reset);
  });

  it('ignores check-ins for unknown habits', () => {
    const st = memory();
    const before = loadDemoState(st, NOW);
    expect(setDemoCheckIn('nope', TODAY, true, undefined, st, NOW)).toEqual(before);
  });
});
