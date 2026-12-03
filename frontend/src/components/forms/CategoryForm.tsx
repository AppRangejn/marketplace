import { Stack } from '@mui/material';
import { Form, Formik } from 'formik';
import { categorySchema, type CategoryFormValues } from '../../validation';
import { FormikTextField } from './FormikTextField';
import type { FormSubmitHandler } from './form.types';

export interface CategoryFormProps {
  formId: string;
  initialValues?: Partial<CategoryFormValues>;
  onSubmit: FormSubmitHandler<CategoryFormValues>;
}

const DEFAULTS: CategoryFormValues = { name: '', slug: '', description: '' };

export function CategoryForm({
  formId,
  initialValues,
  onSubmit,
}: CategoryFormProps) {
  return (
    <Formik<CategoryFormValues>
      initialValues={{ ...DEFAULTS, ...initialValues }}
      validationSchema={categorySchema}
      onSubmit={onSubmit}
    >
      <Form id={formId} noValidate>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <FormikTextField name="name" label="Назва" autoFocus />
          <FormikTextField
            name="slug"
            label="Slug (URL)"
            helperText="Залиште порожнім — згенерується з назви"
          />
          <FormikTextField
            name="description"
            label="Опис"
            multiline
            minRows={3}
          />
        </Stack>
      </Form>
    </Formik>
  );
}
