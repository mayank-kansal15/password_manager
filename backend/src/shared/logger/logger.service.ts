import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import { createLogger, format, transports, Logger as WinstonLogger } from 'winston';

@Injectable()
export class LoggerService implements NestLoggerService {
  private static readonly winstonLogger: WinstonLogger = createLogger({
    level: process.env.LOG_LEVEL ?? 'info',
    format: format.combine(format.timestamp(), format.errors({ stack: true }), format.json()),
    transports: [new transports.Console()],
  });

  log(message: string, context?: string): void {
    LoggerService.winstonLogger.info(message, { context });
  }

  error(message: string, trace?: string, context?: string): void {
    LoggerService.winstonLogger.error(message, { trace, context });
  }

  warn(message: string, context?: string): void {
    LoggerService.winstonLogger.warn(message, { context });
  }

  debug(message: string, context?: string): void {
    LoggerService.winstonLogger.debug(message, { context });
  }
}
