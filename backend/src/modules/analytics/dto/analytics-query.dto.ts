import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { DateRangeQueryDto } from '../../../common/dto/date-range-query.dto.js';
import {
  DEFAULT_TOP_PRODUCTS,
  MAX_TOP_PRODUCTS,
} from '../constants/analytics.constants.js';

export class TopProductsQueryDto extends DateRangeQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_TOP_PRODUCTS)
  limit: number = DEFAULT_TOP_PRODUCTS;
}
