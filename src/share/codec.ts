import { DAYS_OF_WEEK, type Meeting } from '../domain/types';
import { isValidTime, minutesToTime, timeToMinutes } from '../domain/time';
import type { ScheduleEntry } from '../scheduling/types';

// A shared timetable travels inside the link itself: the chosen sections are packed into a
// compact array, serialized as JSON, and base64url-encoded into the URL hash. There is no
// server and nothing to expire. The leading number is a format version.

const VERSION = 1;

type PackedMeeting = [day: number, start: number, end: number, online: 0 | 1, location: string];
type PackedEntry = [
  code: string,
  name: string,
  label: string,
  registrationCode: string,
  instructor: string,
  meetings: PackedMeeting[],
];

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeSchedule(entries: ScheduleEntry[]): string {
  const packed: PackedEntry[] = entries.map((entry) => [
    entry.course.code,
    entry.course.name,
    entry.section.label ?? '',
    entry.section.registrationCode ?? '',
    entry.section.instructor ?? '',
    entry.section.meetings.map((meeting) => [
      DAYS_OF_WEEK.indexOf(meeting.day),
      timeToMinutes(meeting.start),
      timeToMinutes(meeting.end),
      meeting.delivery === 'Online' ? 1 : 0,
      meeting.location ?? '',
    ]),
  ]);
  return `${VERSION}.${toBase64Url(JSON.stringify(packed))}`;
}

// Returns null for anything that is not a well-formed payload. A link can be mangled by a
// chat app or edited by hand, so nothing in it is trusted.
export function decodeSchedule(payload: string): ScheduleEntry[] | null {
  const [version, body] = payload.split('.');
  if (Number(version) !== VERSION || !body) return null;

  let packed: unknown;
  try {
    packed = JSON.parse(fromBase64Url(body));
  } catch {
    return null;
  }
  if (!Array.isArray(packed) || packed.length === 0 || packed.length > 40) return null;

  const entries: ScheduleEntry[] = [];
  for (const [index, item] of packed.entries()) {
    if (!Array.isArray(item) || item.length !== 6) return null;
    const [code, name, label, registrationCode, instructor, packedMeetings] = item as unknown[];
    const strings = [code, name, label, registrationCode, instructor];
    if (!strings.every((value) => typeof value === 'string' && value.length <= 200)) return null;
    if (!code || !Array.isArray(packedMeetings) || packedMeetings.length > 20) return null;

    const meetings: Meeting[] = [];
    for (const packedMeeting of packedMeetings) {
      if (!Array.isArray(packedMeeting) || packedMeeting.length !== 5) return null;
      const [day, start, end, online, location] = packedMeeting as unknown[];
      if (!Number.isInteger(day) || !DAYS_OF_WEEK[day as number]) return null;
      if (!Number.isInteger(start) || !Number.isInteger(end)) return null;
      if (typeof location !== 'string' || location.length > 200) return null;
      const startTime = minutesToTime(start as number);
      const endTime = minutesToTime(end as number);
      if (!isValidTime(startTime) || !isValidTime(endTime)) return null;
      if ((end as number) <= (start as number)) return null;
      meetings.push({
        day: DAYS_OF_WEEK[day as number],
        start: startTime,
        end: endTime,
        delivery: online === 1 ? 'Online' : 'In-person',
        location: location || undefined,
      });
    }

    const courseId = `${(code as string).replace(/\s+/g, '').toUpperCase()}`;
    entries.push({
      course: { id: courseId, code: code as string, name: name as string },
      section: {
        id: `shared-${index}-${courseId}-${label as string}`,
        label: (label as string) || undefined,
        registrationCode: (registrationCode as string) || undefined,
        instructor: (instructor as string) || undefined,
        meetings,
      },
    });
  }
  return entries;
}
