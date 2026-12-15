import type { FileTreeBatchOperation } from "@pierre/trees";

function byDepth(paths: string[]) {
  return paths
    .map((path) => ({ path, depth: path.split("/").filter(Boolean).length }))
    .sort((a, b) => a.depth - b.depth);
}

export function buildFileTreePathUpdates(
  previousPaths: readonly string[],
  nextPaths: readonly string[],
): FileTreeBatchOperation[] {
  const previous = new Set(previousPaths);
  const next = new Set(nextPaths);
  const removedDirectoryRoots: string[] = [];
  const updates: FileTreeBatchOperation[] = [];

  const removedPaths = byDepth(previousPaths.filter((path) => !next.has(path)));
  for (const { path } of removedPaths) {
    if (removedDirectoryRoots.some((directory) => path.startsWith(directory))) continue;
    const recursive = path.endsWith("/");
    updates.push({ type: "remove", path, ...(recursive ? { recursive: true } : {}) });
    if (recursive) removedDirectoryRoots.push(path);
  }

  const addedPaths = byDepth(nextPaths.filter((path) => !previous.has(path)));
  for (const { path } of addedPaths) updates.push({ type: "add", path });

  return updates;
}
