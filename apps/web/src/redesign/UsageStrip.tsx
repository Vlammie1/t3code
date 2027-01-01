import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { ServerProviderUsageWindow } from "@t3tools/contracts/providerUsageLimits";
import type { ServerProvider } from "@t3tools/contracts/server";
import { formatDuration } from "@t3tools/shared/usageLimitsCopy";
import { elapsedShare } from "@t3tools/shared/usageLimits";

import { useGT } from "gt-react";

import { useNowMinute } from "../hooks/useNowMinute";
import { useFreshLimits } from "./limitsFreshness";
import type { PromptCacheWindow } from "./promptCache";

const CACHE_LOW_SHARE = 0.1;

function Meter(props: { window: ServerProviderUsageWindow; now: number }) {
  const gt = useGT();
  const { window, now } = props;
  const used = Math.round(window.usedPercent);
  const elapsed = elapsedShare(window, now);
  const left = window.resetsAt === undefined ? Number.NaN : Date.parse(window.resetsAt) - now;
  return (
    <span
      className="usage-meter"
      data-kind={window.kind}
      data-level={used >= 95 ? "full" : used >= 80 ? "high" : undefined}
    >
      {window.kind === "session" ? gt`Session` : gt`Weekly`}
      <span className="usage-bar" aria-hidden>
        <i style={{ width: `${used}%` }} />
        {elapsed === null ? null : <u style={{ left: `${elapsed * 100}%` }} />}
      </span>
      <b>{used}%</b>
      {left > 0 ? <em>{formatDuration(left)}</em> : null}
    </span>
  );
}

/** Runs empty until the provider drops this chat's cache; the next message then costs more. */
function CacheMeter(props: { cache: PromptCacheWindow; now: number }) {
  const gt = useGT();
  const left = Math.max(0, props.cache.expiresAt - props.now);
  const share = Math.min(1, left / props.cache.ttlMs);
  return (
    <span
      className="usage-meter"
      data-kind="cache"
      data-level={share < CACHE_LOW_SHARE ? "low" : undefined}
    >
      {gt`Cache`}
      <span className="usage-bar" aria-hidden>
        <i style={{ width: `${share * 100}%` }} />
      </span>
      <b>{left > 0 ? formatDuration(left) : gt`Expired`}</b>
    </span>
  );
}

/** Use of the selected provider's session and week, and how long this chat's cache still lives. */
export function UsageStrip(props: {
  environmentId: EnvironmentId;
  provider: ServerProvider | null;
  working: boolean;
  cache: PromptCacheWindow | null;
  placement: "above" | "below";
  onOpen: () => void;
}) {
  const minute = useNowMinute();
  const now = Date.parse(`${minute}Z`);
  useFreshLimits({
    environmentId: props.environmentId,
    provider: props.provider,
    working: props.working,
    minute,
  });
  const windows = (["session", "weekly"] as const).flatMap((kind) => {
    const window = props.provider?.usageLimits?.windows.find((entry) => entry.kind === kind);
    return window ? [window] : [];
  });
  if (windows.length === 0 && props.cache === null) return null;
  return (
    <button
      type="button"
      className="usage-strip"
      data-placement={props.placement}
      onClick={props.onOpen}
    >
      {windows.map((window) => (
        <Meter key={window.kind} window={window} now={now} />
      ))}
      {props.cache ? <CacheMeter cache={props.cache} now={now} /> : null}
    </button>
  );
}
