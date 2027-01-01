import { useEffect, useRef, useState } from "react";

const PIXEL = 4;
const COLORS: Readonly<Record<string, string>> = {
  o: "#cf6a48",
  k: "#3a1d13",
  c: "#efe0cf",
  n: "#1b0f0a",
};
const FOX = [
  "oo..............oo",
  "oko............oko",
  "okkoo........ookko",
  "oooooooooooooooooo",
  "oooooooooooooooooo",
  "oooooooooooooooooo",
  "oooooooooooooooooo",
  "ccoooooooooooooocc",
  "ccccoooooooooocccc",
  "ccccccconnoccccccc",
  ".cccccccccccccccc.",
  "..cccccccccccccc..",
];
const FOX_PIXELS = FOX.flatMap((row, y) =>
  Array.from(row, (cell, x) => ({
    id: `${x}:${y}`,
    x: x * PIXEL,
    y: y * PIXEL,
    color: COLORS[cell],
  })).filter((pixel) => pixel.color !== undefined),
);
const SPOTS = [40, 300, 560];
const SLEEP_AFTER_MS = 25_000;
const WALK_MS = 1_500;

/** Peeks over the composer's edge: watches the pointer, ducks while you type, naps when idle. */
export function Mascot(props: { variant?: "hero" | "chat"; busy?: boolean; limited?: boolean }) {
  const variant = props.variant ?? "hero";
  const busy = props.busy ?? false;
  const limited = props.limited ?? false;
  const rootRef = useRef<HTMLButtonElement>(null);
  const [mood, setMood] = useState<"awake" | "typing" | "asleep" | "happy">("awake");
  const [spot, setSpot] = useState(0);
  const [walking, setWalking] = useState(false);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- follows the pointer and typing anywhere in the window.
  useEffect(() => {
    let nap = 0;
    let frame = 0;
    const stayAwake = () => {
      window.clearTimeout(nap);
      nap = window.setTimeout(() => setMood("asleep"), SLEEP_AFTER_MS);
    };
    const look = (event: PointerEvent) => {
      stayAwake();
      setMood((current) => (current === "asleep" ? "awake" : current));
      if (frame !== 0) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const root = rootRef.current;
        if (!root) return;
        const box = root.getBoundingClientRect();
        const x = event.clientX - box.left - box.width / 2;
        const y = event.clientY - box.top - box.height / 2;
        const distance = Math.hypot(x, y) || 1;
        const reach = Math.min(4, distance / 40);
        root.style.setProperty("--look-x", `${(x / distance) * reach}px`);
        root.style.setProperty("--look-y", `${(y / distance) * reach}px`);
      });
    };
    const typed = () => {
      stayAwake();
      const editor = document.querySelector('[data-testid="composer-editor"]');
      setMood((editor?.textContent ?? "").trim() === "" ? "awake" : "typing");
    };
    stayAwake();
    window.addEventListener("pointermove", look, { passive: true });
    window.addEventListener("input", typed);
    return () => {
      window.clearTimeout(nap);
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", look);
      window.removeEventListener("input", typed);
    };
  }, []);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- an interval walks it along the edge.
  useEffect(() => {
    if (variant !== "hero" || mood !== "awake") return;
    let finishWalk = 0;
    const stroll = window.setInterval(() => {
      if (document.hidden) return;
      setWalking(true);
      setSpot((current) => (current + 1) % SPOTS.length);
      finishWalk = window.setTimeout(() => setWalking(false), WALK_MS);
    }, 14_000);
    return () => {
      window.clearInterval(stroll);
      window.clearTimeout(finishWalk);
    };
  }, [variant, mood]);

  const effectiveMood =
    mood === "happy" ? "happy" : limited ? "asleep" : busy && mood !== "typing" ? "working" : mood;

  return (
    <button
      ref={rootRef}
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      className="mascot"
      data-variant={variant}
      data-mood={effectiveMood}
      data-walking={variant === "hero" && walking ? true : undefined}
      style={variant === "hero" ? { right: SPOTS[spot] } : undefined}
      onClick={() => {
        setMood("happy");
        window.setTimeout(() => setMood("awake"), 900);
      }}
    >
      <span className="mascot-window">
        <svg width={72} height={52} shapeRendering="crispEdges">
          {FOX_PIXELS.map((pixel) => (
            <rect
              key={pixel.id}
              x={pixel.x}
              y={pixel.y}
              width={PIXEL + 0.2}
              height={PIXEL + 0.2}
              fill={pixel.color}
            />
          ))}
          <g className="mascot-eyes" fill="#160d09">
            <rect className="mascot-lid" x={16} y={20} width={8} height={9} />
            <rect className="mascot-lid" x={48} y={20} width={8} height={9} />
          </g>
        </svg>
      </span>
      <span className="mascot-paw" />
      <span className="mascot-paw" />
      <svg
        className="mascot-heart"
        width={18}
        height={18}
        viewBox="0 0 9 9"
        shapeRendering="crispEdges"
      >
        <path fill="currentColor" d="M1 1h3v1h1V1h3v3H7v1H6v1H5v1H4V6H3V5H2V4H1z" />
      </svg>
    </button>
  );
}
