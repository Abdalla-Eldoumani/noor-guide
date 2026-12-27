// Makes the pictures of the wall in public/wall. It takes a while on a small
// machine: node scripts/wall/render.mjs [hour ...] [wide] [tall] [long]
//
// --draft writes small PNGs to the folder given instead, for trying things out.

import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { HOURS, LONG, TALL, WIDE, sunAt } from "./hours.mjs";
import { lampAt } from "./lamp.mjs";
import { picture } from "./picture.mjs";
import { plaster } from "./plaster.mjs";
import { ROOM, lightTheRoom } from "./room.mjs";
import { daylight } from "./sky.mjs";

// Widths in pixels. The quality is high because an encoder that's short of room
// wipes the plaster off first. Even so the largest is about 40 kB, so more sizes
// than these would save nobody anything.
const SIZES = { wide: [2400, 800], tall: [1200], long: [1200] };

// What a link shows when somebody shares it, cut from the wide picture. Whatever
// draws the words on it only reads JPEG.
const SHARE = { hour: "morning", width: 1200, height: 630 };

const args = process.argv.slice(2);
const draft = args.includes("--draft") ? args[args.indexOf("--draft") + 1] : null;
const wanted = args.filter((a) => HOURS.some((h) => h.id === a));
const views = args.filter((a) => a in SIZES);
const out = draft ?? path.join(import.meta.dirname, "../../public/wall");
await mkdir(out, { recursive: true });

const pixel = draft ? 0.005 : 0.0015;
const wall = plaster({ width: ROOM.width, height: ROOM.height, pixel });

for (const hour of HOURS) {
  if (wanted.length && !wanted.includes(hour.id)) continue;
  const sun = hour.clock ? sunAt(hour.clock) : null;
  const day = sun && daylight(sun.height);
  const lit = lightTheRoom({ day, sun: sun?.vector, lamp: hour.lamp && lampAt(hour.lamp) });
  const look = { ...hour, ...expose(lit, hour) };
  const [middle, top] = hour.tall;
  const x = Math.min(ROOM.width - TALL.width - 0.03, Math.max(0.03, middle - TALL.width / 2));
  const frames = {
    wide: WIDE,
    tall: { ...TALL, x, y: top - TALL.height },
    long: { ...LONG, x, y: top + LONG.over - LONG.height },
  };

  for (const [name, frame] of Object.entries(frames)) {
    if (views.length && !views.includes(name)) continue;
    const { W, H, data } = picture({ lit, day, sun: sun?.vector, wall, frame, look });
    const image = sharp(data, { raw: { width: W, height: H, channels: 3 } });
    if (draft) {
      await image.png().toFile(path.join(out, `${hour.id}-${name}.png`));
      continue;
    }
    if (name === "wide" && hour.id === SHARE.hour) {
      const { width, height } = SHARE;
      const file = path.join(import.meta.dirname, "../../src/assets/share-wall.jpg");
      await image.clone().resize({ width, height, position: "top" }).jpeg({ quality: 88 }).toFile(file);
    }
    for (const width of SIZES[name]) {
      const sized = image.clone().resize({ width, kernel: "lanczos3" });
      const file = path.join(out, `${hour.id}-${name}-${width}`);
      await sized.clone().avif({ quality: 86, effort: 4, bitdepth: 10, chromaSubsampling: "4:2:0" }).toFile(`${file}.avif`);
      await sized.webp({ quality: 88, effort: 5, smartSubsample: true }).toFile(`${file}.webp`);
    }
  }
  console.log(hour.id);
}

// One exposure for the hour, set on the wall in the shade, the way you'd point
// a camera at it and lock.
function expose({ grid, across, up, paint }, { level, adapt }) {
  const values = [];
  const mean = [0, 0, 0];
  for (let j = 0; j < up; j++) {
    for (let i = 4; i < across - 4; i++) {
      const y = (j / (up - 1)) * ROOM.height;
      if (y < WIDE.y || y > WIDE.y + WIDE.height) continue;
      const rgb = [2, 5, 8].map((k, c) => grid[(j * across + i) * 9 + k] * paint[c]);
      values.push(luminance(rgb));
      rgb.forEach((v, c) => (mean[c] += v));
    }
  }
  values.sort((a, b) => a - b);
  return {
    exposure: level / values[values.length >> 1],
    balance: mean.map((v) => (luminance(mean) / v) ** adapt),
  };
}

function luminance([r, g, b]) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
