import { z } from 'zod';

export const CreateDeviceTokenDtoSchema = z.object({
  //userId: z.string(),
  token: z.string(),
  os: z.string(),
});

export type CreateDeviceTokenDto = z.infer<typeof CreateDeviceTokenDtoSchema>;
