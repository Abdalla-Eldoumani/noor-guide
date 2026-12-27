import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { FIGURES, type Drawing, type Line, type Point } from "../src/components/figures/body.ts";

const ROOT = path.join(import.meta.dirname, "..");
const lesson = JSON.parse(readFileSync(path.join(ROOT, "src/data/content/salah-steps.json"), "utf8"));
const says = (order: number): string => lesson.steps_of_one_rakah[order - 1].instruction_en;

const apart = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const between = (value: number, low: number, high: number, what: string) =>
  assert.ok(value >= low && value <= high, `${what}: ${value.toFixed(1)} is not from ${low} to ${high}`);
const lines = ({ parts }: Drawing): Line[] => parts.flatMap((part) => part.lines);
// The lowest point of anything drawn between two places along the floor.
const lowest = (drawing: Drawing, from: number, to: number) =>
  Math.min(...lines(drawing).flat().filter(([x]) => x >= from && x <= to).map(([, y]) => y));

// Shares of body height for a person of 170 cm. A limb can look shorter than it
// is, when it points towards you, but never longer.
const LIMBS: [string, string, number][] = [
  ["ankle", "knee", 41.8],
  ["knee", "hip", 41.7],
  ["hip", "shoulder", 49],
  ["shoulder", "elbow", 31.6],
  ["elbow", "wrist", 24.8],
];

test("every drawing is the same body", () => {
  for (const [name, { joints }] of Object.entries(FIGURES)) {
    for (const [from, to, length] of LIMBS) {
      if (!joints[from] || !joints[to]) continue;
      between(apart(joints[from], joints[to]), length * 0.45, length * 1.03, `${name}, ${from} to ${to}`);
    }
  }
});

test("the hands come up to the shoulders and the ears", () => {
  assert.match(says(2), /level with your shoulders, or with your ears/);
  const { shoulder, wrist, tips } = FIGURES["hands-raised"].joints;
  between(wrist[1] - shoulder[1], -3, 4, "wrist above the shoulder");
  // The ears are drawn from 155.6 to 161.6.
  between(tips[1], 155.6, 161.6, "fingertips");
});

test("the right hand lies over the left", () => {
  assert.match(says(3), /right hand over your left hand/);
  const { parts, joints } = FIGURES["hands-folded"];
  // He faces right, so the right arm is the near one and is drawn last.
  const reach = parts.slice(-3).map((part) => Math.max(...part.lines.flat().map(([x]) => x)));
  assert.ok(reach[1] > reach[0], "the right hand is further out than the left one under it");
  assert.ok(joints.tips[0] > joints.wrist[0] && joints.wrist[0] > joints.elbow[0]);
});

test("in the bow the back is level with the head and the hands are on the knees", () => {
  assert.match(says(7), /hands firmly on your knees with fingers spread.*back straight and level with your head/);
  const drawing = FIGURES.bowing;
  const { ankle, knee, hip, shoulder, wrist, tips } = drawing.joints;
  between(shoulder[1] - hip[1], -3, 3, "shoulder above the hip");
  const top = (from: number, to: number) =>
    Math.max(...lines(drawing).flat().filter(([x]) => x >= from && x <= to).map(([, y]) => y));
  between(top(-8, 14), 100, 104, "top of the lower back");
  between(top(30, 40), 100, 104, "top of the shoulders");
  between(top(56, 66), 98.5, 104, "back of the head");
  assert.ok(wrist[1] > knee[1] && tips[1] < knee[1], "the hand covers the knee");
  between(Math.abs(wrist[0] - knee[0]), 0, 12, "hand in front of the knee");
  between(Math.abs(knee[0] - (ankle[0] + hip[0]) / 2), 0, 4, "bend of the knee");
});

test("in prostration all seven parts are on the ground and the elbows aren't", () => {
  assert.match(says(9), /forehead, nose, both palms, both knees and the toes of both feet should touch the ground/);
  const drawing = FIGURES.prostrating;
  const { head, wrist, tips, knee, ankle, elbow, hip, shoulder } = drawing.joints;
  between(lowest(drawing, head[0], head[0] + 6), 0, 0.8, "forehead and nose");
  between(lowest(drawing, wrist[0] - 4, tips[0] + 1), 0, 1.6, "palm");
  between(lowest(drawing, knee[0] - 2, knee[0] + 7), 0, 0.8, "knee");
  between(lowest(drawing, -46, -37), 0, 1.2, "toes");
  assert.ok(elbow[1] > 10, "the elbow is off the ground");
  assert.ok(ankle[1] > 10, "the foot stands on its toes");
  assert.ok(hip[1] > shoulder[1], "the hips are the highest part");
});

test("sitting between the prostrations is upright, with the hands on the thighs", () => {
  assert.match(says(10), /sit upright/);
  for (const name of ["sitting", "pointing"] as const) {
    const { hip, shoulder, knee, wrist } = FIGURES[name].joints;
    between(shoulder[0] - hip[0], -4, 5, `${name}, lean of the back`);
    const thigh = hip[1] + ((knee[1] - hip[1]) * (wrist[0] - hip[0])) / (knee[0] - hip[0]);
    between(wrist[1] - thigh, 6, 14, `${name}, hand above the middle of the thigh`);
    between(lowest(FIGURES[name], knee[0] - 6, knee[0] + 6), 0, 1.2, `${name}, knee`);
  }
});

test("in the tashahhud the finger points forward from the rest of the hand", () => {
  assert.match(lesson.tashahhud.finger_note, /raise the index finger of your right hand/);
  const { tips } = FIGURES.pointing.joints;
  assert.ok(tips[0] > FIGURES.sitting.joints.tips[0] && tips[1] > FIGURES.sitting.joints.tips[1]);
});

test("no drawing is turned round for a page that runs from right to left", () => {
  const figure = readFileSync(path.join(ROOT, "src/components/figures/Figure.tsx"), "utf8");
  assert.doesNotMatch(figure, /useLocale|rtl|scale\(-1/);
});
