// From light to a photograph: glare in the lens, exposure, white balance, and a
// film-like curve that lets the bright parts run out softly. The curve is the
// AgX fit by Benjamin Wrensch, after Troy Sobotka.

const IN = [
  [0.842479062253094, 0.0784335999999992, 0.0792237451477643],
  [0.0423282422610123, 0.878468636469772, 0.0791661274605434],
  [0.0423756549057051, 0.0784336, 0.879142973793104],
];
const OUT = [
  [1.19687900512017, -0.0980208811401368, -0.0990297440797205],
  [-0.0528968517574562, 1.15190312990417, -0.0989611768448433],
  [-0.0529716355144438, -0.0980434501171241, 1.15107367264116],
];
// Nothing in a photograph of a wall is as white as the screen.
const PAPER = [253, 252, 248];
const MIN_EV = -12.47393;
const MAX_EV = 4.026069;

function curve(x) {
  const a = x * x;
  const b = a * a;
  return 15.5 * b * a - 40.14 * b * x + 31.96 * b - 6.868 * a * x + 0.4298 * a + 0.1191 * x - 0.00232;
}

export function tone(rgb, { contrast = 1, colour = 1 } = {}) {
  const v = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const m = Math.max(1e-10, IN[i][0] * rgb[0] + IN[i][1] * rgb[1] + IN[i][2] * rgb[2]);
    v[i] = curve(Math.min(1, Math.max(0, (Math.log2(m) - MIN_EV) / (MAX_EV - MIN_EV))));
  }
  const luma = 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  for (let i = 0; i < 3; i++) v[i] = luma + colour * (Math.max(0, v[i]) ** contrast - luma);
  const o = [0, 0, 0];
  for (let i = 0; i < 3; i++) o[i] = Math.min(1, Math.max(0, OUT[i][0] * v[0] + OUT[i][1] * v[1] + OUT[i][2] * v[2]));
  return o;
}

// A wide, cheap blur: shrink, blur three times with a box, stretch back.
function haloOf(light, W, H, share) {
  const f = Math.max(1, Math.round(W / 180));
  const w = Math.ceil(W / f);
  const h = Math.ceil(H / f);
  let small = new Float32Array(w * h * 3);
  const n = new Float32Array(w * h);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const k = Math.floor(j / f) * w + Math.floor(i / f);
      n[k]++;
      for (let c = 0; c < 3; c++) small[k * 3 + c] += light[(j * W + i) * 3 + c];
    }
  }
  for (let k = 0; k < w * h; k++) for (let c = 0; c < 3; c++) small[k * 3 + c] /= n[k];
  const r = Math.max(1, Math.round(w * share));
  for (let pass = 0; pass < 3; pass++) {
    for (const [len, lines, a, b] of [
      [w, h, 1, w],
      [h, w, w, 1],
    ]) {
      const next = new Float32Array(small.length);
      for (let l = 0; l < lines; l++) {
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          const at = (i) => small[(Math.max(0, Math.min(len - 1, i)) * a + l * b) * 3 + c];
          for (let i = -r; i <= r; i++) sum += at(i);
          for (let i = 0; i < len; i++) {
            next[(i * a + l * b) * 3 + c] = sum / (2 * r + 1);
            sum += at(i + r + 1) - at(i - r);
          }
        }
      }
      small = next;
    }
  }
  return (i, j, c) => {
    const u = Math.max(0, Math.min(w - 1.001, (i + 0.5) / f - 0.5));
    const v = Math.max(0, Math.min(h - 1.001, (j + 0.5) / f - 0.5));
    const x = Math.floor(u);
    const y = Math.floor(v);
    const p = (a, b) => small[(Math.min(h - 1, y + b) * w + Math.min(w - 1, x + a)) * 3 + c];
    return (p(0, 0) * (1 - u + x) + p(1, 0) * (u - x)) * (1 - v + y) + (p(0, 1) * (1 - u + x) + p(1, 1) * (u - x)) * (v - y);
  };
}

export function develop(light, W, H, look, noise) {
  const { exposure, balance, contrast, colour, vignette = 0.12, glare = 0.018 } = look;
  const near = haloOf(light, W, H, 0.012);
  const wide = haloOf(light, W, H, 0.09);
  const out = Buffer.alloc(W * H * 3);
  const px = [0, 0, 0];
  const reach = Math.hypot(W, H) / 2;
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const k = (j * W + i) * 3;
      const d = Math.hypot(i - W / 2, j - H / 2) / reach;
      const fall = (1 - vignette * d * d) * exposure;
      for (let c = 0; c < 3; c++) {
        const v = light[k + c] * (1 - glare) + glare * (0.45 * near(i, j, c) + 0.55 * wide(i, j, c));
        px[c] = v * fall * balance[c];
      }
      const o = tone(px, { contrast, colour });
      // Film grain, which also keeps the slow gradients from breaking into bands.
      const g = (noise() + noise() - 1) * 1.15;
      for (let c = 0; c < 3; c++) out[k + c] = Math.max(0, Math.min(255, Math.round(o[c] * PAPER[c] + g + (noise() - 0.5) * 0.7)));
    }
  }
  return out;
}
