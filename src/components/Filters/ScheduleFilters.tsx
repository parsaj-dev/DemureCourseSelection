import { useMemo } from 'react';
import {
  Stack,
  SegmentedControl,
  Title,
  Group,
  TextInput,
  NumberInput,
  MultiSelect,
  Divider,
} from '@mantine/core';
import { useScheduleStore } from '../../store/scheduleStore';
import { WEEKDAYS, type DayOfWeek } from '../../domain/types';
import type { ScheduleFilters as Filters } from '../../scheduling/filters';

const DAY_OPTIONS = WEEKDAYS.map((day) => ({ value: day, label: day }));

export function ScheduleFilters() {
  const filters = useScheduleStore((s) => s.filters);
  const setFilters = useScheduleStore((s) => s.setFilters);
  const courses = useScheduleStore((s) => s.courses);

  const instructorOptions = useMemo(() => {
    const names = new Set<string>();
    for (const course of courses) {
      for (const section of course.sections) {
        if (section.instructor) names.add(section.instructor);
      }
    }
    return [...names].sort();
  }, [courses]);

  const updateFilter = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters({ ...filters, [key]: value });
  };

  if (!filters.isEnabled) return null;

  return (
    <Stack gap="md">
      <Title order={6}>Customize your schedule preferences:</Title>

      <Stack gap="xs">
        <SegmentedControl
          fullWidth
          data={[
            { label: 'Any Mode', value: 'any' },
            { label: 'Online', value: 'online' },
            { label: 'In-Person', value: 'inPerson' },
            { label: 'Hybrid', value: 'hybrid' },
          ]}
          value={filters.delivery}
          onChange={(value) => updateFilter('delivery', value as Filters['delivery'])}
        />

        <SegmentedControl
          fullWidth
          data={[
            { label: 'Any Time', value: 'any' },
            { label: 'Morning', value: 'morning' },
            { label: 'Afternoon', value: 'afternoon' },
            { label: 'Evening', value: 'evening' },
          ]}
          value={filters.timeOfDay}
          onChange={(value) => updateFilter('timeOfDay', value as Filters['timeOfDay'])}
        />

        <SegmentedControl
          fullWidth
          data={[
            { label: 'Any Spacing', value: 'any' },
            { label: 'Compact', value: 'compact' },
            { label: 'Spread Out', value: 'spread' },
          ]}
          value={filters.compactness}
          onChange={(value) => updateFilter('compactness', value as Filters['compactness'])}
        />

        <SegmentedControl
          fullWidth
          data={[
            { label: 'Any Days', value: 'any' },
            { label: '1 Day Off', value: 'oneDay' },
            { label: '2 Days Off', value: 'twoDays' },
          ]}
          value={filters.daysOff}
          onChange={(value) => updateFilter('daysOff', value as Filters['daysOff'])}
        />
      </Stack>

      <Divider label="Limits (optional)" labelPosition="left" />

      <Group grow>
        <TextInput
          label="No class before"
          type="time"
          value={filters.earliestStart ?? ''}
          onChange={(e) => updateFilter('earliestStart', e.currentTarget.value || null)}
        />
        <TextInput
          label="No class after"
          type="time"
          value={filters.latestEnd ?? ''}
          onChange={(e) => updateFilter('latestEnd', e.currentTarget.value || null)}
        />
        <NumberInput
          label="Max gap (hours)"
          placeholder="No limit"
          min={0}
          max={12}
          step={0.5}
          value={filters.maxGapHours ?? ''}
          onChange={(value) => updateFilter('maxGapHours', value === '' ? null : Number(value))}
        />
      </Group>

      <MultiSelect
        label="Days that must be free"
        placeholder="Pick days"
        data={DAY_OPTIONS}
        value={filters.requiredFreeDays}
        onChange={(value) => updateFilter('requiredFreeDays', value as DayOfWeek[])}
        clearable
      />

      {instructorOptions.length > 0 && (
        <MultiSelect
          label="Avoid instructors"
          placeholder="Pick instructors to avoid"
          data={instructorOptions}
          value={filters.avoidInstructors}
          onChange={(value) => updateFilter('avoidInstructors', value)}
          searchable
          clearable
        />
      )}
    </Stack>
  );
}
