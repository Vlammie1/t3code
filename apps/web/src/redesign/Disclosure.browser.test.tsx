import { useState } from "react";
import { describe, expect, it, vi } from "vite-plus/test";

import { render } from "../../test/render";
import { closeDisclosure, Disclosure, markDisclosureOpened } from "./Disclosure";

function Chat(props: { contentHeight: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div data-chat-column style={{ position: "relative", height: 400 }}>
      <div className="messages-timeline-scroll" style={{ height: 400, overflowY: "auto" }}>
        <div style={{ height: 600 }}>Earlier messages</div>
        <button
          type="button"
          style={{ display: "block", height: 30 }}
          onClick={() => {
            if (open) {
              closeDisclosure("group", () => setOpen(false));
              return;
            }
            markDisclosureOpened("group");
            setOpen(true);
          }}
        >
          Ran 2 commands
        </button>
        {open ? (
          <Disclosure name="group">
            <div data-testid="output" style={{ height: props.contentHeight }}>
              Output
            </div>
          </Disclosure>
        ) : null}
        <div style={{ height: 120 }} />
      </div>
      <div
        data-chat-composer-stack
        style={{ position: "absolute", insetInline: 0, bottom: 0, height: 100 }}
      />
    </div>
  );
}

describe("Disclosure", () => {
  it.each([
    { contentHeight: 120, shows: "its end" },
    { contentHeight: 900, shows: "its title" },
  ])("brings $contentHeight px of output above the composer, up to $shows", async (test) => {
    // router: false, the component reads nothing from the route.
    await using screen = await render(<Chat contentHeight={test.contentHeight} />, {
      router: false,
    });
    const find = (selector: string) => screen.container.querySelector<HTMLElement>(selector)!;
    const scroller = find(".messages-timeline-scroll");
    const toggle = find("button");
    scroller.scrollTop = scroller.scrollHeight;

    toggle.click();
    await vi.waitFor(() => {
      const content = find("[data-disclosure]");
      expect(content.style.height).toBe("");
      expect(content.offsetHeight).toBe(test.contentHeight);
      expect(toggle.getBoundingClientRect().top).toBeGreaterThan(
        scroller.getBoundingClientRect().top,
      );
      if (test.shows === "its end") {
        expect(content.getBoundingClientRect().bottom).toBeLessThanOrEqual(
          find("[data-chat-composer-stack]").getBoundingClientRect().top,
        );
      }
    });

    toggle.click();
    await vi.waitFor(() => expect(find("[data-disclosure]")).toBeNull());
  });
});
