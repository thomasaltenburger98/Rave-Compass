import { z } from 'zod';
import { FeedbackAction } from '@prisma/client';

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
