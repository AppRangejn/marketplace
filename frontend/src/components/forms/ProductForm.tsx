import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import {
  Box,
  Button,
  FormControlLabel,
  FormHelperText,
  Grid,
  InputAdornment,
  MenuItem,
  Stack,
  Switch,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { Form, Formik, useFormikContext } from 'formik';
import { useEffect, useMemo } from 'react';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_SIZE_MB,
} from '../../constants/product.constants';
import type { Category } from '../../types';
import { productImage } from '../../utils/image';
import {
  EMPTY_PRODUCT_FORM,
  createProductSchema,
  type ImageSource,
  type ProductFormValues,
} from '../../validation';
import { FormikTextField } from './FormikTextField';
import type { FormSubmitHandler } from './form.types';

export interface ProductFormProps {
  formId: string;
  categories: Category[];
  initialValues?: Partial<ProductFormValues>;
  onSubmit: FormSubmitHandler<ProductFormValues>;
  currentImageUrl?: string | null;
}

function ImagePreview({
  currentImageUrl,
}: {
  currentImageUrl?: string | null;
}) {
  const { values } = useFormikContext<ProductFormValues>();
  const objectUrl = useMemo(
    () =>
      values.imageSource === 'file' && values.imageFile
        ? URL.createObjectURL(values.imageFile)
        : null,
    [values.imageSource, values.imageFile],
  );
  useEffect(
    () => () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    },
    [objectUrl],
  );

  const src =
    objectUrl ??
    (values.imageSource === 'url' ? values.imageUrl.trim() : currentImageUrl);
  return (
    <Box
      component="img"
      src={productImage(src)}
      alt="Попередній перегляд"
      onError={(e) => {
        (e.currentTarget as HTMLImageElement).src = productImage(null);
      }}
      sx={{
        width: '100%',
        aspectRatio: '1',
        objectFit: 'contain',
        borderRadius: 2,
        border: 1,
        borderColor: 'divider',
        bgcolor: 'grey.50',
      }}
    />
  );
}

function ImageInput() {
  const { values, errors, touched, setFieldValue, setFieldTouched } =
    useFormikContext<ProductFormValues>();
  const fileError =
    touched.imageFile || values.imageFile ? errors.imageFile : undefined;

  return (
    <Stack spacing={1.5}>
      <Tabs
        value={values.imageSource}
        onChange={(_e, v: ImageSource) => void setFieldValue('imageSource', v)}
        variant="fullWidth"
        sx={{ minHeight: 36, '& .MuiTab-root': { minHeight: 36 } }}
      >
        <Tab value="url" label="За посиланням" />
        <Tab value="file" label="Завантажити файл" />
      </Tabs>
      {values.imageSource === 'url' ? (
        <FormikTextField
          name="imageUrl"
          label="URL зображення"
          placeholder="https://..."
        />
      ) : (
        <Box>
          <Button
            component="label"
            variant="outlined"
            startIcon={<CloudUploadOutlinedIcon />}
            fullWidth
          >
            {values.imageFile ? values.imageFile.name : 'Обрати файл'}
            <input
              hidden
              type="file"
              accept={ALLOWED_IMAGE_TYPES.join(',')}
              onChange={(e) => {
                void setFieldValue(
                  'imageFile',
                  e.currentTarget.files?.[0] ?? null,
                );
                void setFieldTouched('imageFile', true, false);
              }}
            />
          </Button>
          <FormHelperText error={!!fileError}>
            {fileError ?? `JPEG, PNG, WEBP або GIF, до ${MAX_IMAGE_SIZE_MB} МБ`}
          </FormHelperText>
        </Box>
      )}
    </Stack>
  );
}

function ActiveSwitch() {
  const { values, setFieldValue } = useFormikContext<ProductFormValues>();
  return (
    <FormControlLabel
      control={
        <Switch
          checked={values.isActive}
          onChange={(_e, v) => void setFieldValue('isActive', v)}
        />
      }
      label={
        <Box>
          <Typography variant="body2">
            {values.isActive ? 'Активний' : 'В архіві'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Архівні товари не показуються в каталозі
          </Typography>
        </Box>
      }
    />
  );
}

export function ProductForm({
  formId,
  categories,
  initialValues,
  onSubmit,
  currentImageUrl,
}: ProductFormProps) {
  const initialImageUrl = initialValues?.imageUrl ?? '';
  const schema = useMemo(
    () => createProductSchema(initialImageUrl),
    [initialImageUrl],
  );
  return (
    <Formik<ProductFormValues>
      initialValues={{ ...EMPTY_PRODUCT_FORM, ...initialValues }}
      validationSchema={schema}
      onSubmit={onSubmit}
    >
      <Form id={formId} noValidate>
        <Grid container spacing={3} sx={{ pt: 1 }}>
          <Grid size={{ xs: 12, md: 7 }}>
            <Stack spacing={2}>
              <FormikTextField name="name" label="Назва" autoFocus />
              <FormikTextField name="categoryId" label="Категорія" select>
                {categories.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.name}
                  </MenuItem>
                ))}
              </FormikTextField>
              <Stack direction="row" spacing={2}>
                <FormikTextField
                  name="price"
                  label="Ціна"
                  type="number"
                  slotProps={{
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">₴</InputAdornment>
                      ),
                    },
                    htmlInput: { min: 0, step: '0.01' },
                  }}
                />
                <FormikTextField
                  name="stock"
                  label="Залишок"
                  type="number"
                  slotProps={{
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">шт.</InputAdornment>
                      ),
                    },
                    htmlInput: { min: 0, step: 1 },
                  }}
                />
              </Stack>
              <FormikTextField
                name="description"
                label="Опис"
                multiline
                minRows={5}
              />
              <ActiveSwitch />
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, md: 5 }}>
            <Stack spacing={2}>
              <ImagePreview currentImageUrl={currentImageUrl} />
              <ImageInput />
            </Stack>
          </Grid>
        </Grid>
      </Form>
    </Formik>
  );
}
