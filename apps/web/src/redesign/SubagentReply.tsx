import { useAtomValue } from "@effect/atom-react";
import { selectLatestSubagentsByChildThread } from "@t3tools/client-runtime/state/thread-relationships";
import type { ThreadId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import type { RuntimeMode } from "@t3tools/contracts/providerPolicy";
import { isAtomCommandInterrupted } from "@t3tools/client-runtime/state/runtime";
import { useGT } from "gt-react";
import { useState } from "react";

import { useOrchestrationCommand } from "../state/use-orchestration-command";
import { newMessageId } from "../lib/utils";
import { useThreadShell } from "../state/entities";
import { environmentThreadDetails, threadEnvironment } from "../state/threads";
import { toastManager } from "../components/ui/toast";
import { subagentRelayText } from "./subagentRelay";

/**
 * A provider's own subagent only listens to the agent that started it, so a message for it goes
 * through the parent chat, which passes it on.
 */
export function SubagentReply(props: {
  parentRef: ScopedThreadRef;
  runtimeMode: RuntimeMode;
  childThreadId: ThreadId;
  title: string;
}) {
  const gt = useGT();
  const parentRuntimeMode = useThreadShell(props.parentRef)?.runtimeMode;
  const nativeId = useAtomValue(
    environmentThreadDetails.threadOutlineAtom(props.parentRef),
    (thread) =>
      selectLatestSubagentsByChildThread(thread?.projection.subagents ?? []).get(
        props.childThreadId,
      )?.nativeTaskRef?.nativeId ?? null,
  );
  const startTurn = useOrchestrationCommand(threadEnvironment.startTurn, { reportFailure: false });
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const message = text.trim();
  const send = async () => {
    if (message === "" || sending) return;
    setSending(true);
    const result = await startTurn({
      environmentId: props.parentRef.environmentId,
      input: {
        threadId: props.parentRef.threadId,
        message: {
          messageId: newMessageId(),
          role: "user",
          text: subagentRelayText({ title: props.title, nativeId, message }),
          attachments: [],
        },
        runtimeMode: parentRuntimeMode ?? props.runtimeMode,
        interactionMode: "default",
      },
    });
    setSending(false);
    if (result._tag === "Success") {
      setText("");
      toastManager.add({
        type: "success",
        title: gt`Sent to ${{ title: props.title }}`,
        description: gt`The main chat passes it on.`,
      });
    } else if (!isAtomCommandInterrupted(result)) {
      toastManager.add({ type: "error", title: gt`Could not send to this subagent` });
    }
  };
  return (
    <form
      className="subagent-reply"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <textarea
        rows={1}
        value={text}
        aria-label={gt`Message this subagent`}
        placeholder={gt`Message this subagent`}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
          event.preventDefault();
          void send();
        }}
      />
      <button
        type="submit"
        data-chat-composer-submit="true"
        aria-label={gt`Send to subagent`}
        disabled={message === "" || sending}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <path
            d="M7 11.5V2.5M7 2.5L3 6.5M7 2.5L11 6.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </form>
  );
}
