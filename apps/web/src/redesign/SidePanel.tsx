import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { useGT } from "gt-react";
import { FileDiffIcon, FileTextIcon, GitBranchIcon, LayersIcon } from "lucide-react";
import { useDeferredValue, useState, type CSSProperties, type ReactNode } from "react";

import { SessionImagesPanel } from "../components/images/SessionImagesPanel";
import { collectSessionImages } from "../components/images/sessionImages";
import type { ExpandedImagePreview } from "../components/chat/ExpandedImagePreview";
import { usePreviewPanelInlineSize } from "../hooks/usePreviewPanelInlineSize";
import { RESIZABLE_WIDTH_PROPERTY } from "../hooks/useResizableWidth";
import { deriveTimelineEntriesFromVisibleTurnItems } from "../session-logic";
import { useTimelineVisibleTurnItems } from "../state/entities";
import type { TurnDiffSummary } from "../types";
import { SIDE_PANEL_DEFAULT_WIDTH } from "./sidePanelState";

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
  open?: boolean;
  swapped?: boolean;
  threadRef: ScopedThreadRef;
  workspaceRoot: string | undefined;
  summaries: ReadonlyArray<TurnDiffSummary>;
  branch: string | null;
  contextPercent: number | null;
  turnCount: number;
  /** Shared with the opened tabs, so switching never changes the width. */
  widthStorageKey: string | undefined;
  tabs: ReactNode;
  onChanges: () => void;
  onExpandImage: (preview: ExpandedImagePreview) => void;
}) {
  const gt = useGT();
  const open = props.open ?? true;
  const images = useSessionImages(props.threadRef, props.workspaceRoot);
  const files = changedFiles(props.summaries);
  const { width, handlers, observeRow } = usePreviewPanelInlineSize({
    widthStorageKey: props.widthStorageKey,
    defaultWidth: SIDE_PANEL_DEFAULT_WIDTH,
  });
  const [widthTransition, setWidthTransition] = useState(() => ({
    open,
    width,
    enabled: true,
  }));
  if (widthTransition.open !== open || widthTransition.width !== width) {
    setWidthTransition({
      open,
      width,
      enabled: widthTransition.open !== open,
    });
  }
  const suppressWidthTransition = !widthTransition.enabled;
  return (
    <aside
      ref={observeRow}
      className="side-panel"
      data-panel-open={open ? "true" : "false"}
      data-panel-swapped={props.swapped ? "true" : undefined}
      inert={!open || undefined}
      style={
        {
          [RESIZABLE_WIDTH_PROPERTY]: `${width}px`,
          width: open ? `var(${RESIZABLE_WIDTH_PROPERTY})` : "0px",
          transitionDuration: suppressWidthTransition ? "0ms" : undefined,
        } as CSSProperties
      }
      aria-label={gt`Chat overview`}
    >
      <span className="side-resize" {...handlers} />
      <div className="side-panel-clip">
        <div
          className="side-panel-inner"
          style={{ width: `calc(var(${RESIZABLE_WIDTH_PROPERTY}) - 2px)` }}
        >
          {props.tabs}
          <div className="side-body">
            {images.length > 0 ? (
              <div className="side-images">
                <SessionImagesPanel
                  environmentId={props.threadRef.environmentId}
                  images={images}
                  workspaceRoot={props.workspaceRoot}
                  onExpand={props.onExpandImage}
                />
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
                <em>
                  {props.contextPercent === null ? "0%" : `${Math.round(props.contextPercent)}%`}
                </em>
              </div>
              <div>
                <FileDiffIcon />
                <span>{gt`Turns with changes`}</span>
                <em>{props.turnCount}</em>
              </div>
            </Section>
          </div>
        </div>
      </div>
    </aside>
  );
}
