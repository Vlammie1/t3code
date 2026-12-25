import { RegistryContext } from "@effect/atom-react";
import { scopeThreadRef, scopedThreadKey } from "@t3tools/client-runtime/environment";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/shell";
import { useContext, useEffect, useEffectEvent, useRef } from "react";

import { environmentThreadShells, threadEnvironment } from "../state/threads";
import { useAtomCommand } from "../state/use-atom-command";
import { useUiStateStore } from "../uiStateStore";

const migratedThreadKeys = new Set<string>();

// Subscribe outside render; shell updates must not re-render the layout for this one-time migration.
export function useThreadVisitedMigration(): void {
  const registry = useContext(RegistryContext);
  const visitThreadMutation = useAtomCommand(threadEnvironment.visit, { reportFailure: false });
  const previousRef = useRef<ReadonlyArray<EnvironmentThreadShell>>([]);
  const migrate = useEffectEvent((threads: ReadonlyArray<EnvironmentThreadShell>) => {
    // Shells are immutable. A row unchanged in place has already been checked; the key
    // set still handles reorders, remote environments and shells recreated on reconnect.
    const prior = previousRef.current;
    previousRef.current = threads;
    for (let index = 0; index < threads.length; index++) {
      const thread = threads[index]!;
      if (thread === prior[index]) continue;
      // Missing means unsupported; retain the local value until the server upgrades.
      if (thread.lastVisitedAt === undefined) continue;
      const threadKey = scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id));
      if (migratedThreadKeys.has(threadKey)) continue;
      migratedThreadKeys.add(threadKey);
      const local = useUiStateStore.getState().threadLastVisitedAtById[threadKey];
      if (!local) continue;
      const localMs = Date.parse(local);
      if (!Number.isFinite(localMs)) continue;
      const serverMs = thread.lastVisitedAt === null ? null : Date.parse(thread.lastVisitedAt);
      if (serverMs !== null && Number.isFinite(serverMs) && serverMs >= localMs) continue;
      void visitThreadMutation({
        environmentId: thread.environmentId,
        input: { threadId: thread.id, visitedAt: local },
      });
    }
  });
  useEffect(
    () =>
      registry.subscribe(environmentThreadShells.threadShellsAtom, migrate, { immediate: true }),
    [registry],
  );
}
