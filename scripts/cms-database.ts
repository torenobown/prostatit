import { Client } from "pg";

const cmsUrl = new URL(process.env.CMS_DATABASE_URL ?? "");
const dbName = decodeURIComponent(cmsUrl.pathname.slice(1));
const legacyUrl = new URL(process.env.DATABASE_URL ?? "");
if (!/^[a-z][a-z0-9_]{0,62}$/.test(dbName) || dbName === decodeURIComponent(legacyUrl.pathname.slice(1))) {
  throw new Error("CMS_DATABASE_URL must point to a separate PostgreSQL database");
}

const check = new Client({ connectionString: cmsUrl.href, connectionTimeoutMillis: 5000 });
let exists = true;
try {
  await check.connect();
} catch (error) {
  if ((error as { code?: string }).code !== "3D000") throw error;
  exists = false;
} finally {
  await check.end();
}

if (!exists) {
  cmsUrl.pathname = "/postgres";
  const setup = new Client({ connectionString: cmsUrl.href, connectionTimeoutMillis: 5000 });
  try {
    await setup.connect();
    await setup.query(`CREATE DATABASE "${dbName}"`);
  } catch (error) {
    if ((error as { code?: string }).code !== "42P04") throw error;
  } finally {
    await setup.end();
  }
}
