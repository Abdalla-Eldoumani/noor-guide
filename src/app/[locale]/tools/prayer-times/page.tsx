import { getTranslations, setRequestLocale } from "next-intl/server";
import { Page } from "@/components/layout/Page";
import { absoluteUrl } from "@/lib/site";
import { PrayerTimesClient } from "./PrayerTimesClient";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "prayerTimes" });
  return {
    title: t("title"),
    description: t("subtitle"),
    alternates: { canonical: absoluteUrl(locale, "/tools/prayer-times") },
  };
}

export default async function PrayerTimesPage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "prayerTimes" });
  const tCrumb = await getTranslations({ locale, namespace: "breadcrumb" });

  return (
    <Page
      hour="noon"
      wide
      crumbs={[{ label: tCrumb("tools"), href: "/tools" }, { label: tCrumb("prayerTimes") }]}
      title={t("title")}
      intro={t("subtitle")}
    >
      <PrayerTimesClient />
    </Page>
  );
}
