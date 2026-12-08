import "server-only";
import { createHmac } from "node:crypto";

export function mediaUrl(objectKey: string, width: number, height: number) {
  const { MEDIA_BUCKET: bucket, IMGPROXY_KEY: key, IMGPROXY_SALT: salt } = process.env;
  if (!bucket || !key || !salt || ![key, salt].every((value) => /^(?:[\da-f]{2}){16,}$/i.test(value))) {
    throw new Error("Missing or invalid media signing configuration");
  }

  const encoded = Buffer.from(`s3://${bucket}/${objectKey.split("/").map(encodeURIComponent).join("/")}`).toString("base64url");
  const path = `/rs:fill:${width}:${height}:0/${encoded}.webp`;
  const signature = createHmac("sha256", Buffer.from(key, "hex"))
    .update(Buffer.from(salt, "hex")).update(path).digest("base64url");
  return `/media/${signature}${path}`;
}
