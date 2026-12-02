/**
 * 登录失败的限流。状态放在进程内存里：这个站只有一个实例，重启后清零可以接受。
 */

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 8;
/** 防止被恶意制造出无限多的键。 */
const MAX_TRACKED_KEYS = 5_000;

const failures = new Map<string, { count: number; resetAt: number }>();

function prune(now: number) {
  if (failures.size < MAX_TRACKED_KEYS) return;
  for (const [key, record] of failures) {
    if (record.resetAt <= now) failures.delete(key);
  }
  // 清完过期项还是太满，就把最早的一条丢掉。
  if (failures.size >= MAX_TRACKED_KEYS) {
    const oldest = failures.keys().next().value;
    if (oldest !== undefined) failures.delete(oldest);
  }
}

export function isLocked(key: string, now = Date.now()): boolean {
  const record = failures.get(key);
  if (!record) return false;
  if (record.resetAt <= now) {
    failures.delete(key);
    return false;
  }
  return record.count >= MAX_FAILURES;
}

export function recordFailure(key: string, now = Date.now()): void {
  prune(now);
  const record = failures.get(key);
  if (!record || record.resetAt <= now) {
    failures.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }
  record.count += 1;
}

export function resetFailures(key: string): void {
  failures.delete(key);
}
