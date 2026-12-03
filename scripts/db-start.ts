import { existsSync } from "node:fs";
import { resolve } from "node:path";

import EmbeddedPostgres from "embedded-postgres";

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
