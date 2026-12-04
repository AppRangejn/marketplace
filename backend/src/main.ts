import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module.js';
import { configureApp, setupSwagger } from './app.setup.js';
import { AppConfigService } from './config/app-config.service.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });
  app.useLogger(app.get(Logger));

  configureApp(app);
  const config = app.get(AppConfigService);
  if (config.get('swaggerEnabled')) setupSwagger(app);

  const port = config.get('port');
  await app.listen(port);
  app
    .get(Logger)
    .log(
      `API listening on :${port}${config.get('swaggerEnabled') ? ', docs at /api/docs' : ''}`,
      'Bootstrap',
    );
}
await bootstrap();
