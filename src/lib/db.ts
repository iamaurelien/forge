import { neon } from '@neondatabase/serverless';

export function getSqlClient() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('DATABASE_URL is not configured. Set DATABASE_URL or enable DEMO_MODE=1.');
  }
  return neon(connectionString);
}
