import { useLocale, useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getSurahsData, getSurahs, getModuleById, getModuleNav, type ModuleNav } from "@/lib/content";
import { pickLocalized } from "@/lib/content-i18n";
import { moduleMetadata } from "@/lib/module-metadata";
import { JsonLd } from "@/components/seo/JsonLd";
import { lessonJsonLd } from "@/components/seo/lessonJsonLd";
import { Lesson } from "@/components/learn/Lesson";
import { SurahReader } from "@/components/learn/SurahReader";
import { drawnVerses } from "@/lib/mushaf";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale } = await params;
  return moduleMetadata("surahs", locale);
}

export default async function SurahsPage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tLearn = await getTranslations({ locale, namespace: "learn" });
  const moduleData = getModuleById("surahs");

  return (
    <>
      <JsonLd
        data={lessonJsonLd({
          id: "surahs",
          title: pickLocalized<string>(moduleData, "title", locale) ?? "",
          description: pickLocalized<string>(moduleData, "description", locale) ?? "",
          locale,
          courseName: tLearn("dashboardTitle"),
        })}
      />
      <SurahsLesson nav={getModuleNav("surahs", locale)} />
    </>
  );
}

function SurahsLesson({ nav }: { nav: ModuleNav }) {
  const locale = useLocale();
  const t = useTranslations("surahs");
  const data = getSurahsData();
  const pick = (obj: object | undefined, field: string) => pickLocalized<string>(obj, field, locale);
  const helps = locale !== "ar";
  const surahs = getSurahs().map((surah) => ({
    id: surah.id,
    title: pick(surah, "title") ?? surah.title_en,
    titleAr: surah.title_ar,
    priority: pick(surah, "priority") ?? surah.priority,
    number: surah.number,
    verses: surah.verses.map((verse) => ({
      verse: verse.verse,
      arabic: verse.arabic,
      drawn: drawnVerses(`Quran ${surah.number}:${verse.verse}`),
      sounds: verse.transliteration,
      means: pick(verse, "translation") ?? verse.translation,
    })),
  }));

  return (
    <Lesson
      nav={nav}
      title={pick(data, "title") ?? data.title_en}
      titleAr={data.title_ar}
      contents={surahs.map(({ id, title }) => ({ id, title }))}
    >
      <section className="space-y-5">
        <p>{pick(data.introduction, "content")}</p>
        {helps && <p>{t("practise")}</p>}
        <p className="fine text-soft">
          {helps && t("translationNote")} {t("reciter")}
        </p>
      </section>

      {surahs.map(({ id, title, titleAr, priority, number, verses }) => (
        <section key={id} id={id} aria-labelledby={`${id}-title`} className="scroll-mt-8">
          <h2 id={`${id}-title`} className="text-head">
            {title}
          </h2>
          {helps && (
            <p lang="ar" dir="rtl" className="mt-1 w-fit text-[1.75rem] leading-normal text-soft">
              {titleAr}
            </p>
          )}
          <p className="mt-2">{priority}</p>
          <div className="mt-6">
            <SurahReader surah={number} verses={verses} helps={helps} />
          </div>
        </section>
      ))}
    </Lesson>
  );
}
