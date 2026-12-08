import path from "node:path";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { s3Storage } from "@payloadcms/storage-s3";
import { ru } from "@payloadcms/translations/languages/ru";
import { buildConfig } from "payload";
import sharp from "sharp";
import { siteOrigin } from "./catalog/urls";
import { Media, Profiles, Settings, Staff } from "./cms/collections";

const storage = {
  accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "",
  secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
};

export default buildConfig({
  serverURL: siteOrigin(),
  csrf: [siteOrigin()],
  secret: process.env.PAYLOAD_SECRET ?? "",
  telemetry: false,
  sharp,
  graphQL: { disable: true },
  routes: { admin: "/cms", api: "/api/cms" },
  admin: {
    user: Staff.slug,
    importMap: { importMapFile: path.resolve("src/app/(payload)/cms/importMap.js") },
  },
  i18n: { fallbackLanguage: "ru", supportedLanguages: { ru } },
  collections: [Staff, Profiles, Media],
  globals: [Settings],
  upload: { limits: { fileSize: 18_000_000 }, abortOnLimit: true },
  db: postgresAdapter({
    pool: { connectionString: process.env.CMS_DATABASE_URL, max: 10, connectionTimeoutMillis: 5_000 },
    migrationDir: path.resolve("src/cms/migrations"),
    disableCreateDatabase: true,
    push: false,
  }),
  typescript: { outputFile: path.resolve("src/cms/payload-types.ts"), autoGenerate: false },
  plugins: [s3Storage({
    enabled: Boolean(storage.accessKeyId && storage.secretAccessKey),
    alwaysInsertFields: true,
    bucket: process.env.MEDIA_BUCKET ?? "catalog-media",
    collections: { "cms-media": { prefix: "payload" } },
    config: {
      region: process.env.S3_REGION ?? "us-east-1",
      endpoint: process.env.S3_ENDPOINT || undefined,
      forcePathStyle: process.env.S3_PATH_STYLE !== "false",
      credentials: storage,
    },
  })],
});
