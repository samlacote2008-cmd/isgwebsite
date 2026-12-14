"use client";

import { useLayoutEffect, useRef } from "react";
import { createStoreCamera } from "@/lib/store-camera";
import { createLabelLayout, StoreLabels } from "./store-labels";

const TURN_SPEED = (2 * Math.PI) / 54;
const RELEASE_PAUSE = 1.2;

export function DotField({ night }: { night: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labels = useRef<HTMLUListElement>(null);
  const camera = useRef<ReturnType<typeof createStoreCamera> | null>(null);
  const motion = useRef({ yaw: Math.PI / 6, elevation: 0.052, seconds: 0, resumeAt: 0.65 });

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !labels.current) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const render = camera.current ??= createStoreCamera();
    const layout = createLabelLayout(labels.current);
    const slot = canvas.closest(".hero-slot")!;
    let frameWidth = 0, availableWidth = 0, above = 0, below = 0;
    const state = motion.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let frame = 0;
    let last = 0;
    let drag: { id: number; x: number; y: number; pendingScroll: boolean } | undefined;
    const draw = () => {
      const view = render(ctx, state.yaw, night, state.seconds, state.elevation);
      layout(view, frameWidth, availableWidth, above, below);
    };
    const canAnimate = () => visible && !document.hidden && !reduced.matches && !drag;
    const tick = (now: number) => {
      frame = 0;
      if (canAnimate()) {
        const delta = last ? Math.min(0.08, (now - last) / 1000) : 0;
        last = now;
        state.seconds += delta;
        // Smoothly accelerate for one second, without moving the camera
        // back to a fixed pose after a drag.
        const t = Math.max(0, Math.min(1, state.seconds - state.resumeAt));
        state.yaw -= TURN_SPEED * delta * t * t * (3 - 2 * t);
        frame = requestAnimationFrame(tick);
      }
      draw();
    };
    const syncPlayback = () => {
      cancelAnimationFrame(frame);
      last = 0;
      frame = canAnimate() ? requestAnimationFrame(tick) : 0;
    };
    const resize = () => {
      const { width, height, top, bottom } = canvas.getBoundingClientRect();
      if (width < 2 || height < 2) return;
      frameWidth = width;
      const room = slot.getBoundingClientRect();
      availableWidth = room.width - 24;
      above = top - room.top;
      below = room.bottom - bottom;
      // On short screens, leave vertical swipes available to scroll the page.
      canvas.style.touchAction = document.documentElement.scrollHeight > window.innerHeight
        ? "pan-y pinch-zoom" : "pinch-zoom";
      const dpr = Math.min(Math.max(window.devicePixelRatio, 2), 3);
      const w = Math.round(width * dpr), h = Math.round(height * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      draw();
    };
    const finish = () => {
      if (!drag) return;
      const { id } = drag;
      drag = undefined;
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      state.resumeAt = state.seconds + RELEASE_PAUSE;
      if (frame) draw();
      syncPlayback();
    };
    // A second finger, even outside the canvas, ends manipulation until a
    // fresh primary press. Never transfer a drag to a remaining finger.
    const interrupt = (event: PointerEvent) => {
      if (drag && event.pointerType === "touch" && !event.isPrimary) finish();
    };
    const start = (event: PointerEvent) => {
      if (drag || !event.isPrimary || event.button !== 0 || !frameWidth) return;
      canvas.setPointerCapture(event.pointerId);
      drag = {
        id: event.pointerId, x: event.clientX, y: event.clientY,
        pendingScroll: event.pointerType === "touch" && canvas.style.touchAction.includes("pan-y"),
      };
      syncPlayback();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== drag?.id) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (drag.pendingScroll) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 5) return;
        if (Math.abs(dy) > Math.abs(dx)) return finish();
        drag.pendingScroll = false;
      }
      state.yaw -= dx * 1.5 * Math.PI / frameWidth;
      state.elevation = Math.max(0.012, Math.min(0.82, state.elevation + dy * 1.7 / frameWidth));
      drag.x = event.clientX;
      drag.y = event.clientY;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const release = (event: PointerEvent) => {
      if (event.pointerId === drag?.id) finish();
    };
    const observer = new ResizeObserver(resize);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(canvas);
    observer.observe(slot);
    intersection.observe(canvas);
    document.addEventListener("visibilitychange", syncPlayback);
    reduced.addEventListener("change", syncPlayback);
    document.addEventListener("pointerdown", interrupt, true);
    canvas.addEventListener("pointerdown", start);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);
    canvas.addEventListener("lostpointercapture", release);
    return () => {
      observer.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      reduced.removeEventListener("change", syncPlayback);
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", interrupt, true);
      canvas.removeEventListener("pointerdown", start);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", release);
      canvas.removeEventListener("pointercancel", release);
      canvas.removeEventListener("lostpointercapture", release);
      if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
    };
  }, [night]);

  return (
    <div className="dot-frame">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Tech Store Empire: a glass storefront, trees, a Bugatti Chiron Pur Sport and a Koenigsegg Agera RS."
      />
      <StoreLabels list={labels} />
    </div>
  );
}
