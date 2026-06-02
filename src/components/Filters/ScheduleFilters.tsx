import { Stack, SegmentedControl, Title } from '@mantine/core';
import { useScheduleStore } from '../../store/scheduleStore';
import type { ScheduleFilters as Filters } from '../../scheduling/filters';

export function ScheduleFilters() {
  const filters = useScheduleStore((s) => s.filters);
  const setFilters = useScheduleStore((s) => s.setFilters);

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
    </Stack>
  );
}
