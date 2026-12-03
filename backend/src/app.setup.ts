import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { REFRESH_COOKIE_NAME } from './common/constants/index.js';
import { createValidationPipe } from './common/pipes/validation.pipe.js';
import { AppConfigService } from './config/app-config.service.js';

export const API_PREFIX = 'api';

export function configureApp(app: NestExpressApplication): void {
  const config = app.get(AppConfigService);

  app.set('trust proxy', 1);
  app.setGlobalPrefix(API_PREFIX, { exclude: ['uploads/{*path}'] });
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(cookieParser());
  app.enableCors({ origin: config.get('corsOrigins'), credentials: true });
  app.useGlobalPipes(createValidationPipe());
  app.enableShutdownHooks();
}

export function setupSwagger(app: NestExpressApplication): void {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Mini Marketplace API')
      .setDescription(
        'Catalog, cart, checkout with atomic stock reservation, order processing queue and sales analytics.\n\n' +
          'Log in via `POST /api/auth/login`, then press **Authorize** and paste `accessToken`.',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .addCookieAuth(REFRESH_COOKIE_NAME)
      .build(),
  );
  SwaggerModule.setup(`${API_PREFIX}/docs`, app, document, {
    jsonDocumentUrl: `${API_PREFIX}/docs-json`,
    swaggerOptions: { persistAuthorization: true },
  });
}
