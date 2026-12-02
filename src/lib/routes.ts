import type { Route } from "next";

/**
 * 开启了 typedRoutes 之后，Link 和 redirect 只接受字面量路由。
 * 筛选条件这类运行时拼出来的地址，在这里统一标注一次，调用处就不用到处写 as。
 */
export function asRoute(href: string): Route {
  return href as Route;
}
