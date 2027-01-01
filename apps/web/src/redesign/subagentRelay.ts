const HANDBACK_POINTER = /^This agent's report was delivered to you as a message from /;

/** What the parent agent reads when the user writes to one of its subagents. */
export function subagentRelayText(input: {
  title: string;
  nativeId: string | null;
  message: string;
}): string {
  const agent = input.nativeId === null ? "" : ` (agent id ${input.nativeId})`;
  const quoted = input.message.replaceAll("\n", "\n> ");
  // oxlint-disable-next-line t3code/no-untranslated-copy -- The agent reads this, not the user.
  return `Send this message, word for word, to your subagent "${input.title}"${agent}, also if it already finished. Then go on with what you were doing.\n\n> ${quoted}`;
}

/** Chats from before the report was read from its call hold only Claude Code's pointer to it. */
export function subagentReport(result: string | null | undefined): string | undefined {
  const report = result?.trim();
  return !report || HANDBACK_POINTER.test(report) ? undefined : report;
}
