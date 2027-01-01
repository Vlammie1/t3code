import { useGT } from "gt-react";
import {
  ChevronDownIcon,
  FileDiffIcon,
  FolderIcon,
  GlobeIcon,
  ImageIcon,
  TerminalIcon,
} from "lucide-react";

import { Menu, MenuItem, MenuPopup, MenuTrigger } from "../components/ui/menu";
import type { SideTab } from "./sidePanelState";

/** The third panel's tabs, the same row whichever one is open. */
export function SideTabs(props: {
  active: SideTab;
  browserAvailable: boolean;
  onSelect: (tab: SideTab) => void;
}) {
  const gt = useGT();
  const { active, onSelect } = props;
  const tab = (id: SideTab, label: string) => ({
    type: "button" as const,
    "aria-label": label,
    title: label,
    "aria-pressed": active === id,
    "data-active": active === id || undefined,
    onClick: () => onSelect(id),
  });
  const more = active === "changes" || active === "terminal";
  const imagesLabel = gt`Images`;
  const filesLabel = gt`Files`;
  const browserLabel = gt`Browser`;
  const changesLabel = gt`Changes`;
  const terminalLabel = gt`Terminal`;
  return (
    <div className="side-tabs">
      <button {...tab("images", imagesLabel)}>
        <ImageIcon />
        <span>{imagesLabel}</span>
      </button>
      <button {...tab("files", filesLabel)}>
        <FolderIcon />
        <span>{filesLabel}</span>
      </button>
      <button {...tab("browser", browserLabel)} disabled={!props.browserAvailable}>
        <GlobeIcon />
        <span>{browserLabel}</span>
      </button>
      <Menu>
        <MenuTrigger
          render={
            <button
              type="button"
              aria-label={more ? (active === "changes" ? changesLabel : terminalLabel) : gt`More`}
              data-active={more ? true : undefined}
            />
          }
        >
          {active === "changes" ? (
            <span>{changesLabel}</span>
          ) : active === "terminal" ? (
            <span>{terminalLabel}</span>
          ) : null}
          <ChevronDownIcon />
        </MenuTrigger>
        <MenuPopup align="end">
          <MenuItem onClick={() => onSelect("changes")}>
            <FileDiffIcon />
            {changesLabel}
          </MenuItem>
          <MenuItem onClick={() => onSelect("terminal")}>
            <TerminalIcon />
            {terminalLabel}
          </MenuItem>
        </MenuPopup>
      </Menu>
    </div>
  );
}
