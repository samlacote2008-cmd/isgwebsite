import { carPoints } from "./sports-cars";

// X runs along the street, Y is up, and +Z points out of the shop.
type Position = [x: number, y: number, z: number];
export type Dot = [...Position, strength: number, normal?: Position];
type Volume = { min: Position; max: Position; transmission: number; glass?: boolean };

function drawing() {
  const dots: Dot[] = [];
  const volumes: Volume[] = [];
  const occupied = new Set<string>();
  function dot(x: number, y: number, z: number, strength: number, normal?: Position) {
    const key = `${Math.round(x / 2)},${Math.round(y / 2)},${Math.round(z / 2)}`;
    if (occupied.has(key)) return;
    occupied.add(key);
    dots.push([x, y, z, strength, normal]);
  }

  function edge(a: Position, b: Position, strength: number, spacing = 6) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const n = Math.max(1, Math.round(Math.hypot(dx, dy, dz) / (spacing * 0.68)));
    for (let i = 0; i <= n; i++) {
      dot(a[0] + dx * i / n, a[1] + dy * i / n, a[2] + dz * i / n, strength);
    }
  }

  // Outline each of the twelve edges once. Sample the six faces more
  // sparsely, leaving room for light between the rows even in profile.
  function box(min: Position, max: Position, strength: number, pitch: number, transmission = 0.06) {
    volumes.push({ min, max, transmission });
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3, v = (axis + 2) % 3;
      for (const a of [min, max]) {
        for (const b of [min, max]) {
          const p: Position = [...min];
          p[u] = a[u];
          p[v] = b[v];
          const q: Position = [...p];
          q[axis] = max[axis];
          edge(p, q, strength, 7.2);
        }
        const cols = Math.round((max[u] - min[u]) / (pitch * 0.68));
        const rows = Math.round((max[v] - min[v]) / (pitch * 0.68));
        const p: Position = [...a];
        for (let j = 1; j < rows; j++) {
          p[v] = min[v] + (max[v] - min[v]) * j / rows;
          for (let i = 1; i < cols; i++) {
            p[u] = min[u] + (max[u] - min[u]) * i / cols;
            dot(...p, strength * (axis === 1 ? 0.3 : 0.55));
          }
        }
      }
    }
  }
  return { dots, volumes, dot, edge, box };
}

type Drawing = ReturnType<typeof drawing>;

function canopy({ edge, dot, volumes }: Drawing) {
  // Concentric quarter circles join the rolled lip to the timber soffit.
  // The corner centers stay put as the radius steps in around the rim.
  const corners = [[365, -91], [-115, -91], [-115, -289], [365, -289]];
  for (const [y, radius, alpha] of [[332, 100, 0.98], [324, 104, 0.9], [315, 96, 0.84], [312, 77, 0.55]]) {
    const steps = Math.round(Math.PI * radius / 8);
    for (let i = 0; i < corners.length; i++) {
      const [x, z] = corners[i];
      const [nextX, nextZ] = corners[(i + 1) % 4];
      for (let j = 0; j < steps; j++) {
        const a = (i + j / steps) * Math.PI / 2;
        const u = Math.cos(a), v = Math.sin(a);
        dot(x + radius * u, y, z + radius * v, alpha, [u, 0, v]);
      }
      const a = (i + 1) * Math.PI / 2;
      const dx = radius * Math.cos(a), dz = radius * Math.sin(a);
      edge([x + dx, y, z + dz], [nextX + dx, y, nextZ + dz], alpha);
    }
  }
  volumes.push({ min: [-202, 315, -326], max: [452, 332, -54], transmission: 0.04 });
  volumes.push({ min: [-115, 315, -385], max: [365, 332, 5], transmission: 0.04 });
  for (let x = -187; x <= 437; x += 12) {
    const offset = Math.max(0, Math.abs(x - 125) - 240);
    const half = 99 + Math.sqrt(88 ** 2 - offset ** 2);
    for (let z = -half; z < half; z += 15) {
      dot(x, 333, z - 190, 0.38, [0, 1, 0]);
      dot(x, 314, z - 190, 0.49, [0, -1, 0]);
    }
  }
  for (let x = -115; x <= 365; x += 80) {
    edge([x, 312, -359], [x, 312, -21], 0.6, 8);
    for (const z of [-321, -181, -46]) {
      for (const dx of [-4, 4]) dot(x + dx, 309, z, 1);
    }
  }
}

function store(scene: Drawing) {
  const { box, edge, volumes } = scene;
  canopy(scene);
  box([-193, 0, -363], [443, 22, 1], 0.62, 39);
  for (const x of [-153, 355]) {
    for (const z of [-330, -103]) {
      box([x, 22, z], [x + 48, 315, z + 64], 0.94, 11);
    }
  }

  // The curtain wall sits behind the piers. Its floor-to-ceiling fins
  // carry through the mezzanine, with a break for the double doors.
  volumes.push({ min: [-136, 22, -313], max: [386, 312, -69], transmission: 0.16, glass: true });
  for (const z of [-313, -69]) {
    for (let x = -49; x <= 299; x += 58) {
      edge([x, 22, z], [x, 312, z], 0.73, 6.7);
      for (const y of [29, 154, 302]) edge([x - 5, y, z], [x + 5, y, z], 0.89, 5);
    }
    // Recessed fins and a faint, regular screen of reflections on the glass.
    for (let x = -107; x < 350; x += 58) {
      for (let y = 32; y < 305; y += 8) {
        if (z === -69 && x >= 67 && x < 183 && y < 154) continue;
        for (let u = 9; u < 56; u += 10) {
          const glint = Math.cos((x + u - y * 0.32) / 32);
          scene.dot(x + u, y, z, 0.23 + 0.085 * glint);
        }
      }
    }
    edge([-105, 22, z], [355, 22, z], 0.87);
    edge([-105, 307, z], [355, 307, z], 0.74);
  }
  for (const x of [-136, 386]) {
    for (const z of [-225, -184, -143]) edge([x, 22, z], [x, 312, z], 0.71, 7);
    edge([x, 22, -266], [x, 22, -103], 0.74);
  }

  // Recessed gallery, balustrade and paired interior supports.
  box([-108, 144, -304], [358, 156, -139], 0.83, 36);
  edge([-108, 188, -139], [358, 188, -139], 0.76);
  for (let x = -100; x <= 350; x += 30) edge([x, 156, -139], [x, 188, -139], 0.61, 8);
  for (const x of [-10, 260]) {
    for (const dx of [-7, 7]) edge([x + dx, 22, -151], [x + dx, 312, -151], 0.82);
    for (const dx of [-26, 26]) edge([x + dx, 22, -111], [x + dx, 60, -111], 0.72);
    edge([x - 33, 60, -111], [x + 33, 60, -111], 0.92, 5);
  }
  for (const x of [67, 183]) {
    edge([x, 22, -54], [x, 144, -54], 0.97, 5);
    edge([x, 144, -139], [x, 144, -41], 0.82);
  }
  for (const x of [118, 132]) edge([x, 62, -50], [x, 92, -50], 0.96, 5);
  edge([60, 144, -41], [190, 144, -41], 0.98, 5);
  edge([60, 151, -41], [190, 151, -41], 0.84, 5);
  for (let step = 0; step < 3; step++) {
    const y = 22 - step * 5;
    const z = 12 + step * 13;
    edge([-4, y, z], [254, y, z], 0.8);
    for (const x of [-4, 254]) edge([x, y, z], [x, y, z - 12], 0.67);
  }
}

type Lobe = [center: Position, radii: Position];

// Overlapping leaf pads form one crown. Sample only the outer skin, not
// the hidden portions where the lobes intersect. Each has a slightly
// different contour, but no random scattering between the surface rows.
function foliage({ dot }: Drawing, lobes: Lobe[], pitch: number, phase: number) {
  const power = (v: number, exponent: number) => Math.sign(v) * Math.abs(v) ** exponent;
  lobes.forEach(([[cx, cy, cz], [rx, ry, rz]], k) => {
    const rows = Math.max(4, Math.round(ry * 2.7 / pitch));
    for (let row = 0; row < rows; row++) {
      const latitude = Math.PI * ((row + 0.5) / rows - 0.5);
      const cross = Math.cos(latitude) ** 0.78;
      const cols = Math.max(5, Math.round(cross * Math.PI * (rx + rz) / pitch));
      for (let j = 0; j < cols; j++) {
        const theta = (j + (row % 2) / 2) * 2 * Math.PI / cols + phase;
        const u = Math.cos(theta), v = Math.sin(theta);
        const r = cross * (1 + 0.07 * Math.cos(3 * theta + k) + 0.045 * Math.sin(5 * theta - phase));
        const x = cx + rx * r * power(u, 0.86);
        const y = cy + ry * (power(Math.sin(latitude), 0.77) + 0.09 * Math.sin(2 * theta + k) * cross);
        const z = cz + rz * r * power(v, 0.86);
        const buried = lobes.some(([[a, b, c], [w, h, d]], i) =>
          i !== k && ((x - a) / w) ** 2 + ((y - b) / h) ** 2 + ((z - c) / d) ** 2 < 1.06);
        if (!buried) dot(x, y, z, 0.59 + row / rows * 0.27, [u * cross, Math.sin(latitude), v * cross]);
      }
    }
  });
}

function tree(scene: Drawing, x: number, z: number, h: number, phase: number) {
  const at = (u: number, v: number, w: number): Position => [x + u * h, v * h, z + w * h];
  const lean = 0.055 * Math.cos(phase);
  const fork = at(lean, 0.43, 0.018);
  // Several narrow strips taper from the root into the fork.
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    const u = Math.cos(a), v = Math.sin(a);
    const joint = at(0.032 * u, 0.25, 0.032 * v);
    scene.edge(at(0.053 * u, 0, 0.053 * v), joint, 0.63, 7);
    scene.edge(joint, at(lean + 0.017 * u, 0.43, 0.018 + 0.017 * v), 0.74, 7);
  }
  const lobes: Lobe[] = [
    [at(lean, 0.86, 0), [h * 0.206, h * 0.165, h * 0.177]],
  ];
  for (let i = 0; i < 4; i++) {
    const theta = phase + i * Math.PI / 2;
    const u = Math.cos(theta), v = Math.sin(theta);
    const joint = at(lean + 0.12 * u, 0.54, 0.12 * v);
    const tip = at(lean + 0.215 * u, 0.70 + 0.089 * Math.sin(theta + phase), 0.174 * v);
    scene.edge(fork, joint, 0.71);
    scene.edge(joint, tip, 0.61);
    const r = h * (0.177 + 0.029 * Math.cos(theta * 3));
    lobes.push([tip, [r * 1.18, r * 0.84, r]]);
  }
  foliage(scene, lobes, 6.15, phase);
}

function planter(scene: Drawing, x: number, z: number, height: number) {
  for (const [y, r] of [[22, 15], [39, 20], [44, 20]]) {
    for (let j = 0; j < 16; j++) {
      const a = j * Math.PI / 8;
      scene.dot(x + r * Math.cos(a), y, z + r * Math.sin(a), 0.77);
    }
  }
  scene.edge([x, 42, z], [x, height, z], 0.85);
  const lobes: Lobe[] = [];
  for (let i = 0; i < 4; i++) {
    const r = 21 - i * 2.5;
    lobes.push([[x + 4 * Math.cos(i * 3), 76 + i * (height - 76) / 3, z + 3 * Math.sin(i)], [r, r * 1.18, r]]);
  }
  foliage(scene, lobes, 6.3, x);
}

function street({ edge, dot }: Drawing) {
  for (const y of [0, 9]) edge([-552, y, 78], [552, y, 78], 0.58, 7.5);
  edge([-552, 9, 51], [552, 9, 51], 0.34, 9);
  for (let x = -540; x <= 540; x += 60) edge([x, 9, 51], [x, 9, 78], 0.32, 8);
  for (let x = -528; x < 500; x += 186) {
    edge([x, 0, 315], [x + 104, 0, 315], 0.61, 7);
  }
  for (let x = -368; x < 367; x += 246) {
    edge([x, 0, 417], [x + 106, 0, 417], 0.52, 7);
  }
  for (let x = -520; x <= 520; x += 26) {
    for (let z = -360; z <= 440; z += 32) {
      if (z < 20 && x >= -190 && x <= 440) continue;
      if (Math.abs(x) + Math.abs(z) > 780) continue;
      const taper = Math.min(1, (620 - Math.abs(x)) / 185, (505 - Math.abs(z)) / 160);
      dot(x, 0, z, 0.36 * taper);
    }
  }
}

function park(scene: Drawing, kind: "chiron" | "agera", center: number, length: number) {
  const direction = kind === "chiron" ? -1 : 1;
  const lane = 215;
  const world = (x: number, y: number, z: number): Position =>
    [center + direction * x * length, y * length, lane + direction * z * length];
  // Give the original landmarks priority over interpolated samples in the
  // spatial de-duplicator, especially the LEDs, grilles and wheel spokes.
  const model = carPoints(kind);
  for (const [x, y, z, strength] of model) {
    scene.dot(...world(x, y, z), Math.min(1, strength * 1.18));
  }
  // The model alternates mirrored flanks. Only fill gaps in contours;
  // leave the tightest details at their authored spacing.
  const previous = new Map<number, Position>();
  for (const [x, y, z, strength] of model) {
    const p = world(x, y, z);
    const key = z < 0 ? -strength : strength;
    const last = previous.get(key);
    if (last) {
      const distance = Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]);
      if (distance > 5 && distance < length * 0.037) scene.edge(last, p, strength * 0.68, 5);
    }
    previous.set(key, p);
  }
  // Curved windscreen, side glazing, hood and rear deck. Use the same local
  // frame and dimensions as the body contour, mirrored for the left car.
  const chiron = kind === "chiron";
  const windshield = chiron ? 0.19 : 0.152;
  const roof = chiron ? 0.039 : 0.054;
  const top = chiron ? 0.246 : 0.235;
  const nose = chiron ? 0.132 : 0.083;
  const surface = (x: number, y: number, z: number, alpha: number) =>
    scene.dot(...world(x, y, z), alpha);
  for (let i = 1; i < 16; i++) {
    const t = i / 16;
    const arch = Math.sin(Math.PI * t) * (chiron ? 0.009 : 0.016);
    const deck = chiron ? t : t ** 2;
    for (let j = -9; j <= 9; j++) {
      const v = j / 10;
      const bow = 1 - v ** 2;
      // The Agera has wraparound glass. Its brow bows much farther forward
      // than the Chiron's, and the hood picks up the same curve at the cowl.
      const brow = roof + bow * (chiron ? 0.024 : 0.093);
      const lower = windshield + (chiron ? 0.049 * bow : 0.134 * (1 - v ** 4));
      const cowl = 0.165 - bow * (chiron ? 0.006 : 0.013);
      const upper = top + bow * (chiron ? 0.005 : 0.009);
      surface(brow + (lower - brow) * t, upper + (cowl - upper) * t,
        v * (0.12 + t * 0.05), 0.16 + 0.085 * bow);
      const ridge = chiron ? j === 0 : Math.abs(j) === 6;
      surface(lower + (0.484 - lower) * t, cowl + (nose - cowl) * t + arch * (ridge ? 1.3 : bow),
        v * (0.16 - (chiron ? 0.084 : 0.062) * t), ridge ? 0.56 : 0.24);
      surface(-0.449 + t * 0.32, 0.17 + deck * (top - 0.17) + 0.006 * bow,
        v * 0.112, chiron && j === 0 ? 0.56 : 0.19);
    }
    for (const side of [-1, 1]) {
      for (let j = 1; j < 15; j++) {
        const left = -0.114 - t * 0.063;
        surface(left + (roof + t * (windshield - roof) - left) * j / 15,
          top + (0.162 - top) * t, side * (0.12 + 0.057 * t), 0.23);
      }
    }
  }
  // Inset hull and cabin occluders keep far wheels and window rims from
  // printing through the body at the opposite end of the orbit.
  for (const [halfLength, bottom, top, halfWidth] of [[0.43, 0.033, 0.135, 0.16], [0.15, 0.135, 0.213, 0.1]]) {
    scene.volumes.push({
      min: [center - length * halfLength, length * bottom, lane - length * halfWidth],
      max: [center + length * halfLength, length * top, lane + length * halfWidth],
      transmission: 0.07,
    });
  }
}

export function createStoreScene() {
  const scene = drawing();
  // Keep references into the actual point cloud for the callouts. These
  // subsets share the model's perspective and occlusion tests, even edge-on.
  function landmark(build: () => void, include: (point: Dot) => boolean) {
    const indices: number[] = [];
    const start = scene.dots.length;
    build();
    for (let i = start; i < scene.dots.length; i++) {
      if (include(scene.dots[i])) indices.push(i);
    }
    return { indices, count: scene.dots.length - start };
  }
  const roof = landmark(() => store(scene), p => p[1] === 324);
  tree(scene, -498, 25, 171, 0.55);
  const west = landmark(() => tree(scene, -397, -53, 249, 2.6), p => p[1] > 186);
  tree(scene, -303, -164, 164, 1.2);
  const east = landmark(() => tree(scene, 515, -146, 214, 0.3), p => p[1] > 160);
  planter(scene, -61, -47, 160);
  planter(scene, 314, -47, 174);
  street(scene);
  // Pin the leader to the lower body, clear of the headlamp contours.
  const body = (p: Dot) => p[1] < 30 && p[3] >= 0.6;
  const chiron = landmark(() => park(scene, "chiron", -191, 348), body);
  const agera = landmark(() => park(scene, "agera", 253, 388), body);
  return { dots: scene.dots, volumes: scene.volumes, landmarks: { roof, west, east, chiron, agera } };
}
