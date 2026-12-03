import { cache } from "react";
import { connection } from "next/server";

/**
 * 标记"从这里开始，只在真实请求到来后才执行"。
 *
 * 构建阶段 Next 会预渲染页面来生成静态外壳。读数据库之前先调用它，预渲染就在这里停下，
 * 于是 next build 不需要连数据库，同一个镜像可以部署到任何环境。
 * 调用它的组件必须位于 <Suspense> 之内。
 */
export const atRequestTime = cache(async () => {
  if (process.env.STATIC_EXPORT === "1") return;
  await connection();
});
