import { formatItemsCount, pluralize, shortId } from './format';
import {
  cleanParams,
  parseNumberParam,
  parsePositiveInt,
} from './query-params';
import {
  getErrorMessage,
  getErrorTitle,
  getFieldErrors,
  getStockShortages,
} from './errors';
import { lastDaysRange, toIsoDay } from './date';

describe('format', () => {
  it.each([
    [1, 'товар'],
    [3, 'товари'],
    [5, 'товарів'],
    [11, 'товарів'],
    [12, 'товарів'],
    [21, 'товар'],
    [24, 'товари'],
    [111, 'товарів'],
  ])('pluralize(%i) → %s', (n, expected) => {
    expect(pluralize(n, ['товар', 'товари', 'товарів'])).toBe(expected);
  });

  it('formats counts and short ids', () => {
    expect(formatItemsCount(2)).toBe('2 товари');
    expect(shortId('a1b2c3d4-0000-4000')).toBe('A1B2C3D4');
  });
});

describe('query params', () => {
  it('drops empty values', () => {
    expect(
      cleanParams({ a: 1, b: undefined, c: '', d: false, e: 0, f: 'x' }),
    ).toEqual({ a: 1, e: 0, f: 'x' });
  });

  it('parses numbers defensively', () => {
    expect(parseNumberParam('12.5')).toBe(12.5);
    expect(parseNumberParam('-1')).toBeUndefined();
    expect(parseNumberParam('abc')).toBeUndefined();
    expect(parseNumberParam(null)).toBeUndefined();
    expect(parsePositiveInt('3', 1)).toBe(3);
    expect(parsePositiveInt('0', 1)).toBe(1);
    expect(parsePositiveInt('2.5', 1)).toBe(1);
  });
});

describe('dates', () => {
  it('builds an inclusive range of the last N days', () => {
    const today = new Date(2026, 11, 3);
    expect(toIsoDay(today)).toBe('2026-12-03');
    expect(lastDaysRange(7, today)).toEqual({
      from: '2026-11-27',
      to: '2026-12-03',
    });
  });
});

describe('API errors', () => {
  const validation = {
    status: 400,
    data: {
      statusCode: 400,
      error: 'Bad Request',
      message: 'Validation failed',
      details: [{ field: 'email', errors: ['email must be an email'] }],
    },
  };

  it('maps backend validation details to Formik errors', () => {
    expect(getFieldErrors(validation)).toEqual({
      email: 'Введіть коректний email',
    });
  });

  it('extracts checkout stock shortages from a 409', () => {
    const conflict = {
      status: 409,
      data: {
        statusCode: 409,
        error: 'Conflict',
        message: 'Insufficient stock',
        details: {
          items: [
            {
              productId: 'p1',
              name: 'Mouse',
              requested: 3,
              available: 1,
              isActive: true,
            },
          ],
        },
      },
    };
    expect(getStockShortages(conflict)).toHaveLength(1);
    expect(getStockShortages(validation)).toEqual([]);
  });

  it('gives friendly titles and messages', () => {
    expect(getErrorTitle({ status: 'FETCH_ERROR', error: 'x' })).toBe(
      "Немає з'єднання",
    );
    expect(getErrorTitle({ status: 503, data: null })).toBe('Помилка сервера');
    expect(getErrorMessage(validation)).toBe(
      'Перевірте правильність заповнення полів',
    );
    expect(
      getErrorMessage({
        status: 409,
        data: { statusCode: 409, message: 'At most 99 units per product' },
      }),
    ).toBe('Не більше 99 шт. одного товару');
    expect(
      getErrorMessage({
        status: 400,
        data: { statusCode: 400, message: 'Some unknown english text' },
      }),
    ).toBe('Перевірте введені дані');
    expect(getErrorMessage({ status: 429, data: null })).toMatch(/забагато/i);
  });
});
