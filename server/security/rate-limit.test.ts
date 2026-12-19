import { beforeEach, describe, expect, it } from "vitest";
import {
  enforceDistributedRateLimit,
  enforceRateLimit,
  resetRateLimitsForTest,
} from "./rate-limit";

describe("enforceRateLimit", () => {
  beforeEach(() => {
    resetRateLimitsForTest();
  });

  it("allows requests within limit and blocks once exceeded", () => {
    enforceRateLimit("user:1", 2, 60_000);
    enforceRateLimit("user:1", 2, 60_000);
    expect(() => enforceRateLimit("user:1", 2, 60_000)).toThrow(
      "Too many requests",
    );
  });

  it("falls back safely in enforceDistributedRateLimit when DATABASE_URL is absent", async () => {
    const prevUrl = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    try {
      await enforceDistributedRateLimit("user:dist", 1, 60_000);
      await expect(
        enforceDistributedRateLimit("user:dist", 1, 60_000),
      ).rejects.toThrow("Too many requests");
    } finally {
      if (prevUrl !== undefined) {
        process.env.DATABASE_URL = prevUrl;
      }
    }
  });
});
