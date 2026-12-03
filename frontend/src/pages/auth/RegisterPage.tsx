import { Link, Typography } from '@mui/material';
import { useState } from 'react';
import { useLocation } from 'react-router';
import { RegisterForm } from '../../components/forms/RegisterForm';
import { LinkBehavior } from '../../components/common/LinkBehavior';
import { ROUTES } from '../../constants/routes';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useNotify } from '../../hooks/useNotify';
import { useRegisterMutation } from '../../store/api/authApi';
import {
  getErrorMessage,
  getErrorStatus,
  getFieldErrors,
} from '../../utils/errors';
import { AuthCard } from './AuthCard';

export function RegisterPage() {
  useDocumentTitle('Реєстрація');
  const [register] = useRegisterMutation();
  const [serverError, setServerError] = useState<string | null>(null);
  const notify = useNotify();
  const location = useLocation();

  return (
    <AuthCard
      title="Реєстрація"
      subtitle="Створіть акаунт за хвилину"
      footer={
        <Typography variant="body2">
          Вже є акаунт?{' '}
          <Link
            component={LinkBehavior}
            href={ROUTES.login}
            state={location.state}
            sx={{ fontWeight: 600 }}
          >
            Увійти
          </Link>
        </Typography>
      }
    >
      <RegisterForm
        serverError={serverError}
        onSubmit={async (values, helpers) => {
          setServerError(null);
          const result = await register({
            email: values.email.trim(),
            password: values.password,
            name: values.name.trim() || undefined,
          });
          if ('error' in result) {
            if (getErrorStatus(result.error) === 409) {
              helpers.setFieldError(
                'email',
                'Користувач з таким email вже існує',
              );
              return;
            }
            helpers.setErrors(getFieldErrors(result.error));
            setServerError(getErrorMessage(result.error));
            return;
          }
          notify.success('Акаунт створено', 'Ласкаво просимо до Mini Market!');
        }}
      />
    </AuthCard>
  );
}
