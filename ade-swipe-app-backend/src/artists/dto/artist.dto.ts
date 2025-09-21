import { z } from 'zod';

export const CreateArtistDtoSchema = z.object({
  name: z.string().min(1),
  image: z.string().url().optional(),
  musicBrainzId: z.string().optional(),
  discogsId: z.string().optional(),
  lastfmName: z.string().optional(),
  deezerId: z.string().optional(),
  soundcloudUrl: z.string().url().optional(),
  appleId: z.string().optional(),
  spotifyId: z.string().optional(),
  genres: z
    .array(
      z.object({
        genreId: z.string(),
        weight: z.number().min(0).max(1),
      }),
    )
    .optional(),
});

export type CreateArtistDto = z.infer<typeof CreateArtistDtoSchema>;

export const UpdateArtistDtoSchema = CreateArtistDtoSchema.partial();

export type UpdateArtistDto = z.infer<typeof UpdateArtistDtoSchema>;
