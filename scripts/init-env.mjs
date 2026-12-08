import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const secret = () => randomBytes(32).toString("hex");
const uid = randomUUID();
const masterKey = secret();
const generated = {
  POSTGRES_PASSWORD: secret(),
  REDIS_PASSWORD: secret(),
  MEILI_MASTER_KEY: masterKey,
  MEILI_SEARCH_KEY_UID: uid,
  MEILI_SEARCH_KEY: createHmac("sha256", masterKey).update(uid).digest("hex"),
  IMGPROXY_KEY: secret(),
  IMGPROXY_SALT: secret(),
};

const template = await readFile(".env.example", "utf8");
const content = template.replace(/^([A-Z_]+)=$/gm, (line, name) =>
  Object.hasOwn(generated, name) ? `${name}=${generated[name]}` : line);

try {
  await writeFile(".env", content, { flag: "wx", mode: 0o600 });
  console.log("Created .env");
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.log(".env already exists");
}
