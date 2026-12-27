// Puts light and plaster together and takes the picture. A frame is a piece of
// the wall in metres, seen straight on.

import { bumps, random } from "./plaster.mjs";
import { develop } from "./develop.mjs";

const flaws = bumps(91);
const flaws2 = bumps(92);

// The long picture goes on over the ceiling. The room's light can't, and it falls
// off in the corner, so from a little under it the light levels out instead.
const LEVEL = 4.2;
const SETTLE = 0.5;
const levelled = (y) => (y < LEVEL ? y : LEVEL + SETTLE * (1 - Math.exp((LEVEL - y) / SETTLE)));

export function picture({ lit, day, sun, wall, frame, look, scale = 1 }) {
  const pixel = wall.pixel * scale;
  const W = Math.round(frame.width / pixel);
  const H = Math.round(frame.height / pixel);
  const { grid, across, up, step, beam, paint } = lit;
  const light = new Float32Array(W * H * 3);
  const hit = [0, 0, 0, 0];
  const v = new Float64Array(9);
  const tilt = [0, 0, 1];
  const ceiling = wall.H * wall.pixel;

  for (let j = 0; j < H; j++) {
    const y = frame.y + frame.height - (j + 0.5) * pixel;
    const lightAt = frame.over ? levelled(y) : y;
    // Up there the plaster is the top of the wall turned over, slopes and all.
    const over = y > ceiling;
    const row = over ? 2 * ceiling - y : y;
    for (let i = 0; i < W; i++) {
      const x = frame.x + (i + 0.5) * pixel;

      // Relief and paint, averaged when one pixel covers more than one sample.
      let sx = 0;
      let sy = 0;
      let shade = 0;
      const n = Math.max(1, Math.round(scale));
      for (let b = 0; b < n; b++) {
        for (let a = 0; a < n; a++) {
          const wi = Math.min(wall.W - 1, Math.max(0, Math.floor((x + ((a + 0.5) / n - 0.5) * pixel) / wall.pixel)));
          const wj = Math.min(wall.H - 1, Math.max(0, Math.floor((row + ((b + 0.5) / n - 0.5) * pixel) / wall.pixel)));
          const k = wj * wall.W + wi;
          sx += wall.tilt[k * 2];
          sy += wall.tilt[k * 2 + 1];
          shade += wall.shade[k];
        }
      }
      tilt[0] = -sx / (n * n);
      tilt[1] = (over ? sy : -sy) / (n * n);
      shade /= n * n;

      // The room's own light is smooth, so a coarse grid is enough for it.
      const u = Math.min(across - 1.001, Math.max(0, x / step));
      const w = Math.min(up - 1.001, Math.max(0, lightAt / step));
      const gi = Math.floor(u);
      const gj = Math.floor(w);
      const fu = u - gi;
      const fw = w - gj;
      const o = (gj * across + gi) * 9;
      const r = across * 9;
      for (let c = 0; c < 9; c++) {
        v[c] =
          (grid[o + c] * (1 - fu) + grid[o + 9 + c] * fu) * (1 - fw) +
          (grid[o + r + c] * (1 - fu) + grid[o + r + 9 + c] * fu) * fw;
      }

      let lightOn = 0;
      if (beam) {
        beam.at(x, y, 0, hit);
        if (hit[0] > 0) {
          // Panes are never quite flat, so they gather and spread the light a
          // little, more the further it has to go.
          const wave = flaws(hit[1] / 0.16, hit[2] / 0.055) * 0.6 + flaws2(hit[1] / 0.31, hit[2] / 0.23) * 0.7;
          lightOn = hit[0] * beam.passes * Math.max(0, sun[2] + sun[0] * tilt[0] + sun[1] * tilt[1]) * (1 + wave * 0.028 * hit[3]);
        }
      }
      const k = (j * W + i) * 3;
      for (let c = 0; c < 3; c++) {
        const room = Math.max(0, v[c * 3] * tilt[0] + v[c * 3 + 1] * tilt[1] + v[c * 3 + 2]);
        light[k + c] = (room + (lightOn ? lightOn * day.sun[c] : 0)) * paint[c] * shade;
      }
    }
  }
  return { W, H, data: develop(light, W, H, look, random(frame.width * 1000 + H)), light };
}
