import { scopeThreadRef, scopedThreadKey } from "@t3tools/client-runtime/environment";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/shell";
import { hasUnseenRunFailure } from "@t3tools/client-runtime/state/thread-settled";
import { resolveThreadActivityTimestamp } from "@t3tools/client-runtime/state/thread-sort";
import { hasUnseenCompletion } from "@t3tools/client-runtime/state/thread-status";
import { useGT } from "gt-react";
import * as Schema from "effect/Schema";
import {
  ChevronRightIcon,
  CircleCheckIcon,
  CircleDashedIcon,
  MessageCircleQuestionIcon,
} from "lucide-react";

import { resolveThreadLastVisitedAt } from "../components/Sidebar.logic";
import { useLocalStorage } from "../hooks/useLocalStorage";

export type StatusGroup = "active" | "attention" | "finished";

const ORDER: readonly StatusGroup[] = ["active", "attention", "finished"];
const CollapsedGroups = Schema.Array(Schema.Literals(["active", "attention", "finished"]));
const NONE_COLLAPSED: typeof CollapsedGroups.Type = [];

export function useCollapsedStatusGroups() {
  const [collapsed, setCollapsed] = useLocalStorage(
    "t3code:redesign:collapsed-groups",
    NONE_COLLAPSED,
    CollapsedGroups,
  );
  const toggle = (group: StatusGroup) =>
    setCollapsed((current) =>
      current.includes(group) ? current.filter((entry) => entry !== group) : [...current, group],
    );
  return [collapsed, toggle] as const;
}

const RUNNING = new Set(["preparing", "queued", "starting", "running", "waiting", "idle"]);

function hasUnseenFailure(
  thread: EnvironmentThreadShell,
  lastVisitedAt: string | null | undefined,
): boolean {
  if (thread.runtime?.status !== "failed") return false;
  if (thread.latestRun?.status === "failed") {
    return hasUnseenRunFailure({ latestRun: thread.latestRun, lastVisitedAt });
  }
  // Runtime failures without a failed run (e.g. compaction or usage limit) settle once visited.
  if (!lastVisitedAt) return true;
  const failedAtMs = Date.parse(thread.latestRun?.completedAt ?? thread.runtime.updatedAt);
  const visitedAtMs = Date.parse(lastVisitedAt);
  if (Number.isNaN(failedAtMs) || Number.isNaN(visitedAtMs)) return false;
  return failedAtMs > visitedAtMs;
}

/** What runs, what waits for the user, and what is done and seen. */
export function statusGroupOf(
  thread: EnvironmentThreadShell,
  localLastVisitedAt?: string,
): StatusGroup {
  if (
    thread.hasPendingApprovals ||
    thread.hasPendingUserInput ||
    thread.pendingSubagentRequest != null ||
    (thread.pendingGuestMessageCount ?? 0) > 0
  ) {
    return "attention";
  }
  if (thread.runtime !== null && RUNNING.has(thread.runtime.status)) return "active";
  const lastVisitedAt = resolveThreadLastVisitedAt(thread.lastVisitedAt, localLastVisitedAt);
  return hasUnseenFailure(thread, lastVisitedAt) ||
    hasUnseenCompletion({ ...thread, lastVisitedAt })
    ? "attention"
    : "finished";
}

const activityMs = (thread: EnvironmentThreadShell) =>
  Date.parse(resolveThreadActivityTimestamp(thread) ?? thread.createdAt);

/** Newest activity first inside a group: the same moment as the time on the row. */
export function sortByStatusGroup(
  threads: readonly EnvironmentThreadShell[],
  localLastVisitedAtById?: Readonly<Record<string, string>>,
): readonly EnvironmentThreadShell[] {
  const localOf = (thread: EnvironmentThreadShell) =>
    localLastVisitedAtById?.[scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id))];
  return ORDER.flatMap((group) =>
    threads
      .filter((thread) => statusGroupOf(thread, localOf(thread)) === group)
      .toSorted((left, right) => activityMs(right) - activityMs(left)),
  );
}

export function StatusGroupHeader(props: {
  group: StatusGroup;
  count: number;
  collapsed: boolean;
  onToggle: () => void;
}) {
  const gt = useGT();
  const [Icon, label] = {
    active: [CircleDashedIcon, gt`Active`] as const,
    attention: [MessageCircleQuestionIcon, gt`Needs you`] as const,
    finished: [CircleCheckIcon, gt`Finished`] as const,
  }[props.group];
  return (
    <li className="status-group" data-group={props.group}>
      <button type="button" aria-expanded={!props.collapsed} onClick={props.onToggle}>
        <Icon aria-hidden />
        {label}
        <ChevronRightIcon aria-hidden />
        <i aria-hidden />
        <span>{props.count}</span>
      </button>
    </li>
  );
}
