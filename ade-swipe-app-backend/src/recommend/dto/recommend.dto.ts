import { z } from 'zod';

export const RecommendArtistsDtoSchema = z.object({
  userId: z.string(),
  limit: z.number().int().min(1).max(100).default(20),
  excludeIds: z.array(z.string()).optional(),
});

export type RecommendArtistsDto = z.infer<typeof RecommendArtistsDtoSchema>;

export const RecommendEventsDtoSchema = z.object({
  userId: z.string(),
  city: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  limit: z.number().int().min(1).max(100).default(20),
});

export type RecommendEventsDto = z.infer<typeof RecommendEventsDtoSchema>;

export interface ArtistRecommendation {
  artist: any;
  score: number;
  reason: string;
}

export interface EventRecommendation {
  event: any;
  score: number;
  reason: string;
  topArtists: string[];
}
