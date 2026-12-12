import { z } from 'zod';

export const userIdParamsSchema = z.strictObject({
  id: z.uuid(),
});

export const updateUserSchema = z.strictObject({
  name: z.string().trim().min(1).max(120),
  city: z.string().trim().min(1).max(100),
  role: z.enum(['user', 'admin']),
});

export type UpdateUserRequest = z.infer<typeof updateUserSchema>;
