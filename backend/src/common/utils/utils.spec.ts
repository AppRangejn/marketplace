import { BadRequestException } from '@nestjs/common';
import { sanitizeCsvCell, toCsv } from './csv.util.js';
import { resolveDateRange } from './date-range.util.js';
import { escapeLike } from './like.util.js';
import { toPrefixTsQuery } from '../../modules/products/products.service.js';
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

  it('transliterates Ukrainian names into a latin slug the API accepts', () => {
    expect(slugify('Розумний дім')).toBe('rozumnyi-dim');
    expect(slugify('Зарядні пристрої та кабелі')).toBe(
      'zariadni-prystroi-ta-kabeli',
    );
    expect(slugify('Crème brûlée')).toBe('creme-brulee');
    expect(slugify('Щ'.repeat(40))).toHaveLength(60);
    expect(slugify('🎧🎧')).toMatch(/^item-[0-9a-f]{8}$/);
    for (const name of ['Пʼять зірок', 'Аксесуари & ще', 'Їжак-2']) {
      expect(slugify(name)).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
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
    const range = resolveDateRange(undefined, '2026-12-03', 30, 366, 'UTC');
    expect(range.from.toISOString()).toBe('2026-11-04T00:00:00.000Z');
    expect(range.to.toISOString()).toBe('2026-12-03T23:59:59.999Z');
    expect(range).toMatchObject({ fromDay: '2026-11-04', toDay: '2026-12-03' });
    expect(() =>
      resolveDateRange('2026-12-05', '2026-12-01', 30, 366, 'UTC'),
    ).toThrow(BadRequestException);
    expect(() =>
      resolveDateRange('2020-01-01', '2026-12-01', 30, 366, 'UTC'),
    ).toThrow(BadRequestException);
  });

  it('uses the shop time zone for day boundaries, including DST changes', () => {
    const winter = resolveDateRange(
      '2026-12-03',
      '2026-12-03',
      30,
      366,
      'Europe/Kyiv',
    );
    expect(winter.from.toISOString()).toBe('2026-12-02T22:00:00.000Z');
    expect(winter.to.toISOString()).toBe('2026-12-03T21:59:59.999Z');

    const summer = resolveDateRange(
      '2026-07-01',
      '2026-07-01',
      30,
      366,
      'Europe/Kyiv',
    );
    expect(summer.from.toISOString()).toBe('2026-06-30T21:00:00.000Z');

    const dstSwitch = resolveDateRange(
      '2026-03-29',
      '2026-03-29',
      30,
      366,
      'Europe/Kyiv',
    );
    expect(dstSwitch.from.toISOString()).toBe('2026-03-28T22:00:00.000Z');
    expect(dstSwitch.to.toISOString()).toBe('2026-03-29T20:59:59.999Z');
  });

  it('escapes LIKE wildcards so search matches them literally', () => {
    expect(escapeLike('50%_off\\')).toBe('50\\%\\_off\\\\');
    expect(escapeLike('phone')).toBe('phone');
  });

  it('builds a safe prefix tsquery from user input', () => {
    expect(toPrefixTsQuery('Бездрот навушн')).toBe('бездрот:* & навушн:*');
    expect(toPrefixTsQuery("a' | b & !c")).toBe('a:* & b:* & c:*');
    expect(toPrefixTsQuery('%%%')).toBeNull();
  });
});
