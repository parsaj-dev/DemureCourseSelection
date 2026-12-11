import { useState } from 'react';
import { Alert, Button, FileInput, Modal, Select, Tabs, Textarea } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import {
  IconAlertCircle,
  IconClipboardText,
  IconDownload,
  IconFileExport,
  IconTrash,
  IconUpload,
} from '@tabler/icons-react';
import { parseGenericCsv } from '../../domain/import/genericCsv';
import { exportCoursesToJson, importCoursesFromJson } from '../../domain/import/json';
import { GENERIC_CSV_TEMPLATE, loadSampleCourses } from '../../domain/import/sample';
import { parseSaitCsv } from '../../domain/import/saitCsv';
import type { Course } from '../../domain/types';
import { downloadTextFile } from '../../lib/file';
import { plural } from '../../lib/format';
import { useScheduleStore } from '../../store/scheduleStore';
import ManualEntry from './ManualEntry';
import classes from './DataDialog.module.css';

type CsvFormat = 'generic' | 'sait';

interface ImportOutcome {
  courses: Course[];
  errors: string[];
}

interface DataDialogProps {
  opened: boolean;
  onClose: () => void;
}

const FORMATS = [
  { value: 'generic', label: 'Generic: one row per meeting' },
  { value: 'sait', label: 'SAIT export: two meetings per row' },
];

// Everything about getting course data in and out: a file, pasted rows, hand entry, or the
// sample term, plus the template and a JSON backup of what is loaded.
function DataDialog({ opened, onClose }: DataDialogProps) {
  const courses = useScheduleStore((s) => s.courses);
  const loadCourses = useScheduleStore((s) => s.loadCourses);
  const clearCourses = useScheduleStore((s) => s.clearCourses);
  const fullScreen = useMediaQuery('(max-width: 640px)');

  const [format, setFormat] = useState<CsvFormat>('generic');
  const [pasteText, setPasteText] = useState('');
  const [errors, setErrors] = useState<string[]>([]);

  const apply = (outcome: ImportOutcome) => {
    if (outcome.errors.length > 0) {
      setErrors(outcome.errors);
      return;
    }
    if (outcome.courses.length === 0) {
      setErrors(['No courses were found in that data.']);
      return;
    }
    setErrors([]);
    setPasteText('');
    loadCourses(outcome.courses);
    onClose();
  };

  const parseCsv = (text: string) =>
    format === 'sait' ? parseSaitCsv(text) : parseGenericCsv(text);

  const handleFile = async (file: File | null) => {
    if (!file) return;
    const text = await file.text();
    apply(file.name.toLowerCase().endsWith('.json') ? importCoursesFromJson(text) : parseCsv(text));
  };

  const formatSelect = (
    <Select
      label="CSV format"
      data={FORMATS}
      value={format}
      onChange={(value) => value && setFormat(value as CsvFormat)}
      allowDeselect={false}
    />
  );

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Course data"
      size="lg"
      fullScreen={fullScreen}
      centered
    >
      <div className={classes.body}>
        {courses.length > 0 && (
          <p className={classes.loaded}>
            {plural(courses.length, 'course')} loaded,{' '}
            {plural(
              courses.reduce((sum, course) => sum + course.sections.length, 0),
              'section',
            )}
            . Loading a file or the sample replaces them; adding by hand keeps them.
          </p>
        )}

        <Tabs defaultValue="upload" onChange={() => setErrors([])} keepMounted={false}>
          <Tabs.List>
            <Tabs.Tab value="upload">Upload</Tabs.Tab>
            <Tabs.Tab value="paste">Paste</Tabs.Tab>
            <Tabs.Tab value="manual">By hand</Tabs.Tab>
            <Tabs.Tab value="sample">Sample</Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel value="upload" className={classes.panel}>
            {formatSelect}
            <FileInput
              label="Course data file"
              description="A CSV in the format above, or a JSON file exported from DemureCS"
              placeholder="Choose a .csv or .json file"
              accept=".csv,.json"
              leftSection={<IconUpload size={15} />}
              onChange={(file) => void handleFile(file)}
            />
            <Button
              variant="subtle"
              size="compact-sm"
              className={classes.start}
              leftSection={<IconDownload size={15} />}
              onClick={() =>
                downloadTextFile('course-template.csv', GENERIC_CSV_TEMPLATE, 'text/csv')
              }
            >
              Download a CSV template
            </Button>
          </Tabs.Panel>

          <Tabs.Panel value="paste" className={classes.panel}>
            {formatSelect}
            <Textarea
              label="CSV rows"
              placeholder="Paste rows, including the header line"
              autosize
              minRows={5}
              maxRows={12}
              value={pasteText}
              onChange={(event) => setPasteText(event.currentTarget.value)}
            />
            <Button
              className={classes.start}
              leftSection={<IconClipboardText size={15} />}
              onClick={() =>
                pasteText.trim()
                  ? apply(parseCsv(pasteText))
                  : setErrors(['Paste some rows first.'])
              }
            >
              Import pasted rows
            </Button>
          </Tabs.Panel>

          <Tabs.Panel value="manual" className={classes.panel}>
            <ManualEntry />
          </Tabs.Panel>

          <Tabs.Panel value="sample" className={classes.panel}>
            <p>
              A made-up term for a software development diploma: six courses, three or four sections
              each, with morning, evening, online and weekend options. The course names are
              plausible; the instructors, rooms and times are fictional.
            </p>
            <Button
              className={classes.start}
              onClick={() => apply({ courses: loadSampleCourses(), errors: [] })}
            >
              Load the sample term
            </Button>
          </Tabs.Panel>
        </Tabs>

        {errors.length > 0 && (
          <Alert icon={<IconAlertCircle size={16} />} title="Could not import that" color="red">
            <ul className={classes.errors}>
              {errors.slice(0, 8).map((error) => (
                <li key={error}>{error}</li>
              ))}
              {errors.length > 8 && <li>and {errors.length - 8} more</li>}
            </ul>
          </Alert>
        )}

        {courses.length > 0 && (
          <div className={classes.foot}>
            <Button
              variant="default"
              size="xs"
              leftSection={<IconFileExport size={15} />}
              onClick={() =>
                downloadTextFile('courses.json', exportCoursesToJson(courses), 'application/json')
              }
            >
              Export as JSON
            </Button>
            <Button
              variant="subtle"
              color="red"
              size="xs"
              leftSection={<IconTrash size={15} />}
              onClick={() => {
                clearCourses();
                onClose();
              }}
            >
              Remove all course data
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}

export default DataDialog;
