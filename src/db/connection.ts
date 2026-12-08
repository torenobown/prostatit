import { drizzle } from "drizzle-orm/node-postgres";
import { Pool, type PoolClient } from "pg";

export function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required");

  const pool = new Pool({
    connectionString,
    max: 10,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 15_000,
  });
  pool.on("error", (error) => console.error("PostgreSQL idle connection error", error));
  return pool;
}

export function createDb(client: Pool | PoolClient) {
  return drizzle(client);
}
