import mushaf from "@/data/mushaf.json";

const verses: Record<string, string> = mushaf;

// The verses of "Quran 112:1-4" as the font of the mushaf spells them, each
// with its number. Only for drawing: a reader who listens or copies gets the
// stored text. Server only, like the rest of the content.
export function drawnVerses(reference: string): string {
  const match = /(\d+):(\d+)(?:-(\d+))?$/.exec(reference);
  if (!match) throw new Error(`not a verse: ${reference}`);
  const [, surah, first, last = first] = match;
  const found: string[] = [];
  for (let verse = Number(first); verse <= Number(last); verse++) {
    const words = verses[`${surah}:${verse}`];
    if (!words) throw new Error(`mushaf.json has no ${surah}:${verse}`);
    found.push(words);
  }
  return found.join(" ");
}
