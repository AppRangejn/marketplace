import { BadRequestException } from '@nestjs/common';
import { sanitizeCsvCell, toCsv } from './csv.util.js';
import { resolveDateRange } from './date-range.util.js';
import { parseDurationToMs } from './duration.util.js';
import { slugify } from './slug.util.js';

describe('utils', () => {
  it('parses durations', () => {
    expect(parseDurationToMs('15m')).toBe(900_000);
    expect(parseDurationToMs('7d')).toBe(604_800_000);
    expect(parseDurationToMs('30')).toBe(30_000);
    expect(() => parseDurationToMs('soon')).toThrow();
  });

  it('slugifies names', () => {
    expect(slugify('Phones & Tablets')).toBe('phones-tablets');
    expect(slugify('  Smart  Home ')).toBe('smart-home');
  });

  it('neutralises CSV formula injection', () => {
    expect(sanitizeCsvCell('=HYPERLINK("http://evil")')).toBe(
      `'=HYPERLINK("http://evil")`,
    );
    expect(sanitizeCsvCell('Normal')).toBe('Normal');
    expect(sanitizeCsvCell(5)).toBe(5);
    expect(
      toCsv([{ name: '+1' }], [{ key: 'name', header: 'Name' }]),
    ).toContain(`'+1`);
  });

  it('resolves a default date range and validates bounds', () => {
    const range = resolveDateRange(undefined, '2026-12-03', 30, 366);
    expect(range.from.toISOString()).toBe('2026-11-04T00:00:00.000Z');
    expect(range.to.toISOString()).toBe('2026-12-03T23:59:59.999Z');
    expect(() => resolveDateRange('2026-12-05', '2026-12-01', 30, 366)).toThrow(
      BadRequestException,
    );
    expect(() => resolveDateRange('2020-01-01', '2026-12-01', 30, 366)).toThrow(
      BadRequestException,
    );
  });
});
