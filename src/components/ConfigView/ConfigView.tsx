import { useCallback, useMemo, useState } from 'react';
import {
  FileInput,
  Text,
  Stack,
  Checkbox,
  Alert,
  Box,
  Button,
  Accordion,
  Switch,
  Group,
  useMantineColorScheme,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconUpload,
  IconAlertCircle,
  IconCalendar,
  IconFilter,
  IconCheck,
  IconX,
} from '@tabler/icons-react';
import { parseSaitCsv } from '../../domain/import/saitCsv';
import { useScheduleStore } from '../../store/scheduleStore';
import { nord } from '../../theme/nord';
import { ScheduleFilters } from '../Filters/ScheduleFilters';

function ConfigView() {
  const { colorScheme } = useMantineColorScheme();
  const isDark = colorScheme === 'dark';

  const courses = useScheduleStore((s) => s.courses);
  const selectedCourseIds = useScheduleStore((s) => s.selectedCourseIds);
  const filters = useScheduleStore((s) => s.filters);
  const loadCourses = useScheduleStore((s) => s.loadCourses);
  const clearCourses = useScheduleStore((s) => s.clearCourses);
  const toggleCourse = useScheduleStore((s) => s.toggleCourse);
  const setFiltersEnabled = useScheduleStore((s) => s.setFiltersEnabled);
  const generate = useScheduleStore((s) => s.generate);

  const [file, setFile] = useState<File | null>(null);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [accordionValue, setAccordionValue] = useState<string | null>('filters');

  const handleFileChange = useCallback(
    async (next: File | null) => {
      setFile(next);
      if (!next) {
        setParseErrors([]);
        clearCourses();
        return;
      }

      try {
        const content = await next.text();
        const { courses: parsed, errors } = parseSaitCsv(content);
        if (errors.length > 0) {
          setParseErrors(errors);
          clearCourses();
          return;
        }
        setParseErrors([]);
        loadCourses(parsed);
      } catch {
        setParseErrors(['Failed to read file content']);
        clearCourses();
      }
    },
    [clearCourses, loadCourses],
  );

  const handleGenerate = useCallback(() => {
    setIsGenerating(true);
    try {
      const result = generate();
      if (result.schedules.length > 0) {
        notifications.show({
          title: 'Success',
          message: `Generated ${result.schedules.length} possible schedules`,
          color: 'green',
          icon: <IconCheck size="1.1rem" />,
          withBorder: true,
          autoClose: 2000,
        });
      } else {
        setParseErrors(['No valid schedule combinations found with the current filters']);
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
      <FileInput
        placeholder="Upload course data CSV"
        label="Course Data File"
        accept=".csv"
        leftSection={<IconUpload size={14} />}
        value={file}
        onChange={handleFileChange}
        description="Upload a CSV file containing course information"
      />

      {parseErrors.length > 0 && (
        <Alert icon={<IconAlertCircle size={16} />} title="Validation Errors" color="red">
          <Stack gap="xs">
            {parseErrors.map((error, index) => (
              <Text key={index} size="sm">
                {error}
              </Text>
            ))}
          </Stack>
        </Alert>
      )}

      {sortedCourses.length > 0 && (
        <Box>
          <Text size="lg" fw={500} mb="md">
            Available Courses:
          </Text>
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
