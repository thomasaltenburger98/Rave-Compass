import { z } from 'zod';
import { FeedbackAction, SongFeedbackAction } from '@prisma/client';

export const CreateFeedbackDtoSchema = z.object({
  userId: z.string(),
  artistId: z.string(),
  action: z.nativeEnum(FeedbackAction),
});

export type CreateFeedbackDto = z.infer<typeof CreateFeedbackDtoSchema>;

export const BatchFeedbackDtoSchema = z.object({
  userId: z.string(),
  feedbacks: z.array(
    z.object({
      artistId: z.string(),
      action: z.nativeEnum(FeedbackAction),
    }),
  ),
});

export type BatchFeedbackDto = z.infer<typeof BatchFeedbackDtoSchema>;

// New DTOs for UserArtistFeedback
export const CreateUserArtistFeedbackDtoSchema = z.object({
  userId: z.string().optional(), // Optional since it comes from JWT token
  artistId: z.string(),
  action: z.nativeEnum(SongFeedbackAction),
  source: z.string().optional(),
});

export type CreateUserArtistFeedbackDto = z.infer<
  typeof CreateUserArtistFeedbackDtoSchema
>;

export const BatchUserArtistFeedbackDtoSchema = z.object({
  userId: z.string().optional(), // Optional since it comes from JWT token
  feedbacks: z.array(
    z.object({
      artistId: z.string(),
      action: z.nativeEnum(SongFeedbackAction),
      source: z.string().optional(),
    }),
  ),
});

export type BatchUserArtistFeedbackDto = z.infer<
  typeof BatchUserArtistFeedbackDtoSchema
>;
