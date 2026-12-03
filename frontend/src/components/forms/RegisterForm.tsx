import { Alert, Button, Stack } from '@mui/material';
import { Form, Formik } from 'formik';
import { registerSchema, type RegisterFormValues } from '../../validation';
import { FormikTextField } from './FormikTextField';
import type { FormSubmitHandler } from './form.types';
import { PasswordField } from './PasswordField';

export interface RegisterFormProps {
  onSubmit: FormSubmitHandler<RegisterFormValues>;
  serverError?: string | null;
}

const INITIAL: RegisterFormValues = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
};

export function RegisterForm({ onSubmit, serverError }: RegisterFormProps) {
  return (
    <Formik
      initialValues={INITIAL}
      validationSchema={registerSchema}
      onSubmit={onSubmit}
    >
      {({ isSubmitting }) => (
        <Form noValidate>
          <Stack spacing={2}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <FormikTextField
              name="name"
              label="Імʼя (необовʼязково)"
              autoComplete="name"
              size="medium"
            />
            <FormikTextField
              name="email"
              label="Email"
              type="email"
              autoComplete="email"
              size="medium"
            />
            <PasswordField
              name="password"
              label="Пароль"
              autoComplete="new-password"
              size="medium"
              helperText="Мінімум 8 символів, літера та цифра"
            />
            <PasswordField
              name="confirmPassword"
              label="Повторіть пароль"
              autoComplete="new-password"
              size="medium"
            />
            <Button
              type="submit"
              variant="contained"
              size="large"
              loading={isSubmitting}
              fullWidth
            >
              Зареєструватися
            </Button>
          </Stack>
        </Form>
      )}
    </Formik>
  );
}
