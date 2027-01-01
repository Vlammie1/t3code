import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/shell";
import { hasUnseenCompletion } from "@t3tools/client-runtime/state/thread-status";
import { useGT } from "gt-react";
import * as Schema from "effect/Schema";
import {
  ChevronRightIcon,
  CircleCheckIcon,
  CircleDashedIcon,
  MessageCircleQuestionIcon,
} from "lucide-react";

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

/** What runs, what waits for the user, and what is done and seen. */
export function statusGroupOf(thread: EnvironmentThreadShell): StatusGroup {
  if (
    thread.hasPendingApprovals ||
    thread.hasPendingUserInput ||
    thread.pendingSubagentRequest != null ||
    (thread.pendingGuestMessageCount ?? 0) > 0
  ) {
    return "attention";
  }
  if (thread.runtime !== null && RUNNING.has(thread.runtime.status)) return "active";
  return thread.runtime?.status === "failed" || hasUnseenCompletion(thread)
    ? "attention"
    : "finished";
}

/** Stable: chats keep their own order inside a group. */
export function sortByStatusGroup(
  threads: readonly EnvironmentThreadShell[],
): readonly EnvironmentThreadShell[] {
  return ORDER.flatMap((group) => threads.filter((thread) => statusGroupOf(thread) === group));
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
