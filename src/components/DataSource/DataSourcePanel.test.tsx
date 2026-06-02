import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MantineProvider } from '@mantine/core';
import DataSourcePanel from './DataSourcePanel';
import { useScheduleStore } from '../../store/scheduleStore';
import { GENERIC_CSV_HEADER } from '../../domain/import/genericCsv';

const renderPanel = () =>
  render(
    <MantineProvider>
      <DataSourcePanel />
    </MantineProvider>,
  );

describe('DataSourcePanel', () => {
  beforeEach(() => {
    localStorage.clear();
    useScheduleStore.setState({ courses: [], selectedCourseIds: new Set(), result: null });
  });

  it('loads the bundled sample data', async () => {
    const user = userEvent.setup();
    renderPanel();
    await user.click(screen.getByRole('radio', { name: 'Sample' }));
    await user.click(screen.getByRole('button', { name: /Load sample data/ }));
    expect(useScheduleStore.getState().courses.length).toBeGreaterThan(0);
  });

  it('imports pasted generic CSV', async () => {
    const user = userEvent.setup();
    renderPanel();
    await user.click(screen.getByRole('radio', { name: 'Paste' }));

    const csv = [GENERIC_CSV_HEADER, 'Intro,CS 101,A,Monday,09:00,10:00,Online,,'].join('\n');
    await user.type(screen.getByLabelText('Paste CSV data'), csv);
    await user.click(screen.getByRole('button', { name: /Import pasted data/ }));

    expect(useScheduleStore.getState().courses.map((c) => c.id)).toEqual(['CS101']);
  });

  it('surfaces import errors', async () => {
    const user = userEvent.setup();
    renderPanel();
    await user.click(screen.getByRole('radio', { name: 'Paste' }));
    await user.type(screen.getByLabelText('Paste CSV data'), 'Course,Code\nIntro,CS 101');
    await user.click(screen.getByRole('button', { name: /Import pasted data/ }));
    expect(screen.getByText(/Could not import data/)).toBeInTheDocument();
  });
});
