import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { ServerProvider } from "@t3tools/contracts/server";
import { useEffect } from "react";

import { useStableCallback } from "../hooks/useStableCallback";
import { serverEnvironment } from "../state/server";
import { useAtomCommand } from "../state/use-atom-command";

const MINUTE_MS = 60_000;
const lastAskedAt = new Map<string, number>();

/** How old a reading may be: a working agent moves it by the minute, an idle account hardly. */
export function limitsAreStale(input: {
  checkedAt: string | undefined;
  askedAt: number | undefined;
  now: number;
  reason: "working" | "idle" | "turn-ended";
}): boolean {
  // Each reading starts the provider's CLI, so a failing one is not asked again right away.
  if (input.askedAt !== undefined && input.now - input.askedAt < MINUTE_MS) return false;
  const checkedMs = Date.parse(input.checkedAt ?? "");
  const age = Number.isNaN(checkedMs) ? Number.POSITIVE_INFINITY : input.now - checkedMs;
  const allowed = { working: 3, idle: 10, "turn-ended": 0.5 }[input.reason] * MINUTE_MS;
  return age > allowed;
}

/** Keeps the limits on screen current while the window is visible. */
export function useFreshLimits(input: {
  environmentId: EnvironmentId;
  provider: ServerProvider | null;
  working: boolean;
  minute: string;
}) {
  const { environmentId, provider, working, minute } = input;
  const refresh = useAtomCommand(serverEnvironment.refreshProviders, { reportFailure: false });
  const instanceId = provider?.instanceId;
  const check = useStableCallback((reason: "working" | "idle" | "turn-ended") => {
    if (!provider?.usageLimits || document.hidden) return;
    const key = `${environmentId}:${provider.instanceId}`;
    const now = Date.now();
    const { checkedAt } = provider.usageLimits;
    if (!limitsAreStale({ checkedAt, askedAt: lastAskedAt.get(key), now, reason })) return;
    lastAskedAt.set(key, now);
    void refresh({
      environmentId,
      input: { limitsOnly: true, fresh: true, instanceId: provider.instanceId },
    });
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- asks the server for a new reading on a minute tick and on return to the window.
  useEffect(() => {
    const look = () => check(working ? "working" : "idle");
    look();
    window.addEventListener("focus", look);
    return () => window.removeEventListener("focus", look);
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- The minute, environment and account are what make it look again.
  }, [check, environmentId, instanceId, minute, working]);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- a finished turn just spent some of the limit, so it is read again.
  useEffect(() => {
    if (!working) return;
    return () => check("turn-ended");
  }, [check, working]);
}
