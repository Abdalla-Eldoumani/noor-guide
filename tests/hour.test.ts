import assert from "node:assert/strict";
import { test } from "node:test";
import { hourNow } from "../src/lib/hour-now.ts";

process.env.TZ = "America/Edmonton";

const at = (time: string, zone: string, place?: { lat: number; lng: number }) => hourNow(new Date(time), zone, place);

test("five in the afternoon in Calgary is dusk in December and bright in July", () => {
  assert.equal(at("2026-12-27T17:00:00-07:00", "America/Edmonton"), "dusk");
  assert.match(at("2026-07-01T17:00:00-06:00", "America/Edmonton"), /^(afternoon|late)$/);
});

test("the hours follow the sun through a day in Calgary", () => {
  // Sunrise is at 8:38 and sunset at 16:37.
  const day: [string, string][] = [
    ["03:00", "night"],
    ["08:10", "before-dawn"],
    ["09:00", "sunrise"],
    ["10:45", "morning"],
    ["12:45", "noon"],
    ["16:20", "last-light"],
    ["17:10", "dusk"],
    ["21:00", "night"],
  ];
  for (const [time, hour] of day) assert.equal(at(`2026-12-27T${time}:00-07:00`, "America/Edmonton"), hour, time);
});

test("the saved place counts for more than the time zone", () => {
  // Evening in Calgary is morning in Riyadh.
  const riyadh = { lat: 24.7, lng: 46.7 };
  assert.equal(at("2026-12-27T23:30:00-07:00", "America/Edmonton"), "night");
  assert.equal(at("2026-12-27T23:30:00-07:00", "America/Edmonton", riyadh), "morning");
});

test("south of the equator the year runs the other way", () => {
  assert.notEqual(at("2026-12-27T19:00:00+11:00", "Australia/Sydney"), "night");
  assert.equal(at("2026-06-21T19:00:00+10:00", "Australia/Sydney"), "night");
});

test("it runs on its own, as it does inside the page", () => {
  const alone = new Function("now", "zone", "place", `return (${hourNow.toString()})(now, zone, place)`);
  const now = new Date("2026-12-27T12:45:00-07:00");
  assert.equal(alone(now, "America/Edmonton", null), hourNow(now, "America/Edmonton"));
});
