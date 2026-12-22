import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module.js';

/** Starts the API on this machine only and returns its port. */
export async function startServer(port: number): Promise<number> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    abortOnError: false,
  });
  // The web app proxies /api from the same host, so rate limits need the
  // forwarded client address.
  app.set('trust proxy', 'loopback');
  app.use(cookieParser());
  app.enableShutdownHooks();
  await app.listen(port, '127.0.0.1');
  const address = app.getHttpServer().address();
  return typeof address === 'object' && address ? address.port : port;
}
