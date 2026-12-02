import { beforeEach, describe, expect, it } from "vitest";

import { isLocked, recordFailure, resetFailures } from "@/modules/admin-auth/rate-limit";

const WINDOW_MS = 15 * 60 * 1000;

describe("登录限流", () => {
  beforeEach(() => resetFailures("k"));

  it("连续失败达到上限后锁定", () => {
    for (let i = 1; i <= 7; i++) {
      recordFailure("k", 0);
      expect(isLocked("k", 0), `第 ${i} 次失败后不应锁定`).toBe(false);
    }
    recordFailure("k", 0);
    expect(isLocked("k", 0)).toBe(true);
  });

  it("过了时间窗口自动解锁", () => {
    for (let i = 0; i < 8; i++) recordFailure("k", 0);
    expect(isLocked("k", WINDOW_MS - 1)).toBe(true);
    expect(isLocked("k", WINDOW_MS + 1)).toBe(false);
  });

  it("登录成功后清零", () => {
    for (let i = 0; i < 5; i++) recordFailure("k", 0);
    resetFailures("k");
    expect(isLocked("k", 0)).toBe(false);
  });

  it("不同键互不影响", () => {
    for (let i = 0; i < 8; i++) recordFailure("a", 0);
    expect(isLocked("b", 0)).toBe(false);
  });
});
