import { existsSync } from "node:fs";
import { resolve } from "node:path";

import EmbeddedPostgres from "embedded-postgres";

/**
 * 没装 Docker 时的本地开发数据库：从 node_modules 里启动一个真实的 Postgres 进程，
 * 数据存在项目目录下的 .pgdata/（已忽略提交）。线上仍然用 docker compose 里的 Postgres。
 */
const DATA_DIR = ".pgdata";
const PORT = 54329;
const USER = "postgres";
const PASSWORD = "postgres";
const DATABASE = "local_ai_hub";

async function main() {
  const postgres = new EmbeddedPostgres({
    databaseDir: resolve(DATA_DIR),
    port: PORT,
    user: USER,
    password: PASSWORD,
    persistent: true,
  });

  if (!existsSync(resolve(DATA_DIR, "PG_VERSION"))) {
    await postgres.initialise();
  }

  await postgres.start();

  try {
    await postgres.createDatabase(DATABASE);
  } catch (error) {
    // 库已经存在时每次启动都会走到这里，属于正常情况。
    if (!String(error).includes("already exists")) throw error;
  }

  console.log("Postgres 已启动，按 Ctrl-C 停止。");
  console.log(`DATABASE_URL=postgres://${USER}:${PASSWORD}@127.0.0.1:${PORT}/${DATABASE}`);

  const shutdown = async () => {
    await postgres.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
