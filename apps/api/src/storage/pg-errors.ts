import { DatabaseError } from 'pg';
export function isUniqueViolation(error: unknown, constraint: string): boolean {
  return (
    error instanceof DatabaseError && error.code === '23505' && error.constraint === constraint
  );
}

export function isForeignKeyViolation(error: unknown, constraint: string): boolean {
  return (
    error instanceof DatabaseError && error.code === '23503' && error.constraint === constraint
  );
}
