import { describe, expect, it } from 'vitest';
import { COMMANDS, demoCommands, filterCommands, isDemoPath, isPaletteShortcut } from './commands';

describe('filterCommands', () => {
  it('returns all commands in group order when query is empty', () => {
    const res = filterCommands(COMMANDS, '');
    expect(res).toHaveLength(COMMANDS.length);
    const firstActionIdx = res.findIndex((c) => c.group === 'Actions');
    const lastNavIdx = res.map((c) => c.group).lastIndexOf('Navigation');
    expect(lastNavIdx).toBeLessThan(firstActionIdx);
  });

  it('ranks label-prefix matches first', () => {
    const res = filterCommands(COMMANDS, 'cal');
    expect(res[0]?.id).toBe('nav-calendar');
  });

  it('matches keywords when label does not match', () => {
    const res = filterCommands(COMMANDS, 'heatmap');
    expect(res.map((c) => c.id)).toContain('nav-calendar');
  });

  it('returns empty array when nothing matches', () => {
    expect(filterCommands(COMMANDS, 'zzzz')).toEqual([]);
  });

  it('matches case-insensitively', () => {
    const res = filterCommands(COMMANDS, 'THEME');
    expect(res.map((c) => c.id)).toContain('action-toggle-theme');
  });
});

describe('isPaletteShortcut', () => {
  it('matches Cmd+K', () => {
    expect(isPaletteShortcut({ key: 'k', metaKey: true, ctrlKey: false, altKey: false, shiftKey: false })).toBe(true);
    expect(isPaletteShortcut({ key: 'K', metaKey: true, ctrlKey: false, altKey: false, shiftKey: false })).toBe(true);
  });

  it('matches Ctrl+K', () => {
    expect(isPaletteShortcut({ key: 'k', metaKey: false, ctrlKey: true, altKey: false, shiftKey: false })).toBe(true);
  });

  it('rejects K alone without modifier', () => {
    expect(isPaletteShortcut({ key: 'k', metaKey: false, ctrlKey: false, altKey: false, shiftKey: false })).toBe(false);
  });

  it('rejects Ctrl+Shift+K', () => {
    expect(isPaletteShortcut({ key: 'K', metaKey: false, ctrlKey: true, altKey: false, shiftKey: true })).toBe(false);
  });

  it('rejects Alt+K or Ctrl+Alt+K', () => {
    expect(isPaletteShortcut({ key: 'k', metaKey: false, ctrlKey: false, altKey: true, shiftKey: false })).toBe(false);
    expect(isPaletteShortcut({ key: 'k', metaKey: false, ctrlKey: true, altKey: true, shiftKey: false })).toBe(false);
  });
});

describe('demoCommands', () => {
  const demo = demoCommands(COMMANDS);

  it('only points at pages that exist in the demo', () => {
    const hrefs = demo.filter((c) => c.href).map((c) => c.href);
    expect(hrefs.sort()).toEqual(['/demo', '/demo/calendar', '/demo/constellation', '/demo/insights']);
  });

  it('drops account-only commands and adds a reset action', () => {
    const ids = demo.map((c) => c.id);
    expect(ids).not.toContain('action-new-habit');
    expect(ids).not.toContain('nav-settings');
    expect(ids).toContain('action-reset-demo');
    expect(ids).toContain('action-toggle-theme');
  });

  it('keeps the real command list untouched', () => {
    expect(COMMANDS.map((c) => c.id)).not.toContain('action-reset-demo');
  });

  it('detects demo paths', () => {
    expect(isDemoPath('/demo')).toBe(true);
    expect(isDemoPath('/demo/calendar')).toBe(true);
    expect(isDemoPath('/today')).toBe(false);
    expect(isDemoPath('/demonstration')).toBe(false);
  });
});
