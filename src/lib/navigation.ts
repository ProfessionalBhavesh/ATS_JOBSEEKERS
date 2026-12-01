import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import type { Route } from '../types';

const routes: Route[] = ['/', '/upload', '/job-description', '/dashboard', '/jobs', '/skills'];
const titles: Record<Route, string> = {
  '/': 'Your next chapter starts here.',
  '/upload': 'Your resume',
  '/job-description': 'Your target role',
  '/dashboard': 'Your overview',
  '/jobs': 'Your job opportunities',
  '/skills': 'Your skill gap',
};

function currentRoute(): Route {
  const path = window.location.hash.replace(/^#/, '').split('?')[0] || '/';
  return routes.includes(path as Route) ? (path as Route) : '/';
}

export function navigate(route: Route) {
  if (currentRoute() !== route) window.location.hash = route;
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(currentRoute);
  const onHashChange = useCallback(() => setRoute(currentRoute()), []);
  useEffect(() => {
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [onHashChange]);
  useLayoutEffect(() => {
    document.title = `ATS Buddy — ${titles[route]}`;
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (!document.querySelector('dialog[open]')) {
      document.getElementById('page-title')?.focus({ preventScroll: true });
    }
  }, [route]);
  return route;
}
