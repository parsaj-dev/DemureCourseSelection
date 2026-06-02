import {
  Stack,
  Card,
  Group,
  Badge,
  Button,
  Alert,
  Text,
  useMantineColorScheme,
} from '@mantine/core';
import { IconTrash, IconStar } from '@tabler/icons-react';
import { useScheduleStore } from '../../store/scheduleStore';
import { scheduleSignature } from '../../scheduling/types';
import { softQualityPercent } from '../../scheduling/scoring';
import { ScheduleSummary } from '../Schedule/ScheduleSummary';
import { ExportMenu } from '../Schedule/ExportMenu';
import { nord } from '../../theme/nord';

function SavedView() {
  const { colorScheme } = useMantineColorScheme();
  const isDark = colorScheme === 'dark';
  const favorites = useScheduleStore((s) => s.favorites);
  const removeFavorite = useScheduleStore((s) => s.removeFavorite);

  if (favorites.length === 0) {
    return (
      <Alert color="blue" title="No saved schedules" icon={<IconStar size={16} />}>
        Generate schedules, then use the star button on a schedule to save it here for later.
      </Alert>
    );
  }

  const accent = isDark ? nord.frost1 : nord.frost3;

  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed">
        {favorites.length} saved {favorites.length === 1 ? 'schedule' : 'schedules'}
      </Text>
      {favorites.map((schedule) => {
        const signature = scheduleSignature(schedule);
        return (
          <Card key={signature} withBorder radius="md" padding="md">
            <Group justify="space-between" align="flex-start" mb="sm">
              <Group gap="xs">
                <Badge variant="light" color={accent}>
                  {softQualityPercent(schedule.breakdown)}% match
                </Badge>
                <Text size="sm" fw={500}>
                  {schedule.courseCount} courses
                </Text>
              </Group>
              <Group gap="xs">
                <ExportMenu entries={schedule.entries} color={accent} />
                <Button
                  size="xs"
                  variant="light"
                  color="red"
                  leftSection={<IconTrash size={14} />}
                  onClick={() => removeFavorite(signature)}
                >
                  Remove
                </Button>
              </Group>
            </Group>
            <ScheduleSummary entries={schedule.entries} />
          </Card>
        );
      })}
    </Stack>
  );
}

export default SavedView;
