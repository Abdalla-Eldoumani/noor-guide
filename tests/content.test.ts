import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { reportsDifference } from "../src/lib/differences.ts";

const ROOT = path.join(import.meta.dirname, "..");
const read = (file: string) => JSON.parse(readFileSync(path.join(ROOT, file), "utf8"));
const CONTENT = readdirSync(path.join(ROOT, "src/data/content")).map((file) => read(`src/data/content/${file}`));

type Item = Record<string, unknown>;
function* objects(value: unknown): Generator<Item> {
  if (Array.isArray(value)) for (const item of value) yield* objects(item);
  else if (value && typeof value === "object") {
    yield value as Item;
    for (const item of Object.values(value)) yield* objects(item);
  }
}
const all = CONTENT.flatMap((file) => [...objects(file)]);

test("a note that's marked as a difference says who differs", () => {
  const who = /Hanif|Hanaf|Malik|Shafi'i|Hanbal|schools?\b|scholars|Fawzan|others|either/;
  // A lesson puts "Scholars differ here" over these notes on its steps and its
  // rulings, so each has to name somebody.
  const notes = all
    .filter((item) => typeof item.id === "string" && ("description" in item || "instruction_en" in item))
    .map((item) => ({ id: item.id as string, note: (item.note ?? item.notes) as string | undefined }))
    .filter(({ note }) => note);
  assert.ok(notes.length > 90, `only ${notes.length} notes found`);
  for (const { id, note } of notes) if (reportsDifference(id)) assert.match(note!, who, `${id}: ${note}`);
});

test("every id that's marked as something else than a difference has a note", () => {
  const source = readFileSync(path.join(ROOT, "src/lib/differences.ts"), "utf8");
  const ids = [...source.matchAll(/^ {2}"([\w-]+)",$/gm)].map(([, id]) => id);
  assert.ok(ids.length > 20);
  for (const id of ids) {
    const item = all.find((other) => other.id === id);
    assert.ok(item && (item.note || item.notes), `${id} has no note any more`);
  }
});

// The letters alone, without vowels, pauses, numbers and hamza. Without alif too:
// the mushaf writes many a long a as a small one over the line, and the stored
// text writes some of those out.
const letters = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\p{Mn}\u0640\u06d6-\u06ed\u0660-\u0669\u06dd\s۝]/gu, "")
    .replace(/[\u0627\u0671\u0622\u0623\u0625]/g, "")
    .replace(/[\u06cc\u0649]/g, "\u064a")
    .replace(/[\u0621\u0654\u0655]/g, "");

test("the verses drawn in the mushaf font are the verses that are stored", () => {
  const mushaf: Record<string, string> = read("src/data/mushaf.json");
  const passages = all
    .filter((item) => typeof item.arabic === "string" && /^(Quran )?\d+:\d+/.test(String(item.reference ?? "")))
    .map(({ reference, arabic }) => ({ reference: String(reference).replace("Quran ", ""), arabic: String(arabic) }));
  const surahs = read("src/data/content/surahs.json").surahs.flatMap(
    ({ number, verses }: { number: number; verses: { verse: number; arabic: string }[] }) =>
      verses.map(({ verse, arabic }) => ({ reference: `${number}:${verse}`, arabic }))
  );
  const checked = [...passages, ...surahs];
  assert.ok(checked.length >= 35, `only ${checked.length} passages found`);
  for (const { reference, arabic } of checked) {
    const [, surah, first, last = first] = /^(\d+):(\d+)(?:-(\d+))?$/.exec(reference)!;
    const drawn = [];
    for (let verse = Number(first); verse <= Number(last); verse++) drawn.push(mushaf[`${surah}:${verse}`]);
    assert.equal(letters(drawn.join("")), letters(arabic), reference);
  }
});

test("nothing takes the letters of the mushaf away from a verse", () => {
  const css = readFileSync(path.join(ROOT, "src/styles/globals.css"), "utf8");
  // `:lang(ar)` matches everything inside Arabic text as well, so a face set on
  // it reaches the span that a verse is drawn in.
  const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  for (const [, selector, body] of rules) {
    if (/(^|[\s,]):lang\(ar\)\s*($|,)/.test(selector.trim())) assert.doesNotMatch(body, /font-family/, selector);
  }
  const verse = rules.find(([, selector, body]) => selector.trim() === ".quran" && body.includes("font-family"));
  assert.match(verse?.[2] ?? "", /--font-hafs/);
});

test("'Say Ameen' comes straight after al-Fatiha and before any note", () => {
  const step = readFileSync(path.join(ROOT, "src/components/learn/StepBody.tsx"), "utf8");
  const [words, after, note] = ["step.words.map", "step.after &&", "step.note &&"].map((part) => step.indexOf(part));
  assert.ok(words > 0 && words < after && after < note);
});

test("a step of wudu that's done three times says so in its instruction", () => {
  const steps = read("src/data/content/wudu-steps.json").steps.filter((step: Item) => Number(step.repetitions) > 1);
  assert.equal(steps.length, 6);
  for (const step of steps) {
    assert.equal(step.repetitions, 3);
    for (const [locale, words] of [["en", "three times"], ["ar", "ثلاث مرات"], ["fr", "trois fois"]])
      assert.ok(step[`instruction_${locale}`].includes(words), `${step.id} in ${locale}`);
  }
});

test("where a rakah ends the prayer says how to get up, and which hadith it's from", () => {
  const { steps_of_one_rakah: steps, tashahhud } = read("src/data/content/salah-steps.json");
  const takbirs = (text: string) => text.match(/Allahu Akbar|الله أكبر|Allâhou akbar/g)?.length;
  for (const step of [steps.at(-1), tashahhud]) {
    for (const locale of ["", "_ar", "_fr"]) assert.equal(takbirs(step[`before_next_rakah${locale}`]), 1, step.title_en);
    assert.equal(step.takbir_source.reference, "Sahih Bukhari 789");
  }
  // On a phone the words of the step fill the screen, so its keys say it as well.
  for (const locale of ["en", "ar", "fr"]) {
    const { standUp, sitUp } = read(`messages/${locale}.json`).steps;
    assert.deepEqual([standUp, sitUp].map(takbirs), [1, 1], locale);
  }
  // On the lesson's page and on the step's own screen.
  for (const file of ["learn/StepBody", "steps/StepScreen"]) {
    const drawn = readFileSync(path.join(ROOT, `src/components/${file}.tsx`), "utf8");
    for (const part of ["step.after &&", "step.references.map"]) assert.ok(drawn.includes(part), `${file}: ${part}`);
  }
});
