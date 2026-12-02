import { eq } from "drizzle-orm";

import { admins, type Database } from "@/db";

import { hashPassword, verifyPassword } from "./password";

/** 一条格式合法但不对应任何密码的记录，只用于让失败的登录耗时一致。 */
const DUMMY_HASH = `scrypt$32768$8$1$AAAAAAAAAAAAAAAAAAAAAA$${"A".repeat(86)}`;

const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** 管理员表为空时创建第一个管理员。已经有管理员就不动，避免每次重启都重置密码。 */
export async function ensureInitialAdmin(db: Database, credentials: { email: string; password: string }) {
  const existing = await db.select({ id: admins.id }).from(admins).limit(1);
  if (existing.length > 0) return "unchanged" as const;
  await upsertAdmin(db, credentials);
  return "created" as const;
}

/** 按邮箱新增管理员，邮箱已存在则更新密码。 */
export async function upsertAdmin(db: Database, credentials: { email: string; password: string }) {
  const email = normalizeEmail(credentials.email);
  if (!email || !credentials.password) {
    throw new Error("管理员邮箱和密码都不能为空");
  }
  const passwordHash = await hashPassword(credentials.password);
  const found = await db.select({ id: admins.id }).from(admins).where(eq(admins.email, email)).limit(1);
  if (found.length > 0 && found[0]) {
    await db.update(admins).set({ passwordHash }).where(eq(admins.id, found[0].id));
    return "updated" as const;
  }
  await db.insert(admins).values({ email, passwordHash });
  return "created" as const;
}

/** 校验登录，成功返回管理员 id。邮箱不存在和密码错误对调用方没有区别。 */
export async function verifyAdminCredentials(
  db: Database,
  credentials: { email: string; password: string },
): Promise<number | null> {
  const found = await db
    .select({ id: admins.id, passwordHash: admins.passwordHash })
    .from(admins)
    .where(eq(admins.email, normalizeEmail(credentials.email)))
    .limit(1);
  const admin = found[0];
  // 邮箱不存在时也做一次同样代价的哈希运算，避免用响应时间探测哪些邮箱存在。
  const ok = await verifyPassword(credentials.password, admin?.passwordHash ?? DUMMY_HASH);
  return ok && admin ? admin.id : null;
}
