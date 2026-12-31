import type { ServerProviderUsageWindow } from "@t3tools/contracts/providerUsageLimits";
import type { ServerProvider } from "@t3tools/contracts/server";
import { formatDuration } from "@t3tools/shared/usageLimitsCopy";
import { elapsedShare } from "@t3tools/shared/usageLimits";

import { useGT } from "gt-react";

import { useNowMinute } from "../hooks/useNowMinute";

function Meter(props: { window: ServerProviderUsageWindow; now: number }) {
  const gt = useGT();
  const { window, now } = props;
  const used = Math.round(window.usedPercent);
  const elapsed = elapsedShare(window, now);
  const left = window.resetsAt === undefined ? Number.NaN : Date.parse(window.resetsAt) - now;
  return (
    <span
      className="usage-meter"
      data-level={used >= 95 ? "full" : used >= 80 ? "high" : undefined}
    >
      {window.kind === "session" ? gt`Session` : gt`Weekly`}
      <span className="usage-bar" aria-hidden>
        <i style={{ width: `${used}%` }} />
        {elapsed === null ? null : <u style={{ left: `${elapsed * 100}%` }} />}
      </span>
      <b>{used}%</b>
      {left > 0 ? formatDuration(left) : null}
    </span>
  );
}

/** Session and weekly use of the selected provider; the mark shows how much of the window passed. */
export function UsageStrip(props: { provider: ServerProvider | null; onOpen: () => void }) {
  const now = Date.parse(`${useNowMinute()}Z`);
  const windows = (["session", "weekly"] as const).flatMap((kind) => {
    const window = props.provider?.usageLimits?.windows.find((entry) => entry.kind === kind);
    return window ? [window] : [];
  });
  if (windows.length === 0) return null;
  return (
    <button type="button" className="usage-strip" onClick={props.onOpen}>
      {windows.map((window) => (
        <Meter key={window.kind} window={window} now={now} />
      ))}
    </button>
  );
}
