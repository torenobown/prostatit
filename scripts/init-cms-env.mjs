import { randomBytes } from "node:crypto";
import { appendFile, readFile } from "node:fs/promises";
import { parseEnv } from "node:util";

const file = await readFile(".env", "utf8");
const existing = parseEnv(file);
const values = {
  PAYLOAD_SECRET: randomBytes(32).toString("base64url"),
  CMS_OWNER_EMAIL: "owner@local.invalid",
  CMS_OWNER_PASSWORD: randomBytes(24).toString("base64url"),
};
const missing = Object.entries(values).filter(([key]) => !existing[key]);
if (missing.length) {
  const keys = new Set(missing.map(([key]) => key));
  if (file.split(/\r?\n/).some((line) => keys.has(/^\s*([A-Z_]+)\s*=/.exec(line)?.[1]))) {
    throw new Error("Заполните пустые значения CMS в .env или удалите пустые строки и повторите команду.");
  }
  await appendFile(".env", "\n" + missing.map(([key, value]) => `${key}=${value}`).join("\n") + "\n");
  console.log("CMS credentials added to .env");
} else {
  console.log("CMS credentials already configured");
}
