import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { ApiAccessLoggingInterceptor } from './common/interceptors/api-access-logging.interceptor';
import { ApiAccessLogService } from './api-access-log/api-access-log.service';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS
  app.enableCors({
    origin: true,
    credentials: true,
  });

  // Global API access logging interceptor
  const apiAccessLogService = app.get(ApiAccessLogService);
  const configService = app.get(ConfigService);
  app.useGlobalInterceptors(
    new ApiAccessLoggingInterceptor(apiAccessLogService, configService),
  );

  // Global prefix
  app.setGlobalPrefix('api', {
    exclude: ['health'],
  });

  const port = process.env.PORT || 3000;
  const host = process.env.HOST || '0.0.0.0';
  await app.listen(port, host);

  Logger.log(
    `🚀 Application is running on: http://localhost:${port}`,
    'Bootstrap',
  );
  Logger.log(`🌐 Network binding: http://${host}:${port}`, 'Bootstrap');
  Logger.log(`📚 API available at: http://localhost:${port}/api`, 'Bootstrap');
  Logger.log(
    `❤️ Health check at: http://localhost:${port}/health`,
    'Bootstrap',
  );
}
bootstrap();
