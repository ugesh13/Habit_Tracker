export type NavIconKey =
  | 'sun'
  | 'calendar'
  | 'routine'
  | 'insights'
  | 'compass'
  | 'constellation'
  | 'recovery'
  | 'settings';

export interface AppNavItem {
  href: string;
  navLabel: string;
  commandLabel?: string;
  keywords: string[];
  iconKey: NavIconKey;
}

export const APP_NAV_ITEMS: AppNavItem[] = [
  { href: '/today', navLabel: 'Dashboard', commandLabel: 'Today', keywords: ['dashboard', 'home', 'today'], iconKey: 'sun' },
  { href: '/calendar', navLabel: 'Calendar', keywords: ['heatmap', 'history', 'month'], iconKey: 'calendar' },
  { href: '/routines', navLabel: 'Routines', keywords: ['morning', 'evening', 'schedule'], iconKey: 'routine' },
  { href: '/insights', navLabel: 'Insights', keywords: ['analytics', 'charts', 'trends'], iconKey: 'insights' },
  { href: '/discover', navLabel: 'Discover', keywords: ['templates', 'explore', 'starter'], iconKey: 'compass' },
  { href: '/constellation', navLabel: 'Constellation', keywords: ['stars', 'links', 'graph'], iconKey: 'constellation' },
  { href: '/recovery', navLabel: 'Recovery', keywords: ['friction', 'reset', 'missed'], iconKey: 'recovery' },
  { href: '/settings', navLabel: 'Settings', keywords: ['preferences', 'profile', 'export', 'account'], iconKey: 'settings' },
];

export type CommandGroup = 'Navigation' | 'Actions';
export type CommandActionId = 'toggle-theme' | 'reset-demo';

interface CommandBase {
  id: string;
  label: string;
  group: CommandGroup;
  keywords: string[];
  shortcut?: string;
}

export type CommandItem =
  | (CommandBase & { href: string; actionId?: never })
  | (CommandBase & { actionId: CommandActionId; href?: never });

export const COMMANDS: CommandItem[] = [
  ...APP_NAV_ITEMS.map((item) => ({
    id: `nav-${item.href.slice(1)}`,
    label: item.commandLabel ?? item.navLabel,
    group: 'Navigation' as const,
    keywords: item.keywords,
    href: item.href,
  })),
  {
    id: 'nav-review',
    label: 'Weekly review',
    group: 'Navigation',
    keywords: ['weekly', 'review', 'summary'],
    href: '/review',
  },
  {
    id: 'nav-report',
    label: 'Monthly report',
    group: 'Navigation',
    keywords: ['monthly', 'report', 'summary'],
    href: '/report',
  },
  {
    id: 'action-new-habit',
    label: 'New habit',
    group: 'Actions',
    keywords: ['create', 'add', 'habit'],
    href: '/habits/new',
  },
  {
    id: 'action-toggle-theme',
    label: 'Toggle light/dark theme',
    group: 'Actions',
    keywords: ['theme', 'dark', 'light', 'mode', 'appearance'],
    actionId: 'toggle-theme',
  },
];

const GROUP_ORDER: Record<CommandGroup, number> = {
  Navigation: 0,
  Actions: 1,
};

/**
 * Filters and ranks commands by query:
 * - empty query returns all commands in group order
 * - label-prefix matches rank first, then label-substring, then keyword matches
 */
export function filterCommands(commands: CommandItem[], query: string): CommandItem[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return [...commands].sort((a, b) => GROUP_ORDER[a.group] - GROUP_ORDER[b.group]);
  }

  const scored: Array<{ item: CommandItem; tier: number; index: number }> = [];

  commands.forEach((item, index) => {
    const label = item.label.toLowerCase();
    if (label.startsWith(q)) {
      scored.push({ item, tier: 0, index });
      return;
    }
    if (label.includes(q)) {
      scored.push({ item, tier: 1, index });
      return;
    }
    if (item.keywords.some((kw) => kw.toLowerCase().includes(q))) {
      scored.push({ item, tier: 2, index });
    }
  });

  scored.sort((a, b) => a.tier - b.tier || GROUP_ORDER[a.item.group] - GROUP_ORDER[b.item.group] || a.index - b.index);
  return scored.map((entry) => entry.item);
}

export interface ShortcutKeyEvent {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

export function isPaletteShortcut(e: ShortcutKeyEvent): boolean {
  if (e.altKey || e.shiftKey) return false;
  if (!e.metaKey && !e.ctrlKey) return false;
  return e.key.toLowerCase() === 'k';
}

/** Pages that exist in the no-login demo, keyed by their real-app path. */
export const DEMO_PATHS: Record<string, string> = {
  '/today': '/demo',
  '/calendar': '/demo/calendar',
  '/insights': '/demo/insights',
  '/constellation': '/demo/constellation',
};

export function isDemoPath(pathname: string | null | undefined): boolean {
  return pathname === '/demo' || !!pathname?.startsWith('/demo/');
}

/**
 * Commands for demo mode: only pages the demo has, re-pointed at /demo/*, plus a reset action.
 * Pages that need an account (routines, settings, new habit, ...) are left out.
 */
export function demoCommands(commands: CommandItem[]): CommandItem[] {
  const mapped: CommandItem[] = [];
  for (const c of commands) {
    if (c.href) {
      const demoHref = DEMO_PATHS[c.href];
      if (demoHref) mapped.push({ ...c, href: demoHref });
    } else {
      mapped.push(c);
    }
  }
  mapped.push({ id: 'action-reset-demo', label: 'Reset demo data', group: 'Actions', keywords: ['reset', 'restart', 'demo', 'clear'], actionId: 'reset-demo' });
  return mapped;
}
