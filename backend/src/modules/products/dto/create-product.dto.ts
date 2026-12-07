import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  MAX_PRODUCT_PRICE,
  MAX_PRODUCT_STOCK,
} from '../constants/products.constants.js';
import { IsOptionalNonNull } from '../../../common/decorators/index.js';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateProductDto {
  @Transform(trim)
  @IsString()
  @Length(2, 120)
  name: string;

  @Transform(trim)
  @IsString()
  @Length(1, 5000)
  description: string;

  @IsNumber({ maxDecimalPlaces: 2, allowNaN: false, allowInfinity: false })
  @Min(0.01)
  @Max(MAX_PRODUCT_PRICE)
  price: number;

  @IsInt()
  @Min(0)
  @Max(MAX_PRODUCT_STOCK)
  stock: number;

  @IsUUID()
  categoryId: string;

  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2048)
  imageUrl?: string | null;

  @IsOptionalNonNull()
  @IsBoolean()
  isActive?: boolean;
}
