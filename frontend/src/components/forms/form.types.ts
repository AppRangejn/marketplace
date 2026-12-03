import type { FormikHelpers } from 'formik';

export type FormSubmitHandler<T> = (
  values: T,
  helpers: FormikHelpers<T>,
) => Promise<void> | void;
