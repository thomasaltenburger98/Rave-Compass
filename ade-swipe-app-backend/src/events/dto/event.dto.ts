import { z } from 'zod';

export const CreateEventDtoSchema = z.object({
  name: z.string().min(1),
  city: z.string().min(1),
  venue: z.string().optional(),
  startAt: z.string().datetime(),
  endAt: z.string().datetime().optional(),
  image: z.string().url().optional(),
  ticketUrl: z.string().url().optional(),
  sourceUrl: z.string().url().optional(),
  lineup: z
    .array(
      z.object({
        artistId: z.string(),
        stage: z.string().optional(),
        slotTime: z.string().datetime().optional(),
      }),
    )
    .optional(),
});

export type CreateEventDto = z.infer<typeof CreateEventDtoSchema>;

export const UpdateEventDtoSchema = CreateEventDtoSchema.partial();

export type UpdateEventDto = z.infer<typeof UpdateEventDtoSchema>;

export const SearchEventDtoSchema = z.object({
  city: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  q: z.string().optional(),
  genres: z.array(z.string()).optional(),
  vibes: z.array(z.string()).optional(),
  skip: z.number().int().min(0).optional(),
  take: z.number().int().min(1).max(100).optional(),
  sortBy: z.enum(['likes', 'time', 'distance']).optional(),
  personalized: z.boolean().optional(),
});

export type SearchEventDto = z.infer<typeof SearchEventDtoSchema>;

export const SearchEventResultDtoSchema = z.object({
  events: z.array(z.any()), // Event objects with full structure
  availableGenres: z.array(z.string()),
  availableVibes: z.array(z.string()),
  hasMore: z.boolean(),
});

export type SearchEventResultDto = z.infer<typeof SearchEventResultDtoSchema>;
