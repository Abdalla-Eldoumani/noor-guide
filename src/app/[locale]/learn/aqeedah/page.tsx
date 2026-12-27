import { useLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getAqeedahData, getAqeedahPillars, getModuleById, getModuleNav, type ModuleNav } from "@/lib/content";
import { pickLocalized, useTranslationCredit } from "@/lib/content-i18n";
import { moduleMetadata } from "@/lib/module-metadata";
import { JsonLd } from "@/components/seo/JsonLd";
import { lessonJsonLd } from "@/components/seo/lessonJsonLd";
import { Lesson } from "@/components/learn/Lesson";
import { HadithBlock } from "@/components/learn/HadithBlock";
import { QuranVerse } from "@/components/learn/QuranVerse";
import { Books } from "@/components/text/Books";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale } = await params;
  return moduleMetadata("aqeedah", locale);
}

export default async function AqeedahPage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tLearn = await getTranslations({ locale, namespace: "learn" });
  const moduleData = getModuleById("aqeedah");

  return (
    <>
      <JsonLd
        data={lessonJsonLd({
          id: "aqeedah",
          title: pickLocalized<string>(moduleData, "title", locale) ?? "",
          description: pickLocalized<string>(moduleData, "description", locale) ?? "",
          locale,
          courseName: tLearn("dashboardTitle"),
        })}
      />
      <AqeedahLesson nav={getModuleNav("aqeedah", locale)} />
    </>
  );
}

function AqeedahLesson({ nav }: { nav: ModuleNav }) {
  const locale = useLocale();
  const credit = useTranslationCredit();
  const data = getAqeedahData();
  const pillars = getAqeedahPillars();
  const pick = <T = string,>(obj: object | undefined, field: string) => pickLocalized<T>(obj, field, locale);

  return (
    <Lesson
      nav={nav}
      title={pick(data, "title") ?? data.title_en}
      titleAr={data.title_ar}
      contents={pillars.map((pillar) => ({ id: pillar.id, title: pick(pillar, "title") ?? pillar.title_en }))}
    >
      <section className="space-y-8">
        <p>{pick(data.introduction, "content")}</p>
        <HadithBlock
          text={pick(data.introduction.source, "text") ?? data.introduction.source.text_en}
          reference={data.introduction.source.reference}
          provenance={data.introduction.source.translation_provenance}
        />
      </section>

      {pillars.map((pillar) => {
        const hadith = pillar.hadith_reference && pick(pillar.hadith_reference, "text");
        return (
          <section key={pillar.id} id={pillar.id} aria-labelledby={`${pillar.id}-heading`} className="scroll-mt-8 space-y-7">
            <h2 id={`${pillar.id}-heading`} className="text-head">
              {pick(pillar, "title") ?? pillar.title_en}
            </h2>
            <p>{pick(pillar, "description") ?? pillar.description_en}</p>

            {pillar.quran_references.map((ref) => (
              <QuranVerse
                key={ref.reference}
                reference={ref.reference}
                arabic={ref.arabic}
                transliteration={ref.transliteration}
                translation={pick(ref, "translation") ?? ref.translation}
                credit={credit(ref.translation_provenance)}
              />
            ))}

            <ul className="list-disc space-y-3 ps-6">
              {(pick<string[]>(pillar, "key_points") ?? pillar.key_points).map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>

            {pillar.hadith_reference && hadith && (
              <HadithBlock
                text={hadith}
                reference={pillar.hadith_reference.reference}
                provenance={pillar.hadith_reference.translation_provenance}
              />
            )}
            {pillar.sources && (
              <div className="fine text-soft">
                <Books sources={pillar.sources} />
              </div>
            )}
          </section>
        );
      })}
    </Lesson>
  );
}
