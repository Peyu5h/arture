"use client";

import { type PointerEvent, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Viewport } from "../viewport";
import { Bar } from "./bar";
import { slidesOf, startAt } from "./deck";
import { goFull, heldFull, leaveFull, openPresenter, showing } from "./request";
import { runScreen } from "./screen";
import { bindKeys, Show, useShow } from "./show";

export function Stage({ vp, docId, from }: { vp: Viewport; docId: string; from: string }) {
  const [show, setShow] = useState<Show | null>(null);
  useEffect(() => {
    const leave = () => showing.stop();
    const at = startAt(slidesOf(vp.engine), from);
    const s = new Show(vp.engine, docId, "stage", at, leave);
    setShow(s);
    return () => {
      s.close();
      vp.setPage(s.view.at);
    };
  }, [vp, docId, from]);
  return createPortal(
    <div className="fixed inset-0 z-(--z-dialog) bg-black">
      {show && <Slides vp={vp} docId={docId} show={show} />}
    </div>,
    document.body,
  );
}

function Slides({ vp, docId, show }: { vp: Viewport; docId: string; show: Show }) {
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [full, setFull] = useState(!!document.fullscreenElement);
  const [awake, setAwake] = useState(true);
  const { at, black, typed } = useShow(show);

  const own = useRef({ leave: showing.stop, full: () => {}, window: () => {}, wake: () => {} });
  own.current.full = () => (document.fullscreenElement ? leaveFull() : goFull());
  own.current.window = () => void openPresenter(docId, show.view.at);

  useEffect(() => runScreen(host.current!, show, () => setReady(true)), [show]);
  useEffect(() => bindKeys(show, (a) => own.current[a]()), [show]);

  // the editor waits under the stage, out of reach
  useEffect(() => {
    const app = vp.canvas.closest<HTMLElement>("body > *");
    if (app) app.inert = true;
    root.current?.focus();
    const onFull = () => {
      setFull(!!document.fullscreenElement);
      if (!document.fullscreenElement && !heldFull()) showing.stop();
    };
    document.addEventListener("fullscreenchange", onFull);
    return () => {
      document.removeEventListener("fullscreenchange", onFull);
      if (app) app.inert = false;
      vp.canvas.focus();
    };
  }, [vp]);

  // the screen stays on through a long slide; the lock is lost whenever the tab is hidden
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    let over = false;
    const ask = async () => {
      if (document.visibilityState !== "visible") return;
      lock = await navigator.wakeLock?.request("screen").catch(() => undefined);
      if (over) void lock?.release();
    };
    void ask();
    document.addEventListener("visibilitychange", ask);
    return () => {
      over = true;
      document.removeEventListener("visibilitychange", ask);
      void lock?.release();
    };
  }, []);

  useEffect(() => {
    let timer = 0;
    const rest = () => {
      const el = bar.current;
      const over = matchMedia("(hover: hover)").matches && el?.matches(":hover");
      if (over || el?.querySelector(":focus-visible")) own.current.wake();
      else setAwake(false);
    };
    own.current.wake = () => {
      setAwake(true);
      clearTimeout(timer);
      timer = window.setTimeout(rest, 2500);
    };
    own.current.wake();
    return () => clearTimeout(timer);
  }, []);

  const last = useRef({ x: -1, y: -1 });
  const press = useRef<{ x: number; y: number } | null>(null);
  const onMove = (e: PointerEvent) => {
    const { x, y } = last.current;
    // going full screen moves a still pointer by nothing
    if (x >= 0 && Math.hypot(e.clientX - x, e.clientY - y) < 4) return;
    if (x >= 0) own.current.wake();
    last.current = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e: PointerEvent) => {
    const from = press.current;
    press.current = null;
    if (!from || e.button) return;
    const dx = e.clientX - from.x;
    const swipe = Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - from.y);
    if (e.pointerType !== "mouse") own.current.wake();
    show.act(swipe && dx > 0 ? "back" : "next");
  };

  const n = slidesOf(show.engine).findIndex((s) => s.id === at) + 1;
  return (
    <div
      ref={root}
      role="dialog"
      aria-modal
      aria-label="Presentation"
      tabIndex={-1}
      data-ready={ready}
      onPointerMove={onMove}
      onPointerDown={(e) => {
        press.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={onUp}
      onContextMenu={(e) => e.preventDefault()}
      className="absolute inset-0 touch-none select-none overflow-hidden text-white outline-none data-[awake=false]:cursor-none"
      data-awake={awake}
    >
      <div ref={host} aria-hidden className="absolute inset-0" />
      {black && <div aria-hidden className="absolute inset-0 bg-black" />}
      <p aria-live="polite" className="sr-only">
        {black ? "The screen is black" : `Slide ${n}. ${wordsOf(show, at)}`}
      </p>
      {!ready && (
        <p className="absolute inset-0 grid animate-in place-items-center text-sm text-white/60 delay-500 duration-300 fade-in-0 fill-mode-both">
          Getting the slides ready
        </p>
      )}
      {typed && (
        <p className="absolute bottom-20 left-1/2 -translate-x-1/2 rounded-md border border-white/15 bg-[#161614] px-4 py-1 text-2xl tabular-nums">
          {typed}
        </p>
      )}
      <Bar
        ref={bar}
        show={show}
        awake={awake}
        full={full}
        onFull={own.current.full}
        onWindow={own.current.window}
        onLeave={showing.stop}
      />
    </div>
  );
}

// what a slide says, for people who hear it
function wordsOf(show: Show, id: string) {
  const { store } = show.engine;
  return store
    .descendants(id)
    .flatMap((x) => {
      const n = store.get(x);
      return n?.type === "text" && n.visible ? [n.runs.map((r) => r.text).join("")] : [];
    })
    .join(" ")
    .slice(0, 600);
}
