import { ValidateIf } from 'class-validator';

/**
 * Like @IsOptional(), but only an omitted field is skipped: null is still validated (and rejected
 * by the type validators that follow). For optional fields whose DB column is NOT NULL.
 */
export const IsOptionalNonNull = () =>
  ValidateIf((_obj: object, value: unknown) => value !== undefined);
