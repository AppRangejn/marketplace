import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsDefined, IsInt, Max, Min, ValidateIf } from 'class-validator';
import { MAX_PRODUCT_STOCK } from '../constants/products.constants.js';
import { CreateProductDto } from './create-product.dto.js';

export class UpdateProductDto extends PartialType(CreateProductDto, {
  skipNullProperties: false,
}) {
  @ApiPropertyOptional({
    description:
      'Stock the admin saw before editing. Required whenever stock is sent: the update fails with 409 if stock changed meanwhile (e.g. a purchase), so a stale form cannot overwrite it.',
  })
  @ValidateIf((dto: UpdateProductDto) => dto.stock !== undefined)
  @IsDefined({ message: 'expectedStock is required when stock is set' })
  @IsInt()
  @Min(0)
  @Max(MAX_PRODUCT_STOCK)
  expectedStock?: number;
}
