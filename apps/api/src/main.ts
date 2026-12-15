import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { CONFIG, type Config } from './config.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule);
// The web app proxies /api from the same host, so rate limits need the
// forwarded client address.
app.set('trust proxy', 'loopback');
await app.listen(app.get<Config>(CONFIG).port, '127.0.0.1');
