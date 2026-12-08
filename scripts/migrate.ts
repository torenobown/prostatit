import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDb, createPool } from "../src/db/connection";
import { catalogProfiles, profileCatalog } from "../src/db/schema";
import { mockProfiles } from "../src/profiles/mock";
import { profileRow } from "../src/profiles/persistence";

async function main() {
  const pool = createPool();
  try {
    const client = await pool.connect();
    try {
      // Serialize migration jobs competing for the same database.
      await client.query("select pg_advisory_lock(73012, 1)");
      const db = createDb(client);
      await migrate(db, { migrationsFolder: "drizzle" });
      await db.transaction(async (tx) => {
        const initialized = await tx.insert(profileCatalog).values({ id: 1 }).onConflictDoNothing().returning();
        if (initialized.length) await tx.insert(catalogProfiles).values(mockProfiles.map(profileRow));
      });
      console.log("Database migrations applied");
    } finally {
      client.release(true);
    }
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
