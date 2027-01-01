import { useEffect } from "react";

const TIMING = { duration: 240, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };

/** When a sidebar section folds, its rows fade in and everything below glides to its new place. */
export function useSidebarGlide() {
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- one listener covers every section header in the sidebar.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const toggle = event.target.closest("[data-app-sidebar] li [aria-expanded]");
      const list = toggle?.closest("ul");
      if (!list || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const before = new Map(
        Array.from(list.children, (row) => [row, row.getBoundingClientRect().top]),
      );
      // React commits a click before the next frame, so nothing is painted in between.
      requestAnimationFrame(() => {
        for (const row of list.children) {
          const from = before.get(row);
          const shift = from === undefined ? 0 : from - row.getBoundingClientRect().top;
          if (from === undefined) {
            row.animate([{ opacity: 0, transform: "translateY(-10px)" }, {}], TIMING);
          } else if (Math.abs(shift) > 1) {
            row.animate([{ transform: `translateY(${shift}px)` }, { transform: "none" }], TIMING);
          }
        }
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
}
