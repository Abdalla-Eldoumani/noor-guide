import { getTranslations, setRequestLocale } from "next-intl/server";
import { getGlossaryTerms, getArabicPhrases } from "@/lib/content";
import { pickLocalized } from "@/lib/content-i18n";
import { Page } from "@/components/layout/Page";
import { absoluteUrl } from "@/lib/site";
import { GlossaryClient } from "./GlossaryClient";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "glossary" });
  return {
    title: t("title"),
    description: t("subtitle"),
    alternates: { canonical: absoluteUrl(locale, "/learn/glossary") },
  };
}

export default async function GlossaryPage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "glossary" });
  const tCrumb = await getTranslations({ locale, namespace: "breadcrumb" });
  const pick = (obj: object, field: string) => pickLocalized<string>(obj, field, locale) ?? "";

  const terms = getGlossaryTerms().map((term) => ({
    id: term.id,
    term: pick(term, "term"),
    termAr: term.term_ar,
    definition: pick(term, "definition"),
  }));
  const phrases = getArabicPhrases().map((phrase) => ({
    id: phrase.id,
    arabic: phrase.phrase_ar,
    transliteration: phrase.transliteration,
    translation: pick(phrase, "translation"),
    usage: pick(phrase, "usage"),
  }));

  return (
    <Page
      hour="morning"
      wide
      crumbs={[{ label: tCrumb("learn"), href: "/learn" }, { label: tCrumb("glossary") }]}
      title={t("title")}
      intro={t("subtitle")}
    >
      <GlossaryClient terms={terms} phrases={phrases} />
    </Page>
  );
}
