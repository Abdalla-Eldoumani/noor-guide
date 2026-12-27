import { useLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getDuasData, getDuaCategories, getModuleById, getModuleNav, type ModuleNav } from "@/lib/content";
import { pickLocalized, useTranslationCredit } from "@/lib/content-i18n";
import { moduleMetadata } from "@/lib/module-metadata";
import { JsonLd } from "@/components/seo/JsonLd";
import { lessonJsonLd } from "@/components/seo/lessonJsonLd";
import { Lesson } from "@/components/learn/Lesson";
import { BookmarkToggle } from "@/components/learn/BookmarkToggle";
import { Source } from "@/components/text/Source";
import { Words } from "@/components/text/Words";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale } = await params;
  return moduleMetadata("duas", locale);
}

export default async function DuasPage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tLearn = await getTranslations({ locale, namespace: "learn" });
  const moduleData = getModuleById("duas");

  return (
    <>
      <JsonLd
        data={lessonJsonLd({
          id: "duas",
          title: pickLocalized<string>(moduleData, "title", locale) ?? "",
          description: pickLocalized<string>(moduleData, "description", locale) ?? "",
          locale,
          courseName: tLearn("dashboardTitle"),
        })}
      />
      <DuasLesson nav={getModuleNav("duas", locale)} />
    </>
  );
}

function DuasLesson({ nav }: { nav: ModuleNav }) {
  const locale = useLocale();
  const credit = useTranslationCredit();
  const data = getDuasData();
  const pick = (obj: object | undefined, field: string) => pickLocalized(obj, field, locale);

  return (
    <Lesson nav={nav} title={pick(data, "title") ?? data.title_en} titleAr={data.title_ar}>
      <p>{pick(data.introduction, "content")}</p>

      {getDuaCategories().map((category) => (
        <section key={category.id} aria-labelledby={category.id} className="space-y-10">
          <h2 id={category.id} className="text-head">
            {pick(category, "title") ?? category.title_en}
          </h2>
          {category.duas.map((dua) => {
            const context = pick(dua, "context");
            const notes = pick(dua, "notes");
            return (
              <div key={dua.id} id={dua.id} className="scroll-mt-8 space-y-3">
                {context && <h3>{context}</h3>}
                <Words
                  arabic={dua.arabic}
                  sounds={dua.transliteration}
                  means={pick(dua, "translation") ?? dua.translation}
                  credit={credit(dua.translation_provenance)}
                >
                  <Source reference={dua.source.reference} />
                </Words>
                {notes && <p className="text-small">{notes}</p>}
                <BookmarkToggle id={dua.id} />
              </div>
            );
          })}
        </section>
      ))}
    </Lesson>
  );
}
