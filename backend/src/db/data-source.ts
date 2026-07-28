import { DataSource } from 'typeorm';
import { ENV_PARAMS } from '../config/default';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: ENV_PARAMS.dbHost,
  port: ENV_PARAMS.dbPort,
  username: ENV_PARAMS.dbUsername,
  password: ENV_PARAMS.dbPassword,
  database: ENV_PARAMS.dbName,
  entities: ['src/**/*.entity.ts'],
  migrations: ['src/db/migrations/*.ts'],
});
