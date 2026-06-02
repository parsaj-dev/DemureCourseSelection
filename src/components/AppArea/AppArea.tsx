import { useMantineColorScheme, Paper, Container, Tabs, ActionIcon } from '@mantine/core';
import { CSSProperties, useState } from 'react';
import { IconMoon, IconSun } from '@tabler/icons-react';
import ConfigView from '../ConfigView/ConfigView';
import CalendarView from '../CalendarView/CalendarView';
import SavedView from '../SavedView/SavedView';
import { useScheduleStore } from '../../store/scheduleStore';
import { nord } from '../../theme/nord';

const containerStyle: CSSProperties = {
  display: 'flex',
  minHeight: '100vh',
  alignItems: 'center',
  justifyContent: 'center',
};

const paperWrapperStyle: CSSProperties = {
  position: 'relative',
};

const themeToggleStyle: CSSProperties = {
  position: 'absolute',
  top: '1.2rem',
  right: '1.4rem',
  zIndex: 1,
};

function AppArea() {
  const { colorScheme, toggleColorScheme } = useMantineColorScheme();
  const isDark = colorScheme === 'dark';
  const [activeTab, setActiveTab] = useState<string | null>('configView');
  const favoriteCount = useScheduleStore((s) => s.favorites.length);

  return (
    <Container style={containerStyle} fluid bg={isDark ? nord.night0 : nord.snow0}>
      <div style={paperWrapperStyle}>
        <Paper
          shadow="xl"
          p="xl"
          w="110rem"
          h="55rem"
          radius="lg"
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

          <Tabs
            value={activeTab}
            onChange={setActiveTab}
            color={nord.frost2}
            variant="pills"
            radius="md"
          >
            <Tabs.List>
              <Tabs.Tab value="configView">Config View</Tabs.Tab>
              <Tabs.Tab value="calendarView">Calendar View</Tabs.Tab>
              <Tabs.Tab value="savedView">
                Saved{favoriteCount > 0 ? ` (${favoriteCount})` : ''}
              </Tabs.Tab>
            </Tabs.List>

            <Tabs.Panel value="configView" my="lg" mx="xs">
              <ConfigView />
            </Tabs.Panel>
            <Tabs.Panel value="calendarView" my="lg" mx="xs">
              <CalendarView />
            </Tabs.Panel>
            <Tabs.Panel value="savedView" my="lg" mx="xs">
              <SavedView />
            </Tabs.Panel>
          </Tabs>
        </Paper>
      </div>
    </Container>
  );
}

export default AppArea;
