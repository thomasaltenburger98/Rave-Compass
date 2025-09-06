import { z } from "zod";

export const LocationDtoSchema = z.object({
    latitude: z.number(),
    longitude: z.number(),
  });
  
  export type LocationDto = z.infer<typeof LocationDtoSchema>;