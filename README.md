# Mini Marketplace

Інтернет-магазин з адмінкою: каталог, кошик, оформлення з мок-оплатою, склад, аналітика.

## Стек

| | |
|---|---|
| Backend | NestJS, Prisma, JWT (access + refresh), BullMQ, pino, Swagger |
| Дані | PostgreSQL 17, Redis 7, S3 (у compose — SeaweedFS) |
| Frontend | React, Vite, MUI, RTK Query, Formik + Yup, React Router, Recharts, Storybook |
| Тести | Vitest, Supertest, Testing Library, Storybook, Playwright |
| Infra | Docker, docker-compose, GitHub Actions |

## Як запустити

Потрібні Docker і `openssl`. Команди нижче створюють `.env`, генерують JWT-ключі й паролі для Redis і S3, піднімають усе в Docker і заливають демо-дані:

```bash
cp .env.example .env
sed -i.bak \
  -e "s/^JWT_ACCESS_SECRET=.*/JWT_ACCESS_SECRET=$(openssl rand -hex 32)/" \
  -e "s/^JWT_REFRESH_SECRET=.*/JWT_REFRESH_SECRET=$(openssl rand -hex 32)/" \
  -e "s/^REDIS_PASSWORD=.*/REDIS_PASSWORD=$(openssl rand -hex 24)/" \
  -e "s/^S3_SECRET_ACCESS_KEY=.*/S3_SECRET_ACCESS_KEY=$(openssl rand -hex 24)/" \
  -e "s/^SEED_ADMIN_EMAIL=.*/SEED_ADMIN_EMAIL=admin@example.com/" \
  -e "s/^SEED_ADMIN_PASSWORD=.*/SEED_ADMIN_PASSWORD=Admin12345/" \
  .env && rm .env.bak
docker compose up -d --build --wait
docker compose exec backend node dist/infrastructure/prisma/seed-demo.js
```

| | |
|---|---|
| Сайт | http://localhost:8080 |
| Swagger | http://localhost:8080/api/docs |
| Адмін | `admin@example.com` / `Admin12345` |
| Покупець | `olena.kovalenko@example.com` / `Demo12345` (є ще 7 покупців з тим самим паролем) |

У демо-даних 32 товари, 8 покупців і близько 120 замовлень за останні 60 днів. Щоб почати з чистого аркуша: `docker compose down -v`.

Для справжнього сервера все так само, тільки адміна задай свого в `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`. Якщо в JWT-ключах чи паролі S3 лишиться `change-me`, backend у production просто не запуститься.

Що піднімається: `postgres`, `redis`, `s3`, `backend` (API), `worker` (обробка замовлень) і `frontend` (nginx). Назовні відкритий тільки nginx, решта слухає `127.0.0.1`, Redis і S3 під паролем. Міграції й адмін створюються автоматично під час старту backend.

Картинки зберігаються в S3 із compose. Щоб використати інший S3 (AWS, R2), пропиши ключі в `S3_*`, а адресу в `DOCKER_S3_ENDPOINT` (для AWS залиш її порожньою).

### Без Docker

Node 24. У `.env` хости на `localhost` (S3 уже так у `.env.example`; без S3 — `STORAGE_DRIVER=local`). Контейнери compose все одно ходять у свої сервіси.

```bash
docker compose up -d postgres redis s3

cd backend && npm i
npm run prisma:migrate && npm run prisma:seed
npm run start:dev        # API :3000
npm run start:worker     # worker

cd frontend && npm i
npm run dev              # :5173
npm run storybook        # :6006
```

Перевірки: `npm run lint`, `npm run typecheck`, `npm test` в обох; `npm run test:e2e` — backend (потрібні Postgres + Redis) і frontend (Playwright, потрібен піднятий стек з демо-даними); `npm run test:storybook` у frontend.

## Чому такий стек

- **PostgreSQL**, бо найважливіше тут — склад. Транзакції й блокування рядків гарантують, що один товар не продасться двічі. Аналітика — звичайні `GROUP BY` по днях. Пошук по назві працює через `pg_trgm` з GIN-індексом, по опису через `tsvector`
- **Prisma** дає типізований клієнт і міграції. Де потрібен точний SQL (блокування кошика, `FOR UPDATE SKIP LOCKED` в outbox), пишу параметризований `$queryRaw`
- **Redis + BullMQ**: оплата й обробка замовлень ідуть у фоні, в окремому worker, з повторами при збоях. Той самий Redis тримає кеш каталогу і ліміти запитів
- **Outbox**: подія про нове замовлення пишеться в базу разом із самим замовленням. Навіть якщо Redis у цей момент недоступний, нічого не загубиться, worker підхопить подію пізніше
- **S3**: картинки не лежать на диску контейнера, тому API можна спокійно масштабувати

## Архітектура

```
browser → nginx → API (NestJS) → PostgreSQL ← worker
                    ├→ Redis (кеш, rate limit, черга) ←┘
                    └→ S3 (картинки)
```

API і worker — один образ, різні точки входу. Worker скейлиться: `--scale worker=3`.

Backend: модулі `auth`, `users`, `addresses`, `categories`, `products`, `cart`, `orders`, `analytics`, `health`, у кожному `controller → service → repository`. Спільне в `common/` і `infrastructure/`.

Frontend: `components`, `pages`, `routes`, `store`, `hooks`, `validation`, `utils`, `types`.

### Модель

`User`, `RefreshToken`, `Address`, `Category`, `Product`, `Cart`, `CartItem`, `Order`, `OrderItem` (знімок назви й ціни), `OrderStatusHistory`, `Payment`, `OutboxEvent`.

Індекси: категорія + ціна, ціна, дата, trigram по назві, GIN по `search_vector`, замовлення по користувачу / статусу / даті, `UNIQUE (user_id, idempotency_key)`. У БД `CHECK (stock >= 0)`, `CHECK (price > 0)`.

### Оформлення і склад

`POST /api/orders`, одна транзакція. Спершу кошик блокується `FOR UPDATE`, тому паралельні оформлення одного кошика йдуть по черзі й дубля замовлення не буде. Далі:
1. позиції сортуються за `productId` (без дедлоків), кожна списується `UPDATE ... WHERE stock >= qty`
2. не вистачило хоч одного — rollback, `409` з тим, чого скільки є
3. ціни змінились від того, що бачив покупець — rollback, `409 price_changed`
4. створюються замовлення, оплата `PENDING`, подія в outbox, з кошика видаляються оформлені позиції

Worker кожні 500 мс забирає події з outbox і ставить у чергу. Redis ліг — подія чекає в БД.

`Idempotency-Key`: повтор чи подвійний клік повертає те саме замовлення.

10 паралельних замовлень на 3 шт. → 3 успішних, 7 × `409`, залишок 0 (є e2e).

### Статуси

```
NEW → PROCESSING → SHIPPED → COMPLETED
 └──────┴──→ CANCELLED
```

- `NEW → PROCESSING` — тільки worker після оплати, далі адмін; покупець скасовує `NEW` / `PROCESSING`
- заборонений перехід `409`, не та роль `403`
- скасування повертає товар, оплата → `REFUNDED`
- оплата ідемпотентна, ретраї з backoff
- раз на хвилину: завислі `NEW` знову в чергу; якщо оплата так і не пройшла за 30 хв (`PAYMENT_TIMEOUT_MINUTES`), замовлення скасовується і товар повертається. Замовлення, до яких worker ще не дійшов (наприклад, був вимкнений), не скасовуються
- outbox після помилки чекає з наростанням (до 30 с), а не крутиться
- мок-оплата: `MOCK_PAYMENT_DELAY_MS`, `MOCK_PAYMENT_FAILURE_RATE`

### Кеш

Каталог і категорії в Redis, версії в ключі на двох рівнях:
- глобальна версія — для списків товарів і категорій; `INCR` при будь-якій зміні з адмінки або коли товар закінчився / повернувся в наявність
- версія кожного товару — для його сторінки; `INCR`, коли замовлення чи скасування змінює його залишок

Redis ліг — читаємо з БД.

### Безпека

- валідація DTO і env, зайві поля відкидаються
- access 15 хв, refresh 7 днів у httpOnly cookie, ротація + reuse detection (відкликані токени живуть до кінця терміну), гонка вкладок не розлогінює
- bcrypt, однакова відповідь на «нема email» і «невірний пароль»
- rate limit у Redis по IP; Redis ліг — ліміти рахуються в пам'яті
- невдалі входи: 10 за 15 хв на email з одного IP і 50 з усіх IP разом. Чужими спробами з іншого IP власника не заблокуєш, а підбір з багатьох IP впирається в загальний ліміт
- ролі: `/admin/*` тільки ADMIN, кошик і замовлення тільки покупець
- тільки параметризований SQL, `%` і `_` у пошуку екрануються
- картинки перевіряються за вмістом, випадкові імена, віддаються з `CSP: sandbox`
- helmet, CSP у nginx, CORS allowlist, CSV без formula injection, токени в логах ховаються
- nginx не від root, Swagger вимикається `SWAGGER_ENABLED=false`

### Помилки

Формат: `{ statusCode, error, message, details, path, timestamp }`.

Нема на складі / зміна ціни / недозволений статус / склад змінився під час редагування — `409`. Порожній кошик і невалідні дані — `400`. Нема — `404`, чуже — `403`.

Видалення товару = архівування, щоб не ламати історію.

### Аналітика

Дні рахуються в таймзоні магазину `APP_TIMEZONE` (`Europe/Kyiv`), не в UTC. Виручка, кількість замовлень, топ-5, графік по днях, CSV.

### API

Повністю в Swagger.

| | |
|---|---|
| Auth | `POST /auth/register`, `/login`, `/refresh`, `/logout`, `GET /users/me` |
| Адреси | CRUD `/users/me/addresses` |
| Каталог | `GET /products` (пошук, категорія, ціна, наявність, сортування, сторінки), `/products/:id`, `/categories` |
| Кошик | `GET /cart`, `POST /cart/items`, `PATCH/DELETE /cart/items/:productId`, `DELETE /cart`, `POST /cart/merge` |
| Замовлення | `POST /orders`, `GET /orders`, `GET /orders/:id`, `POST /orders/:id/cancel` |
| Адмін | CRUD товарів (+ картинка) і категорій, замовлення, зміна статусу, аналітика |

### Frontend

- вітрина: каталог з фільтрами в URL, пошук з підказками, сторінка товару
- кошик з optimistic UI; гостьовий кошик у localStorage, після входу зливається з акаунтом
- оформлення: Formik + Yup, підставляється збережена адреса
- кабінет: замовлення, скасування, адреси
- адмінка: дашборд, товари, категорії, замовлення (окремий lazy chunk)
- помилки API українською, loading / empty / error всюди

## Тести

- backend: 89 unit, 27 e2e на справжніх Postgres + Redis
- frontend: 51 unit, 53 Storybook-тести
- Playwright: гість → кошик → реєстрація → оплачене замовлення; адмінка

CI на push і PR: lint, typecheck, тести, build, збірка Docker-образів і Playwright проти повного стеку.

## Що зробив би інакше в продакшені

- справжня оплата (LiqPay або Stripe) з вебхуками і перевіркою підпису; зараз замість неї мок за інтерфейсом `charge()`
