import { cache } from "react";
import { connection } from "next/server";

// 用 connection() 将数据库读取推迟到 next build 预渲染之后（调用方须位于 <Suspense> 内，STATIC_EXPORT=1 时跳过）。
export const atRequestTime = cache(async () => {
  if (process.env.STATIC_EXPORT === "1") return;
  await connection();
});
