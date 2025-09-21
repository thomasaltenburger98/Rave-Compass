import { z } from 'zod';

export const envSchema = z.object({
  // Database
  DATABASE_URL: z.string().url().startsWith('postgresql://'),

  // Redis (optional - not required for MVP ETA caching)
  REDIS_URL: z.string().url().startsWith('redis://').optional(),

  // External APIs
  OPENAI_API_KEY: z.string().min(1),
  LASTFM_API_KEY: z.string().min(1),
  MUSICBRAINZ_APP: z.string().min(1),
  DISCOGS_TOKEN: z.string().min(1),
  DEEZER_APP_ID: z.string().min(1),
  DEEZER_SECRET: z.string().min(1),
  GOOGLE_MAPS_API_KEY: z.string().min(1),

  // JWT
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRATION: z.string().default('7d'),

  // Push Notifications
  FIREBASE_SERVICE_ACCOUNT_KEY: z.string().optional(),

  // API
  PORT: z.string().transform(Number).pipe(z.number().positive()),
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
});

export type EnvConfig = z.infer<typeof envSchema>;
