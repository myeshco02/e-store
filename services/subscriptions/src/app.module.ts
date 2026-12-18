import { type DynamicModule, Module } from '@nestjs/common';
import { SubscriptionsModule } from './subscriptions.module.js';

@Module({})
export class AppModule {
  static register(env: Record<string, string | undefined>): DynamicModule {
    return { module: AppModule, imports: [SubscriptionsModule.register(env)] };
  }
}
