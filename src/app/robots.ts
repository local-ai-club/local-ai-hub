import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // 后台和接口不收录；搜索结果页质量参差，也不让它进索引。
      disallow: ["/admin", "/api", "/search"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
