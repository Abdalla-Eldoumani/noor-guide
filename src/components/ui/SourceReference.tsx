import { useTranslations } from "next-intl";
import { parseCitation } from "@/lib/citation";

interface SourceReferenceProps {
  type: "quran" | "hadith" | "scholarly_consensus";
  reference: string;
}

export function SourceReference({ type, reference }: SourceReferenceProps) {
  const t = useTranslations("sources");

  if (type === "scholarly_consensus") {
    return <p className="font-ui text-caption text-ink-2">{t("consensus")}</p>;
  }

  const citation = parseCitation(reference);
  return (
    <p className="font-ui text-caption text-ink-2">
      {citation ? (
        <a
          href={citation.url}
          className="underline decoration-ink-2/40 underline-offset-4 transition-colors duration-150 hover:text-fajr hover:decoration-fajr"
        >
          {t(`collections.${citation.slug}`)} <span dir="ltr">{citation.locator}</span>
        </a>
      ) : (
        <span dir="ltr" lang="en">
          {reference}
        </span>
      )}
    </p>
  );
}
