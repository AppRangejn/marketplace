import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import type { FormikHelpers } from 'formik';
import { useState } from 'react';
import { useNotify } from '../../hooks/useNotify';
import {
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
} from '../../store/api/categoriesApi';
import type { Category, CategoryInput } from '../../types';
import { getErrorStatus, getFieldErrors } from '../../utils/errors';
import type { CategoryFormValues } from '../../validation';
import { CategoryForm } from '../forms/CategoryForm';

const FORM_ID = 'category-form';

export interface CategoryFormDialogProps {
  open: boolean;
  category: Category | null;
  onClose: () => void;
}

export function CategoryFormDialog({
  open,
  category,
  onClose,
}: CategoryFormDialogProps) {
  const [createCategory] = useCreateCategoryMutation();
  const [updateCategory] = useUpdateCategoryMutation();
  const notify = useNotify();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (
    values: CategoryFormValues,
    helpers: FormikHelpers<CategoryFormValues>,
  ) => {
    const input: CategoryInput = {
      name: values.name.trim(),
      description: values.description.trim() || undefined,
      slug: values.slug.trim() || undefined,
    };
    setSubmitting(true);
    const result = category
      ? await updateCategory({ id: category.id, ...input })
      : await createCategory(input);
    setSubmitting(false);
    if ('error' in result) {
      const fieldErrors = getFieldErrors(result.error);
      if (getErrorStatus(result.error) === 409)
        fieldErrors.name = 'Категорія з такою назвою або slug вже існує';
      helpers.setErrors(fieldErrors);
      return;
    }
    notify.success(
      category ? 'Категорію оновлено' : 'Категорію створено',
      result.data.name,
    );
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={submitting ? undefined : onClose}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle>
        {category ? 'Редагування категорії' : 'Нова категорія'}
      </DialogTitle>
      <DialogContent>
        <CategoryForm
          key={category?.id ?? 'new'}
          formId={FORM_ID}
          initialValues={
            category
              ? {
                  name: category.name,
                  slug: category.slug,
                  description: category.description ?? '',
                }
              : undefined
          }
          onSubmit={handleSubmit}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={submitting}>
          Скасувати
        </Button>
        <Button
          type="submit"
          form={FORM_ID}
          variant="contained"
          loading={submitting}
        >
          {category ? 'Зберегти' : 'Створити'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
