import type { Route } from "next";

// 集中做 Route 类型断言，承接被 Next.js typedRoutes 拒绝的动态查询参数 URL。
export function asRoute(href: string): Route {
  return href as Route;
}
