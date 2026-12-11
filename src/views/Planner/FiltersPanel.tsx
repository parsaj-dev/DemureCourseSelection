import { useMemo } from 'react';
import { Button, Chip, MultiSelect, SegmentedControl, Select, TextInput } from '@mantine/core';
import { DAYS_OF_WEEK, type DayOfWeek } from '../../domain/types';
import { shortDay } from '../../lib/format';
import { activeFilterCount, type ScheduleFilters } from '../../scheduling/filters';
import { useScheduleStore } from '../../store/scheduleStore';
import classes from './FiltersPanel.module.css';

const GAP_OPTIONS = [
  { value: '', label: 'Any length' },
  { value: '1', label: '1 hour' },
  { value: '2', label: '2 hours' },
  { value: '3', label: '3 hours' },
  { value: '4', label: '4 hours' },
];

function FiltersPanel() {
  const filters = useScheduleStore((s) => s.filters);
  const setFilters = useScheduleStore((s) => s.setFilters);
  const resetFilters = useScheduleStore((s) => s.resetFilters);
  const courses = useScheduleStore((s) => s.courses);

  const instructors = useMemo(() => {
    const names = new Set<string>();
    for (const course of courses) {
      for (const section of course.sections) {
        if (section.instructor) names.add(section.instructor);
      }
    }
    return [...names].sort();
  }, [courses]);

  const update = <K extends keyof ScheduleFilters>(key: K, value: ScheduleFilters[K]) =>
    setFilters({ ...filters, [key]: value });

  const active = activeFilterCount(filters);

  return (
    <div className={`card ${classes.root}`}>
      <div className={classes.head}>
        <h2 className={classes.title}>Limits</h2>
        {active > 0 && (
          <Button variant="subtle" size="compact-sm" onClick={resetFilters}>
            Reset all ({active})
          </Button>
        )}
      </div>
      <p className={classes.hint}>Must hold. A timetable that breaks one is never shown.</p>

      <div className={classes.pair}>
        <TextInput
          label="No class before"
          type="time"
          size="sm"
          value={filters.earliestStart ?? ''}
          onChange={(e) => update('earliestStart', e.currentTarget.value || null)}
        />
        <TextInput
          label="No class after"
          type="time"
          size="sm"
          value={filters.latestEnd ?? ''}
          onChange={(e) => update('latestEnd', e.currentTarget.value || null)}
        />
      </div>

      <div className={classes.field}>
        <span className={classes.label} id="free-days-label">
          Days to keep free
        </span>
        <Chip.Group
          multiple
          value={filters.requiredFreeDays}
          onChange={(value) => update('requiredFreeDays', value as DayOfWeek[])}
        >
          <div className={classes.chips} role="group" aria-labelledby="free-days-label">
            {DAYS_OF_WEEK.map((day) => (
              <Chip key={day} value={day} size="xs" variant="outline" aria-label={day}>
                {shortDay(day)}
              </Chip>
            ))}
          </div>
        </Chip.Group>
      </div>

      <div className={classes.field}>
        <span className={classes.label}>Weekdays off, at least</span>
        <SegmentedControl
          fullWidth
          size="xs"
          aria-label="Weekdays off, at least"
          value={String(filters.minDaysOff)}
          onChange={(value) => update('minDaysOff', Number(value))}
          data={[
            { value: '0', label: 'Any' },
            { value: '1', label: '1 day' },
            { value: '2', label: '2 days' },
          ]}
        />
      </div>

      <Select
        label="Longest gap between classes"
        size="sm"
        data={GAP_OPTIONS}
        value={filters.maxGapHours === null ? '' : String(filters.maxGapHours)}
        onChange={(value) => update('maxGapHours', value ? Number(value) : null)}
        allowDeselect={false}
      />

      {instructors.length > 0 && (
        <MultiSelect
          label="Instructors to avoid"
          size="sm"
          placeholder={filters.avoidInstructors.length === 0 ? 'Nobody' : undefined}
          data={instructors}
          value={filters.avoidInstructors}
          onChange={(value) => update('avoidInstructors', value)}
          searchable
          clearable
        />
      )}

      <div className={classes.divider} />

      <h2 className={classes.title}>Preferences</h2>
      <p className={classes.hint}>Only change the order. Better matches rank higher.</p>

      <div className={classes.field}>
        <span className={classes.label}>Time of day</span>
        <SegmentedControl
          fullWidth
          size="xs"
          aria-label="Preferred time of day"
          value={filters.timeOfDay}
          onChange={(value) => update('timeOfDay', value as ScheduleFilters['timeOfDay'])}
          data={[
            { value: 'any', label: 'Any' },
            { value: 'morning', label: 'Morning' },
            { value: 'afternoon', label: 'Afternoon' },
            { value: 'evening', label: 'Evening' },
          ]}
        />
      </div>

      <div className={classes.field}>
        <span className={classes.label}>Delivery</span>
        <SegmentedControl
          fullWidth
          size="xs"
          aria-label="Preferred delivery"
          value={filters.delivery}
          onChange={(value) => update('delivery', value as ScheduleFilters['delivery'])}
          data={[
            { value: 'any', label: 'Any' },
            { value: 'inPerson', label: 'In person' },
            { value: 'online', label: 'Online' },
          ]}
        />
      </div>

      <div className={classes.field}>
        <span className={classes.label}>Between classes</span>
        <SegmentedControl
          fullWidth
          size="xs"
          aria-label="Preferred spacing between classes"
          value={filters.spacing}
          onChange={(value) => update('spacing', value as ScheduleFilters['spacing'])}
          data={[
            { value: 'compact', label: 'Back to back' },
            { value: 'breaks', label: 'With breaks' },
          ]}
        />
      </div>
    </div>
  );
}

export default FiltersPanel;
