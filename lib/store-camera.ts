import { createStoreScene, type Dot } from "./store-scene";

const DISTANCE = 1320;
const TARGET_Y = 126;
const FRAME_WIDTH = 1200;
const FRAME_HEIGHT = 720;
const CELL = 2.4;

// Each dot spans only a few backing pixels. Blend its circular footprint
// directly into one reusable image instead of tessellating 13k canvas paths.
function stamp(image: ImageData, x: number, y: number, radius: number, opacity: number, ink: number) {
  const { data, width } = image;
  const outer = radius + 0.5;
  // The camera keeps a 32-unit margin on all sides, including during motion.
  const right = Math.floor(x + radius), bottom = Math.floor(y + radius);
  for (let row = Math.floor(y - radius); row <= bottom; row++) {
    const dy = row + 0.5 - y;
    for (let col = Math.floor(x - radius); col <= right; col++) {
      const dx = col + 0.5 - x;
      const d2 = dx * dx + dy * dy;
      if (d2 >= outer * outer) continue;
      const coverage = Math.min(1, outer - Math.sqrt(d2));
      const i = (row * width + col) * 4;
      data[i] = data[i + 1] = data[i + 2] = ink;
      data[i + 3] += (255 - data[i + 3]) * coverage * opacity;
    }
  }
}

// Reuse the projection and visibility buffers between pointer moves.
export function createStoreCamera() {
  const { dots, volumes, landmarks } = createStoreScene();
  const projected = new Float32Array(dots.length * 4);
  const projectionIndex = new Int32Array(dots.length);
  const visible = new Int32Array(dots.length);
  const cells = new Int32Array((FRAME_WIDTH / CELL) * (FRAME_HEIGHT / CELL));
  const phases = new Float32Array(dots.length);
  const seed = dots.map(([x, y, z]) => x * 0.31 + y * 0.21 + z * 0.53);
  const bounds = volumes.map(() => ({ left: 0, right: 0, top: 0, bottom: 0 }));
  let image: ImageData;

  // Use the visible surface, not the object's origin (which can be buried
  // behind a pier). Average before screen thinning so small dots trading
  // places in a pixel don't make the leaders tremble.
  function anchor({ indices, count }: typeof landmarks.west) {
    let x = 0, y = 0, weight = 0;
    for (const index of indices) {
      const i = projectionIndex[index];
      if (i < 0) continue;
      const w = (projected[i + 3] * projected[i + 2]) ** 2;
      x += projected[i] * w;
      y += projected[i + 1] * w;
      weight += w;
    }
    const scale = (weight || 1) * FRAME_WIDTH;
    return { x: x / scale, y: y / scale, weight: weight / indices.length, count };
  }

  // Keep following the same instance until the other comes clearly into
  // view, rather than oscillating between similarly visible objects.
  let followWest = true;
  let followAgera = true;

  // Segment/box intersection. Only material between the eye and the point
  // attenuates it, so near faces remain clear and glass stays translucent.
  function visibility(point: Dot, ex: number, ey: number, ez: number, u: number, v: number) {
    const x = point[0], y = point[1], z = point[2], normal = point[4];
    let strength = point[3];
    if (normal) {
      const facing = ((ex - x) * normal[0] + (ey - y) * normal[1] + (ez - z) * normal[2]) / DISTANCE;
      if (facing < -0.05) return 0;
      // Accentuate the silhouette where a rounded surface turns away.
      strength *= 1 - 0.4 * Math.min(1, Math.max(0, facing));
    }
    const dx = 1 / (x - ex || 1e-8);
    const dy = 1 / (y - ey || 1e-8);
    const dz = 1 / (z - ez || 1e-8);
    if (strength < 0.08) return 0;
    for (let i = 0; i < volumes.length; i++) {
      const b = bounds[i];
      if (u < b.left || u > b.right || v < b.top || v > b.bottom) continue;
      const { min, max, transmission, glass } = volumes[i];
      const x0 = (min[0] - ex) * dx, x1 = (max[0] - ex) * dx;
      const y0 = (min[1] - ey) * dy, y1 = (max[1] - ey) * dy;
      const z0 = (min[2] - ez) * dz, z1 = (max[2] - ez) * dz;
      const enter = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0);
      const exit = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), 1);
      if (exit - enter > 0.001) {
        // Interior details near the window stay visible; the far wall fades.
        strength *= glass ? transmission ** Math.min(1, (exit - enter) * DISTANCE / 240) : transmission;
      }
      if (strength < 0.08) return 0;
    }
    return strength;
  }

  return function render(ctx: CanvasRenderingContext2D, yaw: number, night: boolean, seconds: number, elevation = 0.052) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const horizontal = Math.cos(elevation), up = Math.sin(elevation);
    const ex = DISTANCE * horizontal * s;
    const ey = TARGET_Y + DISTANCE * up;
    const ez = DISTANCE * horizontal * c;
    // All geometry and label anchors share this projection.
    // Reuse a single result rather than allocating an object for every dot.
    let u = 0, v = 0, perspective = 0;
    function project(x: number, y: number, z: number) {
      const forward = x * s + z * c;
      const altitude = y - TARGET_Y;
      perspective = DISTANCE / (DISTANCE - forward * horizontal - altitude * up);
      u = (x * c - z * s) * perspective;
      v = (forward * up - altitude * horizontal) * perspective;
    }
    // Reject rays outside each projected box before testing its six faces.
    for (let i = 0; i < volumes.length; i++) {
      const { min, max } = volumes[i];
      const b = bounds[i];
      b.left = b.top = Infinity;
      b.right = b.bottom = -Infinity;
      for (let corner = 0; corner < 8; corner++) {
        project((corner & 1 ? max : min)[0], (corner & 2 ? max : min)[1], (corner & 4 ? max : min)[2]);
        b.left = Math.min(b.left, u);
        b.right = Math.max(b.right, u);
        b.top = Math.min(b.top, v);
        b.bottom = Math.max(b.bottom, v);
      }
    }
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    let count = 0;
    projectionIndex.fill(-1);
    for (let index = 0; index < dots.length; index++) {
      const point = dots[index];
      project(point[0], point[1], point[2]);
      // Frame from all points, not just visible ones. Occlusion changes
      // therefore never cause a jump in position or zoom during the orbit.
      left = Math.min(left, u);
      right = Math.max(right, u);
      top = Math.min(top, v);
      bottom = Math.max(bottom, v);
      const opacity = visibility(point, ex, ey, ez, u, v) * (perspective >= 1 ? 1 : perspective ** 1.45);
      if (opacity < 0.07) continue;
      projectionIndex[index] = count;
      phases[count / 4] = seed[index];
      projected[count++] = u;
      projected[count++] = v;
      projected[count++] = perspective;
      projected[count++] = opacity;
    }

    const fit = Math.min(1, (FRAME_WIDTH - 64) / (right - left), (FRAME_HEIGHT - 64) / (bottom - top));
    const offsetX = (FRAME_WIDTH - (left + right) * fit) / 2;
    const offsetY = (FRAME_HEIGHT - (top + bottom) * fit) / 2;
    // Retain one representative per small screen cell when samples line up
    // end-on. Otherwise an edge seen down its length becomes a solid streak.
    cells.fill(-1);
    let used = 0;
    for (let i = 0; i < count; i += 4) {
      const x = projected[i] * fit + offsetX;
      const y = projected[i + 1] * fit + offsetY;
      projected[i] = x;
      projected[i + 1] = y;
      const key = Math.floor(y / CELL) * (FRAME_WIDTH / CELL) + Math.floor(x / CELL);
      const old = cells[key];
      if (old < 0) visible[used++] = key;
      else if (projected[old + 2] * projected[old + 3] >= projected[i + 2] * projected[i + 3]) continue;
      cells[key] = i;
    }

    const { width, height } = ctx.canvas;
    if (!image || image.width !== width || image.height !== height) {
      image = ctx.createImageData(width, height);
    } else {
      image.data.fill(0);
    }
    const scale = width / FRAME_WIDTH;
    // Phase follows a fixed world-space sample, never a screen bin.
    for (let j = 0; j < used; j++) {
      const i = cells[visible[j]];
      const phase = phases[i / 4];
      const pulse = Math.sin(phase + seconds * 2.1);
      const alpha = Math.min(1, projected[i + 3] * (1 + pulse * 0.12));
      const x = (projected[i] + 0.35 * pulse) * scale;
      const y = (projected[i + 1] + 0.43 * Math.sin(phase * 1.31 + seconds * 1.66)) * scale;
      const radius = scale * Math.min(1.51, 1.23 * Math.sqrt(projected[i + 2]));
      stamp(image, x, y, radius, alpha, night ? 255 : 0);
    }
    ctx.putImageData(image, 0, 0);
    ctx.canvas.dataset.points = String(used);
    if (!ctx.canvas.dataset.scenePoints) ctx.canvas.dataset.scenePoints = String(dots.length);

    // Follow the upper silhouette of the fascia, including when the camera
    // rises above the roof and the far edge becomes the higher one.
    project(125, 324, -190);
    const roofX = u;
    let roofY = Infinity;
    for (const index of landmarks.roof.indices) {
      const p = dots[index];
      project(p[0], p[1], p[2]);
      if (Math.abs(u - roofX) < 9) roofY = Math.min(roofY, v);
    }
    const west = anchor(landmarks.west), east = anchor(landmarks.east);
    const agera = anchor(landmarks.agera), chiron = anchor(landmarks.chiron);
    followWest = west.weight >= east.weight * (followWest ? 0.23 : 0.55);
    followAgera = agera.weight >= chiron.weight * (followAgera ? 0.36 : 2.8);
    return {
      building: {
        x: (roofX * fit + offsetX) / FRAME_WIDTH, y: (roofY * fit + offsetY) / FRAME_WIDTH,
        count: landmarks.roof.count, weight: 1,
      },
      tree: followWest ? west : east,
      vehicle: followAgera ? agera : chiron,
      top: (top * fit + offsetY) / FRAME_WIDTH,
      bottom: (bottom * fit + offsetY) / FRAME_WIDTH,
    };
  };
}

export type StoreView = ReturnType<ReturnType<typeof createStoreCamera>>;
