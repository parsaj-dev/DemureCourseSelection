import { useState } from 'react';
import { Button, CopyButton, Menu } from '@mantine/core';
import {
  IconCalendarPlus,
  IconCheck,
  IconCopy,
  IconDownload,
  IconFileText,
  IconLink,
  IconPhoto,
} from '@tabler/icons-react';
import { scheduleToIcs } from '../../export/ics';
import { scheduleCrns, scheduleToCsv } from '../../export/schedule';
import { downloadTextFile } from '../../lib/file';
import type { ScheduleEntry } from '../../scheduling/types';
import { shareUrl } from '../../share/url';

interface ShareButtonProps {
  entries: ScheduleEntry[];
}

// Copies a link that carries the whole timetable in its hash, so it opens anywhere without
// an account or a server.
export function ShareButton({ entries }: ShareButtonProps) {
  return (
    <CopyButton value={shareUrl(entries)} timeout={2500}>
      {({ copied, copy }) => (
        <Button
          size="xs"
          variant="default"
          leftSection={copied ? <IconCheck size={15} /> : <IconLink size={15} />}
          onClick={copy}
        >
          {copied ? 'Link copied' : 'Share'}
        </Button>
      )}
    </CopyButton>
  );
}

interface ExportMenuProps {
  entries: ScheduleEntry[];
  // Image export, offered where a rendered timetable is available to capture.
  onSaveImage?: () => void;
}

export function ExportMenu({ entries, onSaveImage }: ExportMenuProps) {
  const [copied, setCopied] = useState(false);
  const codes = scheduleCrns(entries);

  const copyCodes = () => {
    void navigator.clipboard.writeText(codes.join(', ')).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  return (
    <Menu shadow="md" position="bottom-end" withinPortal closeOnItemClick={false}>
      <Menu.Target>
        <Button size="xs" variant="default" leftSection={<IconDownload size={15} />}>
          Export
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item
          leftSection={<IconCalendarPlus size={15} />}
          onClick={() => downloadTextFile('timetable.ics', scheduleToIcs(entries), 'text/calendar')}
        >
          Calendar file (.ics)
        </Menu.Item>
        <Menu.Item
          leftSection={<IconFileText size={15} />}
          onClick={() => downloadTextFile('timetable.csv', scheduleToCsv(entries), 'text/csv')}
        >
          Spreadsheet (.csv)
        </Menu.Item>
        {onSaveImage && (
          <Menu.Item leftSection={<IconPhoto size={15} />} onClick={onSaveImage}>
            Picture (.png)
          </Menu.Item>
        )}
        {codes.length > 0 && (
          <Menu.Item
            leftSection={copied ? <IconCheck size={15} /> : <IconCopy size={15} />}
            onClick={copyCodes}
          >
            {copied ? 'Copied' : 'Copy registration codes'}
          </Menu.Item>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}
