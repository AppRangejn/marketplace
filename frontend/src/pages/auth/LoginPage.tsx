import { Link, Typography } from '@mui/material';
import { useState } from 'react';
import { useLocation } from 'react-router';
import { LoginForm } from '../../components/forms/LoginForm';
import { LinkBehavior } from '../../components/common/LinkBehavior';
import { ROUTES } from '../../constants/routes';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useNotify } from '../../hooks/useNotify';
import { useLoginMutation } from '../../store/api/authApi';
import {
  getErrorMessage,
  getErrorStatus,
  getFieldErrors,
} from '../../utils/errors';
import type { LoginFormValues } from '../../validation';
import { AuthCard } from './AuthCard';

export function LoginPage() {
  useDocumentTitle('Вхід');
  const [login] = useLoginMutation();
  const [serverError, setServerError] = useState<string | null>(null);
  const notify = useNotify();
  const location = useLocation();

  return (
    <AuthCard
      title="Вхід"
      subtitle="Увійдіть, щоб купувати та відстежувати замовлення"
      footer={
        <Typography variant="body2">
          Немає акаунту?{' '}
          <Link
            component={LinkBehavior}
            href={ROUTES.register}
            state={location.state}
            sx={{ fontWeight: 600 }}
          >
            Зареєструватися
          </Link>
        </Typography>
      }
    >
      <LoginForm
        serverError={serverError}
        onSubmit={async (values: LoginFormValues, helpers) => {
          setServerError(null);
          const result = await login({
            email: values.email.trim(),
            password: values.password,
          });
          if ('error' in result) {
            const status = getErrorStatus(result.error);
            setServerError(
              status === 401
                ? 'Невірний email або пароль'
                : getErrorMessage(result.error),
            );
            helpers.setErrors(getFieldErrors(result.error));
            return;
          }
          notify.success(
            'Вітаємо!',
            `Ви увійшли як ${result.data.user.name ?? result.data.user.email}`,
          );
        }}
      />
    </AuthCard>
  );
}
