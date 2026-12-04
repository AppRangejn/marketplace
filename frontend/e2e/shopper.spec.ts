import { expect, test } from '@playwright/test';

const PASSWORD = 'Secret123';

test('guest finds a product by its description, adds it to the cart, registers and places an order', async ({
  page,
}) => {
  const email = `e2e-${Date.now()}@example.com`;

  await page.goto('/catalog?search=Exynos');
  const card = page
    .getByRole('article')
    .filter({ hasText: 'Samsung Galaxy S24' });
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: 'Купити' }).click();
  await expect(
    page.getByRole('link', { name: 'Кошик, товарів: 1' }),
  ).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole('link', { name: 'Кошик, товарів: 1' }),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Кошик, товарів: 1' }).click();
  await expect(page.getByRole('heading', { name: 'Кошик' })).toBeVisible();
  await expect(page.getByText('Samsung Galaxy S24')).toBeVisible();
  await page.getByRole('button', { name: 'Оформити замовлення' }).click();

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Вхід' })).toBeVisible();
  await page.getByRole('link', { name: 'Зареєструватися' }).click();
  await expect(page).toHaveURL(/\/register$/);
  await expect(page.getByRole('heading', { name: 'Реєстрація' })).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Пароль', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Повторіть пароль').fill(PASSWORD);
  await page.getByRole('button', { name: 'Зареєструватися' }).click();

  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByText('Samsung Galaxy S24')).toBeVisible();
  await page.getByLabel('Прізвище та імʼя').fill('Тест Покупець');
  await page.getByLabel('Телефон').fill('+380501234567');
  await page.getByLabel('Місто').fill('Київ');
  await page
    .getByLabel('Вулиця, будинок, квартира або відділення')
    .fill('вул. Тестова, 1');
  await expect(
    page.getByLabel('Зберегти адресу для наступних замовлень'),
  ).toBeChecked();
  await page.getByRole('button', { name: /Підтвердити замовлення/ }).click();

  await expect(page).toHaveURL(/\/account\/orders\/[0-9a-f-]+$/);
  await expect(page.getByText('В обробці').first()).toBeVisible({
    timeout: 30_000,
  });

  await page.goto('/account/addresses');
  await expect(page.getByText('вул. Тестова, 1')).toBeVisible();
  await expect(page.getByText('Основна')).toBeVisible();
});
