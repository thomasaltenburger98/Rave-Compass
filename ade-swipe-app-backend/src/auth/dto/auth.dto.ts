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
