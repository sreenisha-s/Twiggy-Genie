import dotenv from 'dotenv';
import path from 'node:path';
import {
  DEFAULT_BASE_DISPATCH_MINUTES,
  DEFAULT_CONFIRMATION_TTL_SECONDS,
  DEFAULT_TRAVEL_SPEED_KMPH,
} from '@twiggy/shared';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

function getNumberEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const env = {
  DATABASE_URL: process.env.DATABASE_URL ?? '',
  JWT_SECRET: process.env.JWT_SECRET ?? 'dev-insecure-jwt-secret-change-in-production',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY ?? '',
  GEMINI_MODEL: process.env.GEMINI_MODEL ?? 'gemini-2.5-flash',
  API_PORT: Number(process.env.PORT ?? process.env.API_PORT ?? 4000) || 4000,
  MCP_PORT: Number(process.env.PORT ?? process.env.MCP_PORT ?? 4001) || 4001,
  WEB_URL: process.env.WEB_URL ?? 'http://localhost:5173',
  API_URL: process.env.API_URL ?? 'http://localhost:4000',
  MCP_URL: process.env.MCP_URL ?? 'http://localhost:4001/mcp',
  TRAVEL_SPEED_KMPH: getNumberEnv('TRAVEL_SPEED_KMPH', DEFAULT_TRAVEL_SPEED_KMPH),
  BASE_DISPATCH_MINUTES: getNumberEnv('BASE_DISPATCH_MINUTES', DEFAULT_BASE_DISPATCH_MINUTES),
  CONFIRMATION_TTL_SECONDS: getNumberEnv(
    'CONFIRMATION_TTL_SECONDS',
    DEFAULT_CONFIRMATION_TTL_SECONDS
  ),
  ORDER_SIMULATOR_INTERVAL_MS: getNumberEnv('ORDER_SIMULATOR_INTERVAL_MS', 4000),
};

export function validateStartupEnv(): void {
  const warnings: string[] = [];
  if (!env.DATABASE_URL) {
    throw new Error(
      'Missing DATABASE_URL environment variable. Copy .env.example to .env and configure PostgreSQL.'
    );
  }
  if (!process.env.JWT_SECRET) {
    warnings.push('JWT_SECRET not set; using development fallback secret.');
  }
  if (!env.GEMINI_API_KEY) {
    warnings.push(
      'GEMINI_API_KEY not set; Genie AI agent will run in deterministic tool-calling fallback mode until configured.'
    );
  }
  for (const w of warnings) {
    console.warn(`[env] ${w}`);
  }
}
