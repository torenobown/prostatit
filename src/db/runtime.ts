import "server-only";
import { createDb, createPool } from "./connection";

const globals = globalThis as typeof globalThis & {
  catalogDb?: ReturnType<typeof createDb>;
};

let db: ReturnType<typeof createDb> | undefined;

export function getDb() {
  db ??= globals.catalogDb ?? createDb(createPool());
  if (process.env.NODE_ENV === "development") globals.catalogDb = db;
  return db;
}
