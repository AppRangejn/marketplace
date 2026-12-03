import CloseIcon from '@mui/icons-material/Close';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import type { FormikHelpers } from 'formik';
import { useState } from 'react';
import { useNotify } from '../../hooks/useNotify';
import { useGetCategoriesQuery } from '../../store/api/categoriesApi';
import {
  useCreateProductMutation,
  useUpdateProductMutation,
  useUploadProductImageMutation,
} from '../../store/api/productsApi';
import type { Product, ProductInput } from '../../types';
import { getFieldErrors } from '../../utils/errors';
import type { ProductFormValues } from '../../validation';
import { ProductForm } from '../forms/ProductForm';

const FORM_ID = 'product-form';

const isExternalUrl = (url: string | null | undefined) =>
  !!url && /^https?:\/\//.test(url);

function toFormValues(product: Product): Partial<ProductFormValues> {
  return {
    name: product.name,
    description: product.description,
    price: product.price,
    stock: product.stock,
    categoryId: product.category.id,
    isActive: product.isActive,
    imageSource:
      product.imageUrl && !isExternalUrl(product.imageUrl) ? 'file' : 'url',
    imageUrl: isExternalUrl(product.imageUrl) ? (product.imageUrl ?? '') : '',
  };
}

function toInput(
  values: ProductFormValues,
  initial: Partial<ProductFormValues> | undefined,
): ProductInput {
  const input: ProductInput = {
    name: values.name.trim(),
    description: values.description.trim(),
    price: Number(values.price),
    stock: Number(values.stock),
    categoryId: values.categoryId,
    isActive: values.isActive,
  };
  const urlChanged =
    values.imageSource === 'url' &&
    values.imageUrl.trim() !== (initial?.imageUrl ?? '');
  if (
    urlChanged ||
    (!initial && values.imageSource === 'url' && values.imageUrl.trim())
  ) {
    input.imageUrl = values.imageUrl.trim() || null;
  }
  return input;
}

export interface ProductFormDialogProps {
  open: boolean;
  product: Product | null;
  onClose: () => void;
}

export function ProductFormDialog({
  open,
  product,
  onClose,
}: ProductFormDialogProps) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('md'));
  const { data: categories = [] } = useGetCategoriesQuery();
  const [createProduct] = useCreateProductMutation();
  const [updateProduct] = useUpdateProductMutation();
  const [uploadImage] = useUploadProductImageMutation();
  const notify = useNotify();
  const [submitting, setSubmitting] = useState(false);

  const initialValues = product ? toFormValues(product) : undefined;

  const handleSubmit = async (
    values: ProductFormValues,
    helpers: FormikHelpers<ProductFormValues>,
  ) => {
    setSubmitting(true);
    try {
      const input = toInput(values, initialValues);
      const result = product
        ? await updateProduct({ id: product.id, ...input })
        : await createProduct(input);
      if ('error' in result) {
        helpers.setErrors(getFieldErrors(result.error));
        return;
      }
      if (values.imageSource === 'file' && values.imageFile) {
        const upload = await uploadImage({
          id: result.data.id,
          file: values.imageFile,
        });
        if ('error' in upload) {
          notify.warning(
            'Товар збережено без зображення',
            'Спробуйте завантажити файл ще раз.',
          );
          onClose();
          return;
        }
      }
      notify.success(
        product ? 'Товар оновлено' : 'Товар створено',
        result.data.name,
      );
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={submitting ? undefined : onClose}
      fullWidth
      maxWidth="md"
      fullScreen={fullScreen}
    >
      <DialogTitle sx={{ pr: 6 }}>
        {product ? 'Редагування товару' : 'Новий товар'}
        <IconButton
          onClick={onClose}
          disabled={submitting}
          sx={{ position: 'absolute', right: 12, top: 12 }}
          aria-label="Закрити"
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <ProductForm
          key={product?.id ?? 'new'}
          formId={FORM_ID}
          categories={categories}
          initialValues={initialValues}
          currentImageUrl={product?.imageUrl}
          onSubmit={handleSubmit}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={submitting}>
          Скасувати
        </Button>
        <Button
          type="submit"
          form={FORM_ID}
          variant="contained"
          loading={submitting}
        >
          {product ? 'Зберегти' : 'Створити'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
