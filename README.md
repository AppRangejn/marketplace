# Mini Marketplace

Інтернет-магазин з адмін-панеллю: каталог, кошик, checkout з мок-оплатою, склад, аналітика.

## Стек

| Шар | Що |
|---|---|
| Backend | NestJS, Prisma, class-validator, JWT (access + refresh), BullMQ, pino, Swagger |
| БД / кеш / черга | PostgreSQL 17, Redis 7 |
| Frontend | React, Vite, MUI, RTK Query, Formik + Yup, React Router, Recharts, Storybook |
| Тести | Vitest, Supertest, Testing Library, Storybook (interaction + a11y) |
| Infra | Docker, docker-compose, GitHub Actions |

## Запуск

```bash
cp .env.example .env
docker compose up --build
```

У `.env` перед стартом задати:
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`: різні, `openssl rand -hex 32`. З `change-me` у production API не стартує
- `REDIS_PASSWORD`: `openssl rand -hex 24`
- `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` (мін. 8 символів)

| | URL |
|---|---|
| Сайт | http://localhost:8080 |
| API | http://localhost:8080/api |
| Swagger | http://localhost:8080/api/docs |

Назовні відкритий тільки nginx. Postgres і Redis слухають лише `127.0.0.1`, у Redis є пароль.

На старті backend сам застосовує міграції і створює адміна з `SEED_ADMIN_*`. Більше нічого в базу не пише.

Демо-дані (6 категорій, 32 товари, 8 покупців, ~120 замовлень за 60 днів), коли стек уже піднятий:

```bash
docker compose exec backend node dist/infrastructure/prisma/seed-demo.js
```

- покупці: `olena.kovalenko@example.com` та ін., пароль `Demo12345`
- повторний запуск нічого не робить
- з нуля: `docker compose down -v && docker compose up --build`
- без Docker: `cd backend && npm run prisma:seed:demo`

### Локально без Docker

Node 24 / npm 11.

```bash
docker compose up -d postgres redis

cd backend && npm i
npm run prisma:migrate && npm run prisma:seed   # + prisma:seed:demo за бажанням
npm run start:dev                               # :3000

cd frontend && npm i
npm run dev                                     # :5173
npm run storybook                               # :6006
```

| | Backend | Frontend |
|---|---|---|
| Лінт / типи | `npm run lint` / `npm run typecheck` | те саме |
| Unit | `npm test` | `npm test` |
| E2E | `npm run test:e2e` (потрібні Postgres + Redis) | — |
| Storybook-тести | — | `npm run test:storybook` |

## Чому PostgreSQL + Prisma

- транзакції і блокування рядків для атомарного списання складу
- реляційні дані (замовлення → позиції → товари) і агрегації для аналітики
- `pg_trgm` + GIN для пошуку за назвою
- Prisma: типізований клієнт, міграції, `$transaction`, параметризований `$queryRaw`

Інші бібліотеки:
- BullMQ: черга на тому ж Redis, що й кеш, з ретраями
- RTK Query: кеш запитів і зручний optimistic update
- MUI: готові компоненти, тема з одного файлу

## Архітектура

```
browser → nginx (frontend :8080) → /api → NestJS (:3000, тільки всередині docker-мережі) → PostgreSQL
                                              └→ Redis (кеш каталогу + BullMQ)
```

Backend, `src/modules`: `auth`, `users`, `categories`, `products`, `cart`, `orders`, `analytics`, `health`.
- кожен модуль: `controller → service → repository (Prisma)` + `dto/`
- спільне: `common/` (guards, decorators, filters, pipes, constants, utils), `infrastructure/` (prisma, redis, cache, queue, storage, logger)

Frontend `src/`: `components`, `pages`, `routes`, `store` (RTK Query + slices), `hooks`, `validation` (Yup), `constants`, `config`, `utils`, `types`, `theme.ts`.

### Модель і індекси

`User`, `RefreshToken`, `Category`, `Product`, `Cart`, `CartItem`, `Order`, `OrderItem` (зберігає назву і ціну на момент покупки), `OrderStatusHistory`, `Payment`.

| Індекс | Навіщо |
|---|---|
| `products (category_id, price)` | фільтр за категорією і ціною |
| `products (price)`, `products (created_at)` | сортування |
| `products GIN (name gin_trgm_ops)` | пошук за назвою |
| `orders (user_id, created_at)` | історія замовлень |
| `orders (status, created_at)`, `orders (created_at)` | адмін-фільтри, аналітика |
| `order_items (product_id)` | топ товарів |

Обмеження в БД: `CHECK (stock >= 0)`, `CHECK (price > 0)`, `UNIQUE (cart_id, product_id)`.

### Checkout і склад

`POST /api/orders`, все в одній транзакції:
1. кошик читається в транзакції; порожній → `400`
2. по кожній позиції (відсортовано за `productId`, щоб не було дедлоків):
   ```sql
   UPDATE products SET stock = stock - $qty
   WHERE id = $id AND stock >= $qty AND is_active
   RETURNING ...
   ```
3. хоч одна позиція не списалась → rollback усього, `409` з тим, чого і скільки не вистачає
4. створюються `Order`, `OrderItem`, `Payment(PENDING)`, запис в історії, кошик чиститься
5. після commit: скидається кеш каталогу, задача йде в BullMQ

Паралельні запити на останню одиницю чекають блокування рядка, і другий отримує 0 рядків. Перевірено e2e: 10 паралельних checkout на `stock = 3` → 3 × `201`, 7 × `409`, залишок 0.

### Статуси і черга

```
NEW → PROCESSING → SHIPPED → COMPLETED
 └──────┴──→ CANCELLED
```

- `NEW → PROCESSING` робить тільки worker після мок-оплати
- далі статуси міняє адмін; покупець може скасувати `NEW` / `PROCESSING`
- заборонений перехід → `409`, не та роль → `403`
- скасування повертає товар на склад, оплата → `REFUNDED`
- worker: 3 спроби з backoff, повторна задача нічого не ламає
- раз на хвилину окрема задача шукає `NEW`-замовлення старші за хвилину без живої задачі (не потрапили в чергу або вичерпали спроби) і ставить їх у чергу знову
- мок-оплата: `MOCK_PAYMENT_DELAY_MS`, `MOCK_PAYMENT_FAILURE_RATE` (напр. `0.1`, щоб побачити відмову)

### Кеш каталогу

- `GET /products`, `/products/:id`, `/categories` → Redis, ключ `catalog:v{version}:...`
- будь-яка зміна товару, категорії чи залишку робить `INCR catalog:version`, і старі ключі просто вмирають за TTL
- Redis впав → дані йдуть з БД

### Безпека

- DTO + class-validator, `whitelist` + `forbidNonWhitelisted`; env теж валідується
- access JWT 15 хв у відповіді, refresh 7 днів у httpOnly cookie; ротація + reuse detection (старий refresh відкликає всі сесії)
- bcrypt; однакова відповідь на «нема email» і «невірний пароль»
- rate limit на login/register (`429`) + загальний
- глобальний JWT guard, `RolesGuard`: `/admin/*` тільки ADMIN, кошик і замовлення тільки CUSTOMER
- SQL: тільки Prisma і параметризований `$queryRaw`
- зображення перевіряються за magic bytes, є ліміт розміру, імена файлів випадкові
- helmet на API, CSP / X-Frame-Options / nosniff у nginx для сайту, CORS allowlist, CSV захищений від formula injection, токени і cookie в логах ховаються
- rate limit по IP рахується коректно: API доступне тільки через nginx, а `trust proxy` довіряє одному хопу
- у production API не стартує з дефолтними JWT-секретами

### Помилки

Один формат для всіх: `{ statusCode, error, message, details, path, timestamp }`.

| Кейс | Код |
|---|---|
| нема на складі | `409` + що і скільки є |
| порожній кошик | `400` |
| нема замовлення / товару | `404` |
| чуже замовлення | `403` |
| недозволений перехід статусу | `409` |
| категорія з товарами | `409` |
| невалідний body / query / UUID | `400` з полями |

Видалення товару = архівування (`isActive = false`), щоб не зламати історію замовлень.

### Логи

pino, JSON, `x-request-id`. Події: `order.created`, `order.status_changed`, `payment.succeeded/failed`, `auth.login_failed`, `auth.refresh_reuse`, `product.*`, `category.*`.

### API

Все є в Swagger `/api/docs`.

| | |
|---|---|
| Auth | `POST /auth/register`, `/login`, `/refresh`, `/logout`, `GET /users/me` |
| Каталог | `GET /products?search&categoryId&minPrice&maxPrice&inStock&sort&page&limit`, `GET /products/:id`, `GET /categories` |
| Кошик | `GET /cart`, `POST /cart/items`, `PATCH/DELETE /cart/items/:productId`, `DELETE /cart` |
| Замовлення | `POST /orders`, `GET /orders`, `GET /orders/:id`, `POST /orders/:id/cancel` |
| Admin | CRUD `/admin/products` (+ `POST /:id/image`), CRUD `/admin/categories`, `GET /admin/orders`, `PATCH /admin/orders/:id/status` |
| Аналітика | `GET /admin/analytics/summary`, `/top-products`, `/sales-by-day`, `/export` (CSV) |

### Frontend

- вітрина: головна, каталог (фільтри категорія / ціна / наявність, пошук, сортування, пагінація, стан в URL), сторінка товару, пошук з підказками в хедері
- кошик з optimistic UI: одразу міняємо кеш RTK Query, при помилці `patch.undo()`
- checkout: форма на Formik + Yup, якщо щось закінчилось, видно що саме
- кабінет: профіль, історія замовлень, деталі, скасування
- адмінка: дашборд (виручка, кількість замовлень, топ-5, графік по днях, період, CSV), товари (CRUD, файл або URL зображення), категорії, замовлення і зміна статусу
- захист роутів за роллю, сесія відновлюється після reload, refresh токена single-flight
- loading / empty / error на кожному екрані, помилки валідації з сервера показуються в полях форми
- адмінка вантажиться окремим lazy chunk

## Тести

- backend unit (46): checkout і списання складу (rollback, порядок блокувань, конкуренція), статуси, черга, кеш, auth
- backend e2e (справжні Postgres + Redis): кошик → checkout → залишок зменшився → worker оплатив; 10 паралельних checkout на 3 шт.; скасування; чуже замовлення; аналітика
- frontend unit (40): optimistic-перерахунок кошика, Yup-схеми, утиліти, компоненти
- Storybook (50 stories): кнопки, картка товару, форми, статуси, стани, віджети дашборду; запускаються як тести в Chromium

## CI

`.github/workflows/ci.yml`, на push і PR:
- backend: lint, typecheck, unit, e2e (Postgres + Redis як services), build
- frontend: lint, typecheck, unit, Storybook-тести, build, build-storybook

## Що не встиг / зробив би інакше

- реальна оплата (LiqPay / Stripe) + webhook; зараз мок за інтерфейсом `charge()`
- outbox-таблиця замість «commit, потім у чергу»
- worker окремим процесом, а не в API
- `Idempotency-Key` на checkout від подвійного кліку
- резерв товару на час оплати замість списання одразу
- rate limit у Redis (зараз in-memory, на один інстанс)
- зображення в S3, а не на диску
- e2e фронту в CI (Playwright), гостьовий кошик, збережені адреси
- повнотекстовий пошук (`tsvector`) по опису
