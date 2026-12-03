import { TextField, type TextFieldProps } from '@mui/material';
import { useField } from 'formik';

type FormikTextFieldProps = Omit<
  TextFieldProps,
  'name' | 'value' | 'onChange' | 'onBlur' | 'error'
> & {
  name: string;
};

export function FormikTextField({
  name,
  helperText,
  ...props
}: FormikTextFieldProps) {
  const [field, meta] = useField<string | number>(name);
  const showError = meta.touched && !!meta.error;
  return (
    <TextField
      {...field}
      value={field.value ?? ''}
      {...props}
      id={props.id ?? name}
      error={showError}
      helperText={showError ? meta.error : helperText}
    />
  );
}
