import { Test, type TestingModule } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Redis } from 'ioredis';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';
import { WorkerModule } from '../../src/worker.module.js';
import { REDIS_CLIENT } from '../../src/common/constants/index.js';
import { Role } from '../../src/generated/prisma/client.js';
import { PrismaService } from '../../src/infrastructure/prisma/prisma.service.js';
import bcrypt from 'bcryptjs';

export interface TestContext {
  app: NestExpressApplication;
  worker: TestingModule;
  close: () => Promise<void>;
  prisma: PrismaService;
  redis: Redis;
  http: () => ReturnType<typeof request>;
}

export async function createTestApp(): Promise<TestContext> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({
    logger: false,
  });
  configureApp(app);
  await app.init();

  const worker = await Test.createTestingModule({
    imports: [WorkerModule],
  }).compile();
  worker.useLogger(false);
  await worker.init();

  return {
    app,
    worker,
    close: async () => {
      await worker.close();
      await app.close();
    },
    prisma: app.get(PrismaService),
    redis: app.get<Redis>(REDIS_CLIENT),
    http: () => request(app.getHttpServer()),
  };
}

export async function resetState({
  prisma,
  redis,
}: TestContext): Promise<void> {
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE order_status_history, payments, order_items, orders,
                   cart_items, carts, products, categories, refresh_tokens,
                   addresses, outbox_events, users
    RESTART IDENTITY CASCADE`);
  await redis.flushdb();
}

export async function createAdminToken(ctx: TestContext): Promise<string> {
  const email = 'admin@e2e.test';
  const password = 'Admin12345';
  await ctx.prisma.user.create({
    data: {
      email,
      role: Role.ADMIN,
      passwordHash: await bcrypt.hash(password, 4),
    },
  });
  const res = await ctx
    .http()
    .post('/api/auth/login')
    .send({ email, password })
    .expect(200);
  return (res.body as { accessToken: string }).accessToken;
}

let customerSeq = 0;
export async function registerCustomer(ctx: TestContext): Promise<string> {
  customerSeq += 1;
  const res = await ctx
    .http()
    .post('/api/auth/register')
    .send({
      email: `customer${customerSeq}-${Date.now()}@e2e.test`,
      password: 'Secret123',
    })
    .expect(201);
  return (res.body as { accessToken: string }).accessToken;
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

export async function waitFor<T>(
  load: () => Promise<T>,
  predicate: (value: T) => boolean,
  timeoutMs = 10_000,
): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = await load();
    if (predicate(value)) return value;
    if (Date.now() > deadline)
      throw new Error('waitFor: condition not met in time');
    await new Promise((r) => setTimeout(r, 100));
  }
}
