import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,

  // 产出一个自带最小依赖的目录，Docker 镜像里只需要它和 drizzle/ 迁移文件。
  output: "standalone",

  // Link 的 href 按真实的路由做类型检查，路径写错在编译期就会暴露。
  typedRoutes: true,

  poweredByHeader: false,

  // pg 内部按需加载原生模块，交给 Node 自己加载比打包进去更稳。
  serverExternalPackages: ["pg"],

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
