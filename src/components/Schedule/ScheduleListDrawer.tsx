import { Drawer, Stack, Card, Group, Badge, Button, Text, ScrollArea } from '@mantine/core';
import { IconStar } from '@tabler/icons-react';
import { useScheduleStore } from '../../store/scheduleStore';
import { softQualityPercent } from '../../scheduling/scoring';

interface ScheduleListDrawerProps {
  opened: boolean;
  onClose: () => void;
  accent: string;
}

// Side panel listing every ranked schedule so the user can jump straight to one instead of
// paging through them. Ordered best-first, mirroring the engine output.
export function ScheduleListDrawer({ opened, onClose, accent }: ScheduleListDrawerProps) {
  const result = useScheduleStore((s) => s.result);
  const currentIndex = useScheduleStore((s) => s.currentIndex);
  const setIndex = useScheduleStore((s) => s.setIndex);

  const schedules = result?.schedules ?? [];

  return (
    <Drawer opened={opened} onClose={onClose} position="right" title="All schedules" size="md">
      <ScrollArea.Autosize mah="80vh">
        <Stack gap="xs">
          {schedules.map((schedule, index) => {
            const isCurrent = index === currentIndex;
            return (
              <Card
                key={index}
                withBorder
                radius="md"
                padding="sm"
                style={isCurrent ? { borderColor: accent } : undefined}
              >
                <Group justify="space-between" align="center">
                  <Group gap="xs">
                    <Text size="sm" fw={600}>
                      #{index + 1}
                    </Text>
                    {index === 0 && (
                      <Badge variant="light" color={accent} leftSection={<IconStar size={11} />}>
                        Best
                      </Badge>
                    )}
                    <Badge variant="light" color={accent}>
                      {softQualityPercent(schedule.breakdown)}%
                    </Badge>
                  </Group>
                  <Button
                    size="compact-xs"
                    variant={isCurrent ? 'filled' : 'light'}
                    color={accent}
                    onClick={() => {
                      setIndex(index);
                      onClose();
                    }}
                  >
                    {isCurrent ? 'Viewing' : 'View'}
                  </Button>
                </Group>
                <Text size="xs" c="dimmed" mt={4}>
                  {schedule.entries.map((e) => e.course.code).join(', ')}
                </Text>
              </Card>
            );
          })}
        </Stack>
      </ScrollArea.Autosize>
    </Drawer>
  );
}

export default ScheduleListDrawer;
