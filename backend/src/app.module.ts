import { Module } from '@nestjs/common';
import { SharedModule } from './shared/shared.module';
import { DatabaseModule } from './db/database.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [SharedModule, DatabaseModule, HealthModule],
})
export class AppModule {}
