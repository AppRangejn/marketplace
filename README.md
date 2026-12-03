# Mini Marketplace


> Статус: **готово** — backend (API, черга, кеш, тести, Swagger) і frontend (вітрина, кабінет, адмін-панель, Storybook).

## Стек

| Шар | Технології |
|---|---|
| Backend | NestJS 12 (TypeScript, ESM), Prisma 7, BullMQ, JWT (passport-jwt), class-validator, Swagger, pino |
| БД / кеш / черга | PostgreSQL 17, Redis 7 |
| Frontend | React 19, Vite 8, MUI 9, Redux Toolkit + RTK Query, Formik + Yup, React Router 8, Recharts |
| Тести | Vitest, Supertest, Testing Library, Storybook 11 (interaction + a11y тести в Chromium) |
| Якість коду | ESLint (typescript-eslint), Prettier |
| Infra | Docker, docker-compose, GitHub Actions |

## Запуск

```bash
cp .env.example .env
docker-compose up --build
```

| Сервіс | URL |
|---|---|
| Frontend | http://localhost:8080 |
| API | http://localhost:3000/api |
| Swagger | http://localhost:3000/api/docs |
| Health | http://localhost:3000/api/health |

Перед першим запуском задайте в `.env` облікові дані першого адміністратора — `SEED_ADMIN_EMAIL` і
`SEED_ADMIN_PASSWORD` (мінімум 8 символів). На старті backend застосовує міграції та запускає ідемпотентний
seed, який створює лише цього адміністратора (існуючий акаунт не змінюється). Жодних тестових товарів чи
замовлень у базу не потрапляє: категорії та товари адміністратор створює в адмін-панелі, покупці реєструються самі.

### Демо-дані для перевірки (за бажанням)

Коли стек уже піднято (`docker-compose up`), одна команда наповнює базу реалістичними даними:

```bash
docker compose exec backend node dist/infrastructure/prisma/seed-demo.js
# локально, без Docker:  cd backend && npm run prisma:seed:demo
```

Створюється 6 категорій і 32 товари (з описами, залишками та згенерованими SVG-зображеннями — без зовнішніх сервісів;
є товар із малим залишком і такий, що закінчився), 8 покупців і ~120 замовлень за 60 днів у різних статусах
(виконані, відправлені, в обробці, скасовані з поверненням коштів) з оплатами та історією статусів, тож дашборд, графік і
експорт CSV одразу мають що показати. Покупці: `olena.kovalenko@example.com` та ін., пароль `Demo12345`. Адмін — з `SEED_ADMIN_*`.
Команда ідемпотентна (повторний запуск нічого не робить) і **ніколи не запускається автоматично** — прод лишається чистим.
Почати з нуля: `docker compose down -v && docker compose up --build`.

Контакти магазину (`VITE_SUPPORT_PHONE`, `VITE_SUPPORT_EMAIL`) показуються у футері, лише якщо задані.

### Локальна розробка

Потрібен **Node 24 / npm 11** (у npm 10 є баг arborist із peer-залежностями Vite 8 — `npm install` падає).

```bash
docker-compose up -d postgres redis

cd backend
cp ../.env.example .env      # DATABASE_URL та REDIS_HOST → localhost, NODE_ENV=development
npm install
npm run prisma:migrate       # міграції
npm run prisma:seed          # перший адміністратор з SEED_ADMIN_*
npm run prisma:seed:demo     # (за бажанням) реалістичні демо-дані
npm run start:dev

cd ../frontend
npm install
npm run dev                  # http://localhost:5173 (проксі /api → :3000)
npm run storybook            # http://localhost:6006
```

### Скрипти

| | Backend | Frontend |
|---|---|---|
| Лінт | `npm run lint` | `npm run lint` |
| Типи | `npm run typecheck` | `npm run typecheck` |
| Unit-тести | `npm test` | `npm test` |
| E2E | `npm run test:e2e` (потрібні Postgres + Redis) | — |
| Storybook | — | `npm run storybook` · `npm run test:storybook` (stories як браузерні тести; один раз `npx playwright install chromium`) |

## Архітектура

```
Browser ──▶ frontend (nginx :8080) ──/api, /uploads──▶ backend (NestJS :3000) ──▶ PostgreSQL
                                                            │  └─ BullMQ worker
                                                            └──────────────────────▶ Redis (cache + queue)
```

Два незалежні npm-проєкти (`backend/`, `frontend/`) зі спільними кореневими `.gitignore`, `.prettierrc`, `.env.example`.

### Чому PostgreSQL + Prisma

- ACID-транзакції й рядкові блокування — основа атомарного списання складу.
- Реляційна модель (order → items → product) і агрегації (`GROUP BY`, `date_trunc`) для аналітики.
- `pg_trgm` + GIN-індекс для пошуку за назвою.
- Prisma: типобезпечний клієнт, міграції, інтерактивні `$transaction`, параметризований `$queryRaw`.

### Backend

```
backend/
├── prisma/
│   ├── schema.prisma              # моделі, індекси (snake_case таблиці)
│   └── migrations/                # + pg_trgm, CHECK (stock >= 0)
├── src/
│   ├── main.ts / app.setup.ts     # bootstrap; app.setup спільний для main і e2e
│   ├── app.module.ts              # глобальні guards (throttle → JWT → roles) і фільтр помилок
│   ├── config/                    # схема env (class-validator) + типізований AppConfigService
│   ├── common/
│   │   ├── constants/             # ключі метаданих, кешу, черги, пагінації
│   │   ├── decorators/            # @Public, @Roles, @CurrentUser, @AuthThrottle
│   │   ├── guards/                # JwtAuthGuard (глобальний), RolesGuard
│   │   ├── filters/               # AllExceptionsFilter — єдиний формат помилок
│   │   ├── pipes/                 # ValidationPipe з деталями по полях
│   │   ├── dto/  types/
│   │   └── utils/                 # duration, money, pagination, date-range, csv, slug
│   ├── infrastructure/
│   │   ├── prisma/                # PrismaService, seed.ts
│   │   ├── redis/  cache/         # ioredis-клієнт, CatalogCacheService
│   │   ├── queue/                 # BullMQ
│   │   ├── storage/               # збереження зображень (перевірка magic bytes)
│   │   └── logger/                # pino
│   └── modules/
│       ├── auth/  users/
│       ├── categories/  products/ # controllers/{public, admin}
│       ├── cart/
│       ├── orders/
│       │   ├── services/          # checkout, order-status, order-processing, order-queue, mock-payment
│       │   ├── processors/        # BullMQ worker
│       │   └── order-status.policy.ts
│       ├── analytics/
│       └── health/
└── test/
    ├── e2e/                       # критичний флоу на справжніх Postgres + Redis
    └── utils/
```

Кожен модуль: `controller → service → repository (Prisma) + dto/ (+ constants/)`.
Сервіси не знають про HTTP, репозиторії не містять бізнес-правил, вихідні DTO мають `static from()` маппери
(ціни з `DECIMAL` → number, без `passwordHash` тощо).

#### Модель даних

`User`, `RefreshToken`, `Category`, `Product`, `Cart`, `CartItem`, `Order`, `OrderItem` (знімок назви й ціни),
`OrderStatusHistory` (хто, коли, чому), `Payment`.

Індекси:

| Індекс | Для чого |
|---|---|
| `products (category_id, price)` | фільтр категорія + ціновий діапазон |
| `products (price)`, `products (created_at)` | сортування за ціною / новизною |
| `products USING GIN (name gin_trgm_ops)` | пошук `ILIKE '%q%'` за назвою |
| `orders (user_id, created_at)` | історія замовлень користувача |
| `orders (status, created_at)`, `orders (created_at)` | адмін-фільтри та аналітика за період |
| `order_items (product_id)` | топ товарів |

Обмеження на рівні БД: `CHECK (stock >= 0)`, `CHECK (price > 0)`, `CHECK (quantity > 0)`,
`UNIQUE (cart_id, product_id)`, FK `RESTRICT` для товарів у замовленнях.

#### Checkout і атомарне списання складу (ключове)

`POST /api/orders` — **одна транзакція**:

1. читає кошик усередині транзакції; порожній → `400`;
2. для кожної позиції, **відсортованої за `productId`** (однаковий порядок блокувань → без дедлоків), виконує
   ```sql
   UPDATE products SET stock = stock - $qty
   WHERE id = $id AND stock >= $qty AND is_active
   RETURNING id, name, price, stock
   ```
   `UPDATE` бере блокування рядка, і після його отримання Postgres повторно перевіряє `WHERE`.
   Два паралельні checkout на останню одиницю серіалізуються, і другий отримує 0 рядків;
3. якщо хоч одна позиція не зарезервувалась — `409` з переліком `{productId, requested, available}`,
   і **rollback усієї транзакції** (жодна інша позиція не списується, замовлення не створюється);
4. створює `Order` + `OrderItem` (знімок ціни) + `Payment(PENDING)` + запис історії, очищає кошик;
5. після commit — інвалідація кешу каталогу й задача в BullMQ (`jobId = orderId`, ідемпотентно).

E2E-тест: 10 паралельних покупців на товар зі `stock = 3` → рівно 3 × `201`, 7 × `409`, залишок 0.

#### Статуси й черга

```
NEW ──(оплата ок, worker)──▶ PROCESSING ──(admin)──▶ SHIPPED ──(admin)──▶ COMPLETED
 │                               │
 └──(оплата fail / customer / admin)──▶ CANCELLED ◀──(customer / admin)──┘
```

- Правила переходів — чиста `OrderStatusPolicy` (+ хто з акторів що може: `system`, `customer`, `admin`).
  Перехід, заборонений state machine → `409`, заборонений для ролі → `403`. `NEW → PROCESSING` робить лише worker після оплати.
- `OrderStatusService` — єдине місце зміни статусу: у транзакції compare-and-set (`UPDATE … WHERE status = $from`),
  запис історії, при скасуванні — повернення товару на склад і `Payment → REFUNDED/FAILED`.
- `OrderProcessor` (BullMQ, 3 спроби з exponential backoff) викликає мок-оплату
  (`MOCK_PAYMENT_DELAY_MS`, `MOCK_PAYMENT_FAILURE_RATE` — у проді `0`, локально можна задати, напр., `0.1`, щоб перевірити сценарій відмови). Обробка ідемпотентна — повторна задача для не-`NEW` замовлення нічого не робить.
- Якщо Redis був недоступний у момент checkout, замовлення вже збережене, а на старті застосунку
  «завислі» `NEW`-замовлення повторно ставляться в чергу.

#### Кеш каталогу

`GET /products`, `GET /products/:id`, `GET /categories` кешуються в Redis під ключем
`catalog:v{version}:{scope}:{hash(query)}`. Будь-яка зміна товару, категорії чи залишку (checkout, скасування)
робить `INCR catalog:version`: інвалідація O(1), без `KEYS`/`SCAN`, старі ключі вмирають за TTL.
Якщо Redis недоступний, каталог віддається з БД, тобто кеш на коректність не впливає.

#### Безпека та валідація

- DTO + class-validator; глобальний `ValidationPipe({ whitelist, forbidNonWhitelisted, transform })` →
  `400` з `details: [{ field, errors }]`. Env теж валідується на старті.
- Access JWT (15m) у тілі відповіді; refresh (7d) — лише в `httpOnly; SameSite=Strict` cookie, хеш у БД,
  **ротація** на кожен refresh і **reuse detection** (повторне використання старого токена відкликає всі сесії).
- bcrypt; однакова помилка й час відповіді для «немає такого email» / «невірний пароль».
- Rate limit: `THROTTLE_AUTH_LIMIT` запитів за `THROTTLE_AUTH_TTL_SECONDS` на login/register (`429`), плюс загальний ліміт.
- Ролі: глобальний `JwtAuthGuard` (усе закрито, крім `@Public()`), `RolesGuard` (`/admin/*` — лише ADMIN, кошик/замовлення — CUSTOMER).
- SQL-ін'єкції: лише Prisma та параметризовані `$queryRaw` tagged templates.
- Завантаження зображень: перевірка за magic bytes (не за MIME від клієнта), ліміт розміру, випадкові імена файлів.
- CSV-експорт захищений від formula injection; helmet; CORS з allowlist; логи редагують `Authorization`/cookie.

#### Обробка помилок і edge-кейси

Усі помилки мають єдиний формат:
```json
{ "statusCode": 409, "error": "CONFLICT", "message": "Some products are out of stock or unavailable",
  "details": { "items": [{ "productId": "…", "requested": 2, "available": 1 }] },
  "path": "/api/orders", "timestamp": "…" }
```

| Ситуація | Відповідь |
|---|---|
| Товару не вистачає на складі (кошик або checkout) | `409` + що саме і скільки є |
| Порожній кошик | `400` |
| Неіснуюче замовлення / товар / категорія | `404` |
| Чуже замовлення (перегляд або скасування) | `403` |
| Недозволений перехід статусу (напр. `SHIPPED → CANCELLED`) | `409` |
| Одночасна зміна статусу двома акторами | `409`, повторити |
| Видалення категорії з товарами | `409` |
| Дублікат email / назви категорії | `409` |
| Невалідний UUID, query чи body | `400` з деталями |
| Архівований товар у каталозі | `404`; у кошику позначений `isAvailable: false` |

Видалення товару — **архівування** (`isActive = false`): він потрібен для історії замовлень; `PATCH isActive=true` повертає.

#### Логування

pino (JSON, pretty у dev) з `x-request-id`. Ключові події мають поле `event`: `order.created`,
`order.status_changed`, `payment.succeeded/failed`, `auth.login_failed`, `auth.refresh_reuse`, `product.*`, `category.*`.

#### API

Повна документація — Swagger `/api/docs` (схеми згенеровані з DTO і JSDoc).

| | Ендпоінти |
|---|---|
| Auth | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout` · `GET /users/me` |
| Каталог (public) | `GET /products?search&categoryId&minPrice&maxPrice&inStock&sort=newest\|price_asc\|price_desc&page&limit` · `GET /products/:id` · `GET /categories[/:id]` |
| Кошик (customer) | `GET /cart` · `POST /cart/items` · `PATCH /cart/items/:productId` · `DELETE /cart/items/:productId` · `DELETE /cart` |
| Замовлення (customer) | `POST /orders` (checkout) · `GET /orders` · `GET /orders/:id` · `POST /orders/:id/cancel` |
| Admin | `GET/POST/PATCH/DELETE /admin/products` · `POST /admin/products/:id/image` · `POST/PATCH/DELETE /admin/categories` · `GET /admin/orders` · `PATCH /admin/orders/:id/status` |
| Аналітика (admin) | `GET /admin/analytics/summary?from&to` · `/top-products` · `/sales-by-day` · `/export` (CSV) |

### Frontend

```
frontend/src/
├── components/
│   ├── common/    # LinkBehavior, Notifier (toasts), ConfirmDialog, Empty/Error/Loading states, ErrorBoundary
│   ├── layout/    # Header (каталог-меню, пошук з підказками, кошик, меню користувача), Footer, Shop/Account/Admin layouts
│   ├── product/   # ProductCard, ProductGrid, CatalogFilters (сайдбар), ActiveFilterChips, QuantityStepper, StockBadge
│   ├── cart/      # CartItemRow, CartSummary
│   ├── order/     # статуси, прогрес, історія, таблиця позицій, картка замовлення
│   ├── forms/     # Formik-форми: Login, Register, Checkout, Product, Category, OrderStatus, PriceRange, DateRange
│   └── admin/     # KpiCard, SalesChart, TopProductsTable, діалоги товару / категорії / замовлення
├── config/        # env, назва магазину, контакти, локаль/валюта
├── constants/     # маршрути, статуси й дозволені переходи, ліміти, пагінація, UI-константи
├── hooks/         # useAuth, useCart, useCatalogFilters (стан у URL), useNotify, useDebounce, useDocumentTitle
├── pages/         # shop/ (головна, каталог, товар, кошик, checkout), auth/, account/, admin/, 404/403
├── routes/        # createBrowserRouter, ProtectedRoute (ролі), GuestRoute; адмінка — lazy chunk
├── store/
│   ├── index.ts   # makeStore (combineReducers: auth, notifications, api)
│   ├── api/       # RTK Query: baseApi з re-auth + injectEndpoints по доменах
│   ├── middleware/# глобальний toast для помилок мутацій
│   └── slice/     # auth (сесія), notifications (черга toasts)
├── types/  utils/  validation/ (Yup-схеми)
└── theme.ts       # MUI-тема: палітра, типографіка, overrides; LinkBehavior за замовчуванням
```

**Що є в UI** (використано весь API, крім health-check):

| Розділ | Можливості |
|---|---|
| Вітрина | Головна (категорії в сайдбарі, банер, новинки, вигідні пропозиції); каталог з **фільтрами в лівому сайдбарі** (категорія, ціна, наявність; на мобільному — Drawer), **пошуком**, **сортуванням**, **пагінацією** і чипами активних фільтрів; сторінка товару з buy-box справа та схожими товарами; пошук у хедері з live-підказками |
| Кошик і checkout | Optimistic-зміни кількості/видалення, очищення з підтвердженням, попередження про недоступні позиції; checkout-форма (контакти, доставка, оплата) з Yup-валідацією; 409 від сервера показує, яких товарів не вистачило |
| Кабінет | Профіль (`/users/me`), історія замовлень з фільтром за статусом і пагінацією, деталі замовлення: прогрес, оплата, історія статусів, скасування з причиною; поки замовлення `NEW`, сторінка опитує API кожні 2 с, доки worker не обробить оплату |
| Адмінка | Дашборд: KPI, графік виручки/замовлень по днях, топ-5 товарів, період (7/30/90 днів або власний), **експорт CSV**; товари: пошук, фільтри, сортування, створення/редагування в модалці, зображення за URL або завантаженням файлу, архівування/відновлення; категорії: CRUD (видалення заблоковане, якщо є товари); замовлення: фільтри (статус, email, період, покупець), модалка з деталями та зміною статусу (лише дозволені переходи) |

Ключові рішення:

- **Сесія.** Access-токен живе лише в пам'яті (Redux), refresh — у httpOnly-cookie. На старті `restoreSession`
  відновлює сесію, guards чекають на неї (reload не викидає на логін). На 401 `baseQueryWithReauth` оновлює токен і
  повторює запит. Оновлення **single-flight**: паралельні 401 (і подвійні ефекти StrictMode) чекають один refresh. Інакше
  бекенд побачив би повторне використання ротованого токена і через reuse detection відкликав би всі сесії.
- **Ролі.** Кошик і замовлення на бекенді доступні тільки CUSTOMER, тому адміністратор не бачить кнопок «Купити» і кошика,
  а в хедері має посилання на адмін-панель. Гостя «Купити» веде на логін і після входу повертає назад (`state.from`).
- **Optimistic UI кошика:** `onQueryStarted` → `updateQueryData` (лінія рахується зі знімка товару) → при успіху кеш
  замінюється відповіддю сервера (`upsertQueryData`), при помилці — `patch.undo()`.
- **Помилки.** Помилки мутацій глобальний middleware показує toast-ом (MUI Snackbar + Alert); auth- і checkout-помилки
  показуються inline. Серверні помилки валідації (`details: [{field, errors}]`) потрапляють у поля Formik.
  У кожного екрана з даними є стани loading (skeleton), empty та error (з retry).
- **Стан каталогу в URL** — посиланням можна поділитися, працюють «назад/вперед», стан переживає reload.
- **Модальні вікна** там, де контекст сторінки варто зберегти: форми товару й категорії, деталі замовлення в адмінці,
  підтвердження деструктивних дій, скасування замовлення, «дякуємо за замовлення».
- **Бандл:** адмінка (з Recharts) — окремий lazy chunk; vendor-чанки (react / mui / redux) кешуються окремо;
  nginx віддає `/assets` з `immutable`-кешем і SPA-fallback.

### Тести

- **Unit** (46, `src/**/*.spec.ts`): checkout і списання складу (успіх, rollback усіх позицій при нестачі,
  порожній кошик, порядок блокувань, конкуренція), `OrderStatusPolicy`, `OrderStatusService` (повернення на склад,
  compare-and-set), обробка в черзі (ідемпотентність), кеш (інвалідація, fallback без Redis), auth (ротація, reuse detection), утиліти.
- **E2E** (`test/e2e`, справжні Postgres + Redis + BullMQ; окрема БД `marketplace_test`, Redis DB 1):
  кошик → checkout → залишок зменшився → worker оплатив; 409 без побічних ефектів;
  **10 паралельних checkout на 3 одиниці**; скасування повертає склад і доступ до чужого замовлення;
  переходи статусів адміном і аналітика; інвалідація кешу.
- **Frontend unit** (40, `src/**/*.test.ts(x)`): optimistic-перерахунок кошика, форматування, розбір query-параметрів і
  помилок API, усі Yup-схеми, компоненти `ProductCard`, `QuantityStepper`, `LoginForm` (Testing Library).
- **Storybook** (50 stories): кнопки теми, ProductCard (усі стани), QuantityStepper, статуси, Empty/Error/Loading,
  ConfirmDialog, форми (Login, Register, Checkout, Product, Category, OrderStatus), віджети дашборду, CartItemRow.
  Через `@storybook/addon-vitest` stories запускаються як тести в headless Chromium: play-функції (валідація форм,
  кліки, колбеки) та a11y-перевірки.

БД `marketplace_test` створюється init-скриптом `docker/postgres` при першому старті volume
(якщо volume вже був: `docker compose exec postgres createdb -U marketplace marketplace_test`).

### CI

`.github/workflows/ci.yml` на push/PR: backend — lint, typecheck, unit, e2e (Postgres + Redis як services), build;
frontend — lint, typecheck, unit-тести, stories у Chromium, build, build-storybook.

## Що не встигли / зробили б інакше

- **Реальний платіжний провайдер.** Зараз `MockPaymentGateway` симулює списання з затримкою; інтерфейс `charge()`
  ізольований, тож інтеграція (LiqPay / Stripe тощо) — заміна одного класу плюс webhook на підтвердження оплати.
- **Transactional outbox** замість «commit, потім enqueue». Зараз втрачену задачу підбирає відновлення на старті;
  з outbox задача писалася б у тій самій транзакції, що й замовлення.
- **Окремий процес worker-а**. Зараз BullMQ-обробник живе в процесі API, що достатньо для тестового. У проді —
  окремий entrypoint і масштабування незалежно від API.
- **Ключ ідемпотентності для checkout** (`Idempotency-Key`), щоб подвійний клік чи повтор запиту не створював друге замовлення.
- **Резервування складу з таймаутом** (hold на час оплати) замість списання одразу при checkout.
- Сховище throttler у Redis (зараз in-memory — ліміти на інстанс, а не на кластер).
- S3-сумісне сховище для зображень замість локального диска.
- Frontend: e2e-тести всього сценарію (Playwright) у CI; кошик для гостя (localStorage + злиття після логіну);
  збереження адрес доставки в профілі — зараз адреса передається одним рядком, як очікує API.
- Повнотекстовий пошук (`tsvector`) з ранжуванням, якщо потрібен пошук по опису.
- Prisma CLI 7 тягне `effect` з advisory GHSA-7589-6fvf-x4pw (ReDoS у `Schema.TemplateLiteral`). CLI використовується лише
  для `migrate deploy` на старті й не обробляє даних користувача; фікс — тільки даунгрейдом до Prisma 6.
