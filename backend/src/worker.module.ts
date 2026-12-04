import { Module } from '@nestjs/common';
import { AppConfigModule } from './config/config.module.js';
import { CacheModule } from './infrastructure/cache/cache.module.js';
import { LoggerModule } from './infrastructure/logger/logger.module.js';
import { OutboxModule } from './infrastructure/outbox/outbox.module.js';
import { PrismaModule } from './infrastructure/prisma/prisma.module.js';
import { QueueModule } from './infrastructure/queue/queue.module.js';
import { RedisModule } from './infrastructure/redis/redis.module.js';
import { StorageModule } from './infrastructure/storage/storage.module.js';
import { OrdersWorkerModule } from './modules/orders/orders-worker.module.js';

@Module({
  imports: [
    AppConfigModule,
    LoggerModule,
    PrismaModule,
    RedisModule,
    CacheModule,
    QueueModule,
    OutboxModule,
    StorageModule,
    OrdersWorkerModule,
  ],
})
export class WorkerModule {}
