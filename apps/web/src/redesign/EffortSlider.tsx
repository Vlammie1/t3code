import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";

import { observeResize } from "~/lib/observeResize";
import { cn } from "~/lib/utils";

const CELL = 5;
const ROWS = 7;
// Ordered dither, so the leading edge breaks up into pixels instead of fading.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export function EffortSlider(props: {
  label: string;
  levels: ReadonlyArray<{ readonly id: string; readonly label: string }>;
  value: string;
  disabled?: boolean;
  onChange: (id: string) => void;
}) {
  const { levels, disabled = false } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engine = useRef<{ nudge: (share: number, burst: boolean) => void } | null>(null);
  const index = Math.max(
    0,
    levels.findIndex((level) => level.id === props.value),
  );
  const share = levels.length < 2 ? 1 : index / (levels.length - 1);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the canvas engine paints outside React.
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sparks: Spark[] = [];
    let position = -1;
    let velocity = 0;
    let target = 0;
    let energy = 0;
    let frame = 0;
    let last = 0;
    const paint = (now: number) => {
      const width = canvas.clientWidth;
      const height = ROWS * CELL;
      const ratio = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(width * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      const style = getComputedStyle(canvas);
      const cool = style.getPropertyValue("--primary").trim();
      const hot = style.getPropertyValue("--redesign-brass").trim();
      const columns = Math.floor(width / CELL);
      const edge = (0.06 + position * 0.94) * columns;
      for (let x = 0; x < columns; x += 1) {
        for (let y = 0; y < ROWS; y += 1) {
          const threshold = BAYER[(x % 4) + (y % 4) * 4]! / 16;
          const wave = Math.sin(x * 0.55 - now * 0.014 + y * 0.8) * energy * 2.6;
          const depth = edge - x + wave;
          const on = depth > threshold * 4;
          const heat = (x / columns) * position * 1.25 + wave * 0.12;
          context.globalAlpha = on ? 0.82 + threshold * 0.18 : 0.09 + threshold * 0.05;
          context.fillStyle =
            on && heat > 0.45 + threshold * 0.5 ? hot : on ? cool : "currentcolor";
          if (!on) context.fillStyle = style.color;
          context.fillRect(x * CELL, y * CELL, CELL - 1, CELL - 1);
        }
      }
      context.fillStyle = hot;
      for (const spark of sparks) {
        context.globalAlpha = Math.max(0, spark.life);
        context.fillRect(
          Math.round(spark.x / CELL) * CELL,
          Math.round(spark.y / CELL) * CELL,
          CELL - 1,
          CELL - 1,
        );
      }
      context.globalAlpha = 1;
    };
    // Runs only while something moves; a settled slider costs no frames.
    const step = (now: number) => {
      const delta = Math.min(32, now - last) / 16;
      last = now;
      velocity = (velocity + (target - position) * 0.16 * delta) * 0.74 ** delta;
      position += velocity * delta;
      energy *= 0.93 ** delta;
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const spark = sparks[i]!;
        spark.x += spark.vx * delta;
        spark.y += spark.vy * delta;
        spark.vy += 0.12 * delta;
        spark.life -= 0.035 * delta;
        if (spark.life <= 0) sparks.splice(i, 1);
      }
      const settled =
        Math.abs(target - position) < 0.001 && Math.abs(velocity) < 0.001 && energy < 0.02;
      if (settled && sparks.length === 0) {
        position = target;
        energy = 0;
        frame = 0;
        paint(0);
        return;
      }
      paint(now);
      frame = requestAnimationFrame(step);
    };
    engine.current = {
      nudge(next, burst) {
        target = next;
        if (position < 0 || still) {
          position = next;
          paint(0);
          return;
        }
        energy = Math.min(1.4, energy + (burst ? 0.9 : 0.25));
        if (burst) {
          const x = (0.06 + next * 0.94) * canvas.clientWidth;
          for (let i = 0; i < 9 + next * 14; i += 1) {
            sparks.push({
              x,
              y: ROWS * CELL * 0.5,
              vx: (Math.random() - 0.35) * 5,
              vy: (Math.random() - 0.65) * 4,
              life: 0.6 + Math.random() * 0.5,
            });
          }
        }
        if (frame === 0) {
          last = performance.now();
          frame = requestAnimationFrame(step);
        }
      },
    };
    const stopObserving = observeResize(canvas, () => {
      if (position >= 0 && frame === 0) paint(0);
    });
    return () => {
      stopObserving();
      cancelAnimationFrame(frame);
      engine.current = null;
    };
  }, []);

  const first = useRef(true);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- hands the picked level to the canvas engine.
  useEffect(() => {
    engine.current?.nudge(share, !first.current);
    first.current = false;
  }, [share]);

  const pick = (next: number) => {
    const level = levels[Math.max(0, Math.min(levels.length - 1, next))];
    if (level && level.id !== props.value) {
      navigator.vibrate?.(6);
      props.onChange(level.id);
    }
  };
  const pickAt = (event: PointerEvent<HTMLElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    pick(Math.round(((event.clientX - bounds.left) / bounds.width) * (levels.length - 1)));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: levels.length - 1 }[
      event.key
    ];
    if (next === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    pick(next);
  };

  return (
    <div className="flex flex-col gap-1.5 px-1 pt-0.5 pb-1">
      <div key={props.value} className="effort-level text-sm font-semibold text-foreground">
        {levels[index]?.label}
      </div>
      <div
        role="slider"
        aria-label={props.label}
        aria-valuemin={0}
        aria-valuemax={levels.length - 1}
        aria-valuenow={index}
        aria-valuetext={levels[index]?.label}
        aria-disabled={disabled || undefined}
        data-effort-row
        data-effort-level={levels[index]?.label}
        tabIndex={disabled ? -1 : 0}
        className={cn(
          "relative cursor-pointer touch-none rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
          disabled && "pointer-events-none opacity-50",
        )}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          pickAt(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) pickAt(event);
        }}
      >
        <canvas
          ref={canvasRef}
          className="block w-full text-foreground"
          style={{ height: ROWS * CELL }}
        />
      </div>
    </div>
  );
}
