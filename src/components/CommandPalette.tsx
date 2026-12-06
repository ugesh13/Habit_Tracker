'use client';

import { Command } from 'cmdk';
import { useTheme } from 'next-themes';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { COMMANDS, demoCommands, filterCommands, isDemoPath, isPaletteShortcut, type CommandItem } from '@/lib/commands';
import { resetDemoState } from '@/lib/demo/store';

export const OPEN_COMMAND_PALETTE_EVENT = 'rhythm:open-command-palette';

export function CommandPalette() {
  const router = useRouter();
  const pathname = usePathname();
  const commands = useMemo(() => (isDemoPath(pathname) ? demoCommands(COMMANDS) : COMMANDS), [pathname]);
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const filtered = useMemo(() => filterCommands(commands, query), [commands, query]);
  const navCommands = useMemo(() => filtered.filter((c) => c.group === 'Navigation'), [filtered]);
  const actionCommands = useMemo(() => filtered.filter((c) => c.group === 'Actions'), [filtered]);

  function openPalette() {
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setOpen(true);
  }

  function closePalette() {
    setOpen(false);
    setQuery('');
    const target = previousFocusRef.current;
    previousFocusRef.current = null;
    if (target) {
      requestAnimationFrame(() => target.focus());
    }
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.isComposing) return;
      if (!isPaletteShortcut(e)) return;
      e.preventDefault();
      setOpen((prev) => {
        if (prev) {
          setQuery('');
          const target = previousFocusRef.current;
          previousFocusRef.current = null;
          if (target) requestAnimationFrame(() => target.focus());
          return false;
        }
        previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        return true;
      });
    }

    function onOpenEvent() {
      openPalette();
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpenEvent);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpenEvent);
    };
  }, []);

  function runCommand(cmd: CommandItem) {
    setOpen(false);
    setQuery('');
    previousFocusRef.current = null;
    if (cmd.href) {
      router.push(cmd.href);
      return;
    }
    if (cmd.actionId === 'toggle-theme') {
      setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
      return;
    }
    if (cmd.actionId === 'reset-demo') {
      resetDemoState();
    }
  }

  return (
    <Command.Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          closePalette();
        } else {
          openPalette();
        }
      }}
      shouldFilter={false}
      label="Command palette"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-[15vh] backdrop-blur-sm motion-reduce:transition-none"
    >
      <div className="w-[calc(100vw-2rem)] max-w-lg overflow-hidden rounded-card border border-hairline bg-paper text-ink shadow-2xl dark:border-dark-hairline dark:bg-dark-surface dark:text-dark-text motion-reduce:animate-none motion-reduce:transition-none">
        <div className="flex items-center border-b border-hairline px-3 dark:border-dark-hairline">
          <SearchIcon className="mr-2 h-4 w-4 shrink-0 text-ink/45 dark:text-dark-text/45" />
          <Command.Input
            value={query}
            onValueChange={setQuery}
            placeholder="Search or jump to…"
            aria-label="Search commands"
            className="w-full bg-transparent py-3 text-sm text-ink placeholder:text-ink/45 focus:outline-none dark:text-dark-text dark:placeholder:text-dark-text/45"
          />
          <kbd className="hidden rounded border border-hairline px-1.5 py-0.5 text-[11px] text-ink/50 dark:border-dark-hairline dark:text-dark-text/50 sm:inline-block">
            Esc
          </kbd>
        </div>

        <Command.List
          aria-label="Commands"
          className="max-h-72 overflow-y-auto p-2"
        >
          <Command.Empty className="py-6 text-center text-sm text-ink/50 dark:text-dark-text/50">
            No results
          </Command.Empty>

          {navCommands.length > 0 && (
            <Command.Group
              heading="Navigation"
              className="text-xs font-medium text-ink/45 dark:text-dark-text/45 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5"
            >
              {navCommands.map((cmd) => (
                <Command.Item
                  key={cmd.id}
                  value={cmd.id}
                  onSelect={() => runCommand(cmd)}
                  className="flex cursor-pointer items-center justify-between rounded-card px-3 py-2 text-sm text-ink aria-selected:bg-sage/15 aria-selected:text-sage-dark dark:text-dark-text dark:aria-selected:bg-sage/20 dark:aria-selected:text-sage-light"
                >
                  <span>{cmd.label}</span>
                  {cmd.href && (
                    <span className="text-xs text-ink/40 dark:text-dark-text/40">{cmd.href}</span>
                  )}
                </Command.Item>
              ))}
            </Command.Group>
          )}

          {actionCommands.length > 0 && (
            <Command.Group
              heading="Actions"
              className="mt-1 text-xs font-medium text-ink/45 dark:text-dark-text/45 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5"
            >
              {actionCommands.map((cmd) => (
                <Command.Item
                  key={cmd.id}
                  value={cmd.id}
                  onSelect={() => runCommand(cmd)}
                  className="flex cursor-pointer items-center justify-between rounded-card px-3 py-2 text-sm text-ink aria-selected:bg-sage/15 aria-selected:text-sage-dark dark:text-dark-text dark:aria-selected:bg-sage/20 dark:aria-selected:text-sage-light"
                >
                  <span>{cmd.label}</span>
                  {cmd.shortcut && (
                    <kbd className="rounded border border-hairline px-1.5 py-0.5 text-[11px] text-ink/50 dark:border-dark-hairline dark:text-dark-text/50">
                      {cmd.shortcut}
                    </kbd>
                  )}
                </Command.Item>
              ))}
            </Command.Group>
          )}
        </Command.List>
      </div>
    </Command.Dialog>
  );
}

function SearchIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" strokeLinecap="round" />
    </svg>
  );
}
