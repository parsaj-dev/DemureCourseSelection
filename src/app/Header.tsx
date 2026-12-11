import { ActionIcon, Tooltip, useComputedColorScheme, useMantineColorScheme } from '@mantine/core';
import { IconBrandGithub, IconMoon, IconSun } from '@tabler/icons-react';
import { useScheduleStore } from '../store/scheduleStore';
import { REPO_URL } from './links';
import { routeHref, type Route } from './router';
import classes from './Header.module.css';

interface HeaderProps {
  route: Route;
}

function Header({ route }: HeaderProps) {
  const { setColorScheme } = useMantineColorScheme();
  const scheme = useComputedColorScheme('light');
  const savedCount = useScheduleStore((s) => s.favorites.length);

  const links: Array<{ route: Route; label: string }> = [
    { route: { name: 'planner' }, label: 'Planner' },
    { route: { name: 'saved' }, label: savedCount > 0 ? `Saved (${savedCount})` : 'Saved' },
    { route: { name: 'about' }, label: 'How it works' },
  ];

  return (
    <header className={classes.header}>
      <div className={classes.inner}>
        <a href={routeHref({ name: 'planner' })} className={classes.brand}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <rect x="2" y="3" width="5" height="9" rx="1.5" fill="var(--course-0)" />
            <rect x="9.5" y="7" width="5" height="12" rx="1.5" fill="var(--course-1)" />
            <rect x="17" y="3" width="5" height="6" rx="1.5" fill="var(--course-2)" />
            <rect x="17" y="12" width="5" height="9" rx="1.5" fill="var(--course-3)" />
          </svg>
          <span>DemureCS</span>
        </a>
        <nav className={classes.nav} aria-label="Main">
          {links.map((link) => (
            <a
              key={link.route.name}
              href={routeHref(link.route)}
              className={classes.link}
              aria-current={route.name === link.route.name ? 'page' : undefined}
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className={classes.tools}>
          <Tooltip label="Source on GitHub">
            <ActionIcon
              component="a"
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              variant="subtle"
              color="gray"
              size="lg"
              aria-label="Source on GitHub"
            >
              <IconBrandGithub size={19} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label={scheme === 'dark' ? 'Light theme' : 'Dark theme'}>
            <ActionIcon
              variant="subtle"
              color="gray"
              size="lg"
              onClick={() => setColorScheme(scheme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle color scheme"
            >
              {scheme === 'dark' ? <IconSun size={19} /> : <IconMoon size={19} />}
            </ActionIcon>
          </Tooltip>
        </div>
      </div>
    </header>
  );
}

export default Header;
