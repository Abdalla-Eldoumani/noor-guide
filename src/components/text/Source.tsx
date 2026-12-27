import { useLocale, useTranslations } from "next-intl";
import { gradeOf } from "@/lib/content";
import { parseCitation } from "@/lib/citation";

// Where a line comes from: a verse, a hadith, or the agreement of the scholars.
// A hadith from outside al-Bukhari and Muslim says who graded it.
export function Source({ reference }: { reference: string }) {
  const t = useTranslations("sources");
  const tCommon = useTranslations("common");
  const locale = useLocale();

  if (reference === "Scholarly consensus") return <p>{t("consensus")}</p>;

  const citation = parseCitation(reference);
  if (!citation) {
    return (
      <p dir="ltr" lang="en">
        {reference}
      </p>
    );
  }
  const graded = gradeOf(reference, locale);
  return (
    <p>
      <a href={citation.url}>
        {t(`collections.${citation.slug}`)} <bdi dir="ltr">{citation.locator}</bdi>
      </a>
      {graded && tCommon("comma") + t(`grades.${graded.grade}`, { grader: graded.grader })}
    </p>
  );
}
