import {
  DEFAULT_SERVER_SETTINGS,
  ServerSettings,
  type ServerConfig,
  type ServerConfigStreamEvent,
} from "@t3tools/contracts";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import { describe, expect, it } from "vite-plus/test";

import { applyServerConfigProjection, reuseUnchanged } from "./serverConfigProjection.ts";

const encodeSettings = Schema.encodeSync(ServerSettings);
const decodeSettings = Schema.decodeSync(ServerSettings);

describe("reuseUnchanged", () => {
  const provider = (checkedAt: string, skills: ReadonlyArray<string>) => ({
    instanceId: "claude",
    checkedAt,
    models: [{ slug: "opus", name: "Opus" }],
    skills: skills.map((name) => ({ name })),
  });

  it("takes the new value when keys or lengths change", () => {
    const previous = [provider("a", ["x"])];
    const next = reuseUnchanged(previous, [provider("a", ["x", "z"])]);
    expect(next[0]!.skills).toHaveLength(2);
    expect(next[0]!.models).toBe(previous[0]!.models);
    const dropped = reuseUnchanged({ a: 1, b: 2 }, { a: 1 });
    expect(dropped).toEqual({ a: 1 });
  });
});

describe("applyServerConfigProjection settingsUpdated", () => {
  it("keeps unchanged settings sections when one field changes", () => {
    const settings = {
      favorites: [{ provider: "claude", model: "opus" }],
      providerInstances: {
        claude: { driver: "claudeAgent", config: { launchArgs: "" } },
        codex: { driver: "codex" },
      },
    };
    const current = Option.some({
      config: { settings } as unknown as ServerConfig,
      latestEvent: {} as ServerConfigStreamEvent,
      source: "live" as const,
    });
    const next = applyServerConfigProjection(current, {
      type: "settingsUpdated",
      payload: {
        settings: {
          favorites: [{ provider: "claude", model: "opus" }],
          providerInstances: {
            claude: { driver: "claudeAgent", config: { launchArgs: "--verbose" } },
            codex: { driver: "codex" },
          },
        },
      },
    } as unknown as ServerConfigStreamEvent);
    const nextSettings = Option.getOrThrow(next).config.settings as unknown as typeof settings;
    expect(nextSettings.favorites).toBe(settings.favorites);
    expect(nextSettings.providerInstances.codex).toBe(settings.providerInstances.codex);
    expect(nextSettings.providerInstances.claude.config.launchArgs).toBe("--verbose");
  });

  it("keeps the settings object when an update repeats the current settings", () => {
    const wire = encodeSettings(DEFAULT_SERVER_SETTINGS);
    const decode = () => decodeSettings(structuredClone(wire));
    const settings = decode();
    const current = Option.some({
      config: { settings } as unknown as ServerConfig,
      latestEvent: {} as ServerConfigStreamEvent,
      source: "live" as const,
    });
    const next = applyServerConfigProjection(current, {
      type: "settingsUpdated",
      payload: { settings: decode() },
    } as ServerConfigStreamEvent);
    expect(Option.getOrThrow(next).config).toBe(Option.getOrThrow(current).config);
  });
});

describe("applyServerConfigProjection usageLimitSourcesUpdated", () => {
  type Source = NonNullable<ServerConfig["usageLimitSources"]>[number];
  const source = (usedPercent: number) =>
    ({
      id: "hub",
      kind: "cliproxy",
      label: "Hub",
      checkedAt: "2026-10-25T00:00:00.000Z",
      accounts: [
        {
          id: "acc-1",
          driver: "codex",
          usageLimits: {
            checkedAt: "2026-10-25T00:00:00.000Z",
            windows: [{ id: "weekly", kind: "weekly", label: "Weekly", usedPercent }],
          },
        },
      ],
    }) as unknown as Source;
  const update = (sources: ReadonlyArray<Source>) =>
    ({ version: 1, type: "usageLimitSourcesUpdated", payload: { sources } }) as const;

  it("keeps the projection on unchanged sources and omits the key when they clear", () => {
    const snap = {
      version: 1,
      type: "snapshot",
      config: {
        environment: { capabilities: {} },
        providers: [],
        settings: DEFAULT_SERVER_SETTINGS,
      } as unknown as ServerConfig,
    } as const;
    const initial = applyServerConfigProjection(Option.none(), snap);
    expect(applyServerConfigProjection(initial, update([]))).toBe(initial);

    const populated = applyServerConfigProjection(initial, update([source(20)]));
    expect(applyServerConfigProjection(populated, update([source(20)]))).toBe(populated);

    const changed = applyServerConfigProjection(populated, update([source(35)]));
    expect(changed).not.toBe(populated);

    const cleared = applyServerConfigProjection(changed, update([]));
    const clearedConfig = Option.getOrThrow(cleared).config;
    expect(Object.hasOwn(clearedConfig, "usageLimitSources")).toBe(false);
    // A reconnect snapshot must reuse the cleared config, which an `undefined` key would defeat.
    const resnapped = applyServerConfigProjection(cleared, snap);
    expect(Option.getOrThrow(resnapped).config).toBe(clearedConfig);
  });
});
