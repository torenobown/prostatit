import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import type { PoolClient } from "pg";
import { createPool } from "../src/db/connection";
import { MeiliError, meiliClient } from "../src/search/client";
import { indexName, indexSettings, type ListingDocument } from "../src/search/index";

type Meili = ReturnType<typeof meiliClient>;
type Task = { taskUid: number };
type ListingRow = Omit<ListingDocument, "_geo" | "publishedAt"> & { lat: number | null; lng: number | null; publishedAt: Date };

async function waitForTask(meili: Meili, { taskUid }: Task) {
  const deadline = Date.now() + 30 * 60_000;
  while (Date.now() < deadline) {
    const task = await meili<{ status: string; error?: { message: string } }>(`/tasks/${taskUid}`);
    if (task.status === "succeeded") return;
    if (task.status === "failed" || task.status === "canceled") {
      throw new Error(`Meilisearch task ${taskUid}: ${task.error?.message ?? task.status}`);
    }
    await delay(500);
  }
  throw new Error(`Meilisearch task ${taskUid} timed out`);
}

async function waitForEngine(meili: Meili) {
  for (let attempt = 0; ; attempt++) {
    try {
      await meili("/health");
      return;
    } catch (error) {
      if (attempt === 29) throw error;
      await delay(1_000);
    }
  }
}

async function createIndex(meili: Meili, uid: string) {
  await waitForTask(meili, await meili<Task>("/indexes", "POST", { uid, primaryKey: "id" }));
}

async function configureIndex(meili: Meili, uid: string) {
  await waitForTask(meili, await meili<Task>(`/indexes/${uid}/settings`, "PATCH", indexSettings));
}

async function ensureIndex(meili: Meili) {
  try {
    await meili(`/indexes/${indexName}`);
  } catch (error) {
    if (!(error instanceof MeiliError && error.code === "index_not_found")) throw error;
    await createIndex(meili, indexName);
  }
}

async function ensureSearchKey(meili: Meili) {
  const uid = process.env.MEILI_SEARCH_KEY_UID;
  if (!uid) throw new Error("MEILI_SEARCH_KEY_UID is required");

  try {
    await meili(`/keys/${uid}`);
  } catch (error) {
    if (!(error instanceof MeiliError && error.code === "api_key_not_found")) throw error;
    await meili("/keys", "POST", {
      uid, name: "Catalog search", actions: ["search"], indexes: [indexName], expiresAt: null,
    });
  }
}

async function exportListings(db: PoolClient, meili: Meili, uid: string) {
  await db.query("begin isolation level repeatable read read only");
  let after = "00000000-0000-0000-0000-000000000000";
  let count = 0;
  try {
    for (;;) {
      const { rows } = await db.query<ListingRow>(`
        SELECT l.id, l.slug, l.title, l.description, l.price_minor AS "priceMinor",
          l.lat, l.lng, l.published_at AS "publishedAt",
          c.slug AS "citySlug", c.name AS "cityName",
          cat.slug AS "categorySlug", cat.name AS "categoryName",
          ARRAY(SELECT t.slug FROM listing_tags lt JOIN tags t ON t.id = lt.tag_id
            WHERE lt.listing_id = l.id ORDER BY t.slug) AS tags,
          ARRAY(SELECT f.slug || ':' || fv.slug FROM listing_facet_values lv
            JOIN facet_values fv ON fv.id = lv.value_id JOIN facets f ON f.id = fv.facet_id
            WHERE lv.listing_id = l.id ORDER BY f.slug, fv.slug) AS "facetValues",
          (SELECT jsonb_build_object('objectKey', i.object_key, 'alt', i.alt)
            FROM listing_images i WHERE i.listing_id = l.id ORDER BY i.position LIMIT 1) AS cover
        FROM listings l JOIN cities c ON c.id = l.city_id
          JOIN categories cat ON cat.id = l.category_id
        WHERE l.status = 'published' AND l.id > $1::uuid
        ORDER BY l.id LIMIT 500
      `, [after]);

      if (rows.length === 0) break;
      const documents = rows.map(({ lat, lng, publishedAt, ...rest }): ListingDocument => ({
        ...rest,
        publishedAt: publishedAt.getTime(),
        ...(lat !== null && lng !== null ? { _geo: { lat, lng } } : {}),
      }));
      await waitForTask(meili, await meili<Task>(`/indexes/${uid}/documents`, "POST", documents));
      after = rows[rows.length - 1].id;
      count += rows.length;
    }
    await db.query("commit");
    return count;
  } catch (error) {
    await db.query("rollback").catch(() => undefined);
    throw error;
  }
}

async function reindex(db: PoolClient, meili: Meili) {
  const uid = `listings_rebuild_${randomUUID()}`;
  try {
    await createIndex(meili, uid);
    await configureIndex(meili, uid);
    const count = await exportListings(db, meili, uid);
    await waitForTask(meili, await meili<Task>("/swap-indexes", "POST", [{ indexes: [indexName, uid] }]));
    console.log(`Indexed ${count} listings`);
  } finally {
    try {
      await waitForTask(meili, await meili<Task>(`/indexes/${uid}`, "DELETE"));
    } catch (error) {
      if (!(error instanceof MeiliError && error.code === "index_not_found")) {
        console.error(`Could not delete temporary index ${uid}`, error);
        process.exitCode = 1;
      }
    }
  }
}

async function main() {
  const meili = meiliClient(process.env.MEILI_MASTER_KEY);
  await waitForEngine(meili);
  const pool = createPool();
  try {
    const db = await pool.connect();
    try {
      await db.query("select pg_advisory_lock(73012, 2)");
      await ensureIndex(meili);
      await ensureSearchKey(meili);
      if (process.argv.includes("--init")) await configureIndex(meili, indexName);
      else await reindex(db, meili);
    } finally {
      // The advisory lock is tied to this connection.
      db.release(true);
    }
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
