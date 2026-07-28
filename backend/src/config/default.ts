import { config as loadEnv } from 'dotenv';

loadEnv({ path: process.env.NODE_ENV === 'test' ? '.env.test' : '.env' });

function requireEnv(key: string): string {
  const value = process.env[key];
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const ENV_PARAMS = {
  nodeEnv: requireEnv('NODE_ENV'),
  port: Number.parseInt(requireEnv('PORT'), 10),
  dbHost: requireEnv('DB_HOST'),
  dbPort: Number.parseInt(requireEnv('DB_PORT'), 10),
  dbUsername: requireEnv('DB_USERNAME'),
  dbPassword: process.env['DB_PASSWORD'] ?? '',
  dbName: requireEnv('DB_NAME'),
} as const;
