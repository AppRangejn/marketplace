import * as yup from 'yup';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_SIZE_MB,
  MAX_PRODUCT_PRICE,
  MAX_PRODUCT_STOCK,
} from '../constants/product.constants';
import { MSG } from './messages';

export type ImageSource = 'url' | 'file';

export interface ProductFormValues {
  name: string;
  description: string;
  price: number | '';
  stock: number | '';
  categoryId: string;
  isActive: boolean;
  imageSource: ImageSource;
  imageUrl: string;
  imageFile: File | null;
}

const HTTPS_URL = /^https:\/\/[^\s/$.?#].[^\s]*$/i;

const hasMaxTwoDecimals = (v: number | undefined) =>
  v === undefined || Math.round(v * 100) === v * 100;

export const createProductSchema = (initialImageUrl = '') =>
  yup.object({
    name: yup
      .string()
      .trim()
      .required(MSG.required)
      .min(2, MSG.min(2))
      .max(120, MSG.max(120)),
    description: yup
      .string()
      .trim()
      .required(MSG.required)
      .max(5000, MSG.max(5000)),
    price: yup
      .number()
      .typeError(MSG.number)
      .required(MSG.required)
      .positive(MSG.positive)
      .max(MAX_PRODUCT_PRICE, MSG.maxValue(MAX_PRODUCT_PRICE))
      .test('decimals', 'Не більше 2 знаків після коми', hasMaxTwoDecimals),
    stock: yup
      .number()
      .typeError(MSG.number)
      .required(MSG.required)
      .integer(MSG.integer)
      .min(0, MSG.nonNegative)
      .max(MAX_PRODUCT_STOCK, MSG.maxValue(MAX_PRODUCT_STOCK)),
    categoryId: yup.string().required('Оберіть категорію'),
    isActive: yup.boolean().required(),
    imageSource: yup.mixed<ImageSource>().oneOf(['url', 'file']).required(),
    imageUrl: yup
      .string()
      .trim()
      .max(2048, MSG.max(2048))
      .when('imageSource', {
        is: 'url',
        then: (s) =>
          s.test(
            'https-url',
            MSG.url,
            (v) => !v || v === initialImageUrl || HTTPS_URL.test(v),
          ),
      }),
    imageFile: yup
      .mixed<File>()
      .nullable()
      .test(
        'type',
        'Дозволені формати: JPEG, PNG, WEBP, GIF',
        (f) => !f || ALLOWED_IMAGE_TYPES.includes(f.type),
      )
      .test(
        'size',
        `Максимальний розмір ${MAX_IMAGE_SIZE_MB} МБ`,
        (f) => !f || f.size <= MAX_IMAGE_SIZE_MB * 1024 * 1024,
      ),
  });

export const productSchema = createProductSchema();

export const EMPTY_PRODUCT_FORM: ProductFormValues = {
  name: '',
  description: '',
  price: '',
  stock: '',
  categoryId: '',
  isActive: true,
  imageSource: 'url',
  imageUrl: '',
  imageFile: null,
};
