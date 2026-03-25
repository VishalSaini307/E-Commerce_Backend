import 'dotenv/config';

import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  MONGODB_URI: z
    .string()
    .min(1)
    .default('mongodb://127.0.0.1:27017/ecommerce_backend'),
  JWT_ACCESS_SECRET: z.string().min(16).default('change-this-access-secret'),
  JWT_REFRESH_SECRET: z.string().min(16).default('change-this-refresh-secret'),
  ACCESS_TOKEN_EXPIRES_IN: z.string().default('15m'),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default('7d'),
  RESET_TOKEN_EXPIRES_IN_MINUTES: z.coerce.number().int().positive().default(15),
  API_RATE_LIMIT_WINDOW_MINUTES: z.coerce.number().int().positive().default(15),
  API_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(250),
  AUTH_RATE_LIMIT_WINDOW_MINUTES: z.coerce.number().int().positive().default(15),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),
  CORS_ORIGIN: z.string().default('*'),
  CLIENT_URL: z.string().default('http://localhost:3000'),
  ADMIN_REGISTRATION_SECRET: z.string().default('change-this-admin-secret'),
  MAX_PAGE_SIZE: z.coerce.number().int().positive().default(50),
});

const env = envSchema.parse(process.env);

export default env;
