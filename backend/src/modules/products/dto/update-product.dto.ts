import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { MAX_PRODUCT_STOCK } from '../constants/products.constants.js';
import { CreateProductDto } from './create-product.dto.js';

export class UpdateProductDto extends PartialType(CreateProductDto) {
  @ApiPropertyOptional({
    description:
      'Stock the admin saw before editing. When set together with stock, the update fails with 409 if stock changed meanwhile (e.g. a purchase).',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_PRODUCT_STOCK)
  expectedStock?: number;
}
