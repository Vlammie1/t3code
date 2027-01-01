import { useGT } from "gt-react";
import { PlusIcon, XIcon } from "lucide-react";
import { Link } from "@tanstack/react-router";
import type { MouseEvent } from "react";

import { ProjectFavicon } from "../components/ProjectFavicon";
import { useBriefedProjects } from "../state/projectBriefs";
import { useHiddenProjects } from "./hiddenProjects";
import { useSidebarGlide } from "./sidebarGlide";

const MAX_PROJECTS = 5;
/** New chat plus up to five projects with a goal; a hidden one makes room for the next. */
export function SidebarProjects(props: {
  newThreadDisabled: boolean;
  onNewThread: (event: MouseEvent) => void;
}) {
  useSidebarGlide();
  const gt = useGT();
  const projects = useBriefedProjects().map(({ project }) => project);
  const { isHidden, hide } = useHiddenProjects();
  const shown = projects.filter((project) => !isHidden(project.id)).slice(0, MAX_PROJECTS);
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
            onClick={() => hide(project.id)}
          >
            <XIcon />
          </button>
        </div>
      ))}
      <hr />
    </div>
  );
}
