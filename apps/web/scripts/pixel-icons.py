"""Schrijft src/redesign/pixelIcons.tsx: Pixelarticons (MIT) op de namen van lucide-react.
Gebruik: python scripts/pixel-icons.py <map met pixelarticons-svg's>. Zonder match blijft lucide staan."""
import glob, os, re, sys
from importlib import import_module
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
X = import_module("pixel-extra")
S = sys.argv[1]
M = dict(x.split(":") for x in """
triangle-alert:warning-box alert-triangle:warning-box message-square:message circle-alert:square-alert info:circle-info circle-check:check trash-2:trash bot:robot layers:card-stack
messages-square:chat folder-git-2:folder folder-git:folder arrow-up-right:external-link rotate-ccw:undo settings:settings-cog pin-off:pin refresh-cw:refresh circle-dot:radio-on ellipsis:more-horizontal
workflow:git-merge quote:quote-text-inline circle-dashed:loader chevrons-up-down:chevrons-vertical key-round:key square-pen:pen-square message-square-plus:message-plus message-circle:message minimize-2:collapse
panel-right:layout-sidebar-right calendar-clock:date-time rotate-cw:redo tag:label arrow-down-up:arrows-vertical palette:colors-swatch list-tree:list file-diff:file-text hammer:magic-edit list-filter:filter
gauge:speed-medium undo-2:undo redo-2:redo pen-line:edit code-2:code code-xml:code monitor-up:monitor chevrons-down-up:chevrons-vertical wrench:sliders-horizontal maximize-2:expand circle-x:close grip-vertical:more-vertical
git-fork:git-branch unplug:plug app-window:app-windows chart-no-axes-column:chart-bar-big message-square-dashed:message mouse-pointer-click:pointer mouse-pointer-2:pointer folder-tree:folder flask-conical:potion
message-circle-question:circle-question circle-help:circle-question user-round:user type:letter-t shield-check:shield paintbrush:brush picture-in-picture-2:picture-in-picture folder-open:folder circle-slash:cancel
plug-2:plug file-code-2:file-text arrow-up-circle:arrow-up circle-arrow-up:arrow-up square-arrow-out-up-right:external-link columns-2:layout-columns rows-3:layout-rows list-checks:checklist list-todo:checklist globe-2:globe
terminal-square:terminal shield-question:shield clock-3:clock circle-stop:square arrow-right-left:arrows-horizontal log-in:login table-2:table loader-circle:loader maximize:expand link-2:link unlink-2:link
scroll-text:script-text git-commit-horizontal:git-commit hard-drive:server panels-top-left:layout alarm-clock-off:alarm-clock file-spreadsheet:file-text message-square-warning:message-text octagon-alert:square-alert
file-search:search clipboard-copy:copy timer:hourglass film:movie folder-closed:folder git-branch-plus:git-branch history:clock folder-code:folder square-split-horizontal:layout-columns square-split-vertical:layout-rows
list-plus:playlist panel-bottom:layout-footer square-menu:menu-square check-circle-2:check layout-grid:grid brain:lightbulb-2 monitor-smartphone:devices scan:frame headphones:headphone git-pull-request-arrow:git-pull-request
git-pull-request-closed:git-pull-request git-pull-request-draft:git-pull-request smile-plus:smile archive-x:archive check-check:check-double arrow-up-down:arrows-vertical unfold-vertical:expand fold-vertical:collapse
file-json:file-text route:gps message-square-text:message-text book-marked:book network:devices audio-lines:audio-waveform circle-dot-dashed:loader panel-left-close:layout-sidebar-left panel-left:layout-sidebar-left x:close xcircle:close
search:search plus:plus arrow-up:arrow-up image:image folder:folder file:file terminal:terminal
""".split())
have = {os.path.basename(f)[:-4] for f in glob.glob(S + "/*.svg")}
def keb(n):
    n = re.sub("Icon$", "", n); n = re.sub(r"^Lucide", "", n)
    n = re.sub(r"([a-z0-9])([A-Z])", r"\1-\2", n)
    return re.sub(r"([a-zA-Z])(\d)", r"\1-\2", n).lower()
names = set()
for f in glob.glob("src/**/*.ts*", recursive=True):
    if "redesign" in f: continue
    for m in re.findall(r'import (?:type )?\{([^}]*)\} from "lucide-react"', open(f, encoding="utf-8").read()):
        names |= {x.strip().split(" as ")[0] for x in m.split(",") if x.strip() and not x.strip().startswith("type ")}
out, skip, seen = [], [], {}
for n in sorted(names):
    if n in ("createLucideIcon", "LucideIcon", "LucideProps", "Icon"): continue
    e = X.EXTRA.get(re.sub("Icon$", "", n))
    if e:
        base, add, cut = e
        d = "".join(re.findall(r' d="([^"]+)"', open(f"{S}/{base}.svg", encoding="utf-8").read())) if base else ""
        if cut: out.append(f'export const {n} = pixelIcon("{n.lower()}", "{d}", "{add}");')
        else: out.append(f'export const {n} = pixelIcon("{n.lower()}", "{d}{add}");')
        continue
    k = keb(n); t = "plus" if k == "paperclip" else k if k in have else M.get(k)
    if k in M and M[k] in have: t = M[k]
    if not t or t not in have: skip.append(n); continue
    d = "".join(re.findall(r' d="([^"]+)"', open(f"{S}/{t}.svg", encoding="utf-8").read()))
    if not d: skip.append(n); continue
    out.append(f'export const {n} = pixelIcon("{t}", "{d}");')
open("src/redesign/pixelIcons.tsx", "w", encoding="utf-8", newline="\n").write('''// Generated by scripts/pixel-icons.py from Pixelarticons (MIT). Do not edit by hand.
import type { LucideProps } from "lucide-react";
import { forwardRef } from "react";

// oxlint-disable-next-line no-restricted-imports -- Passes on the names this set does not draw.
export * from "lucide-react";

/** `badge` sits bottom right, where the base path is cut away for it. */
function pixelIcon(name: string, path: string, badge?: string) {
  const PixelIcon = forwardRef<SVGSVGElement, LucideProps>(function PixelIcon(
    { size = 24, color = "currentColor", strokeWidth: _w, absoluteStrokeWidth: _a, className, children, ...props },
    ref,
  ) {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="1 1 22 22"
        width={size}
        height={size}
        fill={color}
        stroke="none"
        shapeRendering="crispEdges"
        aria-hidden={"aria-label" in props || "role" in props ? undefined : true}
        {...props}
        className={`lucide pixel-icon pixel-${name} ${className ?? ""}`}
      >
        {badge === undefined ? (
          <path d={path} />
        ) : (
          <>
            <path d={path} style={{ clipPath: 'path("M0 0H24V11H12V24H0Z")' }} />
            <path d={badge} />
          </>
        )}
        {children}
      </svg>
    );
  });
  return PixelIcon;
}

''' + "\n".join(out) + "\n")
print(len(out), "gepixeld; lucide blijft:", " ".join(skip))
