import { useLocale, useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  getSalahData,
  getSalahShurut,
  getSalahArkan,
  getSalahWajibat,
  getSalahSunan,
  getSujudAsSahw,
  getSalahNullifiers,
  awaitingReview,
  getModuleById,
  getModuleNav,
  type ModuleNav,
} from "@/lib/content";
import { pickLocalized } from "@/lib/content-i18n";
import { moduleMetadata } from "@/lib/module-metadata";
import { rakahSteps, sittingSteps } from "@/lib/steps";
import { JsonLd } from "@/components/seo/JsonLd";
import { lessonJsonLd } from "@/components/seo/lessonJsonLd";
import { Before } from "@/components/learn/Before";
import { HadithBlock } from "@/components/learn/HadithBlock";
import { Lesson } from "@/components/learn/Lesson";
import { RulingList } from "@/components/learn/RulingList";
import { StepBody } from "@/components/learn/StepBody";
import { StepList } from "@/components/learn/StepList";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale } = await params;
  return moduleMetadata("salah", locale);
}

export default async function SalahPage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tLearn = await getTranslations({ locale, namespace: "learn" });
  const moduleData = getModuleById("salah");

  return (
    <>
      <JsonLd
        data={lessonJsonLd({
          id: "salah",
          title: pickLocalized<string>(moduleData, "title", locale) ?? "",
          description: pickLocalized<string>(moduleData, "description", locale) ?? "",
          locale,
          courseName: tLearn("dashboardTitle"),
        })}
      />
      <SalahLesson nav={getModuleNav("salah", locale)} />
    </>
  );
}

function SalahLesson({ nav }: { nav: ModuleNav }) {
  const locale = useLocale();
  const t = useTranslations("salah");
  const data = getSalahData();
  const pick = <T = string,>(obj: object | undefined, field: string) => pickLocalized<T>(obj, field, locale);

  const rulings = [
    { id: "shurut", heading: pick(data, "shurut_heading") ?? data.shurut_heading, items: getSalahShurut() },
    { id: "arkan", heading: pick(data, "arkan_heading") ?? data.arkan_heading, items: getSalahArkan() },
    { id: "wajibat", heading: pick(data, "wajibat_heading") ?? data.wajibat_heading, items: getSalahWajibat() },
    { id: "sunan", heading: pick(data, "sunan_heading") ?? data.sunan_heading, items: getSalahSunan() },
    {
      id: "sujud-as-sahw",
      heading: pick(data, "sujud_as_sahw_heading") ?? data.sujud_as_sahw_heading,
      items: getSujudAsSahw(),
    },
    { id: "nullifiers", heading: pick(data, "nullifiers_heading") ?? data.nullifiers_heading, items: getSalahNullifiers() },
  ];
  const sitting = sittingSteps(locale);

  return (
    <Lesson
      nav={nav}
      title={pick(data, "title") ?? data.title_en}
      titleAr={data.title_ar}
      schoolsNote
      unreviewed={awaitingReview(...rulings.map(({ items }) => items))}
      steps="/learn/salah/steps"
      contents={[
        { id: "before", title: t("prereqHeading") },
        { id: "five-prayers", title: t("fivePrayersHeading") },
        { id: "rakah", title: t("rakahHeading") },
        ...sitting.map(({ id, title }) => ({ id, title })),
        ...rulings.map(({ id, heading }) => ({ id, title: heading })),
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

      <section id="five-prayers" aria-labelledby="five-prayers-heading" className="scroll-mt-8">
        <h2 id="five-prayers-heading" className="text-head">
          {t("fivePrayersHeading")}
        </h2>
        <table className="mt-5 w-full border-collapse">
          <thead className="align-bottom text-small">
            <tr>
              <th scope="col" rowSpan={2} className="pb-2 pe-3 text-start font-normal">{t("tableHeaderPrayer")}</th>
              <th scope="col" rowSpan={2} className="w-14 pb-2 font-normal sm:w-24">{t("tableHeaderFardh")}</th>
              <th scope="colgroup" colSpan={2} className="font-normal">{t("tableHeaderSunnah")}</th>
            </tr>
            <tr>
              <th scope="col" className="w-14 pb-2 font-normal sm:w-24">{t("tableHeaderSunnahBefore")}</th>
              <th scope="col" className="w-14 pb-2 font-normal sm:w-24">{t("tableHeaderSunnahAfter")}</th>
            </tr>
          </thead>
          <tbody>
            {data.five_prayers.map((prayer) => (
              <tr key={prayer.name_en} className="border-t border-line">
                <th scope="row" className="py-3 pe-3 text-start font-normal">
                  <span className="font-semibold">{pick(prayer, "name")}</span>{" "}
                  {locale !== "ar" && (
                    <span lang="ar" dir="rtl" className="ml-1 text-[1.25em] leading-none text-soft">
                      {prayer.name_ar}
                    </span>
                  )}
                  <span className="block text-small">{pick(prayer, "time") ?? prayer.time}</span>
                </th>
                <td className="py-3 text-center font-semibold">{prayer.fardh_rakaat}</td>
                <td className="py-3 text-center">{prayer.sunnah_before}</td>
                <td className="py-3 text-center">{prayer.sunnah_after}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section id="rakah" aria-labelledby="rakah-heading" className="scroll-mt-8">
        <h2 id="rakah-heading" className="text-head">
          {t("rakahHeading")}
        </h2>
        <p className="mt-4">{t("rakahSubheading")}</p>
        <StepList steps={rakahSteps(locale)} />
      </section>

      {sitting.map((step) => (
        <section key={step.id} id={step.id} aria-labelledby={`${step.id}-heading`} className="scroll-mt-8 space-y-6">
          <h2 id={`${step.id}-heading`} className="text-head">
            {step.title}
          </h2>
          <StepBody step={step} />
        </section>
      ))}

      {rulings.map(({ id, heading, items }) => (
        <RulingList
          key={id}
          id={id}
          heading={heading}
          intro={id === "arkan" ? pick(data, "madhab_note") ?? data.madhab_note : undefined}
          items={items}
        />
      ))}
    </Lesson>
  );
}
