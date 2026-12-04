import {
  buildShippingAddress,
  checkoutSchema,
  normalizePhone,
} from './checkout.schema';
import { categorySchema } from './category.schema';
import { dateRangeSchema, priceRangeSchema } from './filters.schema';
import { loginSchema, registerSchema } from './auth.schema';
import { orderStatusSchema } from './order.schema';
import { toAddressInput, toFormErrors } from './address.schema';
import {
  createProductSchema,
  EMPTY_PRODUCT_FORM,
  productSchema,
} from './product.schema';

const errorsOf = async (
  schema: { validate: (v: unknown, o: object) => Promise<unknown> },
  value: unknown,
) => {
  try {
    await schema.validate(value, { abortEarly: false });
    return [];
  } catch (e) {
    return (e as { inner: Array<{ path: string }> }).inner.map((i) => i.path);
  }
};

describe('auth schemas', () => {
  it('validates login', async () => {
    expect(await errorsOf(loginSchema, { email: 'bad', password: '' })).toEqual(
      ['email', 'password'],
    );
    expect(
      await errorsOf(loginSchema, { email: 'a@b.co', password: 'x' }),
    ).toEqual([]);
  });

  it('requires a strong, confirmed password on register', async () => {
    const base = { name: '', email: 'a@b.co' };
    expect(
      await errorsOf(registerSchema, {
        ...base,
        password: 'password',
        confirmPassword: 'password',
      }),
    ).toContain('password');
    expect(
      await errorsOf(registerSchema, {
        ...base,
        password: 'Passw0rd',
        confirmPassword: 'Passw0rd!',
      }),
    ).toEqual(['confirmPassword']);
    expect(
      await errorsOf(registerSchema, {
        ...base,
        password: 'Passw0rd',
        confirmPassword: 'Passw0rd',
      }),
    ).toEqual([]);
  });
});

describe('checkout schema', () => {
  const valid = {
    fullName: 'Іван Петренко',
    phone: '+380 (50) 123-45-67',
    city: 'Київ',
    address: 'вул. Хрещатик 1',
    comment: '',
    paymentMethod: 'card',
  };

  it('accepts a Ukrainian phone with formatting characters', async () => {
    expect(await errorsOf(checkoutSchema, valid)).toEqual([]);
    expect(normalizePhone(valid.phone)).toBe('+380501234567');
  });

  it('rejects other phones and short addresses', async () => {
    expect(
      await errorsOf(checkoutSchema, {
        ...valid,
        phone: '+1 555 0100',
        address: 'abc',
      }),
    ).toEqual(['phone', 'address']);
  });

  it('builds the single address string the API expects (≤ 300 chars)', () => {
    const address = buildShippingAddress({
      ...valid,
      paymentMethod: 'card',
      saveAddress: false,
    });
    expect(address).toBe('Іван Петренко, +380501234567, Київ, вул. Хрещатик 1');
    expect(address.length).toBeLessThanOrEqual(300);
  });
});

describe('admin schemas', () => {
  it('validates a product', async () => {
    expect(await errorsOf(productSchema, EMPTY_PRODUCT_FORM)).toEqual(
      expect.arrayContaining([
        'name',
        'description',
        'price',
        'stock',
        'categoryId',
      ]),
    );
    const product = {
      ...EMPTY_PRODUCT_FORM,
      name: 'Mouse',
      description: 'Wireless',
      price: 24.99,
      stock: 5,
      categoryId: 'c1',
    };
    expect(await errorsOf(productSchema, product)).toEqual([]);
    expect(
      await errorsOf(productSchema, { ...product, price: 1.999, stock: 1.5 }),
    ).toEqual(['price', 'stock']);
    expect(
      await errorsOf(productSchema, { ...product, imageUrl: 'ftp://x' }),
    ).toEqual(['imageUrl']);
  });

  it('requires https only for a new image URL, not for the one already saved', async () => {
    const saved = 'http://localhost:8333/images/a.png';
    const withUrl = {
      ...EMPTY_PRODUCT_FORM,
      name: 'Mouse',
      description: 'Wireless',
      price: 24.99,
      stock: 5,
      categoryId: 'c1',
      imageSource: 'url',
      imageUrl: saved,
    };
    expect(await errorsOf(productSchema, withUrl)).toEqual(['imageUrl']);
    expect(await errorsOf(createProductSchema(saved), withUrl)).toEqual([]);
    expect(
      await errorsOf(createProductSchema(saved), {
        ...withUrl,
        imageUrl: 'http://evil.example/x.png',
      }),
    ).toEqual(['imageUrl']);
  });

  it('sends an emptied address label so it can be cleared', () => {
    const input = toAddressInput({
      fullName: 'Іван',
      phone: '+380 50 123 45 67',
      city: 'Київ',
      address: 'вул. Хрещатик, 1',
      label: '  ',
    });
    expect(JSON.parse(JSON.stringify(input))).toMatchObject({
      label: '',
      phone: '+380501234567',
    });
  });

  it('maps API address field errors onto form fields', () => {
    expect(
      toFormErrors({ recipientName: 'a', addressLine: 'b', phone: 'c' }),
    ).toEqual({ fullName: 'a', address: 'b', phone: 'c' });
  });

  it('rejects images of a wrong type or size', async () => {
    const product = {
      ...EMPTY_PRODUCT_FORM,
      name: 'Mouse',
      description: 'Wireless',
      price: 1,
      stock: 1,
      categoryId: 'c1',
      imageSource: 'file',
    };
    const pdf = new File(['x'], 'a.pdf', { type: 'application/pdf' });
    expect(
      await errorsOf(productSchema, { ...product, imageFile: pdf }),
    ).toEqual(['imageFile']);
  });

  it('validates category slugs', async () => {
    expect(
      await errorsOf(categorySchema, {
        name: 'Phones',
        slug: '',
        description: '',
      }),
    ).toEqual([]);
    expect(
      await errorsOf(categorySchema, {
        name: 'Phones',
        slug: 'Bad Slug',
        description: '',
      }),
    ).toEqual(['slug']);
  });

  it('requires a reason only when cancelling', async () => {
    expect(
      await errorsOf(orderStatusSchema, { status: 'SHIPPED', reason: '' }),
    ).toEqual([]);
    expect(
      await errorsOf(orderStatusSchema, { status: 'CANCELLED', reason: '' }),
    ).toEqual(['reason']);
  });
});

describe('filter schemas', () => {
  it('checks price and date ranges', async () => {
    expect(
      await errorsOf(priceRangeSchema, { minPrice: 100, maxPrice: 50 }),
    ).toEqual(['maxPrice']);
    expect(
      await errorsOf(priceRangeSchema, { minPrice: '', maxPrice: 50 }),
    ).toEqual([]);
    expect(
      await errorsOf(dateRangeSchema, { from: '2026-12-01', to: '2026-11-01' }),
    ).toEqual(['to']);
    expect(
      await errorsOf(dateRangeSchema, { from: '2024-01-01', to: '2026-01-01' }),
    ).toEqual(['to']);
  });
});
