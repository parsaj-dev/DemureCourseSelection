import { describe, it, expect } from 'vitest';
import { sectionDays, sectionDeliveryMode, allMeetings } from './section';
import type { Meeting, Section } from './types';

const meeting = (day: Meeting['day'], delivery: Meeting['delivery']): Meeting => ({
  day,
  start: '09:00',
  end: '10:00',
  delivery,
});

const section = (id: string, meetings: Meeting[]): Section => ({ id, meetings });

describe('sectionDeliveryMode', () => {
  it('returns None for a section with no meetings', () => {
    expect(sectionDeliveryMode(section('a', []))).toBe('None');
  });

  it('returns Online or In-person when all meetings agree', () => {
    expect(sectionDeliveryMode(section('a', [meeting('Monday', 'Online')]))).toBe('Online');
    expect(sectionDeliveryMode(section('a', [meeting('Monday', 'In-person')]))).toBe('In-person');
  });

  it('returns Hybrid when meetings mix delivery', () => {
    const s = section('a', [meeting('Monday', 'Online'), meeting('Wednesday', 'In-person')]);
    expect(sectionDeliveryMode(s)).toBe('Hybrid');
  });
});

describe('sectionDays and allMeetings', () => {
  it('collects the distinct days a section meets', () => {
    const s = section('a', [meeting('Monday', 'Online'), meeting('Monday', 'In-person')]);
    expect([...sectionDays(s)]).toEqual(['Monday']);
  });

  it('flattens meetings across sections', () => {
    const a = section('a', [meeting('Monday', 'Online')]);
    const b = section('b', [meeting('Tuesday', 'In-person'), meeting('Friday', 'Online')]);
    expect(allMeetings([a, b])).toHaveLength(3);
  });
});
