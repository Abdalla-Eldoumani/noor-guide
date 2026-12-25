// Content stores a reference as an English collection name and a locator, such
// as "Sahih Bukhari 6312" or "Quran 5:6".
const COLLECTION_SLUGS: Record<string, string> = {
  "sahih bukhari": "bukhari",
  "sahih al-bukhari": "bukhari",
  "sahih muslim": "muslim",
  "sunan abu dawud": "abudawud",
  "sunan an-nasa'i": "nasai",
  "jami' at-tirmidhi": "tirmidhi",
  quran: "quran",
};

export interface Citation {
  slug: string;
  locator: string;
  url: string;
}

export function parseCitation(reference: string): Citation | null {
  const match = reference.match(/^(.*?)\s*(\d[\w:.-]*)$/);
  const slug = match && COLLECTION_SLUGS[match[1].toLowerCase()];
  if (!slug) return null;
  const locator = match[2];
  const url =
    slug === "quran"
      ? `https://quran.com/${locator.replace(":", "/")}`
      : `https://sunnah.com/${slug}:${locator}`;
  return { slug, locator, url };
}
