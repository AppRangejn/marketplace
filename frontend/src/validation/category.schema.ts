import * as yup from 'yup';
import { MSG } from './messages';

export interface CategoryFormValues {
  name: string;
  slug: string;
  description: string;
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const categorySchema: yup.ObjectSchema<CategoryFormValues> = yup.object({
  name: yup
    .string()
    .trim()
    .required(MSG.required)
    .min(2, MSG.min(2))
    .max(60, MSG.max(60)),
  slug: yup
    .string()
    .trim()
    .default('')
    .max(60, MSG.max(60))
    .test(
      'slug',
      'Лише малі латинські літери, цифри та дефіси',
      (v) => !v || SLUG_PATTERN.test(v),
    )
    .test('slug-min', MSG.min(2), (v) => !v || v.length >= 2),
  description: yup.string().trim().max(500, MSG.max(500)).default(''),
});
