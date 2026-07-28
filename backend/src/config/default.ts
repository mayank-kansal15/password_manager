import { config as loadEnv } from 'dotenv';

loadEnv();

function requireEnv(key: string): string {
  const value = process.env[key];
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const ENV_PARAMS = {
  nodeEnv: requireEnv('NODE_ENV'),
  port: parseInt(requireEnv('PORT'), 10),
} as const;
