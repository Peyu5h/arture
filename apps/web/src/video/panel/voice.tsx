import { Button } from "@arture/ui";
import { clock } from "@arture/video";
import { Mic, Square } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Recorder } from "../recorder";
import type { Session } from "../session";

const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;
const BARS = 48;

// a voice spoken over the video
export function VoicePanel({ session }: { session: Session }) {
  const [recorder] = useState(() => new Recorder(session));
  const take = useSyncExternalStore(recorder.subscribe, recorder.get, recorder.get);
  const [aloud, setAloud] = useState(false);
  // leaving the panel ends it, and what was said is kept
  useEffect(() => () => recorder.stop(), [recorder]);
  if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices)
    return (
      <p className="p-4 text-fg-muted text-xs">
        This browser cannot record. A current Chrome, Edge, Firefox or Safari can.
      </p>
    );
  const idle = take.at === "idle";
  const busy = take.at === "asking" || take.at === "saving";
  return (
    <div className="space-y-3 border-border border-t p-3">
      <p className="text-fg-muted text-xs">
        Go to where you want to start. The video plays while you speak, and your voice lands on a
        track of its own.
      </p>
      <Meter recorder={recorder} on={take.at === "counting" || take.at === "recording"} />
      <p aria-live="polite" className="text-center text-sm tabular-nums">
        {take.at === "counting" ? (
          `Starting in ${take.left}`
        ) : take.at === "recording" ? (
          <Since at={take.since} />
        ) : take.at === "asking" ? (
          "Allow the microphone"
        ) : take.at === "saving" ? (
          "Saving"
        ) : (
          <span className="text-fg-subtle">Ready</span>
        )}
      </p>
      {idle ? (
        <Button variant="primary" className="w-full" onClick={() => void recorder.start(aloud)}>
          <Mic {...ic} />
          Record
        </Button>
      ) : (
        <Button className="w-full" disabled={busy} onClick={() => recorder.stop()}>
          <Square {...ic} className="fill-current" />
          {take.at === "recording" ? "Stop" : "Cancel"}
        </Button>
      )}
      <label className="flex items-start gap-2 text-fg-muted text-xs">
        <input
          type="checkbox"
          checked={aloud}
          disabled={!idle}
          onChange={(e) => setAloud(e.target.checked)}
          className="mt-0.5 size-3.5 accent-fg"
        />
        Hear the video while recording. Wear headphones, or the microphone hears it too.
      </label>
      {idle && take.error && (
        <p role="alert" className="text-danger-text text-xs">
          {take.error}
        </p>
      )}
    </div>
  );
}

function Since({ at }: { at: number }) {
  const [, again] = useState(0);
  useEffect(() => {
    const id = setInterval(() => again((n) => n + 1), 200);
    return () => clearInterval(id);
  }, []);
  return <>{clock((performance.now() - at) / 1000)}</>;
}

// the last few seconds of loudness, drawn straight on a canvas
function Meter({ recorder, on }: { recorder: Recorder; on: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const past: number[] = Array(BARS).fill(0);
    const draw = () => {
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = getComputedStyle(canvas).color;
      past.forEach((v, i) => {
        const tall = Math.max(2, v * h);
        ctx.fillRect((i * w) / BARS, (h - tall) / 2, w / BARS / 2, tall);
      });
    };
    draw();
    if (!on) return;
    const id = setInterval(() => {
      past.push(recorder.level());
      past.shift();
      draw();
    }, 60);
    return () => clearInterval(id);
  }, [recorder, on]);
  return (
    <canvas ref={ref} width={552} height={96} aria-hidden className="h-12 w-full text-fg-muted" />
  );
}
