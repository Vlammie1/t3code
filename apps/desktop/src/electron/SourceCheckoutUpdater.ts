// oxlint-disable effecttsgo/node-builtin-import -- Adapter boundary: the update script outlives the Effect runtime.
import * as NodeChildProcess from "node:child_process";
import * as NodeEvents from "node:events";
import * as NodeReadline from "node:readline";

import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";

import * as Electron from "electron";

import {
  ElectronUpdater,
  ElectronUpdaterCheckForUpdatesError,
  ElectronUpdaterDownloadUpdateError,
  ElectronUpdaterQuitAndInstallError,
} from "./ElectronUpdater.ts";

const ScriptMessage = Schema.fromJsonString(
  Schema.Struct({
    version: Schema.optional(Schema.NullOr(Schema.String)),
    percent: Schema.optional(Schema.Number),
    error: Schema.optional(Schema.String),
  }),
);
type ScriptMessage = typeof ScriptMessage.Type;
const decodeScriptMessage = Schema.decodeUnknownSync(ScriptMessage);

const scriptOptions = () => ({
  env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
  windowsHide: true,
});

/** Runs one script command; every stdout line is a JSON message. */
function runScript(
  scriptPath: string,
  command: "check" | "prepare",
  onMessage: (message: ScriptMessage) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = NodeChildProcess.spawn(process.execPath, [scriptPath, command], {
      ...scriptOptions(),
      stdio: ["ignore", "pipe", "ignore"],
    });
    let failure: Error | undefined;
    NodeReadline.createInterface({ input: child.stdout }).on("line", (line) => {
      try {
        const message = decodeScriptMessage(line);
        if (message.error !== undefined) failure = new Error(message.error);
        onMessage(message);
      } catch (cause) {
        failure ??= new Error(`Unexpected output from the update script: ${line}`, { cause });
      }
    });
    child.once("error", reject);
    child.once("close", (code) => {
      if (code !== 0) reject(failure ?? new Error(`The update script exited with code ${code}.`));
      else if (failure !== undefined) reject(failure);
      else resolve();
    });
  });
}

/**
 * Updates an app that runs from a source checkout. The script owns git, the build, and the
 * switch; this service only translates it into electron-updater's events.
 */
export const make = (scriptPath: string) => {
  const events = new NodeEvents.EventEmitter();
  let availableVersion: string | null = null;

  return ElectronUpdater.of({
    setFeedURL: Effect.fn("SourceCheckoutUpdater.setFeedURL")(() => Effect.void),
    setAutoDownload: Effect.fn("SourceCheckoutUpdater.setAutoDownload")(() => Effect.void),
    setAutoInstallOnAppQuit: Effect.fn("SourceCheckoutUpdater.setAutoInstallOnAppQuit")(
      () => Effect.void,
    ),
    setChannel: Effect.fn("SourceCheckoutUpdater.setChannel")(() => Effect.void),
    setAllowPrerelease: Effect.fn("SourceCheckoutUpdater.setAllowPrerelease")(() => Effect.void),
    allowDowngrade: Effect.succeed(false),
    setAllowDowngrade: Effect.fn("SourceCheckoutUpdater.setAllowDowngrade")(() => Effect.void),
    setFullChangelog: Effect.fn("SourceCheckoutUpdater.setFullChangelog")(() => Effect.void),
    setDisableDifferentialDownload: Effect.fn(
      "SourceCheckoutUpdater.setDisableDifferentialDownload",
    )(() => Effect.void),
    checkForUpdates: Effect.fn("SourceCheckoutUpdater.checkForUpdates")(() =>
      Effect.tryPromise({
        try: async () => {
          let version: string | null = null;
          await runScript(scriptPath, "check", (message) => {
            version = message.version ?? null;
          });
          availableVersion = version;
          if (version === null) events.emit("update-not-available");
          else events.emit("update-available", { version });
        },
        catch: (cause) => new ElectronUpdaterCheckForUpdatesError({ channel: "source", cause }),
      }),
    ),
    downloadUpdate: Effect.tryPromise({
      try: async () => {
        await runScript(scriptPath, "prepare", (message) => {
          if (message.version) availableVersion = message.version;
          if (message.percent !== undefined) {
            events.emit("download-progress", { percent: message.percent });
          }
        });
        events.emit("update-downloaded", { version: availableVersion });
      },
      catch: (cause) => new ElectronUpdaterDownloadUpdateError({ channel: "source", cause }),
    }),
    prepareInstall: Effect.void,
    quitAndInstall: Effect.fn("SourceCheckoutUpdater.quitAndInstall")(
      ({ isSilent, isForceRunAfter }) =>
        Effect.try({
          try: () => {
            // Detached: it waits for this process to exit, then starts the prepared build.
            NodeChildProcess.spawn(process.execPath, [scriptPath, "restart", String(process.pid)], {
              ...scriptOptions(),
              detached: true,
              stdio: "ignore",
            }).unref();
            Electron.app.quit();
          },
          catch: (cause) =>
            new ElectronUpdaterQuitAndInstallError({
              channel: "source",
              isSilent,
              isForceRunAfter,
              cause,
            }),
        }),
    ),
    on: Effect.fn("SourceCheckoutUpdater.on")((eventName, listener) => {
      const untypedListener = listener as unknown as (...args: Array<unknown>) => void;
      return Effect.acquireRelease(
        Effect.sync(() => {
          events.on(eventName, untypedListener);
        }),
        () =>
          Effect.sync(() => {
            events.removeListener(eventName, untypedListener);
          }),
      ).pipe(Effect.asVoid);
    }),
  });
};
