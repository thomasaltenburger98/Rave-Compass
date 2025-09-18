import { z } from 'zod';

export const CreateUserDtoSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export type CreateUserDto = z.infer<typeof CreateUserDtoSchema>;

export const UpdateUserDtoSchema = z.object({
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
});

export type UpdateUserDto = z.infer<typeof UpdateUserDtoSchema>;

export const GetUserQuerySchema = z.object({
  email: z.string().email().optional(),
});

export type GetUserQuery = z.infer<typeof GetUserQuerySchema>;

export const UserGenreProfileResponseSchema = z.object({
  userId: z.string(),
  genreScores: z.record(z.string(), z.number()),
  subgenreScores: z.record(z.string(), z.number()),
  facetScores: z.record(z.string(), z.number()),
  updatedAt: z.date(),
});

export type UserGenreProfileResponse = z.infer<
  typeof UserGenreProfileResponseSchema
>;

export const UpdateUserGenreProfileDtoSchema = z.object({
  genreScores: z.record(z.string(), z.number()).optional(),
  subgenreScores: z.record(z.string(), z.number()).optional(),
  facetScores: z.record(z.string(), z.number()).optional(),
});

export type UpdateUserGenreProfileDto = z.infer<
  typeof UpdateUserGenreProfileDtoSchema
>;
