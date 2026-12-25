import { EnvironmentId, ThreadId } from "@t3tools/contracts";
import { AsyncResult } from "effect/reactivity";
import { StrictMode } from "react";
import { describe, expect, it, vi } from "vite-plus/test";
import { act, render } from "../../../test/render";

const { saveChange, setFileData, startTurn } = vi.hoisted(() => ({
  saveChange: vi.fn(),
  setFileData: vi.fn(),
  startTurn: vi.fn(),
}));
vi.mock(import("./useFileSaveCoordinator"), () => ({
  useFileSaveCoordinator: () => ({ change: saveChange }),
}));
vi.mock(import("./projectFilesQueryState"), async (original) => ({
  ...(await original()),
  getOptimisticProjectFileQueryData: () => null,
  setProjectFileQueryData: setFileData,
}));
vi.mock(import("~/state/entities"), async (original) => ({
  ...(await original()),
  useThreadShell: (() => ({
    providerInstanceId: "claude",
    runtimeMode: "full-access",
    interactionMode: "default",
  })) as never,
}));
vi.mock(import("~/state/use-orchestration-command"), async (original) => ({
  ...(await original()),
  useOrchestrationCommand: (() => startTurn) as never,
}));

import { MarkdownDocumentSurface } from "./MarkdownDocumentSurface";

const environmentId = EnvironmentId.make("markdown-document");
const threadRef = { environmentId, threadId: ThreadId.make("thread-1") };
const contents = "# Plan\n\nDe groeimotor is de docent, niet de schoolleider.\n";

async function mount(text = contents) {
  saveChange.mockReset();
  setFileData.mockReset();
  startTurn.mockReset().mockResolvedValue(AsyncResult.success(undefined));
  const container = document.createElement("div");
  container.style.cssText = "width: 1200px; height: 800px; display: flex;";
  return render(
    <StrictMode>
      <MarkdownDocumentSurface
        environmentId={environmentId}
        cwd="/workspace"
        relativePath="plan.md"
        contents={text}
        threadRef={threadRef}
        draft={false}
        readOnly={false}
        onPendingChange={() => {}}
      />
    </StrictMode>,
    { container },
  );
}

/** Selects `text` in the editor and returns the toolbar that opens over it. */
async function selectText(host: HTMLElement, text: string) {
  const editor = await vi.waitFor(() => {
    const element = host.querySelector<HTMLElement>(".ProseMirror");
    expect(element).not.toBeNull();
    return element!;
  });
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const index = node.textContent!.indexOf(text);
    if (index === -1) continue;
    const target = node;
    await act(() => {
      editor.focus();
      const range = document.createRange();
      range.setStart(target, index);
      range.setEnd(target, index + text.length);
      const selection = window.getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      document.dispatchEvent(new Event("selectionchange"));
    });
    return vi.waitFor(() => {
      const toolbar = host.querySelector<HTMLElement>("[data-markdown-toolbar]");
      expect(toolbar).not.toBeNull();
      return toolbar!;
    });
  }
  throw new Error(`No text ${text}`);
}

describe("MarkdownDocumentSurface", () => {
  it("comments on selected text and sends the comment to the agent", async () => {
    await using screen = await mount();
    const host = screen.container;
    const toolbar = await selectText(host, "de docent");
    await act(async () =>
      toolbar.querySelector<HTMLButtonElement>('[aria-label="Comment"]')!.click(),
    );

    const field = host.querySelector<HTMLTextAreaElement>("textarea")!;
    expect(field).not.toBeNull();
    await act(async () => {
      const setValue = Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        "value",
      )!.set!;
      setValue.call(field, "Klopt dit?");
      field.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () =>
      host.querySelector<HTMLButtonElement>('[aria-label="Send comment"]')!.click(),
    );

    const written = saveChange.mock.calls.at(-1)?.[0] as string | undefined;
    expect(written).toContain("<!-- t3code:comments");
    expect(written).toContain('"quote": "de docent"');
    expect(written).toContain('"body": "Klopt dit?"');
    expect(startTurn).toHaveBeenCalledTimes(1);
  });

  it("formats selected text from the toolbar and saves it as markdown", async () => {
    await using screen = await mount();
    const host = screen.container;
    const toolbar = await selectText(host, "schoolleider");

    await act(async () => toolbar.querySelector<HTMLButtonElement>('[aria-label="Bold"]')!.click());
    await vi.waitFor(() =>
      expect(saveChange.mock.calls.at(-1)?.[0]).toBe(
        "# Plan\n\nDe groeimotor is de docent, niet de **schoolleider**.\n",
      ),
    );
  });

  it("writes nothing when a document is only opened", async () => {
    await using screen = await mount("# Plan\n\nSee _this_ and * this list\n");
    await vi.waitFor(() =>
      expect(screen.container.querySelector(".ProseMirror")?.textContent).toContain("this list"),
    );
    await screen.unmount();

    expect(saveChange).not.toHaveBeenCalled();
  });

  it("opens a document it cannot write back intact for comments only", async () => {
    await using screen = await mount(
      '<a id="anchor"></a>\n\n# Plan\n\nDe groeimotor is de docent.\n',
    );
    const toolbar = await selectText(screen.container, "de docent");
    expect(toolbar.querySelector('[aria-label="Comment"]')).not.toBeNull();
    expect(toolbar.querySelector('[aria-label="Bold"]')).toBeNull();
  });
});
