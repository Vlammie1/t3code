import { useAtomValue } from "@effect/atom-react";
import { formatSubagentDisplayTitle } from "@t3tools/client-runtime/state/subagent-display";
import { selectLatestSubagentsByChildThread } from "@t3tools/client-runtime/state/thread-relationships";
import type { ThreadId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import {
  isOrchestrationV2WorkActive,
  type OrchestrationV2Subagent,
} from "@t3tools/contracts/orchestrationV2";
import * as DateTime from "effect/DateTime";
import { useGT } from "gt-react";
import { BotIcon, CheckIcon, XIcon } from "lucide-react";

import { AgentElapsed } from "../components/chat/AgentElapsed";
import { Spinner } from "../components/ui/spinner";
import { environmentThreadDetails } from "../state/threads";

const SHOWN = 8;
const NONE: ReadonlyArray<OrchestrationV2Subagent> = [];

const startedMs = (agent: OrchestrationV2Subagent) =>
  DateTime.toEpochMillis(agent.startedAt ?? agent.updatedAt);
const isoOrNull = (value: DateTime.Utc | null) => (value ? DateTime.formatIso(value) : null);

/** This chat's subagents, newest first; a click opens one beside the chat. */
export function SidePanelSubagents(props: {
  threadRef: ScopedThreadRef;
  onOpen: (threadId: ThreadId) => void;
  onShowAll: () => void;
}) {
  const gt = useGT();
  const subagents = useAtomValue(
    environmentThreadDetails.threadOutlineAtom(props.threadRef),
    (thread) => thread?.projection.subagents ?? NONE,
  );
  const agents = [...selectLatestSubagentsByChildThread(subagents)].toSorted(
    ([, left], [, right]) => startedMs(right) - startedMs(left),
  );
  if (agents.length === 0) return null;
  return (
    <section className="side-section">
      <h3>
        {gt`Subagents`}
        <span>{agents.length}</span>
      </h3>
      {agents.slice(0, SHOWN).map(([threadId, agent]) => (
        <button key={threadId} type="button" onClick={() => props.onOpen(threadId)}>
          <BotIcon />
          <span>{formatSubagentDisplayTitle(agent.title ?? gt`Subagent`)}</span>
          <small>
            <AgentElapsed
              environmentId={props.threadRef.environmentId}
              agent={{
                status: agent.status,
                startedAt: isoOrNull(agent.startedAt),
                completedAt: isoOrNull(agent.completedAt),
              }}
              compact
            />
          </small>
          {isOrchestrationV2WorkActive(agent.status) ? (
            <Spinner size="sm" tone="muted" aria-label={gt`Running`} />
          ) : agent.status === "completed" ? (
            <CheckIcon data-state="done" />
          ) : agent.status === "failed" ? (
            <XIcon data-state="failed" />
          ) : null}
        </button>
      ))}
      {agents.length > SHOWN ? (
        <button type="button" onClick={props.onShowAll}>
          <span>{gt`Show all ${{ count: agents.length }} subagents`}</span>
        </button>
      ) : null}
    </section>
  );
}
