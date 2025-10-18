import { z } from 'zod';

export const SignupDtoSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export type SignupDto = z.infer<typeof SignupDtoSchema>;

export const UpgradeDtoSchema = SignupDtoSchema;
export type UpgradeDto = SignupDto;

export const LoginDtoSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export type LoginDto = z.infer<typeof LoginDtoSchema>;

export const OnboardingDataSchema = z.object({
  spotifyConnected: z.boolean().optional(),
  selectedFestivalId: z.string().optional(),
  selectedGenres: z.array(z.string()).optional(),
  selectedVibes: z.array(z.string()).optional(),
  selectedDays: z.array(z.string()).optional(),
  locationPermissionGranted: z.boolean().optional(),
});

export type OnboardingData = z.infer<typeof OnboardingDataSchema>;

export const CreateGuestDtoSchema = z.object({
  onboardingData: OnboardingDataSchema.optional(),
});

export type CreateGuestDto = z.infer<typeof CreateGuestDtoSchema>;

export const RecoverGuestDtoSchema = z.object({
  previousUserId: z.string().optional(), // For analytics
});

export type RecoverGuestDto = z.infer<typeof RecoverGuestDtoSchema>;

export interface JwtPayload {
  sub: string; // userId
  email?: string;
  isGuest: boolean;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email?: string;
    isGuest: boolean;
  };
}
