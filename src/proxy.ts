import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE, readAdminId } from "@/modules/admin-auth/token";

/**
 * 后台的乐观保护：没有有效登录 Cookie 就直接跳到登录页，请求根本到不了页面。
 * 这里只校验 Cookie 是本服务签发的；管理员是否仍然有效由每个页面和操作里的 requireAdmin 再查一次。
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    const response = NextResponse.next();
    // 后台页面因人而异，任何一层缓存都不该存。
    response.headers.set("Cache-Control", "no-store, max-age=0");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");

    if (pathname === "/admin/login") return response;

    const adminId = await readAdminId(request.cookies.get(SESSION_COOKIE)?.value);
    if (adminId === null) {
      const loginUrl = new URL("/admin/login", request.url);
      // 登录后回到原来要去的页面；后台首页本身没有记录的必要。
      if (pathname !== "/admin" && pathname !== "/admin/") loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }

  return NextResponse.next();
}

export const config = {
  // 只匹配后台路径：其余请求不经过这里，公开页面没有额外的开销。
  matcher: ["/admin", "/admin/:path*"],
};
