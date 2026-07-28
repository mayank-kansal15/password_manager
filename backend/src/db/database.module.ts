import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ENV_PARAMS } from '../config/default';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: ENV_PARAMS.dbHost,
      port: ENV_PARAMS.dbPort,
      username: ENV_PARAMS.dbUsername,
      password: ENV_PARAMS.dbPassword,
      database: ENV_PARAMS.dbName,
      autoLoadEntities: true,
      synchronize: false,
    }),
  ],
})
export class DatabaseModule {}
