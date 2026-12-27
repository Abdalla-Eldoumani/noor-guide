import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { parseCitation } from "../src/lib/citation.ts";
import { getNextPrayer, minutesUntil, requestKey } from "../src/lib/prayer-times.ts";
import { currentStreak, nextStreak } from "../src/lib/progress.ts";
import { compassPoint, getQiblaDirection } from "../src/lib/qibla.ts";
import { rakahOf, resume, START, stepOf } from "../src/lib/trail.ts";

const ROOT = path.join(import.meta.dirname, "..");
process.env.TZ = "America/Edmonton";

const progress = (lastActiveAt: string, streakDays: number) => ({
  completedLessons: [],
  currentLesson: null,
  startedAt: lastActiveAt,
  lastActiveAt,
  streakDays,
});

test("a streak survives midnight and both clock changes", () => {
  assert.equal(nextStreak("2025-01-10T23:55:00-07:00", new Date("2025-01-11T00:05:00-07:00"), 4), 5);
  // The clocks moved forward on March 9 and back on November 2.
  assert.equal(nextStreak("2025-03-09T12:00:00-06:00", new Date("2025-03-10T12:00:00-06:00"), 4), 5);
  assert.equal(nextStreak("2025-11-02T12:00:00-07:00", new Date("2025-11-03T12:00:00-07:00"), 4), 5);
});

test("a missed day ends a streak, even across a clock change", () => {
  const now = new Date("2025-03-10T12:00:00-06:00");
  assert.equal(nextStreak("2025-03-08T12:00:00-07:00", now, 4), 1);
  assert.equal(currentStreak(progress("2025-03-08T12:00:00-07:00", 4), now), 0);
  assert.equal(currentStreak(progress("2025-03-09T12:00:00-06:00", 4), now), 4);
});

test("a second visit on the same day leaves the streak alone", () => {
  assert.equal(nextStreak("2025-01-10T08:00:00-07:00", new Date("2025-01-10T21:00:00-07:00"), 4), 4);
});

const timings = {
  Fajr: "06:46",
  Sunrise: "08:37",
  Dhuhr: "12:36",
  Asr: "14:15",
  Sunset: "16:33",
  Maghrib: "16:33",
  Isha: "18:25",
  Imsak: "06:36",
  Midnight: "00:35",
  Firstthird: "21:54",
  Lastthird: "03:15",
};

test("nothing is next after Isha until the day turns, and then it is Fajr", () => {
  const zone = "America/Edmonton";
  assert.equal(getNextPrayer(timings, new Date("2025-12-25T18:24:00-07:00"), zone), "Isha");
  assert.equal(getNextPrayer(timings, new Date("2025-12-25T18:25:00-07:00"), zone), null);
  assert.equal(getNextPrayer(timings, new Date("2025-12-26T00:01:00-07:00"), zone), "Fajr");
});

test("the next prayer is read in the location's zone, not the device's", () => {
  // 23:00 in Calgary is 09:00 the next morning in Riyadh.
  assert.equal(getNextPrayer(timings, new Date("2025-12-25T23:00:00-07:00"), "Asia/Riyadh"), "Dhuhr");
});

test("a new day asks for new prayer times", () => {
  const before = requestKey(51.05, -114.07, 2, new Date("2025-12-25T23:58:00-07:00"));
  assert.equal(requestKey(51.05, -114.07, 2, new Date("2025-12-25T23:59:00-07:00")), before);
  assert.notEqual(requestKey(51.05, -114.07, 2, new Date("2025-12-26T00:01:00-07:00")), before);
});

test("the qibla matches the bearings the adhan package gives", () => {
  const bearings: [string, number, number, number][] = [
    ["Calgary", 51.05, -114.07, 24.967],
    ["Sydney", -33.87, 151.21, 277.499],
    ["Cape Town", -33.92, 18.42, 23.358],
    ["Sao Paulo", -23.55, -46.63, 68.938],
  ];
  for (const [city, lat, lng, expected] of bearings) {
    assert.ok(Math.abs(getQiblaDirection(lat, lng) - expected) < 0.01, city);
  }
});

test("the time left until a prayer is counted in the location's zone", () => {
  assert.equal(minutesUntil("14:15", new Date("2025-12-25T13:57:00-07:00"), "America/Edmonton"), 18);
  // 02:00 in Calgary is noon in Riyadh.
  assert.equal(minutesUntil("14:15 (AST)", new Date("2025-12-25T02:00:00-07:00"), "Asia/Riyadh"), 135);
  assert.equal(minutesUntil("14:15", new Date("2025-12-25T14:15:30-07:00"), "America/Edmonton"), 1);
});

test("a bearing gets the name of the nearest direction", () => {
  const names = [0, 22, 23, 90, 181, 247, 248, 337, 338, 359.9].map(compassPoint);
  assert.deepEqual(names, ["n", "n", "ne", "e", "s", "sw", "w", "nw", "n", "n"]);
});

test("a prayer goes on where the phone locked, and the next one starts over", () => {
  const now = Date.parse("2026-12-27T12:50:00Z");
  const saved = { trail: [0, 1, 2, 3], at: now - 5 * 60 * 1000 };
  assert.deepEqual(resume(saved, now, 14), [0, 1, 2, 3]);
  assert.deepEqual(resume({ ...saved, at: now - 31 * 60 * 1000 }, now, 14), START);
  // A lesson with fewer steps than before, or something that isn't a trail.
  assert.deepEqual(resume(saved, now, 3), START);
  assert.deepEqual(resume({ trail: [], at: now }, now, 14), START);
  assert.deepEqual(resume(null, now, 14), START);
});

test("going back to al-Fatiha starts another rakah", () => {
  const first = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  assert.equal(rakahOf(first), 1);
  const second = [...first, 4, 5];
  assert.equal(rakahOf(second), 2);
  assert.equal(stepOf(second), 5);
  // Back undoes it.
  assert.equal(rakahOf(second.slice(0, -2)), 1);
});

test("every citation in the record links to its collection", () => {
  const record = JSON.parse(readFileSync(path.join(ROOT, "src/data/hadith-mapping.json"), "utf8"));
  for (const reference of Object.keys(record.citations)) {
    const url = parseCitation(reference)?.url ?? "";
    const locator = reference.slice(reference.search(/\d/));
    assert.match(url, /^https:\/\/(quran\.com|sunnah\.com)\//, reference);
    assert.ok(url.endsWith(locator.replace(":", "/")), `${reference} -> ${url}`);
  }
  assert.equal(parseCitation("Sahih Muslim 8a")?.url, "https://sunnah.com/muslim:8a");
  assert.equal(parseCitation("Sunan an-Nasa'i 102")?.url, "https://sunnah.com/nasai:102");
  assert.equal(parseCitation("Quran 112:1-4")?.url, "https://quran.com/112/1-4");
  assert.equal(parseCitation("Scholarly consensus"), null);
});

// Runs the build check on a copy of the content after one change to it.
function checkAfter(file: string, change: (data: ReturnType<typeof JSON.parse>) => void) {
  const copy = mkdtempSync(path.join(tmpdir(), "noor-"));
  try {
    cpSync(path.join(ROOT, "scripts"), path.join(copy, "scripts"), { recursive: true });
    cpSync(path.join(ROOT, "src/data"), path.join(copy, "src/data"), { recursive: true });
    const target = path.join(copy, "src/data", file);
    const data = JSON.parse(readFileSync(target, "utf8"));
    change(data);
    writeFileSync(target, JSON.stringify(data));
    execFileSync("node", [path.join(copy, "scripts/verify-citations.mjs")], { stdio: "pipe" });
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
}

test("the build check passes on the content as it is", () => {
  checkAfter("content/surahs.json", () => {});
});

test("the build check fails when stored Quran text changes", () => {
  const change = () =>
    checkAfter("content/surahs.json", ({ surahs }) => {
      surahs[0].verses[0].arabic = surahs[0].verses[1].arabic;
    });
  assert.throws(change, /surah 1 no longer matches its hash/);
});

test("the build check fails when a ruling names no work", () => {
  const change = () =>
    checkAfter("content/salah-steps.json", ({ arkan }) => {
      delete arkan[0].sources;
    });
  assert.throws(change, /salah-rukn-1 names no work it was compared with/);
});

test("the build check fails when a ruling names a page of another book", () => {
  const change = () =>
    checkAfter("content/salah-steps.json", ({ arkan }) => {
      arkan[0].sources[0].url = "https://shamela.ws/book/1/1";
    });
  assert.throws(change, /salah-rukn-1: .* is not a page of a work in scholarly-works.json/);
});

test("the build check fails when a hadith from the Sunan has no grader", () => {
  const change = () =>
    checkAfter("hadith-mapping.json", ({ citations }) => {
      delete citations["Sunan Abu Dawud 101"].gradedBy;
    });
  assert.throws(change, /"Sunan Abu Dawud 101" has no grade with the name of who gave it/);
});

test("the build check fails when a lesson names a hadith the record doesn't have", () => {
  const change = () =>
    checkAfter("hadith-mapping.json", ({ citations }) => {
      delete citations["Sahih Muslim 8a"];
    });
  assert.throws(change, /no verification entry for "Sahih Muslim 8a"/);
});
