import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule, seconds } from '@nestjs/throttler';
import {
  ACCOUNT_THROTTLE_KEY,
  ACCOUNT_THROTTLE_TTL_MS,
  AUTH_THROTTLE_KEY,
  REDIS_CLIENT,
} from './common/constants/index.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { AppConfigModule } from './config/config.module.js';
import { AppConfigService } from './config/app-config.service.js';
import { CacheModule } from './infrastructure/cache/cache.module.js';
import { LoggerModule } from './infrastructure/logger/logger.module.js';
import { PrismaModule } from './infrastructure/prisma/prisma.module.js';
import { OutboxModule } from './infrastructure/outbox/outbox.module.js';
import { RedisThrottlerStorage } from './infrastructure/redis/redis-throttler.storage.js';
import { RedisModule } from './infrastructure/redis/redis.module.js';
import type { Redis } from 'ioredis';
import { StorageModule } from './infrastructure/storage/storage.module.js';
import { UploadsModule } from './infrastructure/storage/uploads.module.js';
import { AnalyticsModule } from './modules/analytics/analytics.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CartModule } from './modules/cart/cart.module.js';
import { CategoriesModule } from './modules/categories/categories.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { ProductsModule } from './modules/products/products.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { AddressesModule } from './modules/addresses/addresses.module.js';

@Module({
  imports: [
    AppConfigModule,
    LoggerModule,
    PrismaModule,
    RedisModule,
    CacheModule,
    OutboxModule,
    StorageModule,
    ThrottlerModule.forRootAsync({
      inject: [AppConfigService, REDIS_CLIENT],
      useFactory: (config: AppConfigService, redis: Redis) => ({
        storage: new RedisThrottlerStorage(redis),
        throttlers: [
          { name: 'default', ttl: seconds(60), limit: 300 },
          {
            name: 'auth',
            ttl: config.get('throttle').authTtlMs,
            limit: config.get('throttle').authLimit,
            skipIf: (ctx) =>
              !Reflect.getMetadata(AUTH_THROTTLE_KEY, ctx.getHandler()),
          },
          {
            name: 'account',
            ttl: ACCOUNT_THROTTLE_TTL_MS,
            limit: config.get('throttle').accountLimit,
            skipIf: (ctx) =>
              !Reflect.getMetadata(ACCOUNT_THROTTLE_KEY, ctx.getHandler()),
            getTracker: (req: { body?: { email?: unknown } }) => {
              const email = req.body?.email;
              return `account:${typeof email === 'string' ? email.trim().toLowerCase() : ''}`;
            },
          },
        ],
      }),
    }),
    HealthModule,
    UploadsModule,
    AuthModule,
    UsersModule,
    AddressesModule,
    CategoriesModule,
    ProductsModule,
    CartModule,
    OrdersModule,
    AnalyticsModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
