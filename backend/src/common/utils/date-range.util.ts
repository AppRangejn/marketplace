import { BadRequestException } from '@nestjs/common';

const DAY_MS = 86_400_000;

export interface DateRange {
  from: Date;
  to: Date;
  fromDay: string;
  toDay: string;
}

export function resolveDateRange(
  from: string | undefined,
  to: string | undefined,
  defaultDays: number,
  maxDays: number,
  timeZone: string,
): DateRange {
  const toDay = to ? to.slice(0, 10) : dayInZone(new Date(), timeZone);
  const fromDay = from ? from.slice(0, 10) : addDays(toDay, -(defaultDays - 1));

  if (fromDay > toDay) {
    throw new BadRequestException('"from" must be before "to"');
  }
  if (daysBetween(fromDay, toDay) + 1 > maxDays) {
    throw new BadRequestException(`Date range must not exceed ${maxDays} days`);
  }
  return {
    from: startOfDayInZone(fromDay, timeZone),
    to: endOfDayInZone(toDay, timeZone),
    fromDay,
    toDay,
  };
}

export function startOfDayInZone(day: string, timeZone: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  const wallClock = Date.UTC(y, m - 1, d);
  let utc = wallClock - zoneOffsetMs(new Date(wallClock), timeZone);
  const corrected = wallClock - zoneOffsetMs(new Date(utc), timeZone);
  if (corrected !== utc) utc = corrected;
  return new Date(utc);
}

export function endOfDayInZone(day: string, timeZone: string): Date {
  return new Date(startOfDayInZone(addDays(day, 1), timeZone).getTime() - 1);
}

export function dayInZone(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

function zoneOffsetMs(date: Date, timeZone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    })
      .formatToParts(date)
      .map((p) => [p.type, Number(p.value)]),
  ) as Record<string, number>;
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

function addDays(day: string, days: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

function daysBetween(fromDay: string, toDay: string): number {
  const toUtc = (day: string) => {
    const [y, m, d] = day.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(toDay) - toUtc(fromDay)) / DAY_MS);
}
