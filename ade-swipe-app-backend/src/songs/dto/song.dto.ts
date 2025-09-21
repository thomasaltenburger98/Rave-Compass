import { z } from 'zod';

export const CreateSongDtoSchema = z.object({
  name: z.string().min(1),
  soundcloudUrl: z.string().url().optional(),
  appleId: z.string().optional(),
  spotifyId: z.string().optional(),
  artists: z
    .array(
      z.object({
        artistId: z.string(),
      }),
    )
    .min(1), // At least one artist is required
});

export type CreateSongDto = z.infer<typeof CreateSongDtoSchema>;

export const UpdateSongDtoSchema = CreateSongDtoSchema.partial();

export type UpdateSongDto = z.infer<typeof UpdateSongDtoSchema>;

export const SearchSongDtoSchema = z.object({
  q: z.string().optional(), // Search query for song name
  artistId: z.string().optional(), // Filter by artist
  skip: z.number().int().min(0).optional(),
  take: z.number().int().min(1).max(100).optional(),
});

export type SearchSongDto = z.infer<typeof SearchSongDtoSchema>;
