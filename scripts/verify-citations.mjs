#!/usr/bin/env node
// Every citation in the content must have an entry in the verification record,
// and every entry must still be cited. It can't tell whether a citation is
// right; the cross-check recorded in each entry is for that. The Quran text is
// compared with the hashes fetch-scripture.mjs took from the published editions.

import { readFileSync, readdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { canonicalise, eachQuranNode, hashText } from "./fetch-scripture.mjs";

const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const CONTENT = path.join(ROOT, "src", "data", "content");
const RECORD = path.join(ROOT, "src", "data", "hadith-mapping.json");
const MANIFEST = path.join(ROOT, "src", "data", "scripture-manifest.json");

const CONSENSUS = "Scholarly consensus";
const failures = [];
const content = readdirSync(CONTENT)
  .filter((file) => file.endsWith(".json"))
  .map((file) => [file, JSON.parse(readFileSync(path.join(CONTENT, file), "utf8"))]);

function collectCitations() {
  const found = new Map();
  for (const [file, data] of content) {
    (function walk(node) {
      if (Array.isArray(node)) return node.forEach(walk);
      if (!node || typeof node !== "object") return;

      // Any `reference` counts, whether or not the node carries a `type`.
      let ref = typeof node.reference === "string" ? node.reference : null;
      if (!ref && typeof node.source === "string" && node.source !== CONSENSUS) {
        ref = node.source;
      }
      if (ref) {
        if (!found.has(ref)) found.set(ref, new Set());
        found.get(ref).add(file);
      }
      Object.values(node).forEach(walk);
    })(data);
  }
  return found;
}

const record = JSON.parse(readFileSync(RECORD, "utf8"));
const entries = record.citations ?? {};
const citations = collectCitations();

if (Object.keys(entries).length === 0) {
  failures.push("hadith-mapping.json has no entries");
}

for (const ref of citations.keys()) {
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
}

const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));

function checkText(name, verses, recorded) {
  if (!recorded) failures.push(`scripture-manifest.json has no hash for ${name}`);
  else if (hashText(verses) !== recorded.sha256) {
    failures.push(`${name} no longer matches its hash in scripture-manifest.json`);
  }
}

let awaitingReview = 0;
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
  awaitingReview += JSON.stringify(data).split('"needs_scholarly_review":true').length - 1;
}

const verified = Object.values(entries).filter((e) => e.status === "verified").length;
const total = Object.keys(entries).length;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const failure of failures) console.error(failure);
  console.error(
    `\n${total} citations, ${verified} verified against an independent source, ` +
      `${total - verified} pending`,
  );
  console.error(`${awaitingReview} rulings no scholar has reviewed yet`);
  console.error(`${failures.length} citation or text violations`);
  process.exit(failures.length ? 1 : 0);
}
