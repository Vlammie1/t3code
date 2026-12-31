import { useGT } from "gt-react";
import { PlusIcon, XIcon } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useState, type MouseEvent } from "react";

import { ProjectFavicon } from "../components/ProjectFavicon";
import { useBriefedProjects } from "../state/projectBriefs";

const MAX_PROJECTS = 5;
const HIDDEN_KEY = "t3code:redesign:hidden-projects";

function readHidden(): readonly string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(HIDDEN_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((key) => typeof key === "string") : [];
  } catch {
    return [];
  }
}

/** New chat plus up to five projects with a goal; a hidden one makes room for the next. */
export function SidebarProjects(props: {
  newThreadDisabled: boolean;
  onNewThread: (event: MouseEvent) => void;
}) {
  const gt = useGT();
  const projects = useBriefedProjects().map(({ project }) => project);
  const [hidden, setHidden] = useState(readHidden);
  const save = (next: readonly string[]) => {
    localStorage.setItem(HIDDEN_KEY, JSON.stringify(next));
    setHidden(next);
  };
  const shown = projects.filter((project) => !hidden.includes(project.id)).slice(0, MAX_PROJECTS);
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
      <hr />
      {shown.map((project) => (
        <div key={project.id} className="sidebar-project">
          <Link
            to="/projects/$environmentId/$projectId"
            params={{ environmentId: project.environmentId, projectId: project.id }}
            activeProps={{ "data-active": true }}
          >
            <ProjectFavicon project={project} className="size-[18px]" />
            <span>{project.title}</span>
          </Link>
          <button
            type="button"
            className="sidebar-project-hide"
            aria-label={gt`Hide ${{ project: project.title }}`}
            onClick={() => save([...hidden, project.id])}
          >
            <XIcon />
          </button>
        </div>
      ))}
      {shown.length < MAX_PROJECTS ? (
        <Link to="/projects" className="sidebar-projects-restore">
          {gt`Add project`}
        </Link>
      ) : null}
      {projects.some((project) => hidden.includes(project.id)) ? (
        <button type="button" className="sidebar-projects-restore" onClick={() => save([])}>
          {gt`Show hidden projects`}
        </button>
      ) : null}
      <hr />
    </div>
  );
}
