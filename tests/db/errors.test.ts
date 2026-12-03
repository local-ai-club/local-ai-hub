import { describe, expect, it } from "vitest";

import { isUniqueViolation } from "@/db/client";

describe("isUniqueViolation", () => {
  it("matches direct pg error code 23505", () => {
    expect(isUniqueViolation({ code: "23505" })).toBe(true);
  });

  it("matches DrizzleQueryError wrapping pg error in cause", () => {
    const wrapped = Object.assign(new Error("Failed query"), { cause: { code: "23505" } });
    expect(isUniqueViolation(wrapped)).toBe(true);
  });

  it("ignores other error codes and non-objects", () => {
    expect(isUniqueViolation({ code: "23503" })).toBe(false);
    expect(isUniqueViolation({ cause: { code: "22P02" } })).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
    expect(isUniqueViolation("23505")).toBe(false);
  });
});
