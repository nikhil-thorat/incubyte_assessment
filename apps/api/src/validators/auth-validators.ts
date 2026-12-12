import { z } from 'zod';

const emailSchema = z.string().trim().pipe(z.email());
const nameSchema = z.string().trim().min(1).max(120);
const citySchema = z.string().trim().min(1).max(100);

export const registerSchema = z.strictObject({
  name: nameSchema,
  email: emailSchema,
  city: citySchema,
  password: z.string().min(8).max(128),
});

export const loginSchema = z.strictObject({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
