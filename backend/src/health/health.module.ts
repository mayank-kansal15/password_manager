import { Module } from '@nestjs/common';
import { GetHealthController } from './get-health/get-health.controller';
import { GetHealthService } from './get-health/get-health.service';

@Module({
  controllers: [GetHealthController],
  providers: [GetHealthService],
})
export class HealthModule {}
