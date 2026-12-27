import { useLocale, useTranslations } from "next-intl";
import { Books } from "@/components/text/Books";
import { Source } from "@/components/text/Source";
import { pickLocalized } from "@/lib/content-i18n";
import { reportsDifference } from "@/lib/differences";
import type { RulingItem, WuduBreaker } from "@/types/content";

type Ruling = RulingItem | WuduBreaker;

// Each ruling is a sentence in full size. Where scholars differ, that's said
// under it and set in, so reading down the edge gives the rulings alone.
export function RulingList({
  id,
  heading,
  intro,
  items,
  ordered = false,
}: {
  id: string;
  heading: string;
  intro?: string;
  items: Ruling[];
  ordered?: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations("lesson");
  if (items.length === 0) return null;
  const List = ordered ? "ol" : "ul";

  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-8">
      <h2 id={`${id}-heading`} className="text-head">
        {heading}
      </h2>
      {intro && <p className="mt-4 text-small">{intro}</p>}
      <List className={`mt-6 space-y-9 ${ordered ? "list-decimal ps-7 marker:font-semibold" : ""}`}>
        {items.map((item) => {
          const note = pickLocalized(item, "note", locale) ?? pickLocalized(item, "notes", locale);
          return (
            <li key={item.id} id={item.id} className="scroll-mt-8">
              <p>{pickLocalized(item, "description", locale)}</p>
              {note &&
                (reportsDifference(item.id) ? (
                  <div className="mt-3 ps-6 text-small sm:ps-10">
                    <p className="font-semibold">{t("scholarsDiffer")}</p>
                    <p>{note}</p>
                  </div>
                ) : (
                  <p className="mt-2 text-small">{note}</p>
                ))}
              <div className="fine mt-3 text-soft">
                {item.source && <Source reference={item.source} />}
                {item.sources && <Books sources={item.sources} />}
              </div>
            </li>
          );
        })}
      </List>
    </section>
  );
}
