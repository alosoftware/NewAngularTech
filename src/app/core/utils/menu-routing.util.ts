import { MenuItem } from '../models/portal.models';

const ALWAYS_ALLOWED_ROUTES = new Set([
  '/dashboard',
  '/profile',
  '/template'
]);

export function normalizeRoutePath(path: string, fallback = ''): string {
  const rawPath = (path || '').trim().toLowerCase();
  if (!rawPath) {
    return fallback;
  }

  const [pathname] = rawPath.split('?');
  if (!pathname) {
    return fallback;
  }

  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const aliasMap: Record<string, string> = {
    '/api-keys': '/chiavi-api',
    '/smtp': '/smtp-settings'
  };
  if (aliasMap[normalized]) {
    return aliasMap[normalized];
  }
  if (normalized === '/') {
    return fallback || normalized;
  }
  return normalized.replace(/\/+$/g, '') || fallback;
}

export function menuUrlToRoute(url: string, fallback = ''): string {
  const rawUrl = (url || '').trim().toLowerCase();
  if (!rawUrl) {
    return fallback;
  }

  const [path, queryString = ''] = rawUrl.split('?');
  const params = new URLSearchParams(queryString);
  const mapping: Record<string, string> = {
    'dashboard.php': '/dashboard',
    'calendario.php': '/calendario',
    'organizzazioni.php': '/organizzazioni',
    'admin-users.php': '/admin-users',
    'admin-profiles.php': '/admin-profiles',
    'admin-menus.php': '/admin-menus',
    'admin-ordinemenu.php': '/admin-ordinemenu',
    'api-keys.php': '/chiavi-api',
    'chiavi-api.php': '/chiavi-api',
    'preferiti.php': '/preferiti',
    'cronologia.php': '/cronologia',
    'database-backup.php': '/database-backup',
    'auth-settings.php': '/auth-settings',
    'profile.php': '/profile',
    'template.php': '/template',
    '#test-ui': '/test-ui',
    'system-versions.php': '/system-versions',
    'application-logs.php': '/application-logs',
    'privacy.php': '/privacy',
    'gdpr.php': '/gdpr',
    'smtp.php': '/smtp-settings',
    'smtp-settings.php': '/smtp-settings'
  };

  if (path === 'system-page.php') {
    const type = (params.get('type') || '').toLowerCase();
    if (type === 'api') {
      return '/chiavi-api';
    }
    if (type === 'smtp') {
      return '/smtp-settings';
    }
  }

  if (mapping[path]) {
    return mapping[path];
  }
  if (path.startsWith('/')) {
    return normalizeRoutePath(path, fallback);
  }

  const slug = path
    .replace(/\.php$/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug ? `/${slug}` : fallback;
}

export function routeAlwaysAllowed(routePath: string): boolean {
  return ALWAYS_ALLOWED_ROUTES.has(normalizeRoutePath(routePath, ''));
}

export function routeAllowedByMenu(menu: MenuItem[], routePath: string): boolean {
  const normalizedRoute = normalizeRoutePath(routePath, '');
  if (!normalizedRoute) {
    return false;
  }
  if (routeAlwaysAllowed(normalizedRoute)) {
    return true;
  }
  return menu.some((item) => menuUrlToRoute(item.url, '') === normalizedRoute);
}
