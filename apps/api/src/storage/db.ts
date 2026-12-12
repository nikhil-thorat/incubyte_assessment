import { Pool, type PoolClient, type PoolConfig } from 'pg';

export type Queryable = Pool | PoolClient;

export function createPool(connectionString: string, config: PoolConfig = {}): Pool {
  return new Pool({ ...config, connectionString });
}
