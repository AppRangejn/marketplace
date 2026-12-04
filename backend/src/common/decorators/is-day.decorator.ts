import { applyDecorators } from '@nestjs/common';
import { IsISO8601, Matches } from 'class-validator';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const IsDay = () =>
  applyDecorators(
    Matches(DAY, { message: '$property must be a date in YYYY-MM-DD format' }),
    IsISO8601({ strict: true }),
  );
