import { createHash } from "node:crypto";

export const CLOUDINARY_KEYS = [
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
] as const;

export function cloudinary() {
  const {
    CLOUDINARY_CLOUD_NAME: cloud,
    CLOUDINARY_API_KEY: key,
    CLOUDINARY_API_SECRET: secret,
  } = process.env;
  return cloud && key && secret ? { cloud, key, secret } : null;
}

// upload api signature: sorted params joined with &, then the secret, sha1
export function signUpload(params: Record<string, string>, secret: string) {
  const s = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1")
    .update(s + secret)
    .digest("hex");
}

// delivery signature: what comes after it in the url, unescaped, then the secret
export const signDelivery = (path: string, secret: string) =>
  createHash("sha1")
    .update(path + secret)
    .digest("base64url")
    .slice(0, 8);
