import { useEffect, useState } from 'react';

// The app is a static site on GitHub Pages, so routes live in the URL hash: no server
// rewrite rules needed, and a shared timetable link works from a cold load.

export type Route =
  | { name: 'planner' }
  | { name: 'saved' }
  | { name: 'about' }
  | { name: 'shared'; payload: string };

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, '');
  if (path === 'saved') return { name: 'saved' };
  if (path === 'about') return { name: 'about' };
  if (path.startsWith('t/')) return { name: 'shared', payload: path.slice(2) };
  return { name: 'planner' };
}

export function routeHref(route: Route): string {
  switch (route.name) {
    case 'saved':
      return '#/saved';
    case 'about':
      return '#/about';
    case 'shared':
      return `#/t/${route.payload}`;
    default:
      return '#/';
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash));

  useEffect(() => {
    const onChange = () => {
      setRoute(parseRoute(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return route;
}

export function navigate(route: Route): void {
  window.location.hash = routeHref(route);
}
