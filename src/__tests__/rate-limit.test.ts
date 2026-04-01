import { describe, it, expect } from "vitest";
import { checkRateLimit } from "@/lib/rate-limit";

describe("Rate Limiter", () => {
  it("allows requests within limit", () => {
    const key = `test-allow-${Date.now()}`;
    const r1 = checkRateLimit(key, 5, 60000);
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(4);
  });

  it("blocks requests over limit", () => {
    const key = `test-block-${Date.now()}`;
    for (let i = 0; i < 3; i++) {
      checkRateLimit(key, 3, 60000);
    }
    const blocked = checkRateLimit(key, 3, 60000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("resets after window expires", async () => {
    const key = `test-reset-${Date.now()}`;
    checkRateLimit(key, 1, 50);
    await new Promise((r) => setTimeout(r, 60));
    const result = checkRateLimit(key, 1, 50);
    expect(result.allowed).toBe(true);
  });

  it("tracks remaining correctly", () => {
    const key = `test-remaining-${Date.now()}`;
    const r1 = checkRateLimit(key, 5, 60000);
    expect(r1.remaining).toBe(4);
    const r2 = checkRateLimit(key, 5, 60000);
    expect(r2.remaining).toBe(3);
  });
});
