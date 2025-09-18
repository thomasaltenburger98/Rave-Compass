import { z } from 'zod';

export const FestivalDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  city: z.string(),
  country: z.string(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  image: z.string().url().nullable(),
  website: z.string().url().nullable(),
  ticketUrl: z.string().url().nullable(),
  eventCount: z.number().int().min(0).optional(),
  topGenres: z.array(z.string()).optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type FestivalDto = z.infer<typeof FestivalDtoSchema>;

export class FestivalResponseDto {
  id: string;
  name: string;
  description: string | null;
  city: string;
  country: string;
  startDate: string;
  endDate: string;
  image: string | null;
  website: string | null;
  ticketUrl: string | null;
  eventCount?: number;
  topGenres?: string[];
  createdAt: string;
  updatedAt: string;
}

export const GetFestivalsDtoSchema = z.object({
  city: z.string().optional(),
  country: z.string().optional(),
  year: z.number().int().min(2020).max(2030).optional(),
  skip: z.number().int().min(0).optional(),
  take: z.number().int().min(1).max(100).optional(),
});

export type GetFestivalsDto = z.infer<typeof GetFestivalsDtoSchema>;

export class GetFestivalsQueryDto {
  city?: string;
  country?: string;
  year?: number;
  skip?: number;
  take?: number;
}

export const FestivalSelectionDtoSchema = z.object({
  userId: z.string().min(1),
  festivalId: z.string().min(1),
});

export type FestivalSelectionDto = z.infer<typeof FestivalSelectionDtoSchema>;

export class FestivalSelectionRequestDto {
  userId: string;
  festivalId: string;
}

export const UserFestivalSelectionDtoSchema = z.object({
  userId: z.string(),
  festivalId: z.string(),
  selectedAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  festival: FestivalDtoSchema.optional(),
});

export type UserFestivalSelectionDto = z.infer<
  typeof UserFestivalSelectionDtoSchema
>;

export class UserFestivalSelectionResponseDto {
  userId: string;
  festivalId: string;
  selectedAt: string;
  updatedAt: string;
  festival?: FestivalResponseDto;
}
