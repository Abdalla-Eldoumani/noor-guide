#!/usr/bin/env node
// Writes the Quran text for every cited passage into src/data/content/*.json
// from quran.com: the Uthmani script, Saheeh International and Hamidullah. The
// six surahs of the surahs lesson use the simpler imlaei script and are
// compared with it, never rewritten.
//
// Every one of those verses is drawn on the page in the font of the mushaf,
// which has a spelling of its own. That text goes to src/data/mushaf.json.
//
//   node scripts/fetch-scripture.mjs --check    exit 1 if any field differs, write nothing
//   node scripts/fetch-scripture.mjs            write the files and the manifest
//
// src/data/scripture-manifest.json keeps a hash per passage and per surah, and
// verify-citations.mjs compares the stored text with it on every build.
//
// Hadith is not fetched: its Arabic is read from the collection by hand and
// recorded in src/data/hadith-mapping.json.

import { existsSync, readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import path from "node:path";

const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const CONTENT = path.join(ROOT, "src", "data", "content");
const SURAHS = path.join(CONTENT, "surahs.json");
const MANIFEST = path.join(ROOT, "src", "data", "scripture-manifest.json");
const MUSHAF = path.join(ROOT, "src", "data", "mushaf.json");
const CHECK = process.argv.includes("--check") || process.argv.includes("--dry-run");

const API = "https://api.quran.com/api/v4/quran";
const TRANSLATIONS = { en: 20, fr: 31 };
const editions = (script) => ({
  ar: `quran.com ${script}`,
  en: `quran.com ${TRANSLATIONS.en} (Saheeh International)`,
  fr: `quran.com ${TRANSLATIONS.fr} (Muhammad Hamidullah)`,
});
const EDITIONS = editions("uthmani");
const SURAH_EDITIONS = editions("imlaei");
const MUSHAF_EDITION = "quran.com qpc_hafs";

// The field each locale lives in; English has the bare name.
const FIELDS = { ar: "arabic", en: "translation", fr: "translation_fr" };

const ARABIC = /[؀-ۿ]/;

// The same vowel marks can be stored in two orders that look identical, and
// the editions disagree on which one they use.
const normalise = (value) => String(value ?? "").normalize("NFC");

export function hashText(verses) {
  const text = verses.flatMap((verse) => Object.values(FIELDS).map((field) => normalise(verse[field])));
  return createHash("sha256").update(text.join("\n"), "utf8").digest("hex");
}

// Not normalised: this text is made for one font, down to the order of marks.
export function hashMushaf(verses) {
  const text = Object.entries(verses).map(([key, words]) => `${key} ${words}`);
  return createHash("sha256").update(text.join("\n"), "utf8").digest("hex");
}

async function getJson(url) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(url, { headers: { accept: "application/json" } });
      if (response.ok) return await response.json();
    } catch {
      // fall through to the retry
    }
    await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
  }
  throw new Error(`could not fetch ${url}`);
}

// Accepts "2:255", "112:1-4", "Quran 18:23-24".
export function parseReference(reference) {
  const match = String(reference).replace(/^Quran\s+/i, "").match(/^(\d+):(\d+)(?:-(\d+))?$/);
  if (!match) return null;
  const [, surah, from, to] = match;
  return { surah: Number(surah), from: Number(from), to: Number(to ?? from) };
}

export function canonicalise(reference) {
  const parsed = parseReference(reference);
  if (!parsed) return null;
  const range = parsed.to > parsed.from ? `${parsed.from}-${parsed.to}` : `${parsed.from}`;
  return `Quran ${parsed.surah}:${range}`;
}

// The editions mark footnotes inside the text. The site shows the text without
// them, so the marker goes, and the space it leaves before a full stop or comma.
const withoutFootnotes = (text) =>
  text.replace(/<sup[^>]*>.*?<\/sup>/g, "").replace(/\s+/g, " ").replace(/ ([.,])/g, "$1").trim();

const chapters = new Map();

function fetchChapter(surah, script) {
  const key = `${surah} ${script}`;
  if (!chapters.has(key)) {
    chapters.set(key, (async () => {
      const query = `?chapter_number=${surah}`;
      const [arabic, english, french] = await Promise.all([
        getJson(`${API}/verses/${script}${query}`),
        getJson(`${API}/translations/${TRANSLATIONS.en}${query}`),
        getJson(`${API}/translations/${TRANSLATIONS.fr}${query}`),
      ]);
      return arabic.verses.map((verse, index) => {
        const texts = {
          ar: verse[`text_${script}`].trim(),
          en: withoutFootnotes(english.translations[index].text),
          fr: withoutFootnotes(french.translations[index].text),
        };
        if (!ARABIC.test(texts.ar)) throw new Error(`${verse.verse_key} arabic is not arabic`);
        if (!texts.en || !texts.fr || ARABIC.test(texts.fr)) throw new Error(`${verse.verse_key} has no usable translation`);
        return texts;
      });
    })());
  }
  return chapters.get(key);
}

export async function fetchQuranRange(reference) {
  const parsed = parseReference(reference);
  if (!parsed) throw new Error(`unrecognised quran reference: ${reference}`);
  const verses = (await fetchChapter(parsed.surah, "uthmani")).slice(parsed.from - 1, parsed.to);
  if (verses.length !== parsed.to - parsed.from + 1) throw new Error("the surah is shorter than that");
  return {
    ar: verses.map((verse) => verse.ar).join(" ۝ "),
    en: verses.map((verse) => verse.en).join(" "),
    fr: verses.map((verse) => verse.fr).join(" "),
    ayahCount: verses.length,
  };
}

// The verses of a range in the mushaf's spelling, each with its number at the end.
async function fetchMushaf(surah, from, to) {
  const { verses } = await getJson(`${API}/verses/qpc_hafs?chapter_number=${surah}`);
  const found = verses.slice(from - 1, to).map((verse) => [verse.verse_key, verse.text_qpc_hafs]);
  if (found.length !== to - from + 1 || found.some(([, words]) => !ARABIC.test(words))) {
    throw new Error("the mushaf text is incomplete");
  }
  return found;
}

async function fetchSurah(number) {
  return (await fetchChapter(number, "imlaei")).map(({ ar, en, fr }) => ({
    arabic: ar,
    translation: en,
    translation_fr: fr,
  }));
}

// Any node with a parseable `reference` beside stored text counts, whether or
// not it carries a `type` tag.
export function eachQuranNode(data, visit) {
  (function walk(node) {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    const hasText = FIELDS.ar in node || FIELDS.en in node;
    if (hasText && typeof node.reference === "string" && parseReference(node.reference)) {
      visit(node);
    }
    Object.values(node).forEach(walk);
  })(data);
}

async function main() {
  const manifest = { quran: {}, surahs: {}, mushaf: {} };
  const shown = new Map();
  const problems = [];
  const cache = new Map();
  let changed = 0;
  let unchanged = 0;

  for (const file of readdirSync(CONTENT).filter((f) => f.endsWith(".json"))) {
    const full = path.join(CONTENT, file);
    const data = JSON.parse(readFileSync(full, "utf8"));
    let touched = false;
    const nodes = [];
    eachQuranNode(data, (node) => nodes.push(node));

    for (const node of nodes) {
      const canonical = canonicalise(node.reference);
      if (node.reference !== canonical) {
        console.log(`${file}: reference ${node.reference} -> ${canonical}`);
        changed += 1;
        touched = true;
        if (!CHECK) node.reference = canonical;
      }

      let verse = cache.get(canonical);
      if (!verse) {
        try {
          verse = await fetchQuranRange(canonical);
          cache.set(canonical, verse);
        } catch (error) {
          problems.push(`${canonical}: ${error.message}`);
          continue;
        }
      }

      manifest.quran[canonical] = {
        ayahCount: verse.ayahCount,
        sha256: hashText([{ arabic: verse.ar, translation: verse.en, translation_fr: verse.fr }]),
        editions: EDITIONS,
      };

      const { surah, from, to } = parseReference(canonical);
      shown.set(canonical, [surah, from, to]);

      for (const [locale, field] of Object.entries(FIELDS)) {
        if (node[field] === verse[locale]) {
          unchanged += 1;
          continue;
        }
        changed += 1;
        touched = true;
        if (CHECK) {
          console.log(
            `${file} ${canonical} ${field}\n` +
              `  stored: ${String(node[field] ?? "(none)").slice(0, 88)}\n` +
              `  ${EDITIONS[locale]}: ${verse[locale].slice(0, 88)}`,
          );
        } else {
          node[field] = verse[locale];
        }
      }
      if (!CHECK) node.translation_provenance = "fetched";
    }

    if (touched && !CHECK) {
      // The French has non-breaking spaces, and an escape is easier to see in a diff.
      const text = JSON.stringify(data, null, 2).replaceAll("\u00a0", "\\u00a0");
      writeFileSync(full, `${text}\n`, "utf8");
    }
  }

  for (const surah of JSON.parse(readFileSync(SURAHS, "utf8")).surahs) {
    let published;
    try {
      published = await fetchSurah(surah.number);
    } catch (error) {
      problems.push(`surah ${surah.number}: ${error.message}`);
      continue;
    }
    if (published.length !== surah.verses.length) {
      problems.push(`surah ${surah.number}: ${surah.verses.length} verses stored, ${published.length} published`);
      continue;
    }
    surah.verses.forEach((verse, index) => {
      for (const field of Object.values(FIELDS)) {
        if (normalise(verse[field]) === normalise(published[index][field])) unchanged += 1;
        else problems.push(`surahs.json ${surah.number}:${verse.verse} ${field} differs from the published edition`);
      }
    });
    shown.set(`surah ${surah.number}`, [surah.number, 1, published.length]);
    manifest.surahs[surah.number] = {
      ayahCount: published.length,
      sha256: hashText(published),
      editions: SURAH_EDITIONS,
    };
  }

  const mushaf = {};
  for (const [name, range] of shown) {
    try {
      Object.assign(mushaf, Object.fromEntries(await fetchMushaf(...range)));
    } catch (error) {
      problems.push(`${name}: ${error.message}`);
    }
  }
  const drawn = `${JSON.stringify(mushaf, null, 2)}\n`;
  if (existsSync(MUSHAF) && readFileSync(MUSHAF, "utf8") === drawn) unchanged += 1;
  else {
    changed += 1;
    if (CHECK) console.log(`mushaf.json differs from ${MUSHAF_EDITION}`);
    else writeFileSync(MUSHAF, drawn, "utf8");
  }
  manifest.mushaf = { ayahCount: Object.keys(mushaf).length, sha256: hashMushaf(mushaf), edition: MUSHAF_EDITION };

  if (!CHECK) {
    mkdirSync(path.dirname(MANIFEST), { recursive: true });
    writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  }

  for (const problem of problems) console.error(problem);
  console.error(
    `\n${Object.keys(manifest.quran).length} passages and ${Object.keys(manifest.surahs).length} surahs, ` +
      `${changed} fields ${CHECK ? "differ from" : "written from"} the published editions, ` +
      `${unchanged} already matched`,
  );
  console.error(`${problems.length} unresolved`);
  return problems.length + (CHECK ? changed : 0);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit((await main()) ? 1 : 0);
}
