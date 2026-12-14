import { useEffect, type RefObject } from "react";
import type { StoreView } from "@/lib/store-camera";

const assets = ["Tree", "Building", "Vehicle"] as const;

export function StoreLabels({ list }: { list: RefObject<HTMLUListElement | null> }) {
  useEffect(() => {
    const root = list.current;
    if (!root) return;
    let remaining = 3000;
    let started = 0;
    let timer: number | undefined;
    let visible = false;
    // Count viewing time, independent of animation time. This also reveals
    // the labels when automatic motion is disabled or the user holds a drag.
    const sync = () => {
      if (timer !== undefined) {
        clearTimeout(timer);
        remaining -= performance.now() - started;
        timer = undefined;
      }
      if (visible && !document.hidden) {
        started = performance.now();
        timer = window.setTimeout(() => {
          root.dataset.ready = "true";
          cleanup();
        }, remaining);
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    function cleanup() {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    }
    observer.observe(root);
    document.addEventListener("visibilitychange", sync);
    return cleanup;
  }, [list]);

  return (
    <ul ref={list} className="asset-labels" aria-label="Scene assets">
      {assets.map(name => (
        <li key={name}>
          <svg aria-hidden="true" width="100%" height="100%">
            <line stroke="currentColor" strokeOpacity="0.58" strokeWidth="0.8" />
            <circle r="2.5" fill="currentColor" stroke="var(--background)" strokeWidth="1" />
          </svg>
          <span>
            <span>Asset:</span> {name}
            <small><span>Points:</span> <b className="font-normal" /></small>
          </span>
        </li>
      ))}
    </ul>
  );
}

// Coordinates are fractions of frame width, just like the renderer. Only
// write transforms and SVG geometry here; no layout reads during the orbit.
export function createLabelLayout(root: HTMLUListElement) {
  const [tree, building, vehicle] = Array.from(root.children, item => {
    const line = item.querySelector("line")!;
    const dot = item.querySelector("circle")!;
    const box = item.querySelector("span")!;
    const value = item.querySelector("b")!;
    let count = 0;
    return (x: number, y: number, endX: number, endY: number, points: number, below = false) => {
      if (!points) {
        item.setAttribute("hidden", "");
        return;
      }
      item.removeAttribute("hidden");
      if (count !== points) {
        count = points;
        value.textContent = points.toLocaleString("en-US");
      }
      box.style.transform = `translate(${x}px,${y}px) translate(-50%,${below ? 0 : -100}%)`;
      line.setAttribute("x1", String(x));
      line.setAttribute("y1", String(y));
      line.setAttribute("x2", String(endX));
      line.setAttribute("y2", String(endY));
      dot.setAttribute("cx", String(endX));
      dot.setAttribute("cy", String(endY));
    };
  });
  let side = 0;
  return (view: StoreView, width: number, space: number, above: number, below: number) => {
    const tx = view.tree.x * width, bx = view.building.x * width;
    const vx = view.vehicle.x * width;
    if (!side || Math.abs(tx - bx) > 5) side = tx < bx ? -1 : 1;
    const edge = (width - space) / 2 + 54;
    const clamp = (x: number) => Math.max(edge, Math.min(width - edge, x));
    const spread = Math.min(0.12 * width, 72);
    const gap = Math.min(60, 0.105 * width);
    const top = view.top * width, bottom = view.bottom * width;
    // Preserve room for both lines of text at the steepest camera tilt.
    const margin = width < 300 ? 43 : 47;
    const topLimit = margin - above, bottomLimit = width * 0.6 + below - margin;
    // Resolve the entire pair, not just the label nearest the viewport edge.
    const separation = 112;
    const preferred = clamp(bx - side * spread);
    const treeX = clamp(preferred + side * Math.max(separation, side * (tx - preferred) + spread));
    const roofX = treeX - side * Math.max(separation, side * (treeX - preferred));
    const y = Math.round(Math.max(topLimit, top - gap));
    const roofY = view.building.y * width;
    building(roofX, y, bx, roofY, roofY > y + 3 ? view.building.count : 0);
    const ty = Math.round(Math.max(topLimit, Math.min(top - 8, y + gap * 0.52)));
    tree(treeX, ty, tx, view.tree.y * width, view.tree.y * width > ty + 6 ? view.tree.count : 0);
    const vy = Math.round(Math.min(bottomLimit, bottom + gap));
    vehicle(clamp(vx + (vx - width / 2) * 0.42), vy, vx, view.vehicle.y * width,
      view.vehicle.weight && view.vehicle.y * width < vy - 6 ? view.vehicle.count : 0, true);
  };
}
