import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppConfigService } from './app-config.service.js';
import { buildConfig } from './configuration.js';
import { validateEnv } from './env.validation.js';

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: ['.env', '../.env'],
      validate: validateEnv,
      cache: true,
    }),
  ],
  providers: [
    {
      provide: AppConfigService,
      useFactory: () =>
        new AppConfigService(buildConfig(validateEnv(process.env))),
    },
  ],
  exports: [AppConfigService],
})
export class AppConfigModule {}
