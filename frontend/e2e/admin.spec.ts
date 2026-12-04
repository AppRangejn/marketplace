import { expect, test } from '@playwright/test';

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;

test.skip(
  !ADMIN_EMAIL || !ADMIN_PASSWORD,
  'E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD are not set',
);

test('admin sees the dashboard and the orders list', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(ADMIN_EMAIL!);
  await page.getByLabel('Пароль', { exact: true }).fill(ADMIN_PASSWORD!);
  await page.getByRole('button', { name: 'Увійти' }).click();

  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole('heading', { name: 'Дашборд' })).toBeVisible();

  await page.goto('/admin/orders');
  await expect(page.getByRole('heading', { name: 'Замовлення' })).toBeVisible();
  await expect(page.getByText('В обробці').first()).toBeVisible();

  await page.goto('/cart');
  await expect(page.getByText('Доступ обмежено')).toBeVisible();
});
