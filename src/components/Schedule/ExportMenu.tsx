import { Menu, Button } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconDownload,
  IconCalendarPlus,
  IconFileText,
  IconCopy,
  IconCheck,
  IconPhoto,
} from '@tabler/icons-react';
import type { ScheduleEntry } from '../../scheduling/types';
import { scheduleToIcs } from '../../export/ics';
import { scheduleToCsv, scheduleCrns } from '../../export/schedule';
import { downloadTextFile } from '../../lib/file';

interface ExportMenuProps {
  entries: ScheduleEntry[];
  color?: string;
  // Optional image export, supplied where a rendered calendar is available to capture.
  onSaveImage?: () => void;
}

// Export actions for a single schedule, shared by the calendar and the saved-schedules view.
export function ExportMenu({ entries, color, onSaveImage }: ExportMenuProps) {
  const copyCrns = () => {
    const crns = scheduleCrns(entries);
    if (crns.length === 0) {
      notifications.show({
        title: 'No CRNs',
        message: 'This schedule has no CRNs',
        color: 'yellow',
      });
      return;
    }
    navigator.clipboard
      .writeText(crns.join(', '))
      .then(() =>
        notifications.show({
          title: 'Copied',
          message: `${crns.length} CRNs copied`,
          color: 'green',
          icon: <IconCheck size="1.1rem" />,
          autoClose: 2000,
        }),
      )
      .catch(() => notifications.show({ title: 'Failed to copy', message: 'CRNs', color: 'red' }));
  };

  return (
    <Menu shadow="md" position="bottom-end" withinPortal>
      <Menu.Target>
        <Button size="xs" variant="light" color={color} leftSection={<IconDownload size={14} />}>
          Export
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item
          leftSection={<IconCalendarPlus size={14} />}
          onClick={() => downloadTextFile('schedule.ics', scheduleToIcs(entries), 'text/calendar')}
        >
          Calendar file (.ics)
        </Menu.Item>
        <Menu.Item
          leftSection={<IconFileText size={14} />}
          onClick={() => downloadTextFile('schedule.csv', scheduleToCsv(entries), 'text/csv')}
        >
          Spreadsheet (.csv)
        </Menu.Item>
        <Menu.Item leftSection={<IconCopy size={14} />} onClick={copyCrns}>
          Copy all CRNs
        </Menu.Item>
        {onSaveImage && (
          <Menu.Item leftSection={<IconPhoto size={14} />} onClick={onSaveImage}>
            Picture (.png)
          </Menu.Item>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}

export default ExportMenu;
