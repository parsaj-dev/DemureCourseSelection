import { useCallback, useMemo, useState } from 'react';
import {
  Text,
  Stack,
  Checkbox,
  Alert,
  Box,
  Button,
  Accordion,
  Switch,
  Group,
  Divider,
  useMantineColorScheme,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconAlertCircle,
  IconCalendar,
  IconFilter,
  IconCheck,
  IconX,
  IconDatabase,
  IconListCheck,
  IconWand,
} from '@tabler/icons-react';
import { useScheduleStore } from '../../store/scheduleStore';
import { nord } from '../../theme/nord';
import { ScheduleFilters } from '../Filters/ScheduleFilters';
import DataSourcePanel from '../DataSource/DataSourcePanel';

interface ConfigViewProps {
  // Called after a generate run that produced at least one schedule, so the
  // shell can move the user to the Schedules tab where the result actually shows.
  onGenerated?: () => void;
}

function ConfigView({ onGenerated }: ConfigViewProps) {
  const { colorScheme } = useMantineColorScheme();
  const isDark = colorScheme === 'dark';

  const courses = useScheduleStore((s) => s.courses);
  const selectedCourseIds = useScheduleStore((s) => s.selectedCourseIds);
  const filters = useScheduleStore((s) => s.filters);
  const toggleCourse = useScheduleStore((s) => s.toggleCourse);
  const setFiltersEnabled = useScheduleStore((s) => s.setFiltersEnabled);
  const generate = useScheduleStore((s) => s.generate);

  const [generateError, setGenerateError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [accordionValue, setAccordionValue] = useState<string | null>('filters');

  const handleGenerate = useCallback(() => {
    setIsGenerating(true);
    try {
      const result = generate();
      if (result.schedules.length > 0) {
        setGenerateError(null);
        notifications.show({
          title: 'Schedules ready',
          message: `Found ${result.schedules.length} conflict-free schedules. Showing them now.`,
          color: 'green',
          icon: <IconCheck size="1.1rem" />,
          withBorder: true,
          autoClose: 2500,
        });
        onGenerated?.();
      } else {
        setGenerateError('No valid schedule combinations found with the current filters');
        notifications.show({
          title: 'No schedules found',
          message: 'Try adjusting your course selection or filters',
          color: 'red',
          icon: <IconX size="1.1rem" />,
          withBorder: true,
          autoClose: 2000,
        });
      }
    } finally {
      setIsGenerating(false);
    }
  }, [generate, onGenerated]);

  const sortedCourses = useMemo(
    () => [...courses].sort((a, b) => `${a.name} ${a.code}`.localeCompare(`${b.name} ${b.code}`)),
    [courses],
  );

  const selectedCount = selectedCourseIds.size;
  const hasSelection = selectedCount > 0;
  const hasCourses = sortedCourses.length > 0;

  return (
    <Stack gap="md">
      {!hasCourses && (
        <Alert
          variant="light"
          color={isDark ? nord.frost2 : nord.frost3}
          title="How this works"
          icon={<IconWand size={18} />}
        >
          <Stack gap={6}>
            <Group gap={8} wrap="nowrap" align="flex-start">
              <IconDatabase size={16} style={{ marginTop: 2, flexShrink: 0 }} />
              <Text size="sm">
                <strong>1. Add your courses</strong> below - upload a CSV/JSON, paste, enter them
                by hand, or hit <em>Sample</em> to try it instantly.
              </Text>
            </Group>
            <Group gap={8} wrap="nowrap" align="flex-start">
              <IconListCheck size={16} style={{ marginTop: 2, flexShrink: 0 }} />
              <Text size="sm">
                <strong>2. Pick the courses</strong> you want and set any preferences.
              </Text>
            </Group>
            <Group gap={8} wrap="nowrap" align="flex-start">
              <IconCalendar size={16} style={{ marginTop: 2, flexShrink: 0 }} />
              <Text size="sm">
                <strong>3. Generate</strong> and we&apos;ll rank every conflict-free schedule,
                best first, over on the <em>Schedules</em> tab.
              </Text>
            </Group>
          </Stack>
        </Alert>
      )}

      <DataSourcePanel />

      {hasCourses && (
        <>
          <Divider
            label={`Courses to include (${selectedCount} of ${sortedCourses.length} selected)`}
            labelPosition="left"
          />
          <Box>
            <Stack gap="xs">
              {sortedCourses.map((course) => (
                <Checkbox
                  key={course.id}
                  label={`${course.name} (${course.code})`}
                  checked={selectedCourseIds.has(course.id)}
                  onChange={() => toggleCourse(course.id)}
                />
              ))}
            </Stack>
          </Box>
        </>
      )}

      {hasCourses && !hasSelection && (
        <Alert variant="light" color={isDark ? nord.yellow : 'yellow'} icon={<IconListCheck size={16} />}>
          Select at least one course above to generate schedules.
        </Alert>
      )}

      {hasCourses && hasSelection && (
        <>
          <Accordion value={accordionValue} onChange={setAccordionValue}>
            <Accordion.Item value="filters">
              <Accordion.Control icon={<IconFilter size={14} />}>
                <Group justify="space-between">
                  <Text>Schedule Preferences</Text>
                  <Switch
                    label="Enable Filters"
                    checked={filters.isEnabled}
                    onChange={(event) => setFiltersEnabled(event.currentTarget.checked)}
                    onClick={(e) => e.stopPropagation()}
                  />
                </Group>
              </Accordion.Control>
              <Accordion.Panel>
                <ScheduleFilters />
              </Accordion.Panel>
            </Accordion.Item>
          </Accordion>

          {generateError && (
            <Alert icon={<IconAlertCircle size={16} />} title="No schedules" color="red">
              {generateError}
            </Alert>
          )}

          <Button
            leftSection={<IconCalendar size={16} />}
            onClick={handleGenerate}
            loading={isGenerating}
            color={isDark ? nord.frost2 : nord.frost3}
            variant="filled"
            radius="md"
            size="md"
            fullWidth
          >
            Generate schedules for {selectedCount} course{selectedCount === 1 ? '' : 's'}
          </Button>
        </>
      )}
    </Stack>
  );
}

export default ConfigView;
