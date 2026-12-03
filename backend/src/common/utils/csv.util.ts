import { stringify } from 'csv-stringify/sync';

export function sanitizeCsvCell(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

export function toCsv<T extends Record<string, unknown>>(
  rows: T[],
  columns: Array<{ key: keyof T & string; header: string }>,
): string {
  const safeRows = rows.map((row) =>
    Object.fromEntries(
      Object.entries(row).map(([k, v]) => [k, sanitizeCsvCell(v)]),
    ),
  );
  return '﻿' + stringify(safeRows, { header: true, columns });
}
