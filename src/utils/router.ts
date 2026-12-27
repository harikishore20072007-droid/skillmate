export type AppRoute =
  | { kind: 'student' }
  | { kind: 'admin_login' }
  | { kind: 'admin'; section: AdminSection };

export type AdminSection =
  | 'overview'
  | 'students'
  | 'posts'
  | 'opportunities'
  | 'activity';

const ADMIN_SECTIONS = new Set<AdminSection>([
  'overview',
  'students',
  'posts',
  'opportunities',
  'activity',
]);

export function parseAppRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/admin/login') {
    return { kind: 'admin_login' };
  }
  if (clean === '/admin') {
    return { kind: 'admin', section: 'overview' };
  }
  if (clean.startsWith('/admin/')) {
    const rest = clean.slice('/admin/'.length).split('/')[0] as AdminSection;
    if (ADMIN_SECTIONS.has(rest)) {
      return { kind: 'admin', section: rest };
    }
    if (rest === ('reports' as AdminSection)) {
      return { kind: 'admin', section: 'posts' };
    }
    return { kind: 'admin', section: 'overview' };
  }
  return { kind: 'student' };
}

export function buildAdminPath(section: AdminSection): string {
  return section === 'overview' ? '/admin' : `/admin/${section}`;
}
