import { useLocale, useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  getWuduData,
  getWuduBreakers,
  getWuduObligations,
  getWuduSunan,
  awaitingReview,
  getModuleById,
  getModuleNav,
  type ModuleNav,
} from "@/lib/content";
import { pickLocalized, useTranslationCredit } from "@/lib/content-i18n";
import { moduleMetadata } from "@/lib/module-metadata";
import { wuduDua, wuduSteps } from "@/lib/steps";
import { JsonLd } from "@/components/seo/JsonLd";
import { lessonJsonLd } from "@/components/seo/lessonJsonLd";
import { Before } from "@/components/learn/Before";
import { HadithBlock } from "@/components/learn/HadithBlock";
import { Lesson } from "@/components/learn/Lesson";
import { RulingList } from "@/components/learn/RulingList";
import { StepList } from "@/components/learn/StepList";
import { Source } from "@/components/text/Source";
import { Words } from "@/components/text/Words";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale } = await params;
  return moduleMetadata("wudu", locale);
}

export default async function WuduPage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tLearn = await getTranslations({ locale, namespace: "learn" });
  const moduleData = getModuleById("wudu");

  return (
    <>
      <JsonLd
        data={lessonJsonLd({
          id: "wudu",
          title: pickLocalized<string>(moduleData, "title", locale) ?? "",
          description: pickLocalized<string>(moduleData, "description", locale) ?? "",
          locale,
          courseName: tLearn("dashboardTitle"),
        })}
      />
      <WuduLesson nav={getModuleNav("wudu", locale)} />
    </>
  );
}

function WuduLesson({ nav }: { nav: ModuleNav }) {
  const locale = useLocale();
  const t = useTranslations("wudu");
  const credit = useTranslationCredit();
  const data = getWuduData();
  const pick = <T = string,>(obj: object | undefined, field: string) => pickLocalized<T>(obj, field, locale);

  const obligationsHeading = pick(data, "obligations_heading") ?? data.obligations_heading;
  const sunanHeading = pick(data, "sunan_heading") ?? data.sunan_heading;
  const dua = wuduDua(locale);

  return (
    <Lesson
      nav={nav}
      title={pick(data, "title") ?? data.title_en}
      titleAr={data.title_ar}
      schoolsNote
      unreviewed={awaitingReview(getWuduObligations(), getWuduSunan())}
      steps="/learn/wudu/steps"
      contents={[
        { id: "before", title: t("prereqHeading") },
        { id: "steps", title: t("stepsHeading") },
        ...(dua.length ? [{ id: "dua", title: t("duaHeading") }] : []),
        { id: "obligations", title: obligationsHeading },
        { id: "sunan", title: sunanHeading },
        { id: "breakers", title: t("breakersHeading") },
      ]}
    >
      <section className="space-y-8">
        <p>{pick(data.introduction, "content")}</p>
        <HadithBlock
          text={pick(data.introduction.source, "text") ?? data.introduction.source.text_en}
          reference={data.introduction.source.reference}
          provenance={data.introduction.source.translation_provenance}
        />
      </section>

      <Before heading={t("prereqHeading")} items={pick<string[]>(data, "prerequisites") ?? data.prerequisites} />

      <section id="steps" aria-labelledby="steps-heading" className="scroll-mt-8">
        <h2 id="steps-heading" className="text-head">
          {t("stepsHeading")}
        </h2>
        <StepList steps={wuduSteps(locale)} />
      </section>

      {dua.map((words) => (
        <section key="dua" id="dua" aria-labelledby="dua-heading" className="scroll-mt-8">
          <h2 id="dua-heading" className="text-head">
            {t("duaHeading")}
          </h2>
          <blockquote className="mt-6">
            <Words
              arabic={words.arabic}
              sounds={words.sounds}
              means={words.means}
              credit={credit(words.provenance)}
            >
              <Source reference={data.dua_after_wudu.source.reference} />
            </Words>
          </blockquote>
        </section>
      ))}

      <RulingList
        id="obligations"
        heading={obligationsHeading}
        intro={pick(data, "madhab_note") ?? data.madhab_note}
        items={getWuduObligations()}
      />
      <RulingList id="sunan" heading={sunanHeading} items={getWuduSunan()} />
      <RulingList id="breakers" heading={t("breakersHeading")} items={getWuduBreakers()} />
    </Lesson>
  );
}
