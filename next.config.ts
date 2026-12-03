import type { NextConfig } from "next";

import { SECURITY_HEADERS } from "./src/lib/security-headers";

const isStaticExport = process.env.STATIC_EXPORT === "1";
const hasEmptyDynamicRoutes = process.env.STATIC_EMPTY_DYNAMIC_ROUTES === "1";

const nextConfig: NextConfig = {
  ...(isStaticExport
    ? {
        output: "export",
        images: { unoptimized: true },
        env: { NEXT_PUBLIC_STATIC_EXPORT: "1" },
        // 控制静态导出 worker 数量，配合 DB_POOL_MAX=1 将构建期总连接数压在 Supabase Session Pooler 限额之内。
        experimental: {
          cpus: 3,
          staticGenerationMaxConcurrency: 2,
        },
      }
    : {
        cacheComponents: true,
        partialPrefetching: true,
        // 产出一个自带最小依赖的目录，Docker 镜像里只需要它和 drizzle/ 迁移文件。
        output: "standalone",
      }),

  // Link 的 href 按真实的路由做类型检查，路径写错在编译期就会暴露。
  // 仅当静态导出中某类公开集合为空、临时移除对应动态详情路由时关闭，避免模板链接阻断下架发布。
  typedRoutes: !(isStaticExport && hasEmptyDynamicRoutes),

  poweredByHeader: false,

  // pg 内部按需加载原生模块，交给 Node 自己加载比打包进去更稳。
  serverExternalPackages: ["pg"],

  turbopack: {
    ...(isStaticExport ? { root: process.cwd() } : {}),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  ...(isStaticExport
    ? {}
    : {
        async headers() {
          return [
            {
              source: "/:path*",
              headers: [...SECURITY_HEADERS],
            },
          ];
        },
      }),
};

export default nextConfig;
