import { describe, expect, it } from "vite-plus/test";

import { promptCacheWindow } from "./promptCache";

const HOUR_MS = 3_600_000;
const turn = (updatedAt: string, ttl?: { ms: number; expiresAt?: string }) => ({
  tokenUsage: {
    usedTokens: 10,
    updatedAt,
    ...(ttl ? { promptCacheTtlMs: ttl.ms } : {}),
    ...(ttl?.expiresAt ? { promptCacheExpiresAt: ttl.expiresAt } : {}),
  },
});

describe("promptCacheWindow", () => {
  it("counts from the newest request, which renews the cache even when it only reads", () => {
    const window = promptCacheWindow([
      turn("2027-01-01T10:00:00.000Z", { ms: HOUR_MS }),
      turn("2027-01-01T10:30:00.000Z"),
    ]);
    expect(window).toEqual({ ttlMs: HOUR_MS, expiresAt: Date.parse("2027-01-01T11:30:00.000Z") });
  });

  it("takes the provider's own expiry when the newest request reports one", () => {
    const window = promptCacheWindow([
      turn("2027-01-01T10:05:00.000Z", { ms: HOUR_MS, expiresAt: "2027-01-01T11:00:00.000Z" }),
    ]);
    expect(window?.expiresAt).toBe(Date.parse("2027-01-01T11:00:00.000Z"));
  });

  it("is absent for a provider that reports no lifetime", () => {
    expect(promptCacheWindow([turn("2027-01-01T10:00:00.000Z")])).toBeNull();
  });
});
