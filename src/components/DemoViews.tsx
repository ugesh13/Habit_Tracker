'use client';

import { subWeeks } from 'date-fns';
import { HeatmapCalendar } from '@/components/HeatmapCalendar';
import { InsightsCharts } from '@/components/InsightsCharts';
import { RhythmConstellation } from '@/components/RhythmConstellation';
import { frictionInsight, mostReliableTimeBlock } from '@/lib/logic/insights';
import { isHabitScheduledOn } from '@/lib/logic/recurrence';
import { computeHabitStreak } from '@/lib/logic/streaks';
import { demoCurrentStreak } from '@/lib/demo/store';
import { useDemoState } from '@/lib/demo/useDemoState';

// Client-side twins of the calendar / insights / constellation pages, fed from the demo store instead of Supabase.

const Loading = () => <p className="text-ink/50 dark:text-dark-text/50">Loading…</p>;

export function DemoCalendar() {
  const state = useDemoState();
  if (!state) return <Loading />;
  const since = subWeeks(new Date(), 20);
  const ratio: Record<string, number> = {};
  const cursor = new Date(since);
  const today = new Date();
  while (cursor <= today) {
    const dateStr = cursor.toISOString().slice(0, 10);
    let scheduled = 0;
    let satisfied = 0;
    for (const h of state.habits) {
      if (!isHabitScheduledOn(h, cursor)) continue;
      scheduled++;
      if (state.checkIns.some((c) => c.habit_id === h.id && c.entry_date === dateStr && (c.status === 'complete' || c.status === 'streak_saved'))) satisfied++;
    }
    ratio[dateStr] = scheduled === 0 ? 0 : satisfied / scheduled;
    cursor.setDate(cursor.getDate() + 1);
  }
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl">Calendar</h1>
      <p className="text-sm text-ink/60 dark:text-dark-text/60">Each square is one day, shaded by the share of scheduled habits you completed.</p>
      <div className="rounded-card border border-hairline p-4 dark:border-dark-hairline">
        <HeatmapCalendar data={ratio} weeks={20} />
      </div>
    </div>
  );
}

export function DemoInsights() {
  const state = useDemoState();
  if (!state) return <Loading />;
  const asOf = new Date();
  const perHabit = state.habits.map((h) => {
    const checkIns = state.checkIns.filter((c) => c.habit_id === h.id);
    return { habit: h, checkIns, streak: computeHabitStreak({ habit: h, checkIns, asOf }) };
  });
  const reliableTime = mostReliableTimeBlock(state.habits, state.checkIns);
  const frictionPattern = frictionInsight([]);
  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sage dark:text-sage-light">Evidence, not judgment</p>
        <h1 className="font-display mt-2 text-4xl">Insights</h1>
        <p className="mt-2 text-sm text-ink/60 dark:text-dark-text/60">A few patterns from the data you have chosen to keep.</p>
      </header>
      {(reliableTime || frictionPattern) && (
        <section className="grid gap-3 md:grid-cols-2">
          {[reliableTime, frictionPattern].filter(Boolean).map((insight) => insight && (
            <article key={insight.key} className="ritual-panel p-5">
              <h2 className="font-display text-xl">{insight.title}</h2>
              <p className="mt-2 text-sm text-ink/65 dark:text-dark-text/65">{insight.detail}</p>
              <p className="mt-3 text-xs text-sage dark:text-sage-light">Evidence: {insight.evidence}</p>
            </article>
          ))}
        </section>
      )}
      {perHabit.length === 0 ? (
        <p className="text-ink/60 dark:text-dark-text/60">No habits left. Use Reset demo to restore the sample data.</p>
      ) : (
        <div className="space-y-4">
          {perHabit.map(({ habit, streak }) => (
            <div key={habit.id} className="ritual-panel p-5">
              <div className="flex items-center justify-between">
                <p className="font-medium">{habit.title}</p>
                <span className="text-sm text-ink/50 dark:text-dark-text/50">{Math.round(streak.completionRate * 100)}% completion</span>
              </div>
              <div className="mt-2 flex gap-6 text-sm text-ink/60 dark:text-dark-text/60">
                <span>Current streak: {demoCurrentStreak(habit, state.checkIns, asOf)}</span>
                <span>Longest: {streak.longestStreak}</span>
                <span>Perfect days: {streak.perfectDays}</span>
              </div>
            </div>
          ))}
        </div>
      )}
      <InsightsCharts
        habits={perHabit.map((p) => ({ id: p.habit.id, title: p.habit.title, checkIns: p.checkIns, habitData: p.habit }))}
        energyData={state.energy}
      />
    </div>
  );
}

export function DemoConstellation() {
  const state = useDemoState();
  if (!state) return <Loading />;
  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sage dark:text-sage-light">A living map</p>
        <h1 className="font-display mt-2 text-4xl">Rhythm Constellation</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/60 dark:text-dark-text/60">Each habit is a small point of light. The more consistently you return, the more visible its place becomes. Nothing here is a score.</p>
      </header>
      <RhythmConstellation habits={state.habits} checkIns={state.checkIns} />
    </div>
  );
}
