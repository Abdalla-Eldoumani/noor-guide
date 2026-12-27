#!/usr/bin/env node
// Every verse and hadith the content names must have an entry in the
// verification record, and every entry must still be cited. Every ruling must
// name the page of the work it was compared with. None of this can tell whether
// a source is right; a person reading it has to. The Quran text is compared
// with the hashes fetch-scripture.mjs took from the published editions.

import { readFileSync, readdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { canonicalise, eachQuranNode, hashMushaf, hashText } from "./fetch-scripture.mjs";

const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const CONTENT = path.join(ROOT, "src", "data", "content");
const RECORD = path.join(ROOT, "src", "data", "hadith-mapping.json");
const MANIFEST = path.join(ROOT, "src", "data", "scripture-manifest.json");
const WORKS = path.join(ROOT, "src", "data", "scholarly-works.json");

// English names the collections one way throughout, so its text stands for all
// three languages.
const CITATION =
  "(?:Sahih Bukhari|Sahih Muslim|Sunan Abu Dawud|Sunan an-Nasa'i|Jami' at-Tirmidhi|Quran) \\d+(?::\\d+(?:-\\d+)?)?[a-z]?";
const CITED = new RegExp(CITATION, "g");
const ONE_CITATION = new RegExp(`^(?:${CITATION}|Scholarly consensus)$`);
// Al-Bukhari and Muslim took in only what they held sahih. The others didn't,
// so a hadith from them needs the name of whoever graded it.
const NEEDS_GRADER = /^(?:Sunan|Jami')/;
const RULING_LISTS = new Set([
  "obligations", "sunan", "shurut", "arkan", "wajibat", "sujud_as_sahw", "nullifiers", "items",
]);

const failures = [];
const content = readdirSync(CONTENT)
  .filter((file) => file.endsWith(".json"))
  .map((file) => [file, JSON.parse(readFileSync(path.join(CONTENT, file), "utf8"))]);

function walk(node, visit, key) {
  if (Array.isArray(node)) return node.forEach((inner) => walk(inner, visit, key));
  if (!node || typeof node !== "object") return visit(node, key);
  visit(node, key);
  for (const [name, inner] of Object.entries(node)) walk(inner, visit, name);
}

function collectCitations() {
  const found = new Set();
  walk(content.map(([, data]) => data), (node) => {
    if (typeof node === "string") for (const [reference] of node.matchAll(CITED)) found.add(reference);
  });
  return found;
}

const record = JSON.parse(readFileSync(RECORD, "utf8"));
const entries = record.citations ?? {};
const citations = collectCitations();

if (Object.keys(entries).length === 0) {
  failures.push("hadith-mapping.json has no entries");
}

for (const ref of citations) {
  if (!(ref in entries)) {
    failures.push(`no verification entry for "${ref}"`);
  }
}

for (const ref of Object.keys(entries)) {
  if (!citations.has(ref)) {
    failures.push(`verification entry for "${ref}" is no longer cited in any content`);
  }
}

for (const [ref, entry] of Object.entries(entries)) {
  if (!["verified", "pending"].includes(entry.status)) {
    failures.push(`"${ref}" has an unrecognised status: ${entry.status}`);
  }
  if (entry.status === "verified" && !entry.checkedAgainst) {
    failures.push(`"${ref}" is marked verified but names no source it was checked against`);
  }
  if (NEEDS_GRADER.test(ref) && !(entry.grade && entry.gradedBy)) {
    failures.push(`"${ref}" has no grade with the name of who gave it`);
  }
}

const { works, graders } = JSON.parse(readFileSync(WORKS, "utf8"));

function checkSource(name, { scholar, work, ref, url }) {
  const book = /^https:\/\/shamela\.ws\/book\/(\d+)\/\d+$/.exec(url)?.[1];
  const names = works[book];
  if (!names) failures.push(`${name}: ${url} is not a page of a work in scholarly-works.json`);
  else if (names.scholar.en !== scholar || names.work.en !== work) {
    failures.push(`${name}: ${url} is ${names.work.en} by ${names.scholar.en}, not ${work} by ${scholar}`);
  }
  if (!/^(?:\d+\/)?\d+$/.test(ref)) failures.push(`${name}: "${ref}" is not a volume and page`);
}

let rulings = 0;
walk(content.map(([, data]) => data), (node, key) => {
  if (!node || typeof node !== "object") return;
  if (RULING_LISTS.has(key) && node.id) {
    rulings += 1;
    if (!node.sources?.length) failures.push(`${node.id} names no work it was compared with`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(node.compared_with_books)) {
      failures.push(`${node.id} has no date for the comparison with the books`);
    }
  }
  for (const source of node.sources ?? []) checkSource(node.id ?? node.title_en, source);
  for (const named of [node.reference, node.source]) {
    if (typeof named === "string" && !ONE_CITATION.test(named)) {
      failures.push(`"${named}" is not a verse, or a hadith in a collection this check knows`);
    }
  }
  if (node.grade && NEEDS_GRADER.test(node.reference)) {
    const { grade, gradedBy } = entries[node.reference] ?? {};
    if (!graders[node.graded_by]) {
      failures.push(`${node.reference} is shown as ${node.grade} without a grader from scholarly-works.json`);
    } else if (node.grade !== grade || node.graded_by !== gradedBy) {
      failures.push(`${node.reference} is shown as ${node.grade} by ${node.graded_by}, and the record says otherwise`);
    }
  }
});

const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));

function checkText(name, verses, recorded) {
  if (!recorded) failures.push(`scripture-manifest.json has no hash for ${name}`);
  else if (hashText(verses) !== recorded.sha256) {
    failures.push(`${name} no longer matches its hash in scripture-manifest.json`);
  }
}

for (const [file, data] of content) {
  eachQuranNode(data, (node) => {
    const name = canonicalise(node.reference);
    checkText(name, [node], manifest.quran[name]);
  });
  if (file === "surahs.json") {
    for (const surah of data.surahs) {
      checkText(`surah ${surah.number}`, surah.verses, manifest.surahs[surah.number]);
    }
  }
}

// What's drawn on the page is the same verses in the mushaf's spelling.
const mushaf = JSON.parse(readFileSync(path.join(ROOT, "src", "data", "mushaf.json"), "utf8"));
if (hashMushaf(mushaf) !== manifest.mushaf?.sha256) {
  failures.push("mushaf.json no longer matches its hash in scripture-manifest.json");
}

// The prayer steps print al-Fatiha as well, and it has to be the same text.
const file = (name) => content.find(([found]) => found === name)[1];
const fatiha = file("surahs.json").surahs.find((surah) => surah.number === 1).verses;
const recited = file("salah-steps.json").steps_of_one_rakah.find((step) => step.after_fatiha).recitation;
for (const [field, joint] of [["arabic", " ۝ "], ["translation", " "], ["translation_fr", " "]]) {
  if (recited[field] !== fatiha.map((verse) => verse[field]).join(joint)) {
    failures.push(`al-Fatiha in the prayer steps differs from the surah lesson (${field})`);
  }
}

const verified = Object.values(entries).filter((e) => e.status === "verified").length;
const total = Object.keys(entries).length;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const failure of failures) console.error(failure);
  console.error(
    `\n${total} citations, ${verified} opened on quran.com or sunnah.com, ` +
      `${total - verified} pending until their number is opened on sunnah.com`,
  );
  console.error(`${rulings} rulings compared with the works they name, none reviewed by a scholar`);
  console.error(`${failures.length} violations`);
  process.exit(failures.length ? 1 : 0);
}
