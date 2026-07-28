import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { LoggerService } from '../../shared/logger/logger.service';
import { GetHealthResponse } from './get-health.response';

@Injectable()
export class GetHealthService {
  private readonly logNameSpace = 'Health.GetHealthService';

  constructor(
    private readonly logger: LoggerService,
    private readonly dataSource: DataSource,
  ) {}

  async getHealth(): Promise<GetHealthResponse> {
    const database = await this.checkDatabaseConnection();
    this.logger.log(`Health check requested, database=${database}`, this.logNameSpace);
    return { status: database === 'connected' ? 'ok' : 'error', database };
  }

  private async checkDatabaseConnection(): Promise<'connected' | 'disconnected'> {
    try {
      await this.dataSource.query('SELECT 1');
      return 'connected';
    } catch {
      return 'disconnected';
    }
  }
}
