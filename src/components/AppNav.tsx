'use client';

import clsx from 'clsx';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { APP_NAV_ITEMS, DEMO_PATHS, type NavIconKey } from '@/lib/commands';
import { OPEN_COMMAND_PALETTE_EVENT } from '@/components/CommandPalette';

const NAV_ICONS: Record<NavIconKey, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  sun: SunIcon,
  calendar: CalendarIcon,
  routine: RoutineIcon,
  insights: InsightsIcon,
  compass: CompassIcon,
  constellation: ConstellationIcon,
  recovery: RecoveryIcon,
  settings: SettingsIcon,
};

const NAV_ITEMS = APP_NAV_ITEMS.map((item) => ({
  href: item.href,
  label: item.navLabel,
  icon: NAV_ICONS[item.iconKey],
}));

export function AppNav({ demo = false }: { demo?: boolean }) {
  const navItems = demo
    ? NAV_ITEMS.filter((i) => DEMO_PATHS[i.href]).map((i) => ({ ...i, href: DEMO_PATHS[i.href] }))
    : NAV_ITEMS;
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [shortcutLabel, setShortcutLabel] = useState('⌘K');

  useEffect(() => {
    const isMac = /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);
    setShortcutLabel(isMac ? '⌘K' : 'Ctrl K');
  }, []);

  // Close menu when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  function openCommandPalette() {
    setIsMobileMenuOpen(false);
    window.dispatchEvent(new CustomEvent(OPEN_COMMAND_PALETTE_EVENT));
  }

  return (
    <>
      {/* Mobile Top Header */}
      <header className="fixed inset-x-0 top-0 z-20 flex h-14 items-center justify-between border-b border-hairline bg-paper/95 px-4 backdrop-blur dark:border-dark-hairline dark:bg-dark-bg/95 md:hidden">
        <span className="font-display text-2xl text-sage-dark dark:text-sage-light">Rhythm</span>
        <button 
          onClick={() => setIsMobileMenuOpen(true)} 
          className="p-2 text-ink/70 focus:outline-none dark:text-dark-text/70"
          aria-label="Open menu"
        >
          <MenuIcon className="h-6 w-6" />
        </button>
      </header>

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 z-30 bg-black/20 backdrop-blur-sm md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar (Desktop & Mobile) */}
      <nav
        aria-label="Main"
        className={clsx(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-hairline bg-paper/95 p-5 transition-transform duration-300 backdrop-blur dark:border-dark-hairline dark:bg-dark-bg/95 md:w-60 md:translate-x-0",
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0 hidden md:flex"
        )}
        style={{ display: isMobileMenuOpen ? 'flex' : undefined }}
      >
        <div className="flex items-center justify-between md:block">
          <div>
            <span className="font-display px-2 py-3 text-3xl text-sage-dark dark:text-sage-light">Rhythm</span>
            <p className="hidden px-2 text-xs leading-5 text-ink/45 dark:text-dark-text/45 md:block">Small steps, held with care.</p>
          </div>
          <button 
            onClick={() => setIsMobileMenuOpen(false)} 
            className="p-2 text-ink/70 focus:outline-none dark:text-dark-text/70 md:hidden"
            aria-label="Close menu"
          >
            <CloseIcon className="h-6 w-6" />
          </button>
        </div>

        <button
          type="button"
          onClick={openCommandPalette}
          className="focus-ring mt-6 flex w-full items-center justify-between rounded-card border border-hairline bg-paper/70 px-3 py-2 text-left text-xs text-ink/60 transition-colors hover:bg-ink/[0.04] dark:border-dark-hairline dark:bg-dark-surface/70 dark:text-dark-text/60 dark:hover:bg-white/[0.04]"
        >
          <span className="truncate">Search or jump to…</span>
          <kbd className="ml-2 shrink-0 rounded border border-hairline px-1.5 py-0.5 text-[10px] font-medium text-ink/50 dark:border-dark-hairline dark:text-dark-text/50">
            {shortcutLabel}
          </kbd>
        </button>

        <ul className="mt-4 flex flex-col gap-1.5 overflow-y-auto md:mt-6">
          {navItems.map((item) => {
            const active = item.href === '/demo' ? pathname === '/demo' : pathname.startsWith(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={clsx(
                    'focus-ring flex items-center gap-3 rounded-card px-3 py-2.5 text-sm transition-colors',
                    active
                      ? 'bg-sage/10 font-medium text-sage dark:text-sage-light'
                      : 'text-ink/70 hover:bg-ink/[0.04] dark:text-dark-text/70 dark:hover:bg-white/[0.04]'
                  )}
                >
                  <item.icon className="h-5 w-5 shrink-0" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

function SunIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} {...props}>
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 2.5v3M12 18.5v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" />
    </svg>
  );
}
function CalendarIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} {...props}>
      <rect x="3.5" y="5" width="17" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3.5 10h17" />
    </svg>
  );
}
function RoutineIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} {...props}>
      <path d="M4 6h16M4 12h10M4 18h13" />
    </svg>
  );
}
function InsightsIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} {...props}>
      <path d="M4 20V10M12 20V4M20 20v-7" />
    </svg>
  );
}
function SettingsIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 13a7.97 7.97 0 000-2l2-1.6-2-3.4-2.4 1a8 8 0 00-1.7-1L15 3h-6l-.3 2.6a8 8 0 00-1.7 1l-2.4-1-2 3.4L4.6 11a7.97 7.97 0 000 2l-2 1.6 2 3.4 2.4-1a8 8 0 001.7 1L9 21h6l.3-2.6a8 8 0 001.7-1l2.4 1 2-3.4-2-1.6z" />
    </svg>
  );
}
function ConstellationIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} {...props}>
      <circle cx="6" cy="8" r="2" /><circle cx="17" cy="5" r="2" /><circle cx="15" cy="17" r="2" /><path d="m7.7 7 7.5-1M7.5 9.4l6 6M16.5 7l-1 8" />
    </svg>
  );
}
function RecoveryIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} {...props}>
      <path d="M4 12a8 8 0 1 0 2.3-5.7M4 5v5h5" />
    </svg>
  );
}

function CompassIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} {...props}>
      <circle cx="12" cy="12" r="10" />
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
    </svg>
  );
}

function MenuIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <line x1="3" y1="12" x2="21" y2="12"></line>
      <line x1="3" y1="6" x2="21" y2="6"></line>
      <line x1="3" y1="18" x2="21" y2="18"></line>
    </svg>
  );
}

function CloseIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
  );
}
