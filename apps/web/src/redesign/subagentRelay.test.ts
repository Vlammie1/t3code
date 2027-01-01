import { describe, expect, it } from "vite-plus/test";

import { subagentRelayText, subagentReport } from "./subagentRelay";

describe("subagent messages", () => {
  it("quotes every line, so the parent passes the whole message on", () => {
    const text = subagentRelayText({ title: "Toetsen", nativeId: "a3e2", message: "Eén\n\nTwee" });
    expect(text).toContain('"Toetsen" (agent id a3e2)');
    expect(text.endsWith("> Eén\n> \n> Twee")).toBe(true);
  });

  it("hides the pointer Claude Code leaves in place of a report", () => {
    expect(
      subagentReport(
        'This agent\'s report was delivered to you as a message from "a3e2" (its SubagentHandback call). Read it there; it is not repeated here.\n',
      ),
    ).toBeUndefined();
    expect(subagentReport(" Alles klopt. ")).toBe("Alles klopt.");
  });
});
