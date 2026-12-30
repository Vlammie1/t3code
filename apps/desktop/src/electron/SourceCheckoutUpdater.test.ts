import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Path from "effect/Path";
import { vi } from "vite-plus/test";

vi.mock("electron", () => ({ app: { quit: vi.fn() } }));

import * as SourceCheckoutUpdater from "./SourceCheckoutUpdater.ts";

const makeUpdater = Effect.fn("test.makeUpdater")(function* (script: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const directory = yield* fs.makeTempDirectoryScoped();
  const scriptPath = path.join(directory, "update.mjs");
  yield* fs.writeFileString(scriptPath, script);
  const updater = SourceCheckoutUpdater.make(scriptPath);
  const events: Array<readonly [string, unknown]> = [];
  for (const name of [
    "update-available",
    "update-not-available",
    "download-progress",
    "update-downloaded",
  ]) {
    yield* updater.on(name, (info: unknown) => {
      events.push([name, info]);
    });
  }
  return { updater, events };
});

describe("SourceCheckoutUpdater", () => {
  it.live("reports the version the script finds and its build progress", () =>
    Effect.gen(function* () {
      const { updater, events } = yield* makeUpdater(`
        const command = process.argv[2];
        if (command === "check") console.log(JSON.stringify({ version: "abc1234" }));
        if (command === "prepare") {
          console.log(JSON.stringify({ percent: 40 }));
          console.log(JSON.stringify({ version: "def5678" }));
        }
      `);
      yield* updater.checkForUpdates;
      yield* updater.downloadUpdate;
      assert.deepEqual(events, [
        ["update-available", { version: "abc1234" }],
        ["download-progress", { percent: 40 }],
        ["update-downloaded", { version: "def5678" }],
      ]);
    }).pipe(Effect.scoped, Effect.provide(NodeServices.layer)),
  );

  it.live("reports no update, and fails with the script's own message", () =>
    Effect.gen(function* () {
      const { updater, events } = yield* makeUpdater(`
        if (process.argv[2] === "check") console.log(JSON.stringify({ version: null }));
        else {
          console.log(JSON.stringify({ error: "build failed" }));
          process.exitCode = 1;
        }
      `);
      yield* updater.checkForUpdates;
      const error = yield* Effect.flip(updater.downloadUpdate);
      assert.deepEqual(events, [["update-not-available", undefined]]);
      assert.equal((error.cause as Error).message, "build failed");
    }).pipe(Effect.scoped, Effect.provide(NodeServices.layer)),
  );
});
