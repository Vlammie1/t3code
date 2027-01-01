import * as Schema from "effect/Schema";

import { useLocalStorage } from "../hooks/useLocalStorage";
import type { RightPanelSurface } from "../rightPanelStore";

/** Below this width the third panel has no room beside the chat. */
export const SIDE_PANEL_MEDIA_QUERY = "(min-width: 1180px)";
export const SIDE_PANEL_DEFAULT_WIDTH = 440;

export type SideTab = "images" | "files" | "browser" | "changes" | "terminal" | "other";

const Visibility = Schema.Literals(["open", "overview", "surface"]);

/** Open, or folded away with what comes back: the overview or the last opened tab. */
export const useSidePanelVisibility = () =>
  useLocalStorage("t3code:redesign:side-panel", "open" as typeof Visibility.Type, Visibility);

const TOGGLE_MS = 400;
let toggleTimer = 0;

/**
 * Only the user folding the panel in or out slides it. Another tab or another chat puts its panel
 * at the same place at once.
 */
export function markPanelToggled() {
  const root = document.documentElement;
  root.dataset.panelToggled = "true";
  window.clearTimeout(toggleTimer);
  toggleTimer = window.setTimeout(() => delete root.dataset.panelToggled, TOGGLE_MS);
}

export function sideTabOf(surface: RightPanelSurface): SideTab {
  switch (surface.kind) {
    case "files":
    case "file":
      return "files";
    case "preview":
      return "browser";
    case "diff":
      return "changes";
    case "terminal":
      return "terminal";
    default:
      return "other";
  }
}
