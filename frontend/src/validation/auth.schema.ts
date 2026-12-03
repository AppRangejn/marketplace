import * as yup from 'yup';
import { MSG } from './messages';

export const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).+$/;

export interface LoginFormValues {
  email: string;
  password: string;
}

export interface RegisterFormValues {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

const email = yup
  .string()
  .trim()
  .required(MSG.required)
  .email(MSG.email)
  .max(254, MSG.max(254));

export const loginSchema: yup.ObjectSchema<LoginFormValues> = yup.object({
  email,
  password: yup.string().required(MSG.required).max(72, MSG.max(72)),
});

export const registerSchema: yup.ObjectSchema<RegisterFormValues> = yup.object({
  name: yup.string().trim().max(100, MSG.max(100)).default(''),
  email,
  password: yup
    .string()
    .required(MSG.required)
    .min(8, MSG.min(8))
    .max(72, MSG.max(72))
    .matches(
      PASSWORD_PATTERN,
      'Пароль має містити хоча б одну літеру та одну цифру',
    ),
  confirmPassword: yup
    .string()
    .required(MSG.required)
    .oneOf([yup.ref('password')], 'Паролі не збігаються'),
});
