import { Controller, Get } from '@nestjs/common';
import { GetHealthService } from './get-health.service';
import { GetHealthResponse } from './get-health.response';

@Controller('v1/health')
export class GetHealthController {
  constructor(private readonly getHealthService: GetHealthService) {}

  @Get()
  async getHealth(): Promise<GetHealthResponse> {
    return this.getHealthService.getHealth();
  }
}
