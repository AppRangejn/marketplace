import { Alert, Button, Stack } from '@mui/material';
import { Form, Formik } from 'formik';
import { loginSchema, type LoginFormValues } from '../../validation';
import { FormikTextField } from './FormikTextField';
import type { FormSubmitHandler } from './form.types';
import { PasswordField } from './PasswordField';

export interface LoginFormProps {
  onSubmit: FormSubmitHandler<LoginFormValues>;
  serverError?: string | null;
}

const INITIAL: LoginFormValues = { email: '', password: '' };

export function LoginForm({ onSubmit, serverError }: LoginFormProps) {
  return (
    <Formik
      initialValues={INITIAL}
      validationSchema={loginSchema}
      onSubmit={onSubmit}
    >
      {({ isSubmitting }) => (
        <Form noValidate>
          <Stack spacing={2}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <FormikTextField
              name="email"
              label="Email"
              type="email"
              autoComplete="email"
              size="medium"
              autoFocus
            />
            <PasswordField
              name="password"
              label="Пароль"
              autoComplete="current-password"
              size="medium"
            />
            <Button
              type="submit"
              variant="contained"
              size="large"
              loading={isSubmitting}
              fullWidth
            >
              Увійти
            </Button>
          </Stack>
        </Form>
      )}
    </Formik>
  );
}
