import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();
  app.enableCors({
    origin: process.env.WEB_ORIGIN?.split(',') ?? true,
    credentials: true,
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));

  const webDistCandidates = [
    resolve(process.cwd(), 'apps/web/dist'),
    resolve(process.cwd(), '../web/dist'),
    resolve(__dirname, '../../web/dist'),
    resolve(__dirname, '../../../apps/web/dist'),
    resolve(__dirname, '../../../../apps/web/dist'),
  ];
  const webDist = webDistCandidates.find(dir => existsSync(join(dir, 'index.html')));
  if (webDist) {
    app.useStaticAssets(webDist);
    const httpServer = app.getHttpAdapter().getInstance();
    httpServer.get(/^\/(?!api\/).*/, (_req: unknown, res: { sendFile: (p: string) => void }) => {
      res.sendFile(join(webDist, 'index.html'));
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port, '0.0.0.0');
  app.get(Logger).log(`PanGest API listening on ${port}`, 'Bootstrap');
}

void bootstrap();
