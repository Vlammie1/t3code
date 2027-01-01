import type { ViewedImage } from "@t3tools/client-runtime/work-log/presentation";
import { useGT } from "gt-react";
import { use } from "react";

import { useViewedImageItems } from "../components/chat/TimelineWorkGroupRows";
import { TimelineRowCtx } from "../components/chat/timelineRowContext";

const MAX_THUMBS = 3;

/** The images a tool group opened, as small squares at the end of its row; the last one counts the rest. */
export function ViewedImageThumbs({ images }: { images: ReadonlyArray<ViewedImage> }) {
  const gt = useGT();
  const { onImageExpand } = use(TimelineRowCtx);
  const viewed = useViewedImageItems(images.map(({ path }) => path));
  const ready = viewed.flatMap(({ path, item }) => (item ? [{ path, item }] : []));
  if (viewed.length === 0) return null;
  const hidden = viewed.length > MAX_THUMBS ? viewed.length - MAX_THUMBS + 1 : 0;
  return (
    <div className="viewed-thumbs">
      {viewed.slice(0, MAX_THUMBS).map(({ path, item }, position) => {
        const more = position === MAX_THUMBS - 1 ? hidden : 0;
        return (
          <button
            key={path}
            type="button"
            disabled={item === null}
            aria-label={
              more > 0
                ? gt`Preview ${{ count: more }} more images`
                : gt`Preview ${{ name: item?.name ?? path }}`
            }
            onClick={() =>
              onImageExpand({
                images: ready.map((entry) => entry.item),
                index: Math.max(
                  0,
                  ready.findIndex((entry) => entry.path === path),
                ),
              })
            }
          >
            {item ? (
              <img src={item.src ?? undefined} alt="" decoding="async" draggable={false} />
            ) : null}
            {more > 0 ? <span>+{more}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
