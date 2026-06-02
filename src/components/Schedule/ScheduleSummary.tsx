import { Stack, Text, Group } from '@mantine/core';
import type { ScheduleEntry } from '../../scheduling/types';
import { formatTime12h } from '../../domain/time';

interface ScheduleSummaryProps {
  entries: ScheduleEntry[];
}

// Compact, calendar-free description of a schedule: each course with its section and meeting
// times. Used in the saved-schedules list.
export function ScheduleSummary({ entries }: ScheduleSummaryProps) {
  return (
    <Stack gap={6}>
      {entries.map((entry) => (
        <div key={entry.course.id}>
          <Group gap={6}>
            <Text size="sm" fw={600}>
              {entry.course.code}
            </Text>
            {entry.section.label && (
              <Text size="sm" c="dimmed">
                {entry.section.label}
              </Text>
            )}
            <Text size="sm" c="dimmed">
              {entry.course.name}
            </Text>
          </Group>
          <Text size="xs" c="dimmed">
            {entry.section.meetings
              .map((m) => `${m.day.slice(0, 3)} ${formatTime12h(m.start)}-${formatTime12h(m.end)}`)
              .join('  •  ')}
          </Text>
        </div>
      ))}
    </Stack>
  );
}

export default ScheduleSummary;
