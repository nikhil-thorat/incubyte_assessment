import { Pool, type PoolConfig } from 'pg';

export function createPool(connectionString: string, config: PoolConfig = {}): Pool {
  return new Pool({ ...config, connectionString });
}
