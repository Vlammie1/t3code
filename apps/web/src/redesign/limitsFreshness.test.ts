import { describe, expect, it } from "vite-plus/test";

import { limitsAreStale } from "./limitsFreshness";

const now = Date.parse("2027-01-01T16:00:00.000Z");
const checkedAgo = (minutes: number) => new Date(now - minutes * 60_000).toISOString();

describe("limitsAreStale", () => {
  it("reads sooner while an agent works than while the account is idle", () => {
    const reading = { checkedAt: checkedAgo(5), askedAt: undefined, now };
    expect(limitsAreStale({ ...reading, reason: "working" })).toBe(true);
    expect(limitsAreStale({ ...reading, reason: "idle" })).toBe(false);
  });

  it("reads again when a turn just ended, also if the last reading is recent", () => {
    const reading = { checkedAt: checkedAgo(1), askedAt: undefined, now };
    expect(limitsAreStale({ ...reading, reason: "turn-ended" })).toBe(true);
    expect(limitsAreStale({ ...reading, reason: "working" })).toBe(false);
  });

  it("waits a minute after asking, so a failing provider is not asked over and over", () => {
    const reading = { checkedAt: checkedAgo(60), askedAt: now - 20_000, now };
    expect(limitsAreStale({ ...reading, reason: "turn-ended" })).toBe(false);
  });
});
