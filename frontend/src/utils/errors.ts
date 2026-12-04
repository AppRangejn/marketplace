import type { SerializedError } from '@reduxjs/toolkit';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { translateApiMessage, translateFieldError } from './error-messages';
import type {
  ApiErrorBody,
  StockShortage,
  ValidationErrorDetail,
} from '../types';

export type RequestError =
  FetchBaseQueryError | SerializedError | undefined | null;

const STATUS_TITLES: Record<number, string> = {
  400: 'Некоректні дані',
  401: 'Потрібна авторизація',
  403: 'Недостатньо прав',
  404: 'Не знайдено',
  409: 'Конфлікт',
  413: 'Файл завеликий',
  429: 'Забагато запитів',
};

function isFetchError(error: RequestError): error is FetchBaseQueryError {
  return !!error && typeof error === 'object' && 'status' in error;
}

function isApiErrorBody(data: unknown): data is ApiErrorBody {
  return (
    !!data &&
    typeof data === 'object' &&
    'message' in data &&
    'statusCode' in data
  );
}

export function getErrorBody(error: RequestError): ApiErrorBody | undefined {
  return isFetchError(error) && isApiErrorBody(error.data)
    ? error.data
    : undefined;
}

export function getErrorStatus(error: RequestError): number | undefined {
  if (!isFetchError(error)) return undefined;
  return typeof error.status === 'number' ? error.status : undefined;
}

export function isNetworkError(error: RequestError): boolean {
  return (
    isFetchError(error) &&
    (error.status === 'FETCH_ERROR' || error.status === 'TIMEOUT_ERROR')
  );
}

export function getErrorTitle(error: RequestError): string {
  if (isNetworkError(error)) return "Немає з'єднання";
  const status = getErrorStatus(error);
  if (status && status >= 500) return 'Помилка сервера';
  return (status && STATUS_TITLES[status]) || 'Помилка';
}

export function getErrorMessage(
  error: RequestError,
  fallback = 'Щось пішло не так. Спробуйте ще раз.',
): string {
  if (isNetworkError(error))
    return 'Сервер недоступний. Перевірте підключення та спробуйте ще раз.';
  const status = getErrorStatus(error);
  if (status && status >= 500)
    return 'Сервіс тимчасово недоступний. Спробуйте пізніше.';
  if (status === 429)
    return 'Забагато спроб. Зачекайте хвилину і спробуйте знову.';
  const body = getErrorBody(error);
  if (body?.message) return translateApiMessage(body.message, status);
  return fallback;
}

export function getFieldErrors(error: RequestError): Record<string, string> {
  const details = getErrorBody(error)?.details;
  if (!Array.isArray(details)) return {};
  return Object.fromEntries(
    (details as ValidationErrorDetail[])
      .filter(
        (d) => d && typeof d.field === 'string' && Array.isArray(d.errors),
      )
      .map((d) => [d.field, translateFieldError(d.errors[0])]),
  );
}

export function getStockShortages(error: RequestError): StockShortage[] {
  const details = getErrorBody(error)?.details as
    { items?: StockShortage[] } | undefined;
  return Array.isArray(details?.items) ? details.items : [];
}

export interface StockConflict {
  expectedStock: number;
  currentStock: number;
}

export function getStockConflict(error: RequestError): StockConflict | null {
  if (getErrorStatus(error) !== 409) return null;
  const details = getErrorBody(error)?.details as
    Partial<StockConflict & { field: string }> | undefined;
  return details?.field === 'stock' && typeof details.currentStock === 'number'
    ? {
        expectedStock: details.expectedStock ?? 0,
        currentStock: details.currentStock,
      }
    : null;
}
