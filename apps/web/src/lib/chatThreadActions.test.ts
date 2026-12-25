import {
  EnvironmentId,
  ProjectId,
  ProviderInstanceId,
  type ModelSelection,
} from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";
import {
  resolveNewThreadModelSelectionOverride,
  resolveLastUsedProjectKey,
} from "./chatThreadActions";

const PROJECT_DEFAULT_SELECTION: ModelSelection = {
  instanceId: ProviderInstanceId.make("codex"),
  model: "project-default",
};
const ENVIRONMENT_ID = EnvironmentId.make("environment-1");
const PROJECT_ID = ProjectId.make("project-1");
const FALLBACK_PROJECT_ID = ProjectId.make("project-2");
const CARRIED_SELECTION: ModelSelection = {
  instanceId: ProviderInstanceId.make("codex"),
  model: "carried-model",
};

describe("chatThreadActions", () => {
  it("does not carry a non-explicit model from the destination draft back into itself", () => {
    expect(
      resolveNewThreadModelSelectionOverride({
        projectDefaultSelection: null,
        carrySelection: CARRIED_SELECTION,
        carrySourceDraftId: "draft-a",
        destinationDraftId: "draft-a",
      }),
    ).toBeNull();
  });

  it("keeps the project default above any carried selection", () => {
    expect(
      resolveNewThreadModelSelectionOverride({
        projectDefaultSelection: PROJECT_DEFAULT_SELECTION,
        carrySelection: CARRIED_SELECTION,
        carrySourceDraftId: "draft-a",
        destinationDraftId: "draft-b",
      }),
    ).toEqual(PROJECT_DEFAULT_SELECTION);
  });
});

describe("resolveLastUsedProjectKey", () => {
  const thread = (
    projectId: ProjectId,
    overrides: Partial<Parameters<typeof resolveLastUsedProjectKey>[0][number]> = {},
  ) => ({
    environmentId: ENVIRONMENT_ID,
    projectId,
    latestUserAuthoredMessageAt: null,
    latestUserMessageAt: null,
    createdAt: "2026-10-01T00:00:00.000Z",
    deletedAt: null,
    ...overrides,
  });

  it("picks the project the user last wrote in", () => {
    expect(
      resolveLastUsedProjectKey([
        thread(PROJECT_ID, { latestUserAuthoredMessageAt: "2026-10-02T00:00:00.000Z" }),
        thread(FALLBACK_PROJECT_ID, { latestUserAuthoredMessageAt: "2026-10-03T00:00:00.000Z" }),
      ]),
    ).toBe(`${ENVIRONMENT_ID}:${FALLBACK_PROJECT_ID}`);
  });

  it("ignores agent wakes in favor of the user's own messages", () => {
    expect(
      resolveLastUsedProjectKey([
        thread(PROJECT_ID, {
          latestUserAuthoredMessageAt: "2026-10-02T00:00:00.000Z",
          latestUserMessageAt: "2026-10-02T00:00:00.000Z",
        }),
        thread(FALLBACK_PROJECT_ID, {
          latestUserAuthoredMessageAt: "2026-10-01T12:00:00.000Z",
          latestUserMessageAt: "2026-10-05T00:00:00.000Z",
        }),
      ]),
    ).toBe(`${ENVIRONMENT_ID}:${PROJECT_ID}`);
  });

  it("skips deleted threads and returns null without threads", () => {
    expect(
      resolveLastUsedProjectKey([
        thread(PROJECT_ID, { latestUserAuthoredMessageAt: "2026-10-02T00:00:00.000Z" }),
        thread(FALLBACK_PROJECT_ID, {
          latestUserAuthoredMessageAt: "2026-10-03T00:00:00.000Z",
          deletedAt: "2026-10-04T00:00:00.000Z",
        }),
      ]),
    ).toBe(`${ENVIRONMENT_ID}:${PROJECT_ID}`);
    expect(resolveLastUsedProjectKey([])).toBeNull();
  });
});
