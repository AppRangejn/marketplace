# Mini Marketplace


> Статус: каркас проєкту (структура, залежності, інфраструктура). Бізнес-логіка — в розробці.

## Стек

| Шар | Технології |
|---|---|
| Backend | NestJS 12 (TypeScript, ESM), Prisma 7, BullMQ, JWT (passport-jwt), class-validator, Swagger, pino |
| БД / кеш / черга | PostgreSQL 17, Redis 7 |
| Frontend | React 19, Vite 8, MUI 9, Redux Toolkit + RTK Query, Formik + Yup, React Router 8, Recharts |
| Тести | Vitest, Supertest, Testing Library, MSW, Storybook 11 |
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

### Локальна розробка

Потрібен **Node 24 / npm 11** (у npm 10 є баг arborist із peer-залежностями Vite 8 — `npm install` падає).

```bash
docker-compose up -d postgres redis

cd backend
cp ../.env.example .env      # DATABASE_URL та REDIS_HOST → localhost
npm install
npm run prisma:migrate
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
| Unit-тести | `npm test` | `npm test` |
| E2E | `npm run test:e2e` | — |
| Storybook | — | `npm run storybook` |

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
backend/src/
├── main.ts / app.module.ts
├── config/                 # валідація та типізація env
├── common/
│   ├── constants/          # спільні константи (ролі, ключі кешу, назви черг)
│   ├── decorators/         # @CurrentUser, @Roles, @Public
│   ├── guards/             # JwtAuthGuard (глобальний), RolesGuard
│   ├── filters/            # AllExceptionsFilter (+ маппінг помилок Prisma)
│   ├── interceptors/  pipes/  dto/ (пагінація)  utils/
├── infrastructure/         # prisma, redis, cache, queue, storage (файли)
└── modules/                # auth, users, categories, products, cart, orders, analytics
    └── <module>/           # controller → service → repository + dto/ (+ constants/)
```

**Модель даних:** User, RefreshToken, Category, Product (`stock CHECK >= 0`), Cart, CartItem,
Order, OrderItem (знімок ціни), OrderStatusHistory, Payment (mock).
**Індекси:** `Product(categoryId, price)`, `Product(price)`, `Product(createdAt)`, GIN trigram на `Product.name`,
`Order(userId, createdAt)`, `Order(status)`, `OrderItem(productId)`.

**Checkout (ключове).** Одна транзакція: для кожної позиції кошика (у фіксованому порядку `productId` — без дедлоків)
```sql
UPDATE "Product" SET stock = stock - $qty WHERE id = $id AND stock >= $qty
```
0 змінених рядків → `409 Conflict` і rollback усього замовлення. Перевірка й списання в одному операторі,
тож паралельні запити не продадуть більше залишку. Далі — створення Order/OrderItem/Payment, очищення кошика,
після commit — задача в BullMQ та інвалідація кешу каталогу.

**Черга.** `OrderProcessor`: `NEW → PROCESSING` → мок-оплата; невдача → `CANCELLED` з поверненням складу.
Переходи статусів — state machine (`NEW → PROCESSING → SHIPPED → COMPLETED`, скасування до `SHIPPED`).

**Кеш каталогу.** Ключ `catalog:v{version}:{hash(query)}`; будь-яка зміна товару/категорії/залишку робить `INCR catalog:version`.

**Безпека.** Access JWT (15m) + refresh (7d, httpOnly cookie, ротація, хеш у БД), bcrypt, helmet,
rate limit на login/register, `ValidationPipe({ whitelist, forbidNonWhitelisted })`,
доступ до чужого замовлення → 404, перевірка MIME/розміру при завантаженні зображень.

### Frontend

```
frontend/src/
├── components/   # перевикористовувані UI-компоненти (+ *.stories.tsx)
├── config/       # env, налаштування застосунку
├── constants/    # маршрути, ключі, ліміти
├── hooks/        # useAppDispatch/useAppSelector, useDebounce…
├── pages/        # сторінки каталогу, товару, кошика, checkout, кабінету, адмінки
├── routes/       # роутер, ProtectedRoute, AdminRoute
├── store/
│   ├── index.ts  # configureStore
│   ├── api/      # RTK Query: baseApi + injectEndpoints по доменах
│   └── slice/    # auth та інші клієнтські слайси
├── types/
├── utils/
├── validation/   # Yup-схеми форм
├── theme.ts      # MUI-тема
└── main.tsx
```

- **Optimistic UI кошика:** `onQueryStarted` → `updateQueryData` → `patchResult.undo()` при помилці.
- **Auth:** access-токен у `auth`-слайсі, `baseQueryWithReauth` автоматично оновлює токен при 401.
- Фільтри каталогу — у URL query-параметрах.

### Тести

- Unit: логіка checkout/списання складу, state machine статусів, кеш, auth.
- E2E: кошик → checkout → перевірка залишку; конкурентний checkout на товар зі stock = 1 → рівно один успіх.
- Frontend: компоненти (Vitest + Testing Library), stories у Storybook.

### CI

`.github/workflows/ci.yml` на push/PR: backend — lint, typecheck, unit, міграції, e2e (Postgres + Redis як services);
frontend — lint, build, tests, build-storybook.

## Що не встигли / зробили б інакше

_Буде заповнено по завершенню._

- Prisma CLI 7 тягне `effect` з advisory GHSA-7589-6fvf-x4pw (ReDoS). Це dev-залежність CLI, у рантайм не потрапляє; фікс лише даунгрейдом до Prisma 6.
