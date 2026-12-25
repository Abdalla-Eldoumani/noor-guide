// Prints every distinct citation with the address it links to, for checking by hand.
import { readFileSync } from "node:fs";
import { parseCitation } from "../src/lib/citation.ts";

const record = JSON.parse(readFileSync(new URL("../src/data/hadith-mapping.json", import.meta.url), "utf8"));
for (const reference of Object.keys(record.citations)) {
  console.log(`${reference.padEnd(28)}${parseCitation(reference)?.url ?? "no link"}`);
}
