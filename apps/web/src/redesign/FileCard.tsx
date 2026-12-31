import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import { useGT } from "gt-react";
import { ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";

import ChatMarkdown from "../components/ChatMarkdown";
import { useProjectFileQuery } from "../components/files/projectFilesQueryState";

const PREVIEW_LINES = 20;

/** The first lines of a file the agent changed, with the way into Files. */
export function FileCard(props: {
  environmentId: EnvironmentId;
  cwd: string;
  path: string;
  /** Change counts and the diff button. */
  children?: ReactNode;
  onOpen: (() => void) | undefined;
}) {
  const gt = useGT();
  const file = useProjectFileQuery(props.environmentId, props.cwd, props.path);
  const contents = file.data?.exists === false ? undefined : file.data?.contents;
  const lines = contents?.replace(/\r?\n$/, "").split(/\r?\n/) ?? [];
  const shown = lines.slice(0, PREVIEW_LINES).join("\n");
  const fence = "`".repeat(Math.max(3, ...(shown.match(/`+/g) ?? []).map((run) => run.length + 1)));
  const name = props.path.split(/[\\/]/).at(-1) ?? props.path;
  const extension = name.includes(".") ? name.split(".").at(-1) : "";
  const more = lines.length - PREVIEW_LINES;
  return (
    <div className="file-card">
      <div className="file-card-head">
        <span>{name}</span>
        {props.children}
        {props.onOpen ? (
          <button type="button" onClick={props.onOpen}>
            {gt`Open in Files`}
            <ArrowRightIcon />
          </button>
        ) : null}
      </div>
      {contents ? (
        <ChatMarkdown text={`${fence}${extension}\n${shown}\n${fence}`} cwd={props.cwd} />
      ) : (
        <p>
          {contents === ""
            ? gt`This file is empty`
            : file.isPending
              ? gt`Loading file`
              : gt`This file can't be shown here`}
        </p>
      )}
      {more > 0 && props.onOpen ? (
        <button type="button" className="file-card-more" onClick={props.onOpen}>
          {gt`${{ count: more }} more lines`}
        </button>
      ) : null}
    </div>
  );
}
