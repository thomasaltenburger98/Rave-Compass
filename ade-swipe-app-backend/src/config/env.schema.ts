import { z } from 'zod';

export const envSchema = z.object({
  // Database (required)
  DATABASE_URL: z
    .string()
    .url()
    .refine(
      (u) => u.startsWith('postgres://') || u.startsWith('postgresql://'),
      {
        message: 'DATABASE_URL must start with postgres:// or postgresql://',
      },
    ),

  // Redis (optional; enable if you wire Redis)
  REDIS_URL: z.string().url().startsWith('redis://').optional(),

  // External APIs (optional; features degrade gracefully when absent)
  OPENAI_API_KEY: z.string().min(1).optional(),
  LASTFM_API_KEY: z.string().min(1).optional(),
  MUSICBRAINZ_APP: z.string().min(1).optional(),
  DISCOGS_TOKEN: z.string().min(1).optional(),
  DEEZER_APP_ID: z.string().min(1).optional(),
  DEEZER_SECRET: z.string().min(1).optional(),
  GOOGLE_MAPS_API_KEY: z.string().min(1).optional(),

  // JWT (secret required, expiration has default)
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRATION: z.string().default('10d'),

  // API
  PORT: z.coerce.number().positive().default(3000),
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),

  // API Access Logging
  ENABLE_API_ACCESS_LOGGING: z.coerce.boolean().default(true),
});

export type EnvConfig = z.infer<typeof envSchema>;
