import { useGT } from "gt-react";
import { PlusIcon, XIcon } from "lucide-react";
import { useState, type MouseEvent } from "react";

import { ProjectFavicon, type ProjectFaviconProject } from "../components/ProjectFavicon";

const MAX_PROJECTS = 5;
const HIDDEN_KEY = "t3code:redesign:hidden-projects";

interface ProjectEntry extends ProjectFaviconProject {
  readonly projectKey: string;
  readonly displayName: string;
}

function readHidden(): readonly string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(HIDDEN_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((key) => typeof key === "string") : [];
  } catch {
    return [];
  }
}

/** New chat plus the five projects used last; a hidden one makes room for the next. */
export function SidebarProjects(props: {
  projects: ReadonlyArray<ProjectEntry>;
  activeKeys: ReadonlyArray<string>;
  newThreadDisabled: boolean;
  onNewThread: (event: MouseEvent) => void;
  onToggle: (projectKey: string) => void;
}) {
  const gt = useGT();
  const [hidden, setHidden] = useState(readHidden);
  const save = (next: readonly string[]) => {
    localStorage.setItem(HIDDEN_KEY, JSON.stringify(next));
    setHidden(next);
  };
  const shown = props.projects
    .filter((project) => !hidden.includes(project.projectKey))
    .slice(0, MAX_PROJECTS);
  return (
    <div className="sidebar-projects">
      <button
        type="button"
        className="sidebar-new-chat"
        disabled={props.newThreadDisabled}
        onClick={props.onNewThread}
      >
        <PlusIcon />
        {gt`New chat`}
      </button>
      {shown.length > 0 ? <hr /> : null}
      {shown.map((project) => (
        <div
          key={project.projectKey}
          className="sidebar-project"
          data-active={props.activeKeys.includes(project.projectKey) || undefined}
        >
          <button type="button" onClick={() => props.onToggle(project.projectKey)}>
            <ProjectFavicon project={project} className="size-[18px]" />
            <span>{project.displayName.split("/").at(-1)}</span>
          </button>
          <button
            type="button"
            className="sidebar-project-hide"
            aria-label={gt`Hide ${{ project: project.displayName }}`}
            onClick={() => save([...hidden, project.projectKey])}
          >
            <XIcon />
          </button>
        </div>
      ))}
      {props.projects.some((project) => hidden.includes(project.projectKey)) ? (
        <button type="button" className="sidebar-projects-restore" onClick={() => save([])}>
          {gt`Show hidden projects`}
        </button>
      ) : null}
      <hr />
    </div>
  );
}
