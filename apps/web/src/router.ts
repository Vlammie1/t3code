import { createRouter, RouterHistory } from "@tanstack/react-router";

import { isGuestPage } from "./guestPage";
import { observeNavigationBlockers } from "./lib/navigationBlockers";
import { routeTree } from "./routeTree.gen";

export function getRouter(history: RouterHistory) {
  return createRouter({
    routeTree,
    history: observeNavigationBlockers(history),
    context: {},
    // Chats slide past each other and the composer glides along; see redesign.css.
    defaultViewTransition: {
      types: ({ fromLocation, toLocation }) =>
        fromLocation === undefined ||
        fromLocation.pathname === toLocation.pathname ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? false
          : ["chat"],
    },
    // A guest cannot open app pages, so preloading one only sends requests to the owner's server.
    defaultPreload: isGuestPage() ? false : "intent",
  });
}

export type AppRouter = ReturnType<typeof getRouter>;

declare module "@tanstack/react-router" {
  interface Register {
    router: AppRouter;
  }
}
