import * as Schema from "effect/Schema";

import { useLocalStorage } from "../hooks/useLocalStorage";

const HiddenProjects = Schema.Array(Schema.String);
const NONE: typeof HiddenProjects.Type = [];

/** Projects the user took out of the sidebar; their own page puts one back. */
export function useHiddenProjects() {
  const [hidden, setHidden] = useLocalStorage(
    "t3code:redesign:hidden-projects",
    NONE,
    HiddenProjects,
  );
  return {
    isHidden: (projectId: string) => hidden.includes(projectId),
    hide: (projectId: string) => setHidden((current) => [...current, projectId]),
    show: (projectId: string) =>
      setHidden((current) => current.filter((entry) => entry !== projectId)),
  };
}
