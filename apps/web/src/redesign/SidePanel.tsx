import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { useGT } from "gt-react";
import {
  ChevronDownIcon,
  FileDiffIcon,
  FileTextIcon,
  FolderIcon,
  GitBranchIcon,
  GlobeIcon,
  ImageIcon,
  LayersIcon,
  TerminalIcon,
} from "lucide-react";
import { useDeferredValue, useState, type PointerEvent, type ReactNode } from "react";

import { SessionImagesPanel } from "../components/images/SessionImagesPanel";
import { collectSessionImages } from "../components/images/sessionImages";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "../components/ui/menu";
import { deriveTimelineEntriesFromVisibleTurnItems } from "../session-logic";
import { useTimelineVisibleTurnItems } from "../state/entities";
import type { TurnDiffSummary } from "../types";

const WIDTH_KEY = "t3code:redesign:side-panel-width";
const MIN_WIDTH = 260;
const MAX_SHARE = 0.55;

function useSessionImages(threadRef: ScopedThreadRef, workspaceRoot: string | undefined) {
  // A running turn changes the items many times a second; the gallery may lag behind it.
  const items = useDeferredValue(useTimelineVisibleTurnItems(threadRef));
  return collectSessionImages(
    deriveTimelineEntriesFromVisibleTurnItems({ visibleTurnItems: items, optimisticMessages: [] }),
    { threadId: threadRef.threadId, workspaceRoot },
  );
}

function changedFiles(summaries: ReadonlyArray<TurnDiffSummary>) {
  const files = new Map<string, { path: string; additions: number; deletions: number }>();
  for (const summary of summaries) {
    for (const file of summary.files) {
      const known = files.get(file.path);
      files.set(file.path, {
        path: file.path,
        additions: (known?.additions ?? 0) + (file.additions ?? 0),
        deletions: (known?.deletions ?? 0) + (file.deletions ?? 0),
      });
    }
  }
  return [...files.values()].toSorted(
    (left, right) => right.additions + right.deletions - (left.additions + left.deletions),
  );
}

function Section(props: { title: string; count?: number; children: ReactNode }) {
  return (
    <section className="side-section">
      <h3>
        {props.title}
        {props.count ? <span>{props.count}</span> : null}
      </h3>
      {props.children}
    </section>
  );
}

/** The third panel while no surface is open: this chat's images, files and facts. */
export function SidePanel(props: {
  threadRef: ScopedThreadRef;
  workspaceRoot: string | undefined;
  summaries: ReadonlyArray<TurnDiffSummary>;
  branch: string | null;
  contextPercent: number | null;
  turnCount: number;
  browserAvailable: boolean;
  onFiles: () => void;
  onBrowser: () => void;
  onChanges: () => void;
  onTerminal: () => void;
}) {
  const gt = useGT();
  const images = useSessionImages(props.threadRef, props.workspaceRoot);
  const files = changedFiles(props.summaries);
  const [width, setWidth] = useState(() => Number(localStorage.getItem(WIDTH_KEY)) || 320);
  const resize = (event: PointerEvent<HTMLElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const right = event.currentTarget.parentElement?.getBoundingClientRect().right ?? 0;
    setWidth(
      Math.round(
        Math.max(MIN_WIDTH, Math.min(window.innerWidth * MAX_SHARE, right - event.clientX)),
      ),
    );
  };
  return (
    <aside className="side-panel" style={{ width }} aria-label={gt`Chat overview`}>
      <span
        className="side-resize"
        onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
        onPointerMove={resize}
        onPointerUp={() => localStorage.setItem(WIDTH_KEY, String(width))}
        onDoubleClick={() => setWidth(width > 460 ? 320 : 640)}
      />
      <div className="side-tabs">
        <button type="button" data-active>
          <ImageIcon />
          {gt`Images`}
        </button>
        <button type="button" onClick={props.onFiles}>
          <FolderIcon />
          {gt`Files`}
        </button>
        <button type="button" disabled={!props.browserAvailable} onClick={props.onBrowser}>
          <GlobeIcon />
          {gt`Browser`}
        </button>
        <Menu>
          <MenuTrigger render={<button type="button" aria-label={gt`More`} />}>
            <ChevronDownIcon />
          </MenuTrigger>
          <MenuPopup align="end">
            <MenuItem onClick={props.onChanges}>
              <FileDiffIcon />
              {gt`Changes`}
            </MenuItem>
            <MenuItem onClick={props.onTerminal}>
              <TerminalIcon />
              {gt`Terminal`}
            </MenuItem>
          </MenuPopup>
        </Menu>
      </div>
      <div className="side-body">
        {images.length > 0 ? (
          <div className="side-images">
            <SessionImagesPanel environmentId={props.threadRef.environmentId} images={images} />
          </div>
        ) : (
          <Section title={gt`Images`}>
            <p>{gt`Images the agent opens and images you send show up here.`}</p>
          </Section>
        )}
        <Section title={gt`Changed files`} count={files.length}>
          {files.length === 0 ? <p>{gt`No files changed yet`}</p> : null}
          {files.slice(0, 12).map((file) => (
            <button key={file.path} type="button" onClick={props.onChanges}>
              <FileTextIcon />
              <span>{file.path.split(/[\\/]/).at(-1)}</span>
              <b>+{file.additions}</b>
              <u>−{file.deletions}</u>
            </button>
          ))}
          {files.length > 12 ? (
            <button type="button" onClick={props.onChanges}>
              <span>{gt`Show all ${{ count: files.length }} files`}</span>
            </button>
          ) : null}
        </Section>
        <Section title={gt`This chat`}>
          {props.branch ? (
            <div>
              <GitBranchIcon />
              <span>{props.branch}</span>
            </div>
          ) : null}
          <div>
            <LayersIcon />
            <span>{gt`Context used`}</span>
            <em>{props.contextPercent === null ? "0%" : `${Math.round(props.contextPercent)}%`}</em>
          </div>
          <div>
            <FileDiffIcon />
            <span>{gt`Turns with changes`}</span>
            <em>{props.turnCount}</em>
          </div>
        </Section>
      </div>
    </aside>
  );
}
