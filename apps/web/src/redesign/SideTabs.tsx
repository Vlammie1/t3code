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
  const tab = (id: SideTab) => ({
    type: "button" as const,
    "aria-pressed": active === id,
    "data-active": active === id || undefined,
    onClick: () => onSelect(id),
  });
  const more = active === "changes" || active === "terminal";
  return (
    <div className="side-tabs">
      <button {...tab("images")}>
        <ImageIcon />
        {gt`Images`}
      </button>
      <button {...tab("files")}>
        <FolderIcon />
        {gt`Files`}
      </button>
      <button {...tab("browser")} disabled={!props.browserAvailable}>
        <GlobeIcon />
        {gt`Browser`}
      </button>
      <Menu>
        <MenuTrigger
          render={
            <button type="button" aria-label={gt`More`} data-active={more ? true : undefined} />
          }
        >
          {active === "changes" ? gt`Changes` : active === "terminal" ? gt`Terminal` : null}
          <ChevronDownIcon />
        </MenuTrigger>
        <MenuPopup align="end">
          <MenuItem onClick={() => onSelect("changes")}>
            <FileDiffIcon />
            {gt`Changes`}
          </MenuItem>
          <MenuItem onClick={() => onSelect("terminal")}>
            <TerminalIcon />
            {gt`Terminal`}
          </MenuItem>
        </MenuPopup>
      </Menu>
    </div>
  );
}
