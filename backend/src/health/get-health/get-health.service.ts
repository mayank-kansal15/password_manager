import { Injectable } from '@nestjs/common';
import { LoggerService } from '../../shared/logger/logger.service';
import { GetHealthResponse } from './get-health.response';

@Injectable()
export class GetHealthService {
  private readonly logNameSpace = 'Health.GetHealthService';

  constructor(private readonly logger: LoggerService) {}

  getHealth(): GetHealthResponse {
    this.logger.log('Health check requested', this.logNameSpace);
    return { status: 'ok' };
  }
}
