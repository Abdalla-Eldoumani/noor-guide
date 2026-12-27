import { useLocale, useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getPillarsData, getIslamPillars, getModuleById, getModuleNav, type ModuleNav } from "@/lib/content";
import { pickLocalized, useTranslationCredit } from "@/lib/content-i18n";
import { moduleMetadata } from "@/lib/module-metadata";
import { JsonLd } from "@/components/seo/JsonLd";
import { lessonJsonLd } from "@/components/seo/lessonJsonLd";
import { Lesson } from "@/components/learn/Lesson";
import { HadithBlock } from "@/components/learn/HadithBlock";
import { QuranVerse } from "@/components/learn/QuranVerse";
import { Books } from "@/components/text/Books";
import { Source } from "@/components/text/Source";
import { Words } from "@/components/text/Words";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale } = await params;
  return moduleMetadata("pillars", locale);
}

export default async function PillarsPage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tLearn = await getTranslations({ locale, namespace: "learn" });
  const moduleData = getModuleById("pillars");

  return (
    <>
      <JsonLd
        data={lessonJsonLd({
          id: "pillars",
          title: pickLocalized<string>(moduleData, "title", locale) ?? "",
          description: pickLocalized<string>(moduleData, "description", locale) ?? "",
          locale,
          courseName: tLearn("dashboardTitle"),
        })}
      />
      <PillarsLesson nav={getModuleNav("pillars", locale)} />
    </>
  );
}

function PillarsLesson({ nav }: { nav: ModuleNav }) {
  const locale = useLocale();
  const t = useTranslations("pillars");
  const credit = useTranslationCredit();
  const data = getPillarsData();
  const pillars = getIslamPillars();
  const pick = (obj: object | undefined, field: string) => pickLocalized(obj, field, locale);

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
        const notes = pick(pillar, "notes");
        const verse = pillar.quran_reference;
        return (
          <section key={pillar.id} id={pillar.id} aria-labelledby={`${pillar.id}-heading`} className="scroll-mt-8 space-y-7">
            <h2 id={`${pillar.id}-heading`} className="text-head">
              {pick(pillar, "title") ?? pillar.title_en}
            </h2>
            <p>{pick(pillar, "description") ?? pillar.description_en}</p>

            {pillar.content && (
              <blockquote className="py-4">
                <Words
                  arabic={pillar.content.arabic}
                  sounds={pillar.content.transliteration}
                  means={pick(pillar.content, "translation")}
                  credit={credit(pillar.content.translation_provenance)}
                >
                  {pillar.source && <Source reference={pillar.source.reference} />}
                </Words>
              </blockquote>
            )}

            {verse && (
              <QuranVerse
                reference={verse.reference}
                arabic={verse.arabic}
                translation={pick(verse, "translation") ?? verse.translation}
                credit={credit(verse.translation_provenance)}
              />
            )}

            {notes && <p>{notes}</p>}

            {pillar.sources && (
              <div className="fine text-soft">
                <Books sources={pillar.sources} />
              </div>
            )}

            {pillar.link_to_module && (
              <p>
                <Link href={pillar.link_to_module} className="font-semibold">
                  {t("learnMore")}
                </Link>
              </p>
            )}
          </section>
        );
      })}
    </Lesson>
  );
}
