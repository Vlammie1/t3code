import { describe, expect, it } from "vite-plus/test";

import { buildThreadActionMenuItems, type ThreadActionMenuState } from "./threadActionMenu.logic";

const baseState: ThreadActionMenuState = {
  canOperate: true,
  branch: null,
  projectFilter: null,
  isPinned: false,
  isSettled: false,
  autoSettleEnabled: true,
  isSnoozed: false,
  canSnoozeNow: true,
  isRegeneratingTitle: false,
  isRunning: false,
  supports: {
    settlement: true,
    autoSettleOptOut: true,
    snooze: true,
    pinning: true,
    titleRegeneration: true,
  },
  snoozePresets: [
    { id: "hour", label: "In 1 hour", whenLabel: "3:00 PM", snoozedUntil: "2026-08-07T15:00:00Z" },
  ],
  cloud: null,
};

const ids = (state: ThreadActionMenuState) =>
  buildThreadActionMenuItems(state).map((item) => item.id);

describe("buildThreadActionMenuItems", () => {
  it("offers the way out to the cloud and the way back, only with a Roer link", () => {
    expect(ids(baseState)).not.toContain("move-to-cloud");
    expect(ids({ ...baseState, cloud: { location: null, moving: false } })).toContain(
      "move-to-cloud",
    );
    expect(ids({ ...baseState, cloud: { location: "local", moving: false } })).toContain(
      "move-to-cloud",
    );
    const back = buildThreadActionMenuItems({
      ...baseState,
      cloud: { location: "cloud", moving: false },
    });
    expect(back.map((item) => item.id)).toContain("move-to-local");
    expect(back.map((item) => item.id)).not.toContain("move-to-cloud");
    const moving = buildThreadActionMenuItems({
      ...baseState,
      cloud: { location: "local", moving: true },
    });
    expect(moving.find((item) => item.id === "move-to-cloud")).toMatchObject({
      label: "Moving…",
      disabled: true,
    });
    const readOnly = buildThreadActionMenuItems({
      ...baseState,
      canOperate: false,
      cloud: { location: "local", moving: false },
    });
    expect(readOnly.find((item) => item.id === "move-to-cloud")?.disabled).toBe(true);
  });

  it.each([false, true])(
    "disables both lifecycle directions without permission (reversed: %s)",
    (reversed) => {
      const items = buildThreadActionMenuItems({
        ...baseState,
        canOperate: false,
        isPinned: reversed,
        isSettled: reversed,
        isSnoozed: reversed,
      });
      const expected = reversed
        ? [
            "unpin",
            "unsettle",
            "unsnooze",
            "rename",
            "regenerate-title",
            "auto-settle",
            "archive",
            "delete",
          ]
        : [
            "pin",
            "settle",
            "snooze",
            "rename",
            "regenerate-title",
            "auto-settle",
            "archive",
            "delete",
          ];
      expect(items.filter((item) => item.disabled).map((item) => item.id)).toEqual(expected);
      expect(
        items.find((item) => item.id === "snooze")?.children?.every((child) => child.disabled) ??
          true,
      ).toBe(true);
    },
  );

  it("disables archive while the thread is running", () => {
    const archiveItem = buildThreadActionMenuItems({ ...baseState, isRunning: true }).find(
      (item) => item.id === "archive",
    );
    expect(archiveItem?.disabled).toBe(true);
  });
});
