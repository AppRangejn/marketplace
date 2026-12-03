import * as yup from 'yup';
import { MSG } from './messages';

export interface PriceRangeValues {
  minPrice: number | '';
  maxPrice: number | '';
}

const optionalPrice = yup
  .number()
  .transform((v, orig) => (orig === '' || orig === null ? undefined : v))
  .typeError(MSG.number)
  .min(0, MSG.nonNegative);

export const priceRangeSchema = yup.object({
  minPrice: optionalPrice,
  maxPrice: optionalPrice.test(
    'gte-min',
    'Має бути не менше мінімальної',
    function (max) {
      const min = this.parent.minPrice as number | undefined;
      return max === undefined || min === undefined || max >= min;
    },
  ),
});

export const MAX_RANGE_DAYS = 366;

export interface DateRangeValues {
  from: string;
  to: string;
}

export const dateRangeSchema = yup.object({
  from: yup.string().required(MSG.required),
  to: yup
    .string()
    .required(MSG.required)
    .test('after-from', 'Кінцева дата раніше початкової', function (to) {
      const from = this.parent.from as string | undefined;
      return !to || !from || to >= from;
    })
    .test(
      'max-range',
      `Період не довший за ${MAX_RANGE_DAYS} днів`,
      function (to) {
        const from = this.parent.from as string | undefined;
        return (
          !to ||
          !from ||
          (Date.parse(to) - Date.parse(from)) / 86_400_000 < MAX_RANGE_DAYS
        );
      },
    ),
});
