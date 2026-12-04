import { describe, expect, it } from 'vitest';
import { sanitizeNextPath } from './auth';

describe('sanitizeNextPath', () => {
  it('defaults to /today when missing', () => {
    expect(sanitizeNextPath(null)).toBe('/today');
    expect(sanitizeNextPath(undefined)).toBe('/today');
    expect(sanitizeNextPath('')).toBe('/today');
  });

  it('allows relative app paths', () => {
    expect(sanitizeNextPath('/settings')).toBe('/settings');
    expect(sanitizeNextPath('/today?date=2026-01-01')).toBe('/today?date=2026-01-01');
  });

  it('rejects external and protocol-relative URLs', () => {
    expect(sanitizeNextPath('https://evil.example/phish')).toBe('/today');
    expect(sanitizeNextPath('//evil.example/phish')).toBe('/today');
    expect(sanitizeNextPath('today')).toBe('/today');
  });
});
