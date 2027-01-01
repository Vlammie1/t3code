import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/shell";
import { EnvironmentId, ProjectId, ThreadId } from "@t3tools/contracts/baseSchemas";
import { describe, expect, it } from "vite-plus/test";

import { sortByStatusGroup, statusGroupOf } from "./statusGroups";

function makeThread(
  overrides: Omit<Partial<EnvironmentThreadShell>, "id"> & { id?: string } = {},
): EnvironmentThreadShell {
  const { id, ...rest } = overrides;
  return {
    environmentId: EnvironmentId.make("env-1"),
    id: ThreadId.make(id ?? "thread-1"),
    projectId: ProjectId.make("proj-1"),
    title: "Test thread",
    providerInstanceId: "claude" as EnvironmentThreadShell["providerInstanceId"],
    modelSelection: { provider: "claudeAgent", model: "claude-opus-4-6" } as never,
    runtimeMode: "approval-required",
    interactionMode: "default",
    branch: null,
    worktreePath: null,
    lineage: null as never,
    forkedFrom: null,
    linkOrigin: null,
    delegatedFrom: null,
    handoff: null,
    workflowRun: null,
    latestRun: null,
    runtime: null,
    latestUserMessageAt: null,
    hasPendingApprovals: false,
    hasPendingUserInput: false,
    pendingSubagentRequest: null,
    pendingGuestMessageCount: 0,
    hasActionableProposedPlan: false,
    pendingBackgroundTasks: [],
    providerInstanceHistory: [],
    goal: null,
    itemCount: 1,
    visibleItemCount: 1,
    createdAt: "2026-04-10T09:00:00.000Z",
    updatedAt: "2026-04-10T09:00:00.000Z",
    archivedAt: null,
    settledOverride: null,
    settledAt: null,
    unsettledAt: null,
    snoozedUntil: null,
    lastVisitedAt: null,
    ...rest,
  } as EnvironmentThreadShell;
}

function withoutServerVisit(thread: EnvironmentThreadShell): EnvironmentThreadShell {
  const { lastVisitedAt: _ignored, ...rest } = thread;
  return rest as EnvironmentThreadShell;
}

describe("statusGroupOf", () => {
  it("moves a failed run from Needs you to Finished once visited", () => {
    const failedThread = makeThread({
      runtime: {
        status: "failed",
        activeRunId: null,
        providerInstanceId: "claude" as never,
        providerName: "Claude",
        lastError: "Usage limit reached",
        lastErrorClass: "usage_limit",
        updatedAt: "2026-04-10T09:05:00.000Z",
      },
      latestRun: {
        runId: "run-1" as never,
        status: "failed",
        requestedAt: "2026-04-10T09:00:00.000Z",
        startedAt: "2026-04-10T09:00:01.000Z",
        completedAt: "2026-04-10T09:05:00.000Z",
      } as never,
      lastVisitedAt: "2026-04-10T09:01:00.000Z",
    });

    expect(statusGroupOf(failedThread)).toBe("attention");
    expect(statusGroupOf({ ...failedThread, lastVisitedAt: "2026-04-10T09:06:00.000Z" })).toBe(
      "finished",
    );
    expect(statusGroupOf(withoutServerVisit(failedThread), "2026-04-10T09:06:00.000Z")).toBe(
      "finished",
    );
  });

  it("moves a runtime failure without a failed latestRun (e.g. compaction/limit) to Finished once visited", () => {
    const limitedThread = makeThread({
      runtime: {
        status: "failed",
        activeRunId: null,
        providerInstanceId: "claude" as never,
        providerName: "Claude",
        lastError: "Compaction failed",
        updatedAt: "2026-04-10T09:10:00.000Z",
      },
      latestRun: {
        runId: "run-1" as never,
        status: "completed",
        requestedAt: "2026-04-10T09:00:00.000Z",
        startedAt: "2026-04-10T09:00:01.000Z",
        completedAt: "2026-04-10T09:10:00.000Z",
      } as never,
      lastVisitedAt: "2026-04-10T09:01:00.000Z",
    });

    expect(statusGroupOf(limitedThread)).toBe("attention");
    expect(statusGroupOf({ ...limitedThread, lastVisitedAt: "2026-04-10T09:11:00.000Z" })).toBe(
      "finished",
    );
  });

  it("moves an unseen completion to Finished once visited (server or legacy local watermark)", () => {
    const completedThread = makeThread({
      latestRun: {
        runId: "run-1" as never,
        status: "completed",
        requestedAt: "2026-04-10T09:00:00.000Z",
        startedAt: "2026-04-10T09:00:01.000Z",
        completedAt: "2026-04-10T09:10:00.000Z",
      } as never,
      lastVisitedAt: "2026-04-10T09:01:00.000Z",
    });

    expect(statusGroupOf(completedThread)).toBe("attention");
    expect(statusGroupOf({ ...completedThread, lastVisitedAt: "2026-04-10T09:10:05.000Z" })).toBe(
      "finished",
    );
    expect(statusGroupOf(withoutServerVisit(completedThread), "2026-04-10T09:10:05.000Z")).toBe(
      "finished",
    );
  });

  it("keeps threads with pending approvals or user input in Needs you even after visiting", () => {
    const approvalThread = makeThread({
      hasPendingApprovals: true,
      lastVisitedAt: "2026-04-10T10:00:00.000Z",
    });
    expect(statusGroupOf(approvalThread)).toBe("attention");
  });

  it("sorts threads respecting localLastVisitedAtById on legacy servers and server lastVisitedAt", () => {
    const seen = withoutServerVisit(
      makeThread({
        id: "t-seen",
        runtime: {
          status: "failed",
          activeRunId: null,
          providerInstanceId: "claude" as never,
          providerName: "Claude",
          lastError: "Failed",
          updatedAt: "2026-04-10T09:05:00.000Z",
        },
        latestRun: {
          runId: "run-1" as never,
          status: "failed",
          requestedAt: "2026-04-10T09:00:00.000Z",
          startedAt: "2026-04-10T09:00:01.000Z",
          completedAt: "2026-04-10T09:05:00.000Z",
        } as never,
      }),
    );
    const unseen = makeThread({
      id: "t-unseen",
      hasPendingUserInput: true,
    });
    const ordered = sortByStatusGroup([seen, unseen], {
      "env-1:t-seen": "2026-04-10T09:06:00.000Z",
    });
    expect(ordered.map((t) => t.id)).toEqual(["t-unseen", "t-seen"]);
  });

  it("puts an older chat that was just used above a newer one", () => {
    const newer = makeThread({
      id: "t-newer",
      createdAt: "2026-04-10T12:00:00.000Z",
      latestUserMessageAt: "2026-04-10T12:00:00.000Z",
    });
    const resumed = makeThread({
      id: "t-resumed",
      createdAt: "2026-04-01T09:00:00.000Z",
      latestUserMessageAt: "2026-04-10T13:00:00.000Z",
    });
    expect(sortByStatusGroup([newer, resumed]).map((t) => t.id)).toEqual(["t-resumed", "t-newer"]);
  });
});
