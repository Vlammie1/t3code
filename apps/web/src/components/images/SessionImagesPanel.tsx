import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import { useGT } from "gt-react";
import { ChevronLeftIcon, ChevronRightIcon, ImagesIcon, Maximize2Icon } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { useAssetUrls } from "../../assets/assetUrls";
import { cn } from "~/lib/utils";
import { assetMediaActionsSource } from "../chat/ChatMarkdownMedia";
import type { ExpandedImageItem, ExpandedImagePreview } from "../chat/ExpandedImagePreview";
import { Button } from "../ui/button";
import type { SessionImage } from "./sessionImages";

const resourceOf = (image: SessionImage) =>
  image.origin === "read" ? image.asset.resource : image.resource;

/** One source per image, null until its URL is known. */
function useSessionImageSrcs(
  environmentId: EnvironmentId,
  images: ReadonlyArray<SessionImage>,
): ReadonlyArray<string | null> {
  const resources = images.flatMap((image) => resourceOf(image) ?? []);
  const urls = useAssetUrls(environmentId, resources);
  return images.map((image) => {
    if (image.origin === "attached" && image.src !== null) return image.src;
    const resource = resourceOf(image);
    const url = resource === null ? null : urls[resources.indexOf(resource)];
    if (!url) return null;
    return image.origin === "read" ? url + image.asset.srcFragment : url;
  });
}

function SessionImageView(props: {
  readonly src: string | null;
  readonly className?: string;
  readonly alt: string;
}) {
  if (props.src === null) {
    return <span className={cn("block animate-pulse bg-foreground/5", props.className)} />;
  }
  return <img src={props.src} alt={props.alt} draggable={false} className={props.className} />;
}

/** Every image read or sent in this thread, one large view and a filmstrip to page through. */
export function SessionImagesPanel(props: {
  readonly environmentId: EnvironmentId;
  readonly images: ReadonlyArray<SessionImage>;
  readonly workspaceRoot: string | undefined;
  readonly onExpand: (preview: ExpandedImagePreview) => void;
}) {
  const gt = useGT();
  const { environmentId, images } = props;
  const srcs = useSessionImageSrcs(environmentId, images);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedIndex = Math.max(
    0,
    images.findIndex((image) => image.id === selectedId),
  );
  const selected = images[selectedIndex] ?? null;
  const thumbRefs = useRef(new Map<string, HTMLButtonElement>());

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- keeps the selected thumbnail in view.
  useEffect(() => {
    if (selected === null) return;
    thumbRefs.current.get(selected.id)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [selected]);

  if (selected === null) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
        <span className="flex size-11 items-center justify-center rounded-full bg-foreground/5 text-muted-foreground">
          <ImagesIcon className="size-5" />
        </span>
        <p className="text-sm text-foreground">{gt`No images yet`}</p>
        <p className="max-w-56 text-xs text-muted-foreground">
          {gt`Images the agent opens and images you send show up here.`}
        </p>
      </div>
    );
  }

  const groups = [
    { origin: "attached", label: gt`Sent by you` },
    { origin: "read", label: gt`Viewed by the agent` },
  ]
    .map((group) => ({ ...group, images: images.filter(({ origin }) => origin === group.origin) }))
    .filter((group) => group.images.length > 0);
  const groupImages = images.filter(({ origin }) => origin === selected.origin);
  const groupIndex = groupImages.indexOf(selected);
  const step = (delta: number) => {
    const next = groupImages[(groupIndex + delta + groupImages.length) % groupImages.length];
    if (next) setSelectedId(next.id);
  };
  const expand = () => {
    const items = images.map((image, index): ExpandedImageItem => {
      const src = srcs[index] ?? null;
      const resource = resourceOf(image);
      return {
        src,
        name: image.name,
        ...(src !== null && resource !== null
          ? {
              actionsSource: assetMediaActionsSource({
                environmentId,
                resource,
                kind: "image",
                name: image.name,
                src,
                workspaceRoot: props.workspaceRoot,
              }),
            }
          : {}),
      };
    });
    props.onExpand({ images: items, index: selectedIndex });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      step(1);
    }
  };

  return (
    <div
      tabIndex={0}
      onKeyDown={onKeyDown}
      aria-label={gt`Session images`}
      className="flex flex-col gap-3 p-3 outline-none"
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className="min-w-0 flex-1 text-sm font-medium break-all text-foreground">
          {selected.name}
        </span>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {groupIndex + 1} / {groupImages.length}
        </span>
        <div className="flex shrink-0 items-center">
          <Button
            size="icon-sm"
            variant="ghost-muted"
            aria-label={gt`Previous image`}
            disabled={groupImages.length < 2}
            onClick={() => step(-1)}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost-muted"
            aria-label={gt`Next image`}
            disabled={groupImages.length < 2}
            onClick={() => step(1)}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </div>

      <button
        type="button"
        aria-label={gt`View full screen`}
        disabled={srcs[selectedIndex] == null}
        onClick={expand}
        className="group/image relative flex min-h-40 cursor-zoom-in items-center justify-center overflow-hidden rounded-2xl bg-foreground/5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <SessionImageView
          key={selected.id}
          src={srcs[selectedIndex] ?? null}
          alt={selected.name}
          className="max-h-[70dvh] min-h-40 w-full object-contain"
        />
        <span
          aria-hidden
          className="absolute top-2 right-2 flex size-8 items-center justify-center rounded-xl bg-background/85 text-foreground opacity-0 transition-opacity duration-200 group-hover/image:opacity-100 group-focus-visible/image:opacity-100"
        >
          <Maximize2Icon className="size-4" />
        </span>
      </button>

      {groups.map((group) => (
        <section key={group.origin} className="flex min-w-0 flex-col gap-1">
          <h3 className="flex items-baseline justify-between text-xs font-semibold text-foreground">
            {group.label}
            <span className="font-normal text-muted-foreground tabular-nums">
              {group.images.length}
            </span>
          </h3>
          <div className="-mx-3 flex shrink-0 gap-2 overflow-x-auto px-3 py-1.5 [scrollbar-width:none]">
            {group.images.map((image, index) => (
              <button
                key={image.id}
                ref={(element) => {
                  if (element) thumbRefs.current.set(image.id, element);
                  else thumbRefs.current.delete(image.id);
                }}
                type="button"
                aria-label={gt`Show image ${{ index: index + 1 }}: ${{ name: image.name }}`}
                aria-current={image.id === selected.id}
                onClick={() => setSelectedId(image.id)}
                className={cn(
                  "relative size-14 shrink-0 overflow-hidden rounded-xl bg-foreground/5 transition-[opacity,box-shadow] duration-200",
                  image.id === selected.id
                    ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                    : "opacity-60 hover:opacity-100",
                )}
              >
                <SessionImageView
                  src={srcs[images.indexOf(image)] ?? null}
                  alt=""
                  className="size-full object-cover"
                />
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
