import { PartialType } from '@nestjs/swagger';
import { CreateCategoryDto } from './create-category.dto.js';

export class UpdateCategoryDto extends PartialType(CreateCategoryDto, {
  // omitted fields are skipped, null is validated (400, not a DB error)
  skipNullProperties: false,
}) {}
