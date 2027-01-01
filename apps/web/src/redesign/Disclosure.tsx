import { type ReactNode, useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";

import { observeResize } from "../lib/observeResize";

const DURATION_MS = 240;
/** Rows remount while scrolling, so only a row that was just clicked may unfold. */
const OPENED_FOR_MS = 600;
/** Output that is still being fetched makes an opened row taller after it unfolded. */
const LATE_CONTENT_MS = 1_500;
const TITLE_BAR_PX = 56;
const ROW_PX = 36;
const GAP_PX = 12;

let opened: { readonly name: string; readonly at: number } | null = null;
const mounted = new Map<string, HTMLElement>();
const closing = new WeakSet<Element>();

const animates = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Call before the state change that mounts the `Disclosure` with this name. */
export function markDisclosureOpened(name: string) {
  opened = { name, at: performance.now() };
}

/** Folds the named content up, then commits the state change that unmounts it. */
export function closeDisclosure(name: string, commit: () => void) {
  const element = mounted.get(name);
  if (!element || !animates()) {
    commit();
    return;
  }
  if (closing.has(element)) return;
  closing.add(element);
  fold(element, false, () => {
    closing.delete(element);
    // Synchronous, so the content never shows at full height for a frame.
    flushSync(commit);
    element.removeAttribute("style");
  });
}

function fold(element: HTMLElement, opening: boolean, done: () => void): () => void {
  const content = element.firstElementChild as HTMLElement;
  const scroller = element.closest<HTMLElement>(".messages-timeline-scroll");
  const composer = element
    .closest("[data-chat-column]")
    ?.querySelector("[data-chat-composer-stack]");
  let follows = opening;
  const letGo = () => {
    follows = false;
  };
  scroller?.addEventListener("wheel", letGo, { passive: true, once: true });
  scroller?.addEventListener("pointerdown", letGo, { once: true });
  const start = performance.now();
  let frame = 0;
  let lateTimer = 0;
  let stopWatching: (() => void) | undefined;
  const finish = () => {
    cancelAnimationFrame(frame);
    window.clearTimeout(lateTimer);
    stopWatching?.();
    scroller?.removeEventListener("wheel", letGo);
    scroller?.removeEventListener("pointerdown", letGo);
  };
  const step = () => {
    const progress = Math.min(1, (performance.now() - start) / DURATION_MS);
    const eased = 1 - (1 - progress) ** 3;
    const shown = opening ? eased : 1 - eased;
    element.style.overflow = "clip";
    // Read every frame: a virtualized list inside keeps measuring while it unfolds.
    element.style.height = `${content.offsetHeight * shown}px`;
    element.style.opacity = String(shown);
    if (follows && scroller) keepInView(element, scroller, composer);
    if (progress < 1) {
      frame = requestAnimationFrame(step);
      return;
    }
    done();
    if (!opening) {
      finish();
      return;
    }
    stopWatching = observeResize(content, () => {
      if (follows && scroller) keepInView(element, scroller, composer, "smooth");
    });
    lateTimer = window.setTimeout(finish, LATE_CONTENT_MS);
  };
  step();
  return finish;
}

/** Scrolls just far enough to show what unfolds above the composer, never past its own title. */
function keepInView(
  element: HTMLElement,
  scroller: HTMLElement,
  composer: Element | null | undefined,
  behavior: ScrollBehavior = "instant",
) {
  const box = element.getBoundingClientRect();
  const view = scroller.getBoundingClientRect();
  const bottom = composer?.getBoundingClientRect().top ?? view.bottom;
  const hidden = box.bottom + GAP_PX - bottom;
  const room = box.top - ROW_PX - (view.top + TITLE_BAR_PX);
  const distance = Math.min(hidden, room);
  if (distance > 0) scroller.scrollBy({ top: distance, behavior });
}

/** Content that unfolds when its toggle was just clicked and is simply there otherwise. */
export function Disclosure({ name, children }: { name: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- lets a toggle elsewhere in the row find its content.
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    mounted.set(name, element);
    return () => {
      if (mounted.get(name) === element) mounted.delete(name);
    };
  }, [name]);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- unfolds the content once, before its first paint.
  useLayoutEffect(() => {
    const element = ref.current;
    const fresh = opened?.name === name && performance.now() - opened.at < OPENED_FOR_MS;
    if (!element || !fresh || !animates()) return;
    const cancel = fold(element, true, () => {
      opened = null;
      element.removeAttribute("style");
    });
    return () => {
      cancel();
      element.removeAttribute("style");
    };
  }, [name]);
  return (
    <div ref={ref} data-disclosure={name}>
      <div>{children}</div>
    </div>
  );
}
