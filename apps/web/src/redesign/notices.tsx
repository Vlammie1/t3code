import { useGT } from "gt-react";
import { XIcon } from "lucide-react";
import { useState, type ComponentProps } from "react";

import { useNowSecond } from "../hooks/useNowSecond";

const CONTEXT_FULL = /context window|prompt is too long|context length|maximum context/i;
const BLOCKS = Array.from({ length: 34 }, (_, index) => `block-${index}`);

export const isContextFullError = (error: string | null) =>
  error !== null && CONTEXT_FULL.test(error);

/** A key that gives way when pressed and fills from where the pointer enters. */
export function Keycap({
  tone = "light",
  ...props
}: ComponentProps<"button"> & { tone?: "light" | "dark" }) {
  return (
    <button
      type="button"
      {...props}
      className="keycap"
      data-tone={tone}
      onPointerEnter={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty("--enter-x", `${event.clientX - box.left}px`);
        event.currentTarget.style.setProperty("--enter-y", `${event.clientY - box.top}px`);
      }}
    >
      <span>{props.children}</span>
    </button>
  );
}

/** Counts down to a limit's reset; empty once it has passed. */
export function LimitCountdown({ resetAt }: { resetAt: string | null }) {
  const left = (resetAt === null ? Number.NaN : Date.parse(resetAt)) - useNowSecond();
  if (!(left > 0)) return null;
  const seconds = Math.floor(left / 1000);
  const pad = (value: number) => String(value).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  return (
    <span className="limit-countdown">
      {hours > 0 ? `${hours}:` : ""}
      {pad(Math.floor(seconds / 60) % 60)}:{pad(seconds % 60)}
    </span>
  );
}

/** The chat no longer fits the model: the blocks press together while it compacts. */
export function ContextFullNotice(props: {
  onCompact: (() => void) | null;
  onDismiss: () => void;
}) {
  const gt = useGT();
  const [compacting, setCompacting] = useState(false);
  return (
    <div className="context-notice" role="alert" data-compacting={compacting || undefined}>
      <div>
        <p>
          <b>{gt`This chat is full`}</b>
          {compacting
            ? gt`Compacting, you can keep typing.`
            : gt`Compact it to keep going in the same chat.`}
        </p>
        {props.onCompact ? (
          <Keycap
            disabled={compacting}
            onClick={() => {
              setCompacting(true);
              props.onCompact?.();
            }}
          >
            {compacting ? gt`Compacting` : gt`Compact`}
          </Keycap>
        ) : null}
        <button type="button" aria-label={gt`Dismiss`} onClick={props.onDismiss}>
          <XIcon />
        </button>
      </div>
      <div className="context-blocks" aria-hidden>
        {BLOCKS.map((block) => (
          <i key={block} />
        ))}
        <u />
      </div>
    </div>
  );
}
