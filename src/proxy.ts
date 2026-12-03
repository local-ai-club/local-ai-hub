import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE, readAdminId } from "@/modules/admin-auth/token";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const response = NextResponse.next();
  response.headers.set("Cache-Control", "no-store, max-age=0");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");

  if (pathname === "/admin/login") return response;

  const adminId = await readAdminId(request.cookies.get(SESSION_COOKIE)?.value);
  if (adminId === null) {
    const loginUrl = new URL("/admin/login", request.url);
    if (pathname !== "/admin" && pathname !== "/admin/") loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
