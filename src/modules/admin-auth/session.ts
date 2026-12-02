import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { admins, getDatabase } from "@/db";

import { SESSION_COOKIE, readAdminId, sealAdminId } from "./token";

const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export async function createAdminSession(adminId: number) {
  const store = await cookies();
  store.set(SESSION_COOKIE, await sealAdminId(adminId), {
    httpOnly: true,
    sameSite: "lax",
    // 本地开发走 http://localhost，浏览器允许在 localhost 上设置 Secure Cookie 的情况并不一致，
    // 所以只在生产环境要求 HTTPS。线上必须由反向代理终止 TLS。
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function destroyAdminSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** 当前请求里的管理员 id，未登录为 null。同一次渲染内只解析一次。 */
export const getCurrentAdminId = cache(async (): Promise<number | null> => {
  const store = await cookies();
  return readAdminId(store.get(SESSION_COOKIE)?.value);
});

/**
 * 后台页面和操作的统一入口：未登录跳到登录页，已登录确认这个管理员仍然存在。
 * 每个页面、每个 Server Action 都要调用，不能只在布局里调一次。
 */
export async function requireAdmin(): Promise<number> {
  const adminId = await getCurrentAdminId();
  if (adminId === null) redirect("/admin/login");
  const found = await getDatabase().select({ id: admins.id }).from(admins).where(eq(admins.id, adminId)).limit(1);
  if (found.length === 0) redirect("/admin/login");
  return adminId;
}
