import type { ReactNode } from "react";
import { useLocale } from "next-intl";
import { Quran } from "./Quran";

interface WordsProps {
  arabic: string;
  // Set for the Qur'an: the same verses as the mushaf's font spells them.
  drawn?: string;
  sounds?: string;
  means?: string;
  credit?: string;
  children?: ReactNode;
}

// Something that's said: the Arabic, how it sounds, what it means. A reader of
// Arabic needs only the first.
export function Words({ arabic, drawn, sounds, means, credit, children }: WordsProps) {
  const helps = useLocale() !== "ar";

  return (
    <div className="space-y-3">
      {drawn ? (
        <Quran drawn={drawn} text={arabic} />
      ) : (
        <p lang="ar" dir="rtl" className="arabic">
          {arabic}
        </p>
      )}
      {helps && sounds && <p className="sounds">{sounds}</p>}
      {helps && means && <p>{means}</p>}
      {(children || (helps && credit)) && (
        <div className="fine flex flex-wrap gap-x-5 text-soft">
          {children}
          {helps && credit && <p>{credit}</p>}
        </div>
      )}
    </div>
  );
}
