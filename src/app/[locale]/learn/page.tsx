import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getLearningModules, getModuleSummaries } from "@/lib/content";
import { pickLocalized } from "@/lib/content-i18n";
import { absoluteUrl } from "@/lib/site";
import { Page } from "@/components/layout/Page";
import { CarryOn } from "@/components/learn/CarryOn";
import { DayList } from "@/components/learn/DayList";
import { JsonLd } from "@/components/seo/JsonLd";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "learn" });
  return {
    title: t("dashboardTitle"),
    description: t("dashboardIntro"),
    alternates: { canonical: absoluteUrl(locale, "/learn") },
  };
}

export default async function LearnPage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "learn" });
  const tSite = await getTranslations({ locale, namespace: "site" });
  const tCrumb = await getTranslations({ locale, namespace: "breadcrumb" });
  const modules = getLearningModules();
  const rows = getModuleSummaries(locale);
  const minutes = modules.reduce((sum, m) => sum + m.estimatedMinutes, 0);

  const courseLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: t("dashboardTitle"),
    description: t("dashboardIntro"),
    inLanguage: locale,
    provider: { "@type": "Organization", name: tSite("name"), url: absoluteUrl(locale) },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "online",
      courseWorkload: `PT${Math.floor(minutes / 60)}H${minutes % 60}M`,
    },
    hasPart: modules.map((mod) => ({
      "@type": "LearningResource",
      name: pickLocalized<string>(mod, "title", locale),
      description: pickLocalized<string>(mod, "description", locale),
      url: absoluteUrl(locale, `/learn/${mod.id}`),
      timeRequired: `PT${mod.estimatedMinutes}M`,
      learningResourceType: "Lesson",
      inLanguage: locale,
    })),
  };

  return (
    <Page
      hour="morning"
      wide
      crumbs={[{ label: tCrumb("learn") }]}
      title={t("dashboardTitle")}
      intro={t("dashboardIntro")}
    >
      <JsonLd data={courseLd} />
      <CarryOn rows={rows} />
      <DayList rows={rows} />
      <p className="mt-14 max-w-[41rem]">
        {t("glossaryLead")} <Link href="/learn/glossary">{t("glossaryLink")}</Link>
      </p>
    </Page>
  );
}
