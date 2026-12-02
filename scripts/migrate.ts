import "./load-env";

import { resolve } from "node:path";

import { runMigrations } from "../src/db/migrate";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("缺少 DATABASE_URL。本地开发先运行 `npm run db:start`，配置说明见 .env.example。");
    process.exit(1);
  }
  await runMigrations(url, resolve("drizzle"));
  console.log("数据库迁移已是最新。");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
