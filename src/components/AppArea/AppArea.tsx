import { useMantineColorScheme, Paper, Box, Tabs, ActionIcon, Title, Group } from '@mantine/core';
import { CSSProperties, useState } from 'react';
import { IconMoon, IconSun } from '@tabler/icons-react';
import ConfigView from '../ConfigView/ConfigView';
import CalendarView from '../CalendarView/CalendarView';
import SavedView from '../SavedView/SavedView';
import { useScheduleStore } from '../../store/scheduleStore';
import { nord } from '../../theme/nord';

const themeToggleStyle: CSSProperties = {
  position: 'absolute',
  top: '1rem',
  right: '1rem',
  zIndex: 1,
};

function AppArea() {
  const { colorScheme, toggleColorScheme } = useMantineColorScheme();
  const isDark = colorScheme === 'dark';
  const [activeTab, setActiveTab] = useState<string | null>('configView');
  const favoriteCount = useScheduleStore((s) => s.favorites.length);
  const resultCount = useScheduleStore((s) => s.result?.schedules.length ?? 0);

  return (
    <Box
      mih="100vh"
      bg={isDark ? nord.night0 : nord.snow0}
      className="flex justify-center px-3 py-6 sm:px-6 sm:py-10"
    >
      <Paper
        shadow="xl"
        radius="lg"
        p="lg"
        pos="relative"
        w="100%"
        maw="90rem"
        c={isDark ? nord.snow0 : nord.night3}
        bg={isDark ? nord.night1 : nord.snow1}
      >
        <ActionIcon
          onClick={() => toggleColorScheme()}
          color={isDark ? nord.yellow : nord.frost3}
          variant="subtle"
          radius="xl"
          size={36}
          style={themeToggleStyle}
          aria-label="Toggle color scheme"
        >
          {isDark ? <IconSun size={24} /> : <IconMoon size={24} />}
        </ActionIcon>

        <Group mb="md" gap="xs" pr={48}>
          <Title order={3}>DemureCourseSelection</Title>
        </Group>

        <Tabs
          value={activeTab}
          onChange={setActiveTab}
          color={nord.frost2}
          variant="pills"
          radius="md"
        >
          <Tabs.List>
            <Tabs.Tab value="configView">1. Set up</Tabs.Tab>
            <Tabs.Tab value="calendarView">
              2. Schedules{resultCount > 0 ? ` (${resultCount})` : ''}
            </Tabs.Tab>
            <Tabs.Tab value="savedView">
              Saved{favoriteCount > 0 ? ` (${favoriteCount})` : ''}
            </Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel value="configView" my="lg" mx="xs">
            <ConfigView onGenerated={() => setActiveTab('calendarView')} />
          </Tabs.Panel>
          <Tabs.Panel value="calendarView" my="lg" mx="xs">
            <CalendarView />
          </Tabs.Panel>
          <Tabs.Panel value="savedView" my="lg" mx="xs">
            <SavedView />
          </Tabs.Panel>
        </Tabs>
      </Paper>
    </Box>
  );
}

export default AppArea;
