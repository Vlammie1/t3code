import * as NodeURL from "node:url";
import type { Plugin } from "vite-plus";

const MODULE = NodeURL.fileURLToPath(
  new URL("../src/redesign/pixelIcons.tsx", import.meta.url),
).replaceAll("\\", "/");

/** App code that imports lucide-react gets the pixel set; the set itself still reaches lucide. */
export function pixelIconsPlugin(): Plugin {
  return {
    name: "t3code:pixel-icons",
    enforce: "pre",
    resolveId(source, importer) {
      if (source !== "lucide-react" || !importer) return null;
      const from = importer.replaceAll("\\", "/").split("?")[0]!;
      if (from === MODULE || !from.includes("/apps/web/src/")) return null;
      return MODULE;
    },
  };
}
