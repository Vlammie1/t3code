import { useAtomValue } from "@effect/atom-react";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/shell";
import type { ScopedProjectRef } from "@t3tools/contracts/environment";
import { useCanGoBack, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { useStableCallback } from "../hooks/useStableCallback";
import { environmentThreadShells } from "../state/threads";

/** Hooks the fork's own pages still use after upstream dropped them. */
export function useThreadShells(): ReadonlyArray<EnvironmentThreadShell> {
  return useAtomValue(environmentThreadShells.threadShellsAtom);
}

export function useThreadShellsForProjectRefs(
  refs: ReadonlyArray<ScopedProjectRef>,
): ReadonlyArray<EnvironmentThreadShell> {
  return useAtomValue(environmentThreadShells.threadShellsForProjectRefsAtom(refs));
}

export function useEscapeToGoBack(onEscape?: () => void) {
  const navigate = useNavigate();
  const canGoBack = useCanGoBack();
  const leave = useStableCallback(() => {
    if (onEscape) onEscape();
    else if (canGoBack) window.history.back();
    else void navigate({ to: "/" });
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- listens for Escape anywhere on the page.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.key !== "Escape")
        return;
      event.preventDefault();
      leave();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [leave]);
}
