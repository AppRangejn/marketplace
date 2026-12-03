import { BadRequestException } from '@nestjs/common';

const DAY_MS = 86_400_000;

export interface DateRange {
  from: Date;
  to: Date;
}

export function resolveDateRange(
  from: string | undefined,
  to: string | undefined,
  defaultDays: number,
  maxDays: number,
): DateRange {
  const end = to ? endOfUtcDay(new Date(to)) : endOfUtcDay(new Date());
  const start = from
    ? startOfUtcDay(new Date(from))
    : startOfUtcDay(new Date(end.getTime() - (defaultDays - 1) * DAY_MS));

  if (start > end) throw new BadRequestException('"from" must be before "to"');
  if (end.getTime() - start.getTime() > maxDays * DAY_MS) {
    throw new BadRequestException(`Date range must not exceed ${maxDays} days`);
  }
  return { from: start, to: end };
}

export function startOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

export function endOfUtcDay(date: Date): Date {
  return new Date(startOfUtcDay(date).getTime() + DAY_MS - 1);
}
