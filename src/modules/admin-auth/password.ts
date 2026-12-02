import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";

/** 存储格式：scrypt$N$r$p$盐$哈希，盐和哈希用 base64url。 */
const N = 32_768;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
/** 这组参数需要 32 MB 内存，刚好超过 OpenSSL 的默认上限，所以要显式放宽。 */
const MAX_MEMORY_BYTES = 64 * 1024 * 1024;

function scrypt(password: string, salt: Buffer, keyLength: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, keyLength, { N, r: R, p: P, maxmem: MAX_MEMORY_BYTES }, (error, derived) =>
      error ? reject(error) : resolve(derived),
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const key = await scrypt(password, salt, KEY_LENGTH);
  return ["scrypt", N, R, P, salt.toString("base64url"), key.toString("base64url")].join("$");
}

/** 口令不对和记录格式不对都返回 false，不区分，避免泄露信息。 */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const salt = Buffer.from(parts[4] as string, "base64url");
  const expected = Buffer.from(parts[5] as string, "base64url");
  if (salt.length === 0 || expected.length === 0) return false;
  const actual = await scrypt(password, salt, expected.length);
  return timingSafeEqual(expected, actual);
}
