import { z } from 'zod';

export const MusicProfileSchema = z.object({
  selectedGenres: z.array(z.string()).min(1, "Mindestens ein Genre erforderlich").max(10, "Maximal 10 Genres"),
  facets: z.record(z.string(), z.number().min(1).max(10)),
  timestamp: z.date().optional()
});

export type MusicProfile = z.infer<typeof MusicProfileSchema>;

export const FacetSchema = z.object({
  id: z.string(),
  label: z.string(),
  description: z.string().optional()
});

export const GenreSchema = z.object({
  id: z.string(),
  label: z.string(),
  subgenres: z.array(z.object({
    id: z.string(),
    label: z.string()
  })).optional()
});

export type MusicGenre = z.infer<typeof GenreSchema>;
export type MusicFacet = z.infer<typeof FacetSchema>;

// Music facets and genres are now loaded dynamically from the backend API
// See /api/facets and /api/genres endpoints
// Data is available through the useMusicProfileStore hook