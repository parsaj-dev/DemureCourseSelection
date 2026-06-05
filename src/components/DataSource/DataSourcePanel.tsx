import { useState } from 'react';
import {
  Stack,
  SegmentedControl,
  FileInput,
  Textarea,
  Button,
  Group,
  Alert,
  Select,
  Text,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconUpload,
  IconClipboardText,
  IconSparkles,
  IconDownload,
  IconFileImport,
  IconTrash,
  IconAlertCircle,
  IconCheck,
} from '@tabler/icons-react';
import ManualEntry from './ManualEntry';
import { parseGenericCsv } from '../../domain/import/genericCsv';
import { parseSaitCsv } from '../../domain/import/saitCsv';
import { exportCoursesToJson, importCoursesFromJson } from '../../domain/import/json';
import { GENERIC_CSV_TEMPLATE, loadSampleCourses } from '../../domain/import/sample';
import type { Course } from '../../domain/types';
import { useScheduleStore } from '../../store/scheduleStore';
import { downloadTextFile } from '../../lib/file';

type Mode = 'upload' | 'paste' | 'manual' | 'sample';
type CsvFormat = 'generic' | 'sait';

interface ImportOutcome {
  courses: Course[];
  errors: string[];
}

function parseCsv(text: string, format: CsvFormat): ImportOutcome {
  return format === 'sait' ? parseSaitCsv(text) : parseGenericCsv(text);
}

function DataSourcePanel() {
  const courses = useScheduleStore((s) => s.courses);
  const loadCourses = useScheduleStore((s) => s.loadCourses);
  const clearCourses = useScheduleStore((s) => s.clearCourses);

  // Default to Sample so a first-time user can try the app in one click; once they
  // have their own data loaded, the upload/paste paths are the natural next step.
  const [mode, setMode] = useState<Mode>(courses.length > 0 ? 'upload' : 'sample');
  const [format, setFormat] = useState<CsvFormat>('generic');
  const [file, setFile] = useState<File | null>(null);
  const [pasteText, setPasteText] = useState('');
  const [errors, setErrors] = useState<string[]>([]);

  const apply = (outcome: ImportOutcome, label: string) => {
    if (outcome.errors.length > 0) {
      setErrors(outcome.errors);
      return;
    }
    if (outcome.courses.length === 0) {
      setErrors(['No courses were found in the provided data']);
      return;
    }
    setErrors([]);
    loadCourses(outcome.courses);
    notifications.show({
      title: 'Data loaded',
      message: `${label}: ${outcome.courses.length} courses`,
      color: 'green',
      icon: <IconCheck size="1.1rem" />,
      withBorder: true,
      autoClose: 2000,
    });
  };

  const handleFile = async (next: File | null) => {
    setFile(next);
    if (!next) return;
    const text = await next.text();
    if (next.name.toLowerCase().endsWith('.json')) {
      apply(importCoursesFromJson(text), 'JSON import');
    } else {
      apply(parseCsv(text, format), 'CSV import');
    }
  };

  const handlePaste = () => {
    if (!pasteText.trim()) {
      setErrors(['Paste some CSV data first']);
      return;
    }
    apply(parseCsv(pasteText, format), 'Pasted data');
  };

  const handleSample = () => apply({ courses: loadSampleCourses(), errors: [] }, 'Sample data');

  const handleExport = () => {
    downloadTextFile('courses.json', exportCoursesToJson(courses), 'application/json');
  };

  const handleTemplate = () => {
    downloadTextFile('course-template.csv', GENERIC_CSV_TEMPLATE, 'text/csv');
  };

  const handleClear = () => {
    clearCourses();
    setFile(null);
    setPasteText('');
    setErrors([]);
  };

  const formatSelect = (mode === 'upload' || mode === 'paste') && (
    <Select
      label="CSV format"
      value={format}
      onChange={(value) => value && setFormat(value as CsvFormat)}
      data={[
        { value: 'generic', label: 'Generic (one row per meeting)' },
        { value: 'sait', label: 'SAIT course export' },
      ]}
      allowDeselect={false}
      maxDropdownHeight={200}
    />
  );

  return (
    <Stack gap="md">
      <SegmentedControl
        value={mode}
        onChange={(value) => setMode(value as Mode)}
        data={[
          { value: 'sample', label: 'Sample' },
          { value: 'upload', label: 'Upload' },
          { value: 'paste', label: 'Paste' },
          { value: 'manual', label: 'Manual' },
        ]}
      />

      {mode === 'upload' && (
        <Stack gap="sm">
          {formatSelect}
          <FileInput
            placeholder="Choose a .csv or .json file"
            label="Course data file"
            accept=".csv,.json"
            leftSection={<IconUpload size={14} />}
            value={file}
            onChange={handleFile}
            description="CSV in the selected format, or a JSON file exported from this app"
          />
        </Stack>
      )}

      {mode === 'paste' && (
        <Stack gap="sm">
          {formatSelect}
          <Textarea
            label="Paste CSV data"
            placeholder="Paste rows including the header line"
            autosize
            minRows={4}
            maxRows={10}
            value={pasteText}
            onChange={(event) => setPasteText(event.currentTarget.value)}
          />
          <Group>
            <Button leftSection={<IconClipboardText size={14} />} onClick={handlePaste}>
              Import pasted data
            </Button>
          </Group>
        </Stack>
      )}

      {mode === 'manual' && <ManualEntry />}

      {mode === 'sample' && (
        <Stack gap="sm">
          <Text size="sm" c="dimmed">
            Load a ready-made set of courses to try the app right away.
          </Text>
          <Group>
            <Button leftSection={<IconSparkles size={14} />} onClick={handleSample}>
              Load sample data
            </Button>
          </Group>
        </Stack>
      )}

      {errors.length > 0 && (
        <Alert icon={<IconAlertCircle size={16} />} title="Could not import data" color="red">
          <Stack gap={2}>
            {errors.slice(0, 8).map((error, index) => (
              <Text key={index} size="sm">
                {error}
              </Text>
            ))}
            {errors.length > 8 && <Text size="sm">and {errors.length - 8} more</Text>}
          </Stack>
        </Alert>
      )}

      <Group gap="xs">
        <Button variant="light" leftSection={<IconDownload size={14} />} onClick={handleTemplate}>
          CSV template
        </Button>
        <Button
          variant="light"
          leftSection={<IconFileImport size={14} />}
          onClick={handleExport}
          disabled={courses.length === 0}
        >
          Export JSON
        </Button>
        <Button
          variant="light"
          color="red"
          leftSection={<IconTrash size={14} />}
          onClick={handleClear}
          disabled={courses.length === 0}
        >
          Clear data
        </Button>
      </Group>
    </Stack>
  );
}

export default DataSourcePanel;
