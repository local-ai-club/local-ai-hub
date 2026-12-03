import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

declare global {
  var __localAiHubPool: Pool | undefined;
  var __localAiHubDb: Database | undefined;
}

/**
 * 连接池和 Drizzle 实例都挂在 globalThis 上：开发态热更新会反复重新加载模块，
 * 放在模块作用域会不断新建连接池，直到把 Postgres 的连接数耗尽。
 */
function createDatabase(): Database {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "缺少 DATABASE_URL。本地开发先运行 `npm run db:start`，配置说明见 .env.example。",
    );
  }
  // 静态导出会并发起多个 Next 构建 worker，每个 worker 只占 1 条连接，避免冲破 Supabase 免费版 Session Pooler（15 连接）上限。
  const defaultPoolMax = process.env.STATIC_EXPORT === "1" ? 1 : 10;
  const parsedPoolMax = Number.parseInt(process.env.DB_POOL_MAX ?? "", 10);
  const max = Number.isFinite(parsedPoolMax) && parsedPoolMax > 0 ? parsedPoolMax : defaultPoolMax;
  const pool = new Pool({
    connectionString: url,
    max,
    idleTimeoutMillis: process.env.STATIC_EXPORT === "1" ? 5_000 : 30_000,
  });
  pool.on("error", (error) => {
    // 空闲连接被数据库单方面断开时只会触发这个事件，不处理会让进程退出。
    console.error("[db] 空闲连接出错", error);
  });
  globalThis.__localAiHubPool = pool;
  return drizzle({ client: pool, schema });
}

export function getDatabase(): Database {
  globalThis.__localAiHubDb ??= createDatabase();
  return globalThis.__localAiHubDb;
}

export async function closeDatabase(): Promise<void> {
  await globalThis.__localAiHubPool?.end();
  globalThis.__localAiHubPool = undefined;
  globalThis.__localAiHubDb = undefined;
}
