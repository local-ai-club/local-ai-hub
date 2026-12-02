import { resolve } from "node:path";

import { closeDatabase, getDatabase } from "./db";
import { runMigrations } from "./db/migrate";
import { ensureInitialAdmin } from "./modules/admin-auth/admins";

/**
 * 启动时做两件事：把数据库迁移到最新；如果还没有任何管理员，用环境变量创建第一个。
 *
 * 构建阶段（next build）不会执行到这里，所以镜像构建不需要连数据库；
 * 需要数据库的页面都写成"真实请求到来后才取数"，见 src/lib/request-time.ts。
 */
async function setup() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.warn("[启动] 未设置 DATABASE_URL：跳过数据库迁移和管理员创建。");
    return;
  }

  if (process.env.AUTO_MIGRATE !== "false") {
    await runMigrations(url, resolve("drizzle"));
    console.log("[启动] 数据库迁移已是最新。");
  }

  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    const result = await ensureInitialAdmin(getDatabase(), { email, password });
    if (result === "created") console.log(`[启动] 已创建管理员 ${email}。`);
  }

  // 启动阶段建立的连接池不会在处理请求时复用，关掉它，等第一个请求到来时再建。
  await closeDatabase();
}

export default setup;
