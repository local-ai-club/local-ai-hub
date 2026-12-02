import { sealData, unsealData } from "iron-session";

/**
 * 登录会话不落库：管理员 id 用密钥加密后放在 Cookie 里。
 * 这个文件不依赖 Next.js，Server Action 和路由保护都能用。
 */

export const SESSION_COOKIE = "lah_session";

const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

function sessionPassword(): string | null {
  // iron 要求密钥至少 32 个字符，太短的等于没加密。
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

/**
 * 解出管理员 id。Cookie 不存在、被篡改、过期，或者密钥没配置，一律返回 null。
 * 这里只证明" Cookie 是本服务签发的且没过期"，管理员是否仍然有效由调用方查库确认。
 */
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
