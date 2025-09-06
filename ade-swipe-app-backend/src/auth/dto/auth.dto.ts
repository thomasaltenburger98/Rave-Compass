import { z } from 'zod';

export const SignupDtoSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export type SignupDto = z.infer<typeof SignupDtoSchema>;

export const LoginDtoSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export type LoginDto = z.infer<typeof LoginDtoSchema>;

export interface JwtPayload {
  sub: string; // userId
  email: string;
}

export interface AuthResponse {
  accessToken: string;
  user: {
    id: string;
    email: string;
  };
}
