import { Source } from "@/components/text/Source";
import { Words } from "@/components/text/Words";
import { drawnVerses } from "@/lib/mushaf";

interface QuranVerseProps {
  reference: string;
  arabic: string;
  transliteration?: string;
  translation: string;
  credit?: string;
}

export function QuranVerse({ reference, arabic, transliteration, translation, credit }: QuranVerseProps) {
  return (
    <blockquote className="py-4">
      <Words
        arabic={arabic}
        drawn={drawnVerses(reference)}
        sounds={transliteration}
        means={translation}
        credit={credit}
      >
        <Source reference={/^quran\b/i.test(reference) ? reference : `Quran ${reference}`} />
      </Words>
    </blockquote>
  );
}
