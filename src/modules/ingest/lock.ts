import { Client } from "pg";

// Next.js 会分开打包 Server Action 与 Route Handler，进程内标志挂在 globalThis 上共享；跨进程靠 Postgres 会话级 advisory lock 互斥。
const LOCK_KEY = Symbol.for("local-ai-hub.ingest-lock");
const INGEST_ADVISORY_LOCK_KEY = 7_312_577_412;

interface IngestLockState {
  locked: boolean;
}

function state(): IngestLockState {
  const globals = globalThis as typeof globalThis & { [LOCK_KEY]?: IngestLockState };
  return (globals[LOCK_KEY] ??= { locked: false });
}

export type IngestLockResult<T> = { acquired: true; value: T } | { acquired: false };

export async function withIngestLock<T>(
  work: () => Promise<T>,
  connectionString = process.env.DATABASE_URL,
): Promise<IngestLockResult<T>> {
  const current = state();
  if (current.locked) return { acquired: false };
  if (!connectionString) {
    throw new Error("缺少 DATABASE_URL。本地开发先运行 `npm run db:start`，配置说明见 .env.example。");
  }

  current.locked = true;
  const client = new Client({
    connectionString,
    connectionTimeoutMillis: 10_000,
    keepAlive: true,
  });
  client.on("error", (error) => {
    console.error("[ingest-lock] 连接出错", error);
  });

  let dbLocked = false;
  try {
    await client.connect();
    const { rows } = await client.query<{ locked: boolean }>("SELECT pg_try_advisory_lock($1) AS locked", [
      INGEST_ADVISORY_LOCK_KEY,
    ]);
    if (!rows[0]?.locked) return { acquired: false };
    dbLocked = true;
    const value = await work();
    return { acquired: true, value };
  } finally {
    try {
      if (dbLocked) {
        await client.query("SELECT pg_advisory_unlock($1)", [INGEST_ADVISORY_LOCK_KEY]).catch(() => {});
      }
    } finally {
      await client.end().catch(() => {});
      current.locked = false;
    }
  }
}
