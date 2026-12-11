import { useState } from 'react';
import {
  Stack,
  Group,
  TextInput,
  Select,
  Button,
  Text,
  Paper,
  ActionIcon,
  Alert,
} from '@mantine/core';
import { IconPlus, IconTrash, IconAlertCircle } from '@tabler/icons-react';
import { DAYS_OF_WEEK, type Meeting } from '../../domain/types';
import { isValidTime, timeToMinutes, formatTime12h } from '../../domain/time';
import { useScheduleStore } from '../../store/scheduleStore';

const DAY_OPTIONS = DAYS_OF_WEEK.map((day) => ({ value: day, label: day }));
const DELIVERY_OPTIONS = [
  { value: 'In-person', label: 'In-person' },
  { value: 'Online', label: 'Online' },
];

const emptyMeeting = (): Meeting => ({
  day: 'Monday',
  start: '09:00',
  end: '10:00',
  delivery: 'In-person',
});

// A small unique-enough id for a manually added section.
const sectionId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `manual-${Date.now()}-${Math.random().toString(36).slice(2)}`;

function ManualEntry() {
  const addSection = useScheduleStore((s) => s.addSection);

  const [courseName, setCourseName] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [sectionLabel, setSectionLabel] = useState('');
  const [instructor, setInstructor] = useState('');
  const [draft, setDraft] = useState<Meeting>(emptyMeeting);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [error, setError] = useState<string | null>(null);

  const addMeeting = () => {
    if (!isValidTime(draft.start) || !isValidTime(draft.end)) {
      setError('Enter valid start and end times');
      return;
    }
    if (timeToMinutes(draft.end) <= timeToMinutes(draft.start)) {
      setError('Meeting end must be after its start');
      return;
    }
    setError(null);
    setMeetings((prev) => [...prev, draft]);
    setDraft(emptyMeeting());
  };

  const removeMeeting = (index: number) => {
    setMeetings((prev) => prev.filter((_, i) => i !== index));
  };

  const submitSection = () => {
    if (!courseName.trim() || !courseCode.trim() || !sectionLabel.trim()) {
      setError('Course name, code, and section label are required');
      return;
    }
    if (meetings.length === 0) {
      setError('Add at least one meeting');
      return;
    }
    setError(null);
    addSection(
      { code: courseCode.trim(), name: courseName.trim() },
      {
        id: sectionId(),
        registrationCode: sectionLabel.trim(),
        label: sectionLabel.trim(),
        instructor: instructor.trim() || undefined,
        meetings,
      },
    );
    // Keep the course name/code so adding sibling sections is quick.
    setSectionLabel('');
    setInstructor('');
    setMeetings([]);
    setDraft(emptyMeeting());
  };

  return (
    <Stack gap="sm">
      <Group grow>
        <TextInput
          label="Course name"
          placeholder="Intro to Programming"
          value={courseName}
          onChange={(e) => setCourseName(e.currentTarget.value)}
        />
        <TextInput
          label="Course code"
          placeholder="CS 101"
          value={courseCode}
          onChange={(e) => setCourseCode(e.currentTarget.value)}
        />
      </Group>
      <Group grow>
        <TextInput
          label="Section"
          placeholder="A01"
          value={sectionLabel}
          onChange={(e) => setSectionLabel(e.currentTarget.value)}
        />
        <TextInput
          label="Instructor (optional)"
          placeholder="Dr. Smith"
          value={instructor}
          onChange={(e) => setInstructor(e.currentTarget.value)}
        />
      </Group>

      <Text size="sm" fw={500} mt="xs">
        Meetings
      </Text>
      {meetings.length > 0 && (
        <Stack gap={4}>
          {meetings.map((meeting, index) => (
            <Paper key={index} withBorder p="xs" radius="sm">
              <Group justify="space-between">
                <Text size="sm">
                  {meeting.day}, {formatTime12h(meeting.start)} to {formatTime12h(meeting.end)},{' '}
                  {meeting.delivery}
                </Text>
                <ActionIcon
                  variant="subtle"
                  color="red"
                  aria-label="Remove meeting"
                  onClick={() => removeMeeting(index)}
                >
                  <IconTrash size={14} />
                </ActionIcon>
              </Group>
            </Paper>
          ))}
        </Stack>
      )}

      <Group align="flex-end" gap="xs" grow>
        <Select
          label="Day"
          data={DAY_OPTIONS}
          value={draft.day}
          onChange={(value) => value && setDraft((d) => ({ ...d, day: value as Meeting['day'] }))}
          allowDeselect={false}
        />
        <TextInput
          label="Start"
          type="time"
          value={draft.start}
          onChange={(e) => setDraft((d) => ({ ...d, start: e.currentTarget.value }))}
        />
        <TextInput
          label="End"
          type="time"
          value={draft.end}
          onChange={(e) => setDraft((d) => ({ ...d, end: e.currentTarget.value }))}
        />
        <Select
          label="Delivery"
          data={DELIVERY_OPTIONS}
          value={draft.delivery}
          onChange={(value) =>
            value && setDraft((d) => ({ ...d, delivery: value as Meeting['delivery'] }))
          }
          allowDeselect={false}
        />
      </Group>
      <Group>
        <Button variant="light" leftSection={<IconPlus size={14} />} onClick={addMeeting}>
          Add meeting
        </Button>
      </Group>

      {error && (
        <Alert icon={<IconAlertCircle size={16} />} color="red" py="xs">
          {error}
        </Alert>
      )}

      <Button onClick={submitSection}>Add section</Button>
    </Stack>
  );
}

export default ManualEntry;
