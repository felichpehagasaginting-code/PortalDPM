import { getCloudflareContext } from '@opennextjs/cloudflare';
import { drizzle, type DrizzleD1Database } from 'drizzle-orm/d1';
import * as schema from './schema';

export type AppDatabase = DrizzleD1Database<typeof schema>;
type D1Binding = Parameters<typeof drizzle>[0];

type CloudflareEnvWithDb = {
  DB?: D1Binding;
};

/**
 * Returns the Drizzle D1 database instance when running under Cloudflare Workers / OpenNext preview.
 * Returns null gracefully during static build or plain `next dev` without a bound D1 database.
 */
export async function getDb(): Promise<AppDatabase | null> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const binding = (env as CloudflareEnvWithDb | undefined)?.DB;
    if (!binding) return null;
    return drizzle(binding, { schema });
  } catch {
    return null;
  }
}

export async function getD1Binding(): Promise<D1Binding | null> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    return (env as CloudflareEnvWithDb | undefined)?.DB ?? null;
  } catch {
    return null;
  }
}

export { schema };
