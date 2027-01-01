import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { LiveSpeechGrant } from "@t3tools/contracts/speech";
import { squashAtomCommandFailure } from "@t3tools/client-runtime/state/runtime";
import { useGT } from "gt-react";
import { MicIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "../components/ui/button";
import { toastManager } from "../components/ui/toast";
import { useStableCallback } from "../hooks/useStableCallback";
import { shellEnvironment } from "../state/shell";
import { useAtomCommand } from "../state/use-atom-command";

const MAX_MS = 5 * 60_000;
const SOCKET_CONNECT_TIMEOUT_MS = 10_000;
const BAR_MS = 60;
const BARS = 64;

interface Session {
  socket: WebSocket | null;
  stream: MediaStream | null;
  audio: AudioContext | null;
  stop: number;
}

function connectSocket(url: string, protocol: [string, string]): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    // Browsers cannot set headers on a socket, so the token travels as its subprotocol.
    const socket = new WebSocket(url, protocol);
    socket.binaryType = "arraybuffer";
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      fn();
    };
    const timer = window.setTimeout(() => {
      finish(() => {
        if (socket.readyState <= WebSocket.OPEN) socket.close();
        reject(new Error("Timed out connecting to Deepgram."));
      });
    }, SOCKET_CONNECT_TIMEOUT_MS);
    socket.addEventListener("open", () => finish(() => resolve(socket)), { once: true });
    socket.addEventListener(
      "error",
      () => finish(() => reject(new Error("Deepgram refused the connection."))),
      { once: true },
    );
    socket.addEventListener(
      "close",
      () => finish(() => reject(new Error("Deepgram closed the connection."))),
      { once: true },
    );
  });
}

async function openSocket(grant: LiveSpeechGrant, sampleRate: number): Promise<WebSocket> {
  const isJwt = grant.token.split(".").length === 3;
  const protocol: [string, string] = [isJwt ? "bearer" : "token", grant.token];
  const suffix = `&encoding=linear16&channels=1&sample_rate=${sampleRate}`;
  try {
    return await connectSocket(`${grant.url}${suffix}`, protocol);
  } catch (error) {
    // Accounts without EU host access fall back to Deepgram's global streaming endpoint.
    if (!grant.url.includes("api.eu.deepgram.com")) throw error;
    const globalUrl = grant.url.replace("api.eu.deepgram.com", "api.deepgram.com");
    return await connectSocket(`${globalUrl}${suffix}`, protocol);
  }
}

function readResult(data: unknown): { text: string; final: boolean } | null {
  if (typeof data !== "string") return null;
  let message: {
    type?: string;
    is_final?: boolean;
    channel?: { alternatives?: ReadonlyArray<{ transcript?: string }> };
  };
  try {
    message = JSON.parse(data) as typeof message;
  } catch {
    return null;
  }
  if (message.type !== "Results") return null;
  return {
    text: message.channel?.alternatives?.[0]?.transcript ?? "",
    final: message.is_final === true,
  };
}

/** Words appear in the composer while they are spoken; what may still change stays in the strip. */
export function LiveDictation(props: {
  environmentId: EnvironmentId;
  disabled: boolean;
  onText: (text: string) => void;
}) {
  const gt = useGT();
  const grant = useAtomCommand(shellEnvironment.liveSpeechGrant, { reportFailure: false });
  const [phase, setPhase] = useState<"idle" | "starting" | "listening">("idle");
  const [interim, setInterim] = useState("");
  const session = useRef<Session | null>(null);
  const waveRef = useRef<HTMLCanvasElement>(null);
  const analyser = useRef<AnalyserNode | null>(null);
  const addText = useStableCallback(props.onText);

  const close = () => {
    const current = session.current;
    session.current = null;
    analyser.current = null;
    if (current) {
      window.clearTimeout(current.stop);
      current.stream?.getTracks().forEach((track) => track.stop());
      void current.audio?.close();
      if (current.socket && current.socket.readyState <= WebSocket.OPEN) current.socket.close();
    }
    setInterim("");
    setPhase("idle");
  };
  const closeStable = useStableCallback(close);

  /** Deepgram still answers the last words after the microphone stops. */
  const finish = () => {
    const current = session.current;
    if (!current?.socket || current.socket.readyState !== WebSocket.OPEN) return close();
    current.stream?.getTracks().forEach((track) => track.stop());
    current.socket.send(JSON.stringify({ type: "CloseStream" }));
    // Left running, the five-minute limit would cut off a later dictation.
    window.clearTimeout(current.stop);
    current.stop = window.setTimeout(closeStable, 2_500);
  };

  const start = async () => {
    if (session.current) return;
    const current: Session = { socket: null, stream: null, audio: null, stop: 0 };
    session.current = current;
    setPhase("starting");
    const fail = (description: string) => {
      if (session.current !== current) return;
      close();
      toastManager.add({ type: "error", title: gt`Dictation did not start`, description });
    };
    try {
      const language = navigator.language.toLowerCase().startsWith("nl") ? "nl" : "multi";
      const [stream, granted] = await Promise.all([
        navigator.mediaDevices
          .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
          .catch(() => null),
        grant({ environmentId: props.environmentId, input: { language } }),
      ]);
      current.stream = stream;
      if (session.current !== current) {
        stream?.getTracks().forEach((track) => track.stop());
        return;
      }
      if (stream === null) return fail(gt`Allow the microphone for T3 Code and try again.`);
      if (granted._tag === "Failure") {
        const error = squashAtomCommandFailure(granted);
        return fail(error instanceof Error ? error.message : gt`An error occurred.`);
      }
      const audio = new AudioContext();
      current.audio = audio;
      if (audio.state === "suspended") {
        await audio.resume();
      }
      const socket = await openSocket(granted.value, audio.sampleRate).catch((error) => {
        fail(
          error instanceof Error && error.message
            ? error.message
            : gt`Deepgram refused the connection.`,
        );
        return null;
      });
      if (socket === null) return;
      if (session.current !== current) return socket.close();
      current.socket = socket;
      socket.addEventListener("message", (event) => {
        const result = readResult(event.data);
        if (result === null) return;
        if (result.final) {
          if (result.text !== "") addText(`${result.text} `);
          setInterim("");
        } else setInterim(result.text);
      });
      socket.addEventListener("close", closeStable, { once: true });
      const workletUrl = new URL("/pcm-tap.js", window.location.origin).href;
      await audio.audioWorklet.addModule(workletUrl);
      if (session.current !== current) return;
      const source = audio.createMediaStreamSource(stream);
      const tap = new AudioWorkletNode(audio, "pcm-tap");
      tap.port.onmessage = (event: MessageEvent<ArrayBuffer>) => {
        if (socket.readyState === WebSocket.OPEN) socket.send(event.data);
      };
      const meter = audio.createAnalyser();
      meter.fftSize = 512;
      source.connect(tap);
      source.connect(meter);
      analyser.current = meter;
      current.stop = window.setTimeout(() => finish(), MAX_MS);
      setPhase("listening");
    } catch (error) {
      fail(error instanceof Error && error.message ? error.message : gt`An error occurred.`);
    }
  };

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- releases the microphone when the composer goes away.
  useEffect(() => closeStable, [closeStable]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- draws the microphone level outside React.
  useEffect(() => {
    if (phase !== "listening") return;
    const levels: number[] = Array.from({ length: BARS }, () => 0);
    const samples = new Uint8Array(256);
    const timer = window.setInterval(() => {
      const canvas = waveRef.current;
      const context = canvas?.getContext("2d");
      if (!canvas || !context || !analyser.current) return;
      analyser.current.getByteTimeDomainData(samples);
      const peak = samples.reduce((top, value) => Math.max(top, Math.abs(value - 128)), 0) / 128;
      levels.push(Math.min(1, peak * 2.4));
      levels.shift();
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = getComputedStyle(canvas).color;
      levels.forEach((level, index) => {
        const height = Math.max(4, Math.round((level * canvas.height) / 4) * 4);
        context.fillRect(index * 8, (canvas.height - height) / 2, 4, height);
      });
    }, BAR_MS);
    return () => window.clearInterval(timer);
  }, [phase]);

  if (phase === "idle") {
    return (
      <Button
        type="button"
        size="icon-pill"
        variant="ghost"
        aria-label={gt`Start live dictation`}
        disabled={props.disabled}
        onPointerDown={(event) => event.preventDefault()}
        onClick={() => void start()}
      >
        <MicIcon />
      </Button>
    );
  }
  return (
    <div className="live-dictation" data-phase={phase}>
      <i>{phase === "starting" ? gt`Starting…` : interim}</i>
      <canvas ref={waveRef} width={BARS * 8} height={48} aria-hidden />
      <button
        type="button"
        aria-label={gt`Stop live dictation`}
        onPointerDown={(event) => event.preventDefault()}
        onClick={finish}
      >
        <span />
      </button>
    </div>
  );
}
