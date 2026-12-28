import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { HOURS } from "../src/lib/hours.ts";

const css = readFileSync(path.join(import.meta.dirname, "../src/styles/hours.css"), "utf8");

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

// Every rule that sets the four colours, with the hour that it's for.
const [day, dark] = css.split("@media (prefers-color-scheme: dark)");
const palettes = [["light", day], ["dark", dark]].flatMap(([scheme, part]) =>
  [...part.matchAll(/data-hour="([a-z-]+)"\]\)[^{}]*\{ --ground: (#\w{6}); --ink: (#\w{6}); --soft: (#\w{6}); --line: (#\w{6}); \}/g)].map(
    ([, hour, ground, ink, soft, line]) => ({ name: `${hour}, ${scheme}`, hour, ground, ink, soft, line })
  )
);

test("every hour has its colours, by day and in the dark", () => {
  const found = (scheme: string) => palettes.filter(({ name }) => name.endsWith(scheme)).map(({ hour }) => hour);
  // The night is dark for everybody, so it stands once, after the dark ones.
  const once = ["night", "lamp-off"];
  assert.deepEqual(new Set(found("light")), new Set(HOURS.filter((hour) => !once.includes(hour))));
  assert.deepEqual(new Set(found("dark")), new Set([...HOURS, "lamp-off"]));
});

test("a part that's finished looks lit beside the room in the dark", () => {
  const mean = (hour: string) => luminance(new RegExp(`--wall-${hour}: (#\\w{6});`).exec(css)![1]);
  for (const hour of HOURS) {
    assert.ok(mean(hour) > mean("lamp-off") * 3, `${hour}: ${(mean(hour) / mean("lamp-off")).toFixed(1)} times as bright`);
  }
});

test("no picture of the wall is heavier than 43 kB", () => {
  const folder = path.join(import.meta.dirname, "../public/wall");
  const pictures = readdirSync(folder);
  // Two sizes of the wide one, one upright and one long, in two formats. The dark room has no long one.
  assert.equal(pictures.length, HOURS.length * 8 + 6);
  for (const name of pictures) {
    const { size } = statSync(path.join(folder, name));
    assert.ok(size < 43 * 1024, `${name} is ${(size / 1024).toFixed(1)} kB`);
  }
});

test("words can be read on every ground", () => {
  for (const { name, ground, ink, soft } of palettes) {
    assert.ok(contrast(ink, ground) >= 10, `${name}: ink is ${contrast(ink, ground).toFixed(1)}`);
    assert.ok(contrast(soft, ground) >= 6, `${name}: soft is ${contrast(soft, ground).toFixed(1)}`);
  }
});
