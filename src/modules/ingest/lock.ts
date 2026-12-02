/**
 * 抓取的互斥锁。定时接口和后台的"立即抓取"可能同时触发，同一时刻只允许跑一轮。
 * 锁挂在 globalThis 上：Server Action 和路由处理函数在服务端是分开打包的，
 * 放在模块作用域会得到两份互不相知的锁。
 */

const LOCK_KEY = Symbol.for("local-ai-hub.ingest-lock");

interface IngestLockState {
  locked: boolean;
}

function state(): IngestLockState {
  const globals = globalThis as typeof globalThis & { [LOCK_KEY]?: IngestLockState };
  return (globals[LOCK_KEY] ??= { locked: false });
}

export function acquireIngestLock(): boolean {
  const current = state();
  if (current.locked) return false;
  current.locked = true;
  return true;
}

export function releaseIngestLock(): void {
  state().locked = false;
}
