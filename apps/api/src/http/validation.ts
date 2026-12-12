import type { ZodType } from 'zod';

import { ValidationError } from '../errors/app-error.js';

export function parseWith<T>(schema: ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);

  if (result.success) {
    return result.data;
  }

  const issues = result.error.issues
    .map((issue) => `${issue.path.join('.') || 'request'}: ${issue.message}`)
    .join('; ');

  throw new ValidationError('VALIDATION_ERROR', `Invalid request: ${issues}`);
}
