import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";

/** The project control sits between the two halves of a line. */
const LINES: ReadonlyArray<readonly [before: string, after: string]> = [
  ["What are we shipping in", "?"],
  ["", "won’t build itself"],
  ["One good hour on", "?"],
  ["Make", "a little better today"],
  ["Which idea for", "can’t wait?"],
  ["Small step, big day for", ""],
  ["What’s bugging you in", "?"],
  ["Let’s give", "something it deserves"],
  ["Tomorrow’s", "starts here"],
  ["Ready to finish something in", "?"],
];
const HOLD_MS = 5_000;
const LEAVE_MS = 420;

function Words(props: { text: string; from: number; leaving: boolean }) {
  return props.text
    .split(" ")
    .filter(Boolean)
    .map((word, index) => (
      <span
        // oxlint-disable-next-line react/no-array-index-key -- A line's words never reorder.
        key={`${word}:${index}`}
        className="hero-word"
        data-leaving={props.leaving || undefined}
        style={{ animationDelay: `${(props.from + index) * (props.leaving ? 30 : 55)}ms` }}
      >
        {word}
      </span>
    ));
}

/** The same title without rotation, for a chat that has no project. */
export function HeroTitle({ children }: { children: ReactNode }) {
  return <h1 className="hero-lines">{children}</h1>;
}

export function HeroLines({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLHeadingElement>(null);
  const projectRef = useRef<HTMLSpanElement>(null);
  const previousLeft = useRef<number | null>(null);
  const [line, setLine] = useState(() => new Date().getMinutes() % LINES.length);
  const [leaving, setLeaving] = useState(false);
  // Restarts the timer after a round in which the line stayed.
  const [, setTick] = useState(0);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- runs the timer that swaps the line.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(
      () => {
        if (leaving) {
          previousLeft.current = projectRef.current?.getBoundingClientRect().left ?? null;
          setLeaving(false);
          setLine((current) => (current + 1) % LINES.length);
          return;
        }
        const root = rootRef.current;
        // Hold still while the project picker is in use, or nobody is looking.
        const busy =
          document.hidden ||
          root?.matches(":hover, :focus-within") === true ||
          root?.querySelector("[aria-expanded='true']") !== null;
        if (busy) setTick((tick) => tick + 1);
        else setLeaving(true);
      },
      leaving ? LEAVE_MS : HOLD_MS,
    );
    return () => window.clearTimeout(timer);
  });

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- measures the new line to glide the project over from its old place.
  useLayoutEffect(() => {
    const project = projectRef.current;
    const from = previousLeft.current;
    previousLeft.current = null;
    if (!project || from === null) return;
    const offset = from - project.getBoundingClientRect().left;
    project.animate([{ transform: `translateX(${offset}px)` }, { transform: "none" }], {
      duration: 650,
      easing: "cubic-bezier(0.32, 0.72, 0, 1)",
    });
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- A new line moves the project.
  }, [line]);

  const [before, after] = LINES[line]!;
  const attached = after === "?";
  const count = before.split(" ").filter(Boolean).length;
  return (
    <h1 ref={rootRef} className="hero-lines" aria-live="off">
      <Words key={`before:${line}`} text={before} from={0} leaving={leaving} />
      <span ref={projectRef} className="hero-project">
        {children}
        {attached ? <Words key={`mark:${line}`} text="?" from={count} leaving={leaving} /> : null}
      </span>
      {attached ? null : (
        <Words key={`after:${line}`} text={after} from={count} leaving={leaving} />
      )}
    </h1>
  );
}
