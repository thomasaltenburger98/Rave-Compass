import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);


  // Enable CORS
  app.enableCors({
    origin: true,
    credentials: true,
  });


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
