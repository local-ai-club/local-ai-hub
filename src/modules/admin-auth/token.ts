import { sealData, unsealData } from "iron-session";

export const SESSION_COOKIE = "lah_session";

export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function sessionPassword(): string | null {
  const secret = process.env.SESSION_SECRET;
  return secret && secret.length >= 32 ? secret : null;
}

export async function sealAdminId(adminId: number): Promise<string> {
  const password = sessionPassword();
  if (!password) {
    throw new Error("SESSION_SECRET 未设置或短于 32 个字符，无法签发登录会话");
  }
  return sealData({ adminId }, { password, ttl: SESSION_TTL_SECONDS });
}

export async function readAdminId(token: string | undefined): Promise<number | null> {
  const password = sessionPassword();
  if (!token || !password) return null;
  try {
    const data = await unsealData<{ adminId?: unknown }>(token, { password, ttl: SESSION_TTL_SECONDS });
    return typeof data?.adminId === "number" ? data.adminId : null;
  } catch {
    return null;
  }
}
