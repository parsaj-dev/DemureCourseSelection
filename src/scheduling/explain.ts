import { formatTime12h } from '../domain/time';
import { formatDuration, plural, shortDay } from '../lib/format';
import type { ScheduleFilters, ScheduleLimit, SectionLimit } from './filters';
import { SCORE_WEIGHTS, scheduleFacts, type Criterion, type ScoreBreakdown } from './scoring';
import type { GenerateResult, ScheduleEntry, UnplaceableCourse } from './types';

// Turns the engine's numbers into sentences. Kept out of the components so the wording is
// unit tested and the views stay thin.

export interface ScoreRow {
  criterion: Criterion;
  label: string;
  detail: string;
  // The criterion's own grade, 0 to 1.
  value: number;
  // Share of the final score this criterion carries, 0 to 100.
  weight: number;
}

const TIME_LABEL = { morning: 'Mornings', afternoon: 'Afternoons', evening: 'Evenings' } as const;
const TIME_PHRASE = {
  morning: 'before noon',
  afternoon: 'between noon and 5 PM',
  evening: 'at 5 PM or later',
} as const;

// One row per criterion that counted toward this schedule's score, heaviest first.
export function explainScore(
  entries: ScheduleEntry[],
  breakdown: ScoreBreakdown,
  filters: ScheduleFilters,
): ScoreRow[] {
  const facts = scheduleFacts(entries);
  const active = (Object.keys(SCORE_WEIGHTS) as Criterion[]).filter(
    (key) => breakdown[key] !== null && breakdown[key] !== undefined,
  );
  const totalWeight = active.reduce((sum, key) => sum + SCORE_WEIGHTS[key], 0);

  const text: Record<Criterion, () => { label: string; detail: string }> = {
    days: () => ({
      label: 'Days with classes',
      detail: `${facts.daysWithClasses} of 7 (${facts.days.map(shortDay).join(', ')})`,
    }),
    spacing: () =>
      filters.spacing === 'breaks'
        ? {
            label: 'Breaks between classes',
            detail:
              facts.transitions === 0
                ? 'No two classes on the same day'
                : `${facts.breaks} of ${plural(facts.transitions, 'changeover')} with a 30 to 120 minute break`,
          }
        : {
            label: 'Waiting between classes',
            detail:
              facts.idleMinutes === 0
                ? 'None: classes run back to back'
                : `${formatDuration(facts.idleMinutes)} a week, longest ${formatDuration(facts.longestGapMinutes)}`,
          },
    timeOfDay: () => {
      const preference = filters.timeOfDay === 'any' ? 'morning' : filters.timeOfDay;
      const matching = Math.round((breakdown.timeOfDay ?? 0) * facts.meetings);
      return {
        label: TIME_LABEL[preference],
        detail: `${matching} of ${plural(facts.meetings, 'meeting')} start ${TIME_PHRASE[preference]}`,
      };
    },
    delivery: () => {
      const online = filters.delivery === 'online';
      const matching = online ? facts.onlineMeetings : facts.meetings - facts.onlineMeetings;
      return {
        label: online ? 'Online' : 'In person',
        detail: `${matching} of ${plural(facts.meetings, 'meeting')} ${online ? 'online' : 'in person'}`,
      };
    },
  };

  return active
    .map((criterion) => ({
      criterion,
      ...text[criterion](),
      value: breakdown[criterion] as number,
      weight: Math.round((SCORE_WEIGHTS[criterion] / totalWeight) * 100),
    }))
    .sort((a, b) => b.weight - a.weight);
}

function sectionLimitPhrase(limit: SectionLimit, count: number, filters: ScheduleFilters): string {
  const verb = (one: string, many: string) => (count === 1 ? one : many);
  switch (limit) {
    case 'earliestStart':
      return `${verb('starts', 'start')} before ${formatTime12h(filters.earliestStart ?? '00:00')}`;
    case 'latestEnd':
      return `${verb('ends', 'end')} after ${formatTime12h(filters.latestEnd ?? '23:59')}`;
    case 'requiredFreeDays':
      return `${verb('meets', 'meet')} on a day you keep free`;
    case 'avoidInstructors':
      return `${verb('is', 'are')} taught by someone you avoid`;
  }
}

// Why a requested course cannot appear in any schedule.
export function explainUnplaceable(item: UnplaceableCourse, filters: ScheduleFilters): string {
  const limits = Object.entries(item.removedBy) as Array<[SectionLimit, number]>;
  if (limits.length === 0) return 'has no sections in the course data.';

  if (item.pinned) {
    return `is pinned to a section that ${sectionLimitPhrase(limits[0][0], 1, filters)}. Unpin it or relax that limit.`;
  }
  if (limits.length === 1) {
    const [limit, count] = limits[0];
    const subject = count === 1 ? 'its only section' : `all ${count} of its sections`;
    return `cannot fit: ${subject} ${sectionLimitPhrase(limit, count, filters)}.`;
  }
  const parts = limits.map(
    ([limit, count]) => `${count} ${sectionLimitPhrase(limit, count, filters)}`,
  );
  return `cannot fit: of its ${item.sectionCount} sections, ${parts.join(', ')}.`;
}

const SCHEDULE_LIMIT_PHRASE: Record<ScheduleLimit, (filters: ScheduleFilters) => string> = {
  maxGapHours: (filters) =>
    `keeps every gap to ${formatDuration((filters.maxGapHours ?? 0) * 60)} or less`,
  minDaysOff: (filters) => `leaves ${plural(filters.minDaysOff, 'weekday')} free`,
};

// What to say when the search found nothing at all, most specific cause first.
export function explainEmpty(result: GenerateResult, filters: ScheduleFilters): string {
  const { stats } = result;
  if (result.requested.length === result.unplaceable.length) {
    return 'Every course you picked is ruled out by a limit.';
  }
  const rejected = (Object.keys(stats.rejected) as ScheduleLimit[]).filter(
    (limit) => stats.rejected[limit] > 0,
  );
  if (rejected.length > 0) {
    const phrases = rejected.map((limit) => SCHEDULE_LIMIT_PHRASE[limit](filters));
    return `There are conflict-free combinations, but none ${phrases.join(' and ')}.`;
  }
  if (stats.truncated) {
    return 'The search ran out of budget before finding a timetable. Pin a section or drop a course to narrow it down.';
  }
  return 'No combination of these sections avoids a time conflict.';
}
