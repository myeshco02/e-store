import { existsSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';

// Local settings (see .env.example); in Docker they come from compose.yaml.
if (existsSync('.env')) process.loadEnvFile('.env');

const app = configureApp(
  await NestFactory.create(AppModule.register(process.env)),
);
app.enableShutdownHooks();
await app.listen(process.env.PORT ?? 3001);
