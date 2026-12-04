import { IsOptional } from 'class-validator';
import { IsDay } from '../decorators/is-day.decorator.js';

export class DateRangeQueryDto {
  @IsOptional()
  @IsDay()
  from?: string;

  @IsOptional()
  @IsDay()
  to?: string;
}
