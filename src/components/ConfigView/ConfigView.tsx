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
import { IconAlertCircle, IconCalendar, IconFilter, IconCheck, IconX } from '@tabler/icons-react';
import { useScheduleStore } from '../../store/scheduleStore';
import { nord } from '../../theme/nord';
import { ScheduleFilters } from '../Filters/ScheduleFilters';
import DataSourcePanel from '../DataSource/DataSourcePanel';

function ConfigView() {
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
          title: 'Success',
          message: `Generated ${result.schedules.length} possible schedules`,
          color: 'green',
          icon: <IconCheck size="1.1rem" />,
          withBorder: true,
          autoClose: 2000,
        });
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
  }, [generate]);

  const sortedCourses = useMemo(
    () => [...courses].sort((a, b) => `${a.name} ${a.code}`.localeCompare(`${b.name} ${b.code}`)),
    [courses],
  );

  const hasSelection = selectedCourseIds.size > 0;

  return (
    <Stack gap="md">
      <DataSourcePanel />

      {sortedCourses.length > 0 && (
        <>
          <Divider label="Courses" labelPosition="left" />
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

      {sortedCourses.length > 0 && hasSelection && (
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
            leftSection={<IconCalendar size={14} />}
            onClick={handleGenerate}
            loading={isGenerating}
            color={isDark ? nord.night3 : nord.snow0}
            c={isDark ? nord.snow0 : nord.night3}
            variant="filled"
            radius="md"
          >
            Generate Possible Schedules
          </Button>
        </>
      )}
    </Stack>
  );
}

export default ConfigView;
