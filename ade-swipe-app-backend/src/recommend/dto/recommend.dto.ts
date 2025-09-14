import { z } from 'zod';
import { EvidenceType } from '@prisma/client';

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

// New DTOs for Recommendation persistence
export const CreateRecommendationDtoSchema = z.object({
  userId: z.string(),
  eventId: z.string(),
  score: z.number(),
  rank: z.number().int(),
  rationale: z.string().optional(),
});

export type CreateRecommendationDto = z.infer<
  typeof CreateRecommendationDtoSchema
>;

export const CreateRecommendationEvidenceDtoSchema = z.object({
  recommendationId: z.string(),
  type: z.nativeEnum(EvidenceType),
  artistId: z.string().optional(),
  genreId: z.string().optional(),
  facetId: z.string().optional(),
  weight: z.number(),
  contribution: z.number(),
  note: z.string().optional(),
});

export type CreateRecommendationEvidenceDto = z.infer<
  typeof CreateRecommendationEvidenceDtoSchema
>;

export const SaveRecommendationDtoSchema = z.object({
  userId: z.string(),
  eventId: z.string(),
  score: z.number(),
  rank: z.number().int(),
  rationale: z.string().optional(),
  evidence: z.array(
    z.object({
      type: z.nativeEnum(EvidenceType),
      artistId: z.string().optional(),
      genreId: z.string().optional(),
      facetId: z.string().optional(),
      weight: z.number(),
      contribution: z.number(),
      note: z.string().optional(),
    }),
  ),
});

export type SaveRecommendationDto = z.infer<typeof SaveRecommendationDtoSchema>;
