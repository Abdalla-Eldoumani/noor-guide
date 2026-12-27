import { useLocale } from "next-intl";
import { Source } from "@/components/text/Source";
import { useTranslationCredit } from "@/lib/content-i18n";
import type { Provenance } from "@/types/content";

const ARABIC = /[؀-ۿ]/;

export function HadithBlock({
  text,
  reference,
  provenance,
}: {
  text: string;
  reference: string;
  provenance?: Provenance;
}) {
  const locale = useLocale();
  const credit = useTranslationCredit()(provenance);
  // Where the content has no Arabic, a reader of Arabic gains nothing from a
  // translation back, so only the reference is shown.
  const showText = locale !== "ar" || ARABIC.test(text);

  return (
    <figure className="py-4">
      {showText && <blockquote className="text-head leading-normal">{text}</blockquote>}
      <figcaption className="fine mt-3 flex flex-wrap gap-x-5 text-soft">
        <Source reference={reference} />
        {credit && <p>{credit}</p>}
      </figcaption>
    </figure>
  );
}
