import { config } from 'dotenv';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import { Redis } from 'ioredis';
import {
  OrderStatus,
  PaymentStatus,
  Prisma,
  PrismaClient,
  Role,
} from '../../generated/prisma/client.js';
import { CATALOG_CACHE_VERSION_KEY } from '../../common/constants/index.js';
import { buildConfig } from '../../config/configuration.js';
import { validateEnv } from '../../config/env.validation.js';
import { UPLOADS_URL_PREFIX } from '../storage/file-storage.service.js';
import { createStorageDriver } from '../storage/storage-driver.js';

config({ path: ['.env', '../.env'], quiet: true });

const DEMO_PASSWORD = 'Demo12345';
const HISTORY_DAYS = 60;
const DAY_MS = 86_400_000;

interface CategorySeed {
  name: string;
  slug: string;
  description: string;
  hue: number;
  products: Array<
    [name: string, price: number, stock: number, description: string]
  >;
}

const CATALOG: CategorySeed[] = [
  {
    name: 'Смартфони',
    slug: 'smartphones',
    description: 'Смартфони та мобільні телефони',
    hue: 215,
    products: [
      [
        'Samsung Galaxy S24 8/256GB Onyx Black',
        36999,
        18,
        'Екран Dynamic AMOLED 2X 6.2", процесор Exynos 2400, основна камера 50 Мп, акумулятор 4000 мА·год, швидка зарядка 25 Вт.',
      ],
      [
        'Apple iPhone 15 128GB Black',
        39999,
        14,
        'Екран Super Retina XDR 6.1", чип A16 Bionic, камера 48 Мп, USB-C, Dynamic Island.',
      ],
      [
        'Xiaomi Redmi Note 13 Pro 8/256GB Midnight Black',
        13499,
        40,
        'AMOLED 6.67" 120 Гц, камера 200 Мп, акумулятор 5100 мА·год, зарядка 67 Вт.',
      ],
      [
        'Google Pixel 8 8/128GB Obsidian',
        29999,
        6,
        'Екран OLED 6.2" 120 Гц, чип Google Tensor G3, камера 50 Мп, 7 років оновлень.',
      ],
      [
        'Motorola Moto G54 5G 8/256GB Midnight Blue',
        8499,
        55,
        'Екран IPS 6.5" 120 Гц, Dimensity 7020, акумулятор 6000 мА·год, 5G.',
      ],
      [
        'Samsung Galaxy A35 5G 8/128GB Awesome Navy',
        16999,
        32,
        'Super AMOLED 6.6" 120 Гц, Exynos 1380, камера 50 Мп з OIS, захист IP67.',
      ],
    ],
  },
  {
    name: 'Ноутбуки',
    slug: 'laptops',
    description: 'Ноутбуки для роботи, навчання та ігор',
    hue: 262,
    products: [
      [
        'Apple MacBook Air 13" M2 8/256GB Midnight',
        46999,
        9,
        'Чип Apple M2, екран Liquid Retina 13.6", до 18 годин автономної роботи, без вентилятора.',
      ],
      [
        'ASUS Vivobook 15 X1504 Core i5-1235U 16/512GB',
        24999,
        22,
        'Екран IPS 15.6" Full HD, Intel Core i5-1235U, 16 ГБ DDR4, SSD NVMe 512 ГБ.',
      ],
      [
        'Lenovo IdeaPad Slim 3 15 Ryzen 5 7530U 16/512GB',
        22499,
        17,
        'Екран IPS 15.6" 300 ніт, AMD Ryzen 5 7530U, швидка зарядка, легкий корпус 1.62 кг.',
      ],
      [
        'HP Victus 16 Ryzen 7 7840HS RTX 4060 16/512GB',
        49999,
        5,
        'Ігровий ноутбук: екран 16.1" 144 Гц, GeForce RTX 4060 8 ГБ, Ryzen 7 7840HS.',
      ],
      [
        'Acer Aspire 5 A515 Core i3-1215U 8/256GB',
        17999,
        28,
        'Екран IPS 15.6" Full HD, Intel Core i3-1215U, SSD 256 ГБ, підсвічена клавіатура.',
      ],
    ],
  },
  {
    name: 'Навушники',
    slug: 'headphones',
    description: 'Навушники, гарнітури та акустика',
    hue: 160,
    products: [
      [
        'Sony WH-1000XM5 Black',
        14999,
        20,
        'Бездротові навушники з активним шумозаглушенням, до 30 годин роботи, мультипоінт.',
      ],
      [
        'Apple AirPods Pro 2 (USB-C)',
        11499,
        26,
        'Активне шумозаглушення, адаптивний режим, просторове аудіо, кейс MagSafe з USB-C.',
      ],
      [
        'Samsung Galaxy Buds2 Pro Graphite',
        5999,
        35,
        'TWS-навушники з ANC, 24-бітний аудіозвук Hi-Fi, захист IPX7.',
      ],
      [
        'JBL Tune 520BT Black',
        1599,
        90,
        'Накладні бездротові навушники, до 57 годин роботи, швидка зарядка, фірмовий звук JBL Pure Bass.',
      ],
      [
        'Logitech G435 Lightspeed Wireless Gaming Headset',
        2799,
        3,
        'Легка ігрова гарнітура 165 г, підключення Lightspeed та Bluetooth, вбудовані мікрофони.',
      ],
      [
        'Xiaomi Redmi Buds 5 Pro Black',
        2299,
        0,
        'Гібридне шумозаглушення до 52 дБ, кодек LDAC, до 38 годин із кейсом.',
      ],
    ],
  },
  {
    name: 'Планшети',
    slug: 'tablets',
    description: 'Планшети та електронні книги',
    hue: 28,
    products: [
      [
        'Apple iPad 10.9" 2022 Wi-Fi 64GB Blue',
        17999,
        15,
        'Екран Liquid Retina 10.9", чип A14 Bionic, USB-C, камера 12 Мп.',
      ],
      [
        'Samsung Galaxy Tab S9 FE 6/128GB Wi-Fi Gray',
        15999,
        12,
        'Екран 10.9" 90 Гц, захист IP68, у комплекті S Pen.',
      ],
      [
        'Xiaomi Pad 6 8/256GB Gravity Gray',
        13999,
        19,
        'Екран IPS 11" 144 Гц 2.8K, Snapdragon 870, чотири динаміки Dolby Atmos.',
      ],
      [
        'Amazon Kindle Paperwhite 16GB (2024)',
        6999,
        24,
        'Екран E Ink 7" без відблисків, регульоване тепле підсвічування, до 12 тижнів без підзарядки.',
      ],
    ],
  },
  {
    name: 'Аксесуари',
    slug: 'accessories',
    description: 'Зарядні пристрої, кабелі, чохли та периферія',
    hue: 340,
    products: [
      [
        'Anker 735 GaNPrime 65W 3-Port Charger',
        1899,
        120,
        'Компактний зарядний пристрій GaN, два USB-C та один USB-A, до 65 Вт.',
      ],
      [
        'Кабель Baseus USB-C — USB-C 100W 1 м',
        399,
        260,
        'Нейлонове обплетення, до 100 Вт, передача даних до 480 Мбіт/с.',
      ],
      [
        'Powerbank Xiaomi 20000 mAh 33W',
        1499,
        70,
        'Два порти USB-C та USB-A, зарядка 33 Вт, цифровий індикатор.',
      ],
      [
        'Миша Logitech MX Master 3S Graphite',
        3999,
        38,
        'Бездротова миша 8000 DPI, безшумні кнопки, до 70 днів без зарядки.',
      ],
      [
        'Клавіатура Keychron K2 V2 Gateron Brown',
        3299,
        21,
        'Бездротова механічна клавіатура 75%, Bluetooth та USB-C, підсвічування.',
      ],
      [
        'Чохол Spigen Ultra Hybrid для iPhone 15',
        699,
        85,
        'Прозорий чохол із посиленими кутами та захистом від жовтіння.',
      ],
      [
        "Карта пам'яті Samsung EVO Plus microSDXC 128GB",
        549,
        140,
        'UHS-I U3, швидкість читання до 160 МБ/с, адаптер у комплекті.',
      ],
    ],
  },
  {
    name: 'Розумний дім',
    slug: 'smart-home',
    description: 'Розумні пристрої для дому',
    hue: 190,
    products: [
      [
        'Xiaomi Smart Camera C300 2K',
        1399,
        48,
        'Поворотна камера 2K із нічним баченням, виявлення руху та двостороннє аудіо.',
      ],
      [
        'TP-Link Tapo P100 розумна розетка (2 шт.)',
        749,
        75,
        'Керування через застосунок, таймери та розклади, сумісність з Alexa та Google Home.',
      ],
      [
        'Philips Hue White and Color Ambiance E27 (стартовий набір)',
        4599,
        11,
        'Три лампи, міст Hue та пульт, 16 млн кольорів.',
      ],
      [
        'Робот-пилосос Xiaomi Robot Vacuum S10',
        7999,
        8,
        'Лазерна навігація, вологе прибирання, всмоктування 4000 Па, автономність до 130 хвилин.',
      ],
    ],
  },
];

const CUSTOMERS = [
  ['Олена Коваленко', 'olena.kovalenko@example.com'],
  ['Андрій Шевченко', 'andrii.shevchenko@example.com'],
  ['Марія Бондаренко', 'maria.bondarenko@example.com'],
  ['Ігор Мельник', 'ihor.melnyk@example.com'],
  ['Наталія Ткаченко', 'nataliia.tkachenko@example.com'],
  ['Дмитро Кравченко', 'dmytro.kravchenko@example.com'],
  ['Софія Олійник', 'sofiia.oliinyk@example.com'],
  ['Володимир Лисенко', 'volodymyr.lysenko@example.com'],
] as const;

const ADDRESSES = [
  ['Київ', 'вул. Хрещатик, 22, кв. 14', '+380501234567'],
  ['Львів', 'вул. Городоцька, 108', '+380671112233'],
  ['Одеса', 'Французький бульвар, 9, кв. 31', '+380632223344'],
  ['Дніпро', 'просп. Дмитра Яворницького, 45', '+380504445566'],
  ['Харків', 'вул. Сумська, 77, кв. 5', '+380993334455'],
  ['Вінниця', 'вул. Соборна, 12', '+380677778899'],
  ['Запоріжжя', 'просп. Соборний, 140, кв. 62', '+380505556677'],
  ['Івано-Франківськ', 'вул. Незалежності, 30', '+380931119988'],
] as const;

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const escapeXml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function productSvg(name: string, hue: number): string {
  const brand = name.split(' ')[0];
  const words = name.split(' ').slice(0, 5);
  const lines = [words.slice(0, 3).join(' '), words.slice(3).join(' ')].filter(
    Boolean,
  );
  const text = lines
    .map(
      (line, i) =>
        `<text x="300" y="${470 + i * 30}" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" fill="hsl(${hue} 25% 28%)">${escapeXml(line)}</text>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 60% 96%)"/><stop offset="1" stop-color="hsl(${hue} 55% 88%)"/></linearGradient></defs>
<rect width="600" height="600" fill="url(#g)"/>
<circle cx="300" cy="255" r="130" fill="hsl(${hue} 55% 52%)"/>
<text x="300" y="285" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="84" fill="#fff">${escapeXml(brand.slice(0, 2).toUpperCase())}</text>
${text}
</svg>`;
}

async function invalidateCatalogCache() {
  const redis = new Redis({
    host: process.env.REDIS_HOST ?? 'localhost',
    port: Number(process.env.REDIS_PORT ?? 6379),
    db: Number(process.env.REDIS_DB ?? 0),
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: 1,
    lazyConnect: true,
    connectTimeout: 2000,
  });
  try {
    await redis.connect();
    await redis.incr(CATALOG_CACHE_VERSION_KEY);
    console.log('[seed:demo] catalog cache invalidated');
  } catch {
    console.log(
      '[seed:demo] Redis unavailable — cache not invalidated (it expires on its own)',
    );
  } finally {
    redis.disconnect();
  }
}

async function main() {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  try {
    const already = await prisma.user.findUnique({
      where: { email: CUSTOMERS[0][1] },
    });
    if (already) {
      console.log('[seed:demo] demo data already present — nothing to do');
      return;
    }

    const admin = await prisma.user.findFirst({
      where: { role: Role.ADMIN },
      select: { id: true },
    });
    const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, saltRounds);

    const { storage } = buildConfig(validateEnv(process.env));
    const images = createStorageDriver(storage);
    await images.init();
    const imagePrefix = storage.publicUrl
      ? `${storage.publicUrl}/`
      : UPLOADS_URL_PREFIX;

    const products: Array<{
      id: string;
      name: string;
      price: Prisma.Decimal;
      stock: number;
    }> = [];
    let index = 0;
    for (const category of CATALOG) {
      const created = await prisma.category.create({
        data: {
          name: category.name,
          slug: category.slug,
          description: category.description,
        },
      });
      for (const [name, price, stock, description] of category.products) {
        const file = `demo-${category.slug}-${++index}.svg`;
        await images.put(
          file,
          Buffer.from(productSvg(name, category.hue)),
          'image/svg+xml',
        );
        products.push(
          await prisma.product.create({
            data: {
              name,
              description,
              price,
              stock,
              categoryId: created.id,
              imageUrl: `${imagePrefix}${file}`,
              createdAt: new Date(
                Date.now() - Math.floor(index * 1.7 * DAY_MS),
              ),
            },
            select: { id: true, name: true, price: true, stock: true },
          }),
        );
      }
    }

    const customers = [];
    for (const [name, email] of CUSTOMERS) {
      customers.push(
        await prisma.user.create({
          data: { name, email, passwordHash, role: Role.CUSTOMER },
          select: { id: true },
        }),
      );
    }

    const random = mulberry32(2026);
    const pick = <T>(list: readonly T[]) =>
      list[Math.floor(random() * list.length)];
    const sellable = products.filter((p) => p.stock > 0);
    const now = Date.now();
    let ordersCount = 0;

    for (let day = HISTORY_DAYS; day >= 0; day--) {
      const base = 1 + (HISTORY_DAYS - day) / 40;
      const ordersToday = Math.floor(random() * 3 * base);
      for (let n = 0; n < ordersToday; n++) {
        const createdAt = new Date(
          now - day * DAY_MS - Math.floor(random() * 11 * 3_600_000),
        );
        if (createdAt.getTime() > now) continue;

        const lines = new Map<
          string,
          { product: (typeof products)[number]; quantity: number }
        >();
        const linesCount = 1 + Math.floor(random() * 3);
        for (let i = 0; i < linesCount; i++) {
          const product = pick(sellable);
          lines.set(product.id, { product, quantity: random() < 0.8 ? 1 : 2 });
        }
        const items = [...lines.values()].map(({ product, quantity }) => ({
          productId: product.id,
          productName: product.name,
          unitPrice: product.price,
          quantity,
        }));
        const total = items.reduce(
          (sum, i) => sum.add(new Prisma.Decimal(i.unitPrice).mul(i.quantity)),
          new Prisma.Decimal(0),
        );

        const ageDays = day;
        let status: OrderStatus;
        const roll = random();
        if (roll < 0.07) status = OrderStatus.CANCELLED;
        else if (ageDays <= 1) status = OrderStatus.PROCESSING;
        else if (ageDays <= 4) status = OrderStatus.SHIPPED;
        else status = OrderStatus.COMPLETED;

        const customer = pick(customers);
        const [city, street, phone] = pick(ADDRESSES);
        const customerIndex = customers.indexOf(customer);
        const shippingAddress = `${CUSTOMERS[customerIndex][0]}, ${phone}, ${city}, ${street}`;
        const at = (hours: number) =>
          new Date(createdAt.getTime() + hours * 3_600_000);

        const history: Prisma.OrderStatusHistoryCreateWithoutOrderInput[] = [
          {
            toStatus: OrderStatus.NEW,
            reason: 'Замовлення створено',
            createdAt,
            changedBy: { connect: { id: customer.id } },
          },
          {
            fromStatus: OrderStatus.NEW,
            toStatus: OrderStatus.PROCESSING,
            reason: 'Оплату підтверджено',
            createdAt: at(0.01),
          },
        ];
        if (status === OrderStatus.CANCELLED) {
          history.pop();
          history.push({
            fromStatus: OrderStatus.NEW,
            toStatus: OrderStatus.CANCELLED,
            reason:
              random() < 0.5
                ? 'Скасовано покупцем'
                : 'Оплата не пройшла: банк відхилив платіж',
            createdAt: at(0.02),
          });
        } else if (
          status === OrderStatus.SHIPPED ||
          status === OrderStatus.COMPLETED
        ) {
          history.push({
            fromStatus: OrderStatus.PROCESSING,
            toStatus: OrderStatus.SHIPPED,
            reason: `ТТН 5900${100000 + Math.floor(random() * 899999)}`,
            createdAt: at(20),
            ...(admin && { changedBy: { connect: { id: admin.id } } }),
          });
          if (status === OrderStatus.COMPLETED) {
            history.push({
              fromStatus: OrderStatus.SHIPPED,
              toStatus: OrderStatus.COMPLETED,
              createdAt: at(72),
              ...(admin && { changedBy: { connect: { id: admin.id } } }),
            });
          }
        }

        await prisma.order.create({
          data: {
            userId: customer.id,
            status,
            totalAmount: total,
            shippingAddress,
            comment: random() < 0.15 ? 'Зателефонуйте перед доставкою' : null,
            createdAt,
            items: { create: items },
            payment: {
              create: {
                amount: total,
                status:
                  status === OrderStatus.CANCELLED
                    ? PaymentStatus.REFUNDED
                    : PaymentStatus.SUCCEEDED,
                providerRef: `pay_${(ordersCount + 1).toString().padStart(6, '0')}`,
                createdAt,
              },
            },
            statusHistory: { create: history },
          },
        });
        ordersCount++;
      }
    }

    console.log(
      `[seed:demo] ${CATALOG.length} categories, ${products.length} products, ${customers.length} customers, ${ordersCount} orders`,
    );
    console.log(
      `[seed:demo] customer logins: <email from the list> / ${DEMO_PASSWORD}, e.g. ${CUSTOMERS[0][1]}`,
    );
    if (!admin)
      console.log(
        '[seed:demo] no administrator found — run the regular seed first',
      );
  } finally {
    await prisma.$disconnect();
  }
  await invalidateCatalogCache();
}

main().catch((err) => {
  console.error('[seed:demo] failed', err);
  process.exit(1);
});
