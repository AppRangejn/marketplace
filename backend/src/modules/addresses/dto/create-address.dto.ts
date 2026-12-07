import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';
import { IsOptionalNonNull } from '../../../common/decorators/index.js';
import { PHONE_PATTERN } from '../addresses.constants.js';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateAddressDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() || null : value,
  )
  @IsString()
  @MaxLength(50)
  label?: string | null;

  @Transform(trim)
  @IsString()
  @Length(2, 100)
  recipientName: string;

  @Transform(trim)
  @IsString()
  @Matches(PHONE_PATTERN, { message: 'phone must be a valid phone number' })
  phone: string;

  @Transform(trim)
  @IsString()
  @Length(2, 100)
  city: string;

  @Transform(trim)
  @IsString()
  @Length(3, 200)
  addressLine: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(20)
  postalCode?: string;

  @IsOptionalNonNull()
  @IsBoolean()
  isDefault?: boolean;
}
