import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";

/** 项目私有的咨询锁标识，防止多个实例同时启动时并发跑迁移。 */
const MIGRATION_LOCK_KEY = 7_312_577_411;

/**
 * 在一条独占连接上持有咨询锁并执行迁移。
 * 应用启动和 `npm run db:migrate` 都走这里。
 */
export async function runMigrations(connectionString: string, migrationsFolder: string) {
  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query("SELECT pg_advisory_lock($1)", [MIGRATION_LOCK_KEY]);
    await migrate(drizzle(client), { migrationsFolder });
  } finally {
    try {
      await client.query("SELECT pg_advisory_unlock($1)", [MIGRATION_LOCK_KEY]);
    } finally {
      await client.end();
    }
  }
}
