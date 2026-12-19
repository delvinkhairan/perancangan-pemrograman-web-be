// src/main.ts
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(helmet());

  // asal yang diizinkan, boleh lebih dari satu dipisah koma
  const corsOrigin = process.env.CORS_ORIGIN?.split(',').map((o) => o.trim());
  app.enableCors({ origin: corsOrigin ?? 'http://localhost:5173' });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));

  // Render menyuntikkan nomor port lewat environment variable
  const port = process.env.PORT ?? 3001;
  await app.listen(port);
}
bootstrap();
