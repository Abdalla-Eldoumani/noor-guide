// The relief of a wall somebody plastered by hand. It's made the way the real
// one is: an uneven base, then a few thousand passes of a trowel, each leaving
// a nearly flat stroke with a thin ridge along one edge, then a coat of paint.
// Heights are in metres.

export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth noise with one size of bump, by cubic interpolation of a lattice.
export function bumps(seed) {
  const next = random(seed);
  const S = 256;
  const lattice = new Float32Array(S * S);
  for (let i = 0; i < lattice.length; i++) lattice[i] = next() * 2 - 1;
  const at = (i, j) => lattice[(j & 255) * S + (i & 255)];
  const cubic = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  return (x, y) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const u = x - i;
    const v = y - j;
    const row = (k) => cubic(at(i - 1, k), at(i, k), at(i + 1, k), at(i + 2, k), u);
    return cubic(row(j - 1), row(j), row(j + 1), row(j + 2), v);
  };
}

export function plaster({ width, height, pixel, seed = 27 }) {
  const W = Math.ceil(width / pixel);
  const H = Math.ceil(height / pixel);
  const relief = new Float32Array(W * H);
  const next = random(seed);
  const a = bumps(seed + 1);
  const b = bumps(seed + 2);
  const c = bumps(seed + 3);

  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = i * pixel;
      const y = j * pixel;
      relief[j * W + i] = 0.0034 * a(x / 0.62, y / 0.55) + 0.0014 * b(x / 0.21, y / 0.24) + 0.0004 * c(x / 0.052, y / 0.055);
    }
  }

  // Each pass pulls the plaster under the blade towards a tilted plane.
  const passes = Math.round(width * height * 260);
  for (let n = 0; n < passes; n++) {
    const cx = next() * (width + 0.5) - 0.25;
    const cy = next() * (height + 0.5) - 0.25;
    const long = 0.16 + next() * 0.34;
    const wide = 0.05 + next() * 0.075;
    // Mostly sweeping arcs up and across, a few the other way.
    const angle = (next() < 0.8 ? 0.55 : 2.2) + (next() - 0.5) * 1.1;
    const bend = (next() - 0.5) * 1.6;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const firm = 0.25 + next() * 0.5;
    const ridge = 0.00001 + next() ** 2 * 0.00004;
    const edge = next() < 0.5 ? 1 : -1;
    const rock = (next() - 0.5) * 0.024;
    const patchy = next() * 90;
    const reach = long / 2 + wide;
    const i0 = Math.max(0, Math.floor((cx - reach) / pixel));
    const i1 = Math.min(W - 1, Math.ceil((cx + reach) / pixel));
    const j0 = Math.max(0, Math.floor((cy - reach) / pixel));
    const j1 = Math.min(H - 1, Math.ceil((cy + reach) / pixel));

    // The plane is fitted to a few points under the blade.
    let level = 0;
    let lean = 0;
    let slope = 0;
    let count = 0;
    for (let s = -2; s <= 2; s++) {
      for (let k = -1; k <= 1; k++) {
        const u = (s / 2.4) * (long / 2);
        const v = (k / 1.3) * (wide / 2) - bend * u * u;
        const i = Math.round((cx + u * cos - v * sin) / pixel);
        const j = Math.round((cy + u * sin + v * cos) / pixel);
        if (i < 0 || j < 0 || i >= W || j >= H) continue;
        const h = relief[j * W + i];
        level += h;
        lean += h * s;
        slope += h * k;
        count++;
      }
    }
    if (count < 15) continue;
    level /= 15;
    lean /= 30 * (long / 4.8);
    slope /= 10 * (wide / 2.6);

    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const dx = i * pixel - cx;
        const dy = j * pixel - cy;
        const u = dx * cos + dy * sin;
        const v = -dx * sin + dy * cos + bend * u * u;
        const eu = Math.abs(u) / (long / 2);
        const ev = Math.abs(v) / (wide / 2);
        if (eu >= 1.06 || ev >= 1.12) continue;
        const k = j * W + i;
        // The blade lifts off slowly at the ends and stops sharply at its sides.
        const fu = eu >= 1 ? 0 : 1 - eu * eu * eu * eu;
        const fv = ev >= 1 ? 0 : ev > 0.78 ? (1 - ((ev - 0.78) / 0.22) ** 2) ** 2 : 1;
        relief[k] += (level + lean * u + (slope + rock) * v - relief[k]) * firm * fu * fv;
        // What's squeezed out at one side, in some places and not in others.
        const past = Math.abs((v * edge) / (wide / 2) - 1) / 0.12;
        if (past < 1) relief[k] += ridge * fu * (1 - past * past) ** 2 * Math.max(0, c(u / 0.045 + patchy, patchy) + 0.25);
      }
    }
  }

  // Small faults: grit under the paint, pinholes, and one hole somebody filled.
  const faults = Math.round(width * height * 26);
  for (let n = 0; n < faults; n++) {
    const cx = next() * width;
    const cy = next() * height;
    const r = 0.0014 + next() ** 3 * 0.0055;
    const tall = (next() < 0.62 ? 1 : -1) * r * (0.03 + next() * 0.06);
    stamp(cx, cy, r, tall);
  }
  stamp(width * 0.427, height * 0.741, 0.011, -0.00032);

  function stamp(cx, cy, r, tall) {
    for (let j = Math.max(0, Math.floor((cy - r) / pixel)); j <= Math.min(H - 1, Math.ceil((cy + r) / pixel)); j++) {
      for (let i = Math.max(0, Math.floor((cx - r) / pixel)); i <= Math.min(W - 1, Math.ceil((cx + r) / pixel)); i++) {
        const d = Math.hypot(i * pixel - cx, j * pixel - cy) / r;
        if (d < 1) relief[j * W + i] += tall * (1 - d * d) ** 2;
      }
    }
  }

  // The roller leaves a fine skin over everything, coarser than one pixel.
  const skin = bumps(seed + 4);
  const skin2 = bumps(seed + 5);
  const tilt = new Float32Array(W * H * 2);
  const at = (i, j) => relief[Math.max(0, Math.min(H - 1, j)) * W + Math.max(0, Math.min(W - 1, i))];
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = i * pixel;
      const y = j * pixel;
      const e = 0.001;
      const s = (p, q) => 0.00004 * skin(p / 0.0046, q / 0.0051) + 0.000044 * skin2(p / 0.0105, q / 0.0097);
      const k = (j * W + i) * 2;
      tilt[k] = (at(i + 1, j) - at(i - 1, j)) / (2 * pixel) + (s(x + e, y) - s(x - e, y)) / (2 * e);
      tilt[k + 1] = (at(i, j + 1) - at(i, j - 1)) / (2 * pixel) + (s(x, y + e) - s(x, y - e)) / (2 * e);
    }
  }

  // Paint isn't one even colour either: it dries a little patchy.
  const shade = new Float32Array(W * H);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = i * pixel;
      const y = j * pixel;
      shade[j * W + i] = 1 + 0.011 * b(x / 0.47 + 9, y / 0.38) + 0.008 * a(x / 0.13, y / 0.16 + 5);
    }
  }
  return { W, H, pixel, tilt, shade };
}
