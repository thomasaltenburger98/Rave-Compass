import { z } from 'zod';

export const CreateETADtoSchema = z.object({
  eventId: z.string(),
  estimatedMinutes: z.number().int().min(0),
  distanceKm: z.number().optional(),
  transportMode: z
    .enum(['walking', 'driving', 'public_transport', 'cycling'])
    .default('walking'),
});

export type CreateETADto = z.infer<typeof CreateETADtoSchema>;

export const UpdateETADtoSchema = z.object({
  estimatedMinutes: z.number().int().min(0).optional(),
  distanceKm: z.number().optional(),
  transportMode: z
    .enum(['walking', 'driving', 'public_transport', 'cycling'])
    .optional(),
});

export type UpdateETADto = z.infer<typeof UpdateETADtoSchema>;

export const GetETAQuerySchema = z.object({
  transportMode: z
    .enum(['walking', 'driving', 'public_transport', 'cycling'])
    .optional(),
});

export type GetETAQuery = z.infer<typeof GetETAQuerySchema>;
