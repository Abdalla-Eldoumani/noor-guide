// One room. The wall we look at is z = 0, x runs to the right, y up, and z out
// towards us. There is a window in each side wall, both out of the picture, so
// morning light comes from the right and evening light from the left. They sit
// high, as in a stairwell, which leaves plain wall under the light for words.

export const ROOM = { width: 4.6, height: 5.2, depth: 4.2 };

// The sun is this wide seen from here, as a radius in radians.
const SUN_RADIUS = 0.00466;

// Two casements that meet in the middle, three panes in each.
const WINDOW = {
  z: [0.32, 1.27],
  y: [3.2, 4.35],
  reveal: 0.12,
  frame: 0.04,
  meeting: 0.075,
  bar: 0.025,
  barDepth: 0.045,
  rows: 3,
};

// What the light bounces off: white plaster and a pale stone floor. The windows
// have insect screens, which cost a beam more than they cost the sky.
const PAINT = [0.83, 0.83, 0.82];
const CEILING = [0.84, 0.84, 0.84];
const FLOOR = [0.56, 0.555, 0.54];
const GLASS = [0.1, 0.11, 0.1];
const SCREEN = { sun: 0.32, sky: 0.8 };

const windows = [
  { side: -1, x: 0 },
  { side: 1, x: ROOM.width },
];

// How much of a disc lies on one side of a line across it.
const discPast = (u) => (u <= -1 ? 0 : u >= 1 ? 1 : 0.5 + (u * Math.sqrt(1 - u * u) + Math.asin(u)) / Math.PI);
const covered = (v, from, to, blur) => (to <= from ? 0 : discPast((to - v) / blur) - discPast((from - v) / blur));

// The light gaps along one direction, seen by rays with one slant. The slant
// matters because the opening and its bars are deep as well as wide.
function gaps([start, end], bars, slant) {
  const shift = WINDOW.reveal * slant;
  const from = Math.max(start, start - shift);
  const to = Math.min(end, end - shift);
  const near = (WINDOW.reveal - WINDOW.barDepth) / 2;
  const far = near + WINDOW.barDepth;
  const edges = [];
  let at = from;
  for (const [a, b] of bars) {
    const lo = a - Math.max(near * slant, far * slant);
    const hi = b - Math.min(near * slant, far * slant);
    if (lo > at) edges.push([at, Math.min(lo, to)]);
    at = Math.max(at, hi);
  }
  if (to > at) edges.push([at, to]);
  return edges.filter(([a, b]) => b > a);
}

function barsAcross([start, end], count, thick, frame) {
  const bars = [[start, start + frame]];
  for (let i = 1; i < count; i++) {
    const c = start + ((end - start) * i) / count;
    bars.push([c - thick / 2, c + thick / 2]);
  }
  bars.push([end - frame, end]);
  return bars;
}
const uprights = barsAcross(WINDOW.z, 2, WINDOW.meeting, WINDOW.frame);
const crossbars = barsAcross(WINDOW.y, WINDOW.rows, WINDOW.bar, WINDOW.frame);

// Glass lets less through the more it's seen from the side (two panes).
export function glassPasses(cosine) {
  const c = Math.min(1, Math.abs(cosine));
  const s = Math.sqrt(1 - c * c) / 1.52;
  const k = Math.sqrt(1 - s * s);
  const rs = ((c - 1.52 * k) / (c + 1.52 * k)) ** 2;
  const rp = ((k - 1.52 * c) / (k + 1.52 * c)) ** 2;
  const surface = 1 - (rs + rp) / 2;
  return surface ** 4 * 0.94;
}

// Direct sun through the windows. `sun` is the unit vector towards it. The
// returned function says how much of the sun's disc a point can see, and where
// on the glass it's looking, for the small flaws in the panes.
export function sunThroughWindows(sun) {
  const open = windows.filter((w) => w.side * sun[0] > 1e-4 && sun[2] > 1e-4);
  if (!open.length || sun[1] < -0.02) return null;
  const { x } = open[0];
  const slantZ = sun[2] / Math.abs(sun[0]);
  const slantY = sun[1] / Math.abs(sun[0]);
  const z = gaps(WINDOW.z, uprights, slantZ);
  const y = gaps(WINDOW.y, crossbars, slantY);
  const spreadZ = SUN_RADIUS * Math.sqrt(1 + slantZ * slantZ);
  const spreadY = SUN_RADIUS * Math.sqrt(1 + slantY * slantY);
  return {
    passes: glassPasses(sun[0]) * SCREEN.sun,
    at(px, py, pz, out) {
      const t = (x - px) / sun[0];
      const zw = pz + t * sun[2];
      const yw = py + t * sun[1];
      const bz = Math.max(1e-4, t * spreadZ);
      const by = Math.max(1e-4, t * spreadY);
      let a = 0;
      let b = 0;
      for (const [from, to] of z) a += covered(zw, from, to, bz);
      if (a > 0) for (const [from, to] of y) b += covered(yw, from, to, by);
      out[0] = a * b;
      out[1] = zw;
      out[2] = yw;
      out[3] = t;
      return out;
    },
  };
}

// The moon moves on while the shutter is open, so its light on the wall is the
// average of every place it stood in. That's what softens its panes.
function overTime(track) {
  const beams = track.map(sunThroughWindows);
  if (beams.length === 1) return beams[0];
  return {
    passes: beams[beams.length >> 1].passes,
    at(px, py, pz, out) {
      let seen = 0;
      for (const beam of beams) seen += beam.at(px, py, pz, out)[0];
      out[0] = seen / beams.length;
      return out;
    },
  };
}

const inside = (v, list) => list.some(([a, b]) => v > a && v < b);

// Points spread over both openings, for the light of the sky.
const SAMPLES_Z = 40;
const SAMPLES_Y = 46;
const skyPoints = windows.flatMap(({ side, x }) => {
  const points = [];
  const dz = (WINDOW.z[1] - WINDOW.z[0]) / SAMPLES_Z;
  const dy = (WINDOW.y[1] - WINDOW.y[0]) / SAMPLES_Y;
  for (let i = 0; i < SAMPLES_Z; i++) {
    for (let j = 0; j < SAMPLES_Y; j++) {
      // Nudged off the lattice, or its rows would show on the wall as bands.
      const a = (i * 0.618034 + j * 0.414214) % 1;
      const b = (i * 0.754878 + j * 0.56984) % 1;
      points.push({ side, x, y: WINDOW.y[0] + (j + b) * dy, z: WINDOW.z[0] + (i + a) * dz, area: dy * dz });
    }
  }
  return points;
});

// Light arriving at a point from the sky and the street, kept as a vector for
// each colour so that the relief of the plaster can be lit by it afterwards.
function fromSky(p, day, sunRound, out) {
  const colour = [0, 0, 0];
  for (const q of skyPoints) {
    const dx = q.x - p[0];
    const dy = q.y - p[1];
    const dz = q.z - p[2];
    const d2 = dx * dx + dy * dy + dz * dz;
    const d = Math.sqrt(d2);
    const cosine = Math.abs(dx) / d;
    if (dx * q.side <= 0 || cosine < 0.02) continue;
    const k = 1 / Math.abs(dx);
    if (!inside(q.z, gapsFor(dz * k, 0)) || !inside(q.y, gapsFor(dy * k, 1))) continue;
    const flat = Math.hypot(dx, dz) || 1e-6;
    day.radiance(dy / d, (dx * sunRound[0] + dz * sunRound[1]) / flat, colour);
    const weight = (cosine * q.area * glassPasses(cosine) * SCREEN.sky) / d2 / d;
    for (let c = 0; c < 3; c++) {
      const e = colour[c] * weight;
      out[c * 3] += e * dx;
      out[c * 3 + 1] += e * dy;
      out[c * 3 + 2] += e * dz;
    }
  }
}
const gapCache = [new Map(), new Map()];
function gapsFor(slant, which) {
  const key = Math.round(Math.max(-12, Math.min(12, slant)) * 40);
  let found = gapCache[which].get(key);
  if (!found) {
    found = which ? gaps(WINDOW.y, crossbars, key / 40) : gaps(WINDOW.z, uprights, key / 40);
    gapCache[which].set(key, found);
  }
  return found;
}

// The other five faces and this one, cut into patches.
function patches(size) {
  const { width: W, height: H, depth: D } = ROOM;
  const list = [];
  const face = (across, up, normal, place, paint) => {
    const n = Math.round(across / size);
    const m = Math.round(up / size);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        const p = place(((i + 0.5) * across) / n, ((j + 0.5) * up) / m);
        list.push({ p, n: normal, area: (across / n) * (up / m), paint: typeof paint === "function" ? paint(p) : paint });
      }
    }
  };
  const side = ([, y, z]) =>
    z > WINDOW.z[0] && z < WINDOW.z[1] && y > WINDOW.y[0] && y < WINDOW.y[1] ? GLASS : PAINT;
  face(W, H, [0, 0, 1], (a, b) => [a, b, 0], PAINT);
  face(W, H, [0, 0, -1], (a, b) => [a, b, D], PAINT);
  face(D, H, [1, 0, 0], (a, b) => [0, b, a], side);
  face(D, H, [-1, 0, 0], (a, b) => [W, b, a], side);
  face(W, D, [0, 1, 0], (a, b) => [a, 0, b], FLOOR);
  face(W, D, [0, -1, 0], (a, b) => [a, H, b], CEILING);
  return list;
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Light that has bounced off the room at least once, arriving at every node of
// a coarse grid over the wall. The room is a bare box, so every patch sees every
// other one and the sums are plain radiosity. `track` is where the light
// stood while the picture was taken.
export function lightTheRoom({ day, sun, track, step = 0.08 }) {
  const all = patches(0.36);
  const N = all.length;
  const direct = new Float64Array(N * 3);
  const beam = overTime(track);
  const round = [sun[0] / Math.hypot(sun[0], sun[2]), sun[2] / Math.hypot(sun[0], sun[2])];
  const hit = [0, 0, 0, 0];

  all.forEach((patch, i) => {
    const vector = new Float64Array(9);
    fromSky(patch.p, day, round, vector);
    for (let c = 0; c < 3; c++) {
      direct[i * 3 + c] = Math.max(0, patch.n[0] * vector[c * 3] + patch.n[1] * vector[c * 3 + 1] + patch.n[2] * vector[c * 3 + 2]);
    }
    const facing = beam ? dot(patch.n, sun) : 0;
    if (facing > 0) {
      const half = Math.sqrt(patch.area) / 2;
      let lit = 0;
      for (let a = 0; a < 12; a++) {
        for (let b = 0; b < 12; b++) {
          const u = ((a + 0.5) / 12) * 2 - 1;
          const v = ((b + 0.5) / 12) * 2 - 1;
          const q = [...patch.p];
          const [first, second] = patch.n[0] ? [1, 2] : patch.n[1] ? [0, 2] : [0, 1];
          q[first] += u * half;
          q[second] += v * half;
          lit += beam.at(q[0], q[1], q[2], hit)[0] / 144;
        }
      }
      for (let c = 0; c < 3; c++) direct[i * 3 + c] += day.sun[c] * beam.passes * facing * lit;
    }
  });

  // Bounce until what's left is too little to see.
  const leaves = new Float64Array(N * 3);
  let going = new Float64Array(N * 3);
  for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) going[i * 3 + c] = direct[i * 3 + c] * all[i].paint[c];
  for (let bounce = 0; bounce < 14; bounce++) {
    for (let k = 0; k < going.length; k++) leaves[k] += going[k];
    const next = new Float64Array(N * 3);
    for (let i = 0; i < N; i++) {
      const a = all[i];
      for (let j = 0; j < N; j++) {
        if (going[j * 3] + going[j * 3 + 1] + going[j * 3 + 2] < 1e-9) continue;
        const b = all[j];
        const d = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]];
        const ca = dot(d, a.n);
        const cb = -dot(d, b.n);
        if (ca <= 1e-6 || cb <= 1e-6) continue;
        const d2 = dot(d, d) + b.area / Math.PI;
        const form = (ca * cb * b.area) / (Math.PI * d2 * d2);
        for (let c = 0; c < 3; c++) next[i * 3 + c] += going[j * 3 + c] * form * a.paint[c];
      }
    }
    going = next;
  }

  const across = Math.ceil(ROOM.width / step) + 1;
  const up = Math.ceil(ROOM.height / step) + 1;
  const grid = new Float32Array(across * up * 9);
  const vector = new Float64Array(9);
  for (let j = 0; j < up; j++) {
    for (let i = 0; i < across; i++) {
      const p = [Math.min(ROOM.width - 0.02, Math.max(0.02, i * step)), Math.min(ROOM.height - 0.02, Math.max(0.02, j * step)), 0];
      vector.fill(0);
      fromSky(p, day, round, vector);
      for (let k = 0; k < N; k++) {
        const b = all[k];
        if (b.p[2] < 1e-6) continue;
        const dx = b.p[0] - p[0];
        const dy = b.p[1] - p[1];
        const dz = b.p[2];
        const cb = -(dx * b.n[0] + dy * b.n[1] + dz * b.n[2]);
        if (cb <= 1e-6) continue;
        const d2 = dx * dx + dy * dy + dz * dz + b.area / Math.PI;
        const form = (cb * b.area) / (Math.PI * d2 * d2);
        for (let c = 0; c < 3; c++) {
          const e = leaves[k * 3 + c] * form;
          vector[c * 3] += e * dx;
          vector[c * 3 + 1] += e * dy;
          vector[c * 3 + 2] += e * dz;
        }
      }
      grid.set(vector, (j * across + i) * 9);
    }
  }
  return { grid, across, up, step, beam, paint: PAINT };
}
